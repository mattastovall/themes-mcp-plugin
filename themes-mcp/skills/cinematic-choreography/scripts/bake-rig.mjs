import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {mkdtemp, rm} from 'node:fs/promises';
import {tmpdir} from 'node:os';
// Bake directly into a copy of the bundled GLB. Preserve the original skin
// weights, materials and hierarchy, including the hair attachment.
import {createRequire} from 'node:module';
import {readFile, writeFile} from 'node:fs/promises';
import {resolve, dirname} from 'node:path';
import {createHash} from 'node:crypto';
import {humanoid} from './humanoid.mjs';
const [filmPath, shotIndex, actorIndex, output] = process.argv.slice(2);
const film = JSON.parse(await readFile(filmPath,'utf8'));
const shot = film.shots[Number(shotIndex)], actor = shot.actors[Number(actorIndex)];
if (!['adult-a','adult-b'].includes(actor.rig) || actor.kind!=='performer') throw Error('Unsupported rig');
const require = createRequire(resolve(process.env.THREE_PROJECT || '.', 'package.json'));
const THREE = await import(resolve(dirname(require.resolve('three')),'three.module.js'));
const {GLTFLoader} = await import(require.resolve('three/addons/loaders/GLTFLoader.js'));
const bytes = await readFile(new URL('../assets/'+actor.rig+'.glb',import.meta.url));
const hashes = JSON.parse(await readFile(new URL('../assets/rigs.json',import.meta.url),'utf8'));
if (createHash('sha256').update(bytes).digest('hex')!==hashes[actor.rig]) throw Error('Rig bytes changed');
const {scene} = await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
const rig = humanoid(THREE,scene,actor);
const end = 20+bytes.readUInt32LE(12);
const gltf = JSON.parse(bytes.subarray(20,end).toString());
const binary = [bytes.subarray(end+8)];
let size = binary[0].length;
const anim = {name:'Performance',channels:[],samplers:[]};
function accessor(values,type) {
  const buf = Buffer.from(new Float32Array(values).buffer);
  const view = gltf.bufferViews.push({buffer:0,byteOffset:size,byteLength:buf.length})-1;
  size += buf.length;
  binary.push(buf);
  return gltf.accessors.push({bufferView:view,componentType:5126,count:shot.frames,type,
    ...(type==='SCALAR'?{min:[values[0]],max:[values.at(-1)]}:{})})-1;
}
const time = accessor(Array.from({length:shot.frames},(_,i)=>i/film.fps),'SCALAR');
const tracks=[];
for (const [node,n] of gltf.nodes.entries()) {
  if (!Object.hasOwn(rig.bones,n.name)) continue;
  for(const path of n.name==='root'?['rotation','translation','scale']:['rotation'])
    tracks.push({node,path,bone:rig.bones[n.name],values:[]});
}
for(let f=0;f<shot.frames;f++) {
  try { rig.sample(f); } catch(e) { throw Error('Frame '+f+': '+e.message); }
  for (const {bone,path,values} of tracks) {
    const item = bone[{rotation:'quaternion',translation:'position',scale:'scale'}[path]].toArray();
    if (!item.every(Number.isFinite)) throw Error('Invalid pose at '+f);
    if(path==='rotation' && values.length && item.reduce((s,x,i)=>s+x*values.at(i-4),0)<0)
      for(let i=0;i<4;i++) item[i]*=-1;
    values.push(...item);
  }
}
for(const {node,path,values} of tracks) {
  const sampler = anim.samplers.push({input:time,output:accessor(values,path==='rotation'?'VEC4':'VEC3'),interpolation:'LINEAR'})-1;
  anim.channels.push({sampler,target:{node,path}});
}
gltf.materials.find(m=>m.name==='Shirt').pbrMetallicRoughness.baseColorFactor=[...new THREE.Color(actor.color).toArray(),1];
gltf.animations=[anim];
gltf.buffers[0].byteLength=size;
const json=Buffer.from(JSON.stringify(gltf));
const pad=Buffer.alloc((4-json.length%4)%4,32);
const words=(...xs)=>Buffer.from(new Uint32Array(xs).buffer);
const baked=Buffer.concat([words(0x46546c67,2,28+json.length+pad.length+size,json.length+pad.length,0x4e4f534a),
  json,pad,words(size,0x004e4942),...binary]);

if (actor.face) {
  const dir=await mkdtemp(resolve(tmpdir(),'gnm-'));
  try {
    const glb=resolve(dir,'body.glb');
    await writeFile(glb,baked);
    const script=fileURLToPath(new URL('./gnm_face.py',import.meta.url));
    execFileSync('uv',['run',script,filmPath,shotIndex,actorIndex,glb],{stdio:'inherit'});
    await writeFile(output,await readFile(glb));
  } finally {await rm(dir,{recursive:true,force:true});}
} else await writeFile(output,baked);
