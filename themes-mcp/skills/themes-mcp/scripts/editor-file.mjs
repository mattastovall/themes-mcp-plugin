// Bind the local chooser selection to the final archive and visible editor heading.
// The editor loads a snapshot. Revision and layer count can match across exports.
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { basename, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { loadRuntime } from "../../motion-graphics-direction/scripts/rig-render.mjs";

export async function editorFile(file, expectedHash, heading) {
  const path = resolve(file);
  const filename = basename(path);
  if (!/\.themes$/i.test(filename)) throw Error("Choose a local .themes archive");
  const hash = createHash("sha256");
  for await (const chunk of createReadStream(path)) hash.update(chunk);
  const sha256 = hash.digest("hex");
  if (expectedHash !== undefined || heading !== undefined) {
    if (expectedHash !== sha256 || heading !== filename) {
      throw Error("Stale editor selection. Reopen the final archive through Choose project and verify again.");
    }
    return { path, sha256, heading };
  }
  const { document } = await (await loadRuntime()).readProject(path);
  const main = document.compositions[document.rootCompositionId];
  return {
    path, filename, sha256, layers: main.layerOrder.length,
    seconds: main.duration / 240000,
    fps: main.fps.numerator / main.fps.denominator,
  };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const args = process.argv.slice(2);
    if (![1, 3].includes(args.length)) throw Error("Usage: editor-file.mjs FILE [PRE_OPEN_SHA256 VISIBLE_FILENAME]");
    console.log(JSON.stringify(await editorFile(...args)));
  } catch (error) {
    console.error(error.message);
    process.exitCode = 1;
  }
}
