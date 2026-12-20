// Run from a project with Three.js, optionally pass NNN/ for the two-actor rig_example.
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
import {readFile} from 'node:fs/promises';
import {resolve,dirname} from 'node:path';
import {humanoid} from './humanoid.mjs';
const require = createRequire(resolve(process.env.THREE_PROJECT || '.', 'package.json'));
const T = await import(resolve(dirname(require.resolve('three')),'three.module.js'));
const {GLTFLoader} = await import(require.resolve('three/addons/loaders/GLTFLoader.js'));
const load = async path => {
  const bytes=await readFile(path);
  return new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
};
const position = o => o.getWorldPosition(new T.Vector3());
const dir=process.argv[2];
for(const [i,rig] of ['adult-a','adult-b'].entries()) {
  const {scene}=await load(new URL('../assets/'+rig+'.glb',import.meta.url));
  const pose={frame:0,position:[0,0,0],rightWrist:[-.31,-.32,1.49],leftAnkle:[.11,.05,.12]};
  const actor={id:'test',color:'#ff6600',rig,poses:[pose]};
  const driver=humanoid(T,scene,actor);
  const targets=driver.sample(0);
  assert.ok(position(targets.rightWrist).distanceTo(new T.Vector3(-.31,1.49,.32))<1e-5);
  assert.ok(position(targets.leftAnkle).distanceTo(new T.Vector3(.11,.12,-.05))<1e-5);
  const tip=driver.bones.index_04_leaf_r;
  const distance=()=>position(tip).distanceTo(position(targets.rightWrist));
  const open=distance();
  pose.rightGrip=1;
  driver.sample(0);
  assert.ok(distance()<open-.02);
  pose.rightWrist=[-5,0,1];
  assert.throws(()=>driver.sample(0),/cannot reach/);
  if (!dir) continue;
  const motion=JSON.parse(await readFile(resolve(dir,'motion.json'),'utf8'));
  const {scene:loaded,animations}=await load(resolve(dir,'rig-'+i+'.glb'));
  const mixer=new T.AnimationMixer(loaded);
  const action=mixer.clipAction(animations[0]);
  action.setLoop(T.LoopOnce,1);
  action.clampWhenFinished=true;
  action.play();
  let error=0;
  for(const row of motion.frames) {
    mixer.setTime(row.frame/motion.fps);
    for(const joint of ['hand_l','hand_r','Head','foot_l','foot_r','index_03_l','index_03_r']) {
      const {x,y,z}=position(loaded.getObjectByName(joint));
      const m=row.world[['Mira','June'][i]+'::'+joint];
      error=Math.max(error,Math.hypot(x-m[3],-z-m[7],y-m[11]));
    }
  }
  console.log(rig,'maximum joint error (m)',error);
  assert.ok(error<1e-5);
}
console.log('Rig checks passed');
