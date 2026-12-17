import { createHash } from 'node:crypto';
import { readFile, writeFile, mkdir } from 'node:fs/promises';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';

const [archive, index, output, runtime = '@adcut/composition'] = process.argv.slice(2);
if (!output || !/^(0|[1-9]\d*)$/.test(index)) throw Error('Expected film.adcut zero-based-shot-index new-directory [runtime]');
const { unpackProject } = await import(Bun.resolveSync(runtime, process.cwd()));
const { document, media } = await unpackProject(new Blob([await readFile(archive)]));
const hash = (bytes: Buffer) => createHash('sha256').update(bytes).digest('hex');
async function bytes(sha: string) {
  const blob = media.get(sha);
  if (!blob) throw Error('Missing archive data');
  const data = Buffer.from(await blob.arrayBuffer());
  if (hash(data) !== sha) throw Error('Archive data changed');
  return data;
}
const file = (id: string) => bytes(document.projectFiles[id]?.sha256);
const entry = JSON.parse((await file('plan')).toString()).entries[Number(index)];
const m = entry?.motion;
const asset = document.assets['shot-' + (Number(index) + 1)];
if (!m || !asset || asset.sha256 !== m.plateSha256 || entry.sha256 !== m.plateSha256 ||
    entry.shot.id !== m.shot || !Array.isArray(entry.motionParts)) throw Error('Missing or stale motion');
async function restore(prefix: string, ids: string[], expected: string) {
const parts = await Promise.all(ids.map((id: string, i: number) => {
  if (id !== prefix + '-' + i) throw Error('Invalid motion part');
  return file(id);
}));
const data = gunzipSync(Buffer.from(Buffer.concat(parts).toString(), 'base64'), {maxOutputLength: 512*1024*1024});
if (hash(data) !== expected) throw Error('Saved animation changed');
return data;
}
const data = await restore('motion-'+index,entry.motionParts,m.motionSha256);
const rigs = new Map<number,Buffer>();
for (const [slot,actor] of entry.shot.actors.entries()) {
  if (actor.rig && entry.shot.route==='staged')
    rigs.set(slot,await restore('rig-'+index+'-'+slot,entry.rigParts[slot],entry.rigs[slot]));
}
const clip = await bytes(asset.sha256);
await mkdir(output);
for (const [slot,rig] of rigs) await writeFile(join(output,'rig-'+slot+'.glb'), rig);
await writeFile(join(output,'clip.mp4'), clip);
await writeFile(join(output,'motion.json'), data);
await writeFile(join(output,'receipt.json'), JSON.stringify({motion:m,rigs:entry.rigs},null,2));
