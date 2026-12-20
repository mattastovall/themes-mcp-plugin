import { gzipSync } from 'node:zlib';
// Run with Bun inside a checkout containing the AdCut document runtime.
import { createHash, randomUUID } from 'node:crypto';
import { readFile, writeFile, rename } from 'node:fs/promises';
import { join, resolve } from 'node:path';
import { execFileSync } from 'node:child_process';

const dir = resolve(process.argv[2]);
const runtime = process.argv[3] || '@adcut/composition';
const { createDocument, packProject, unpackProject } = await import(Bun.resolveSync(runtime, process.cwd()));
const manifest = JSON.parse(await readFile(join(dir, 'review.json'), 'utf8'));
const { film, entries } = manifest;
const document = createDocument(randomUUID(), 'root', film.id);
const blobs = new Map<string, Blob>();
function store(bytes: Uint8Array, mime: string, expected?: string) {
  const hash = createHash('sha256').update(bytes).digest('hex');
  if (expected && expected !== hash) throw Error('Reviewed bytes changed');
  blobs.set(hash, new Blob([new Uint8Array(bytes)], { type: mime }));
  return hash;
}
const video = join(dir, 'film.mp4');
store(await readFile(video), 'video/mp4', manifest.exportSha256);
const { width, height } = JSON.parse(
  execFileSync(
    'ffprobe',
    ['-v', 'error', '-select_streams', 'v:0', '-show_entries', 'stream=width,height', '-of', 'json', video],
    { encoding: 'utf8' },
  ),
).streams[0];
const ticks = (frame: number) => Math.round((frame * document.ticksPerSecond) / film.fps);
const comp = document.compositions.root;
Object.assign(comp, {
  width,
  height,
  fps: { numerator: film.fps, denominator: 1 },
  duration: ticks(entries.reduce((n: number, e: any) => n + e.shot.frames, 0)),
});
const channel = (value: number) => ({ value, keys: [] });
function add(id: string, name: string, sha256: string, start: number, duration: number, audio = false) {
  const w = audio ? 1 : width,
    h = audio ? 1 : height;
  document.assets[id] = {
    id,
    name,
    sha256,
    width: w,
    height: h,
    duration,
    kind: audio ? 'audio' : 'video',
    mime: audio ? 'audio/wav' : 'video/mp4',
  };
  comp.layers[id] = {
    id,
    name,
    start,
    duration,
    hidden: false,
    locked: false,
    blend: 'normal',
    audioEnabled: audio,
    effects: [],
    content: { kind: 'media', assetId: id, sourceStart: 0, rate: { numerator: 1, denominator: 1 } },
    transform: {
      x: channel(0),
      y: channel(0),
      width: channel(w),
      height: channel(h),
      scaleX: channel(1),
      scaleY: channel(1),
      rotation: channel(0),
      opacity: channel(1),
    },
  };
  comp.layerOrder.push(id);
}
for (const [i, entry] of entries.entries()) {
  const path = String(i).padStart(3, '0') + '/clip.mp4';
  if (entry.clip !== path) throw Error('Unexpected clip path');
  const hash = store(await readFile(join(dir, path)), 'video/mp4', entry.sha256);
  if(film.shots[i]?.id!==entry.shot.id || (film.shots[i].renderedSha256 && film.shots[i].renderedSha256!==hash))
    throw Error('Shot review does not match the staged render');
  const start = ticks(entry.startFrame);
  add('shot-' + (i + 1), entry.shot.id, hash, start, ticks(entry.startFrame + entry.shot.frames) - start);
}
if (manifest.audio !== 'silent') {
  const wav = await readFile(join(dir, 'soundtrack.wav'));
  if (!manifest.audioSha256) throw Error('Missing soundtrack digest');
  add(
    'sound',
    manifest.audio === 'original' ? 'Original soundtrack' : 'Timing cues',
    store(wav, 'audio/wav', manifest.audioSha256),
    0,
    comp.duration,
    true,
  );
}
const history = await readFile(join(dir,'picture-history.json'),'utf8').catch(error=>{
  if(error.code==='ENOENT')return null;
  throw error;
});
if(history!==null || manifest.pictureHistory){
  const {pictureHistory,digest,filmSchema}=await import(Bun.resolveSync('@adcut/video-style-contract',process.cwd()));
  const rows=history!==null?JSON.parse(history):manifest.pictureHistory;
  const status=await pictureHistory(filmSchema.parse(film),rows,digest);
  manifest.pictureHistory=rows;
  manifest.pictureHistoryHead=status.head;
  manifest.deliveryReady=status.deliveryReady&&status.exportSha256===manifest.exportSha256;
}else manifest.deliveryReady=false;
const motionFiles = {};
function storeParts(prefix: string, bytes: Buffer) {
  // Each project file must be UTF-8 text under 1 MiB.
  const encoded = gzipSync(bytes).toString('base64');
  const parts: string[] = [];
  for (let offset = 0; offset < encoded.length; offset += 786432) {
    const id = prefix + '-' + parts.length;
    const part = Buffer.from(encoded.slice(offset, offset + 786432));
    parts.push(id);
    Object.assign(motionFiles, {[id]: {id, name: id + '.gz.b64.txt', mime: 'text/plain',
      sizeBytes: part.length, sha256: store(part, 'text/plain')}});
  }
  return parts;
}
for (const [i, entry] of entries.entries()) {
  const m = entry.motion;
  if (!m) continue;
  const bytes = await readFile(join(dir, String(i).padStart(3, '0'), 'motion.json'));
  const capture = JSON.parse(bytes.toString());
  if (createHash('sha256').update(bytes).digest('hex') !== m.motionSha256 ||
      m.plateSha256 !== entry.sha256 || m.shot !== entry.shot.id || m.frames !== entry.shot.frames ||
      m.width !== width || m.height !== height || m.fps !== film.fps ||
      capture.format !== 'engine-motion/v1' || capture.frames.length !== m.frames ||
      ['engine','plateSha256','shot','width','height','fps'].some(k => capture[k] !== m[k]))
    throw Error('Stale motion capture for ' + entry.shot.id);
  entry.motionParts = storeParts('motion-' + i, bytes);
  for (const [slot, actor] of entry.shot.actors.entries()) {
    if (!actor.rig || entry.shot.route!=='staged') continue;
    const rig = await readFile(join(dir,String(i).padStart(3,'0'),'rig-'+slot+'.glb'));
    if (createHash('sha256').update(rig).digest('hex') !== entry.rigs?.[slot])
      throw Error('Missing or changed rig for '+actor.id);
    entry.rigParts ??= {};
    entry.rigParts[slot] = storeParts('rig-'+i+'-'+slot,rig);
  }
}
const plan = Buffer.from(JSON.stringify(manifest));
document.projectFiles = {
  ...motionFiles,
  plan: {
    id: 'plan',
    name: 'Choreography.json',
    sha256: store(plan, 'application/json'),
    mime: 'application/json',
    sizeBytes: plan.length,
  },
};
const archive = await packProject(document, async (hash: string) => blobs.get(hash) ?? null);
const check = await unpackProject(archive);
if (check.document.compositions.root.layerOrder.length !== comp.layerOrder.length)
  throw Error('Archive verification failed');
const temp = join(dir, randomUUID() + '.adcut');
await writeFile(temp, new Uint8Array(await archive.arrayBuffer()));
await rename(temp, join(dir, 'film.adcut'));
console.log('Verified', comp.layerOrder.length, 'layers in', dir);
