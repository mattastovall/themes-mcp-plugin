import test from "node:test";
import assert from "node:assert/strict";
import { execFileSync } from "node:child_process";
import { appendFileSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";

test("render original art, recut with sound and detect altered media", (t) => {
  const cwd = mkdtempSync(join(tmpdir(), "shorts studio "));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  const run = (script, ...args) =>
    execFileSync(process.execPath, [join(import.meta.dirname, script), ...args], {
      cwd, encoding: "utf8", stdio: "pipe",
    });
  run("render.mjs", join(import.meta.dirname, "example.mjs"), "silent");
  assert.equal(JSON.parse(run("verify.mjs", "silent")).total, 90);
  execFileSync("ffmpeg", [
    "-v", "error", "-f", "lavfi", "-i", "sine=frequency=440:duration=3", "tone.wav",
  ], { cwd });
  const edit = {
    title: "Dusk", look: "vector", mix: "tone.wav",
    shots: [{ frames: 36, video: "silent/shot-0.mp4", caption: "Look up." }],
  };
  writeFileSync(join(cwd, "edit.mjs"), "export default " + JSON.stringify(edit));
  run("render.mjs", "./edit.mjs", "recut");
  assert.equal(JSON.parse(run("verify.mjs", "recut")).total, 36);
  appendFileSync(join(cwd, "recut/shot-0.mp4"), "changed");
  assert.throws(() => run("verify.mjs", "recut"), /AssertionError/);
});
