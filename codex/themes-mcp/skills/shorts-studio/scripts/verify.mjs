// Validate the actual media, independently from the renderer.
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import { resolve } from "node:path";
import assert from "node:assert/strict";
const cwd = resolve(process.argv[2] ?? ".");
const read = (name) => readFileSync(resolve(cwd, name));
const json = (name) => JSON.parse(read(name));
const brief = json("brief.json"),
  manifest = json("manifest.json"),
  receipt = json("receipt.json");
const sha = (name) => createHash("sha256").update(read(name)).digest("hex");
const probe = (name) =>
  JSON.parse(
    execFileSync(
      "ffprobe",
      ["-v", "error", "-show_streams", "-of", "json", name],
      { cwd },
    ),
  ).streams;
const flags = [];
const total = brief.shots.reduce((n, s) => n + s.frames, 0);
assert.equal(total, receipt.total);
assert.equal(sha("preview.mp4"), receipt.previewSha256);
function check(name, frames, withAudio) {
  const streams = probe(name),
    v = streams.find((s) => s.codec_type === "video");
  assert.equal(
    streams.filter((s) => s.codec_type === "audio").length,
    Number(withAudio),
  );
  assert.deepEqual(
    [v.width, v.height, v.avg_frame_rate, +v.nb_frames, v.pix_fmt],
    [1080, 1920, "30/1", frames, "yuv420p"],
  );
  const log = execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-xerror",
      "-i",
      name,
      "-vf",
      "scale=90:160,format=gray",
      "-f",
      "rawvideo",
      "-",
    ],
    { cwd, maxBuffer: frames * 14400 + 65536 },
  );
  assert.equal(log.length, frames * 14400);
  let change = 0,
    blank = 0;
  for (let i = 0; i < log.length; i += 14400) {
    let lo = 255,
      hi = 0;
    for (let j = i; j < i + 14400; j++) {
      lo = Math.min(lo, log[j]);
      hi = Math.max(hi, log[j]);
      if (i) change += Math.abs(log[j] - log[j - 14400]);
    }
    if (hi - lo < 6) blank++;
  }
  if (blank) flags.push(name + " low contrast frames " + blank);
  if (frames > 15 && change < frames * 14400 * 0.05)
    flags.push(name + " little motion");
}
for (const [i, s] of brief.shots.entries()) {
  const id = "shot-" + i,
    name = id + ".mp4";
  assert.equal(manifest[id], name);
  assert.equal(sha(name), s.sha256);
  check(name, s.frames, false);
}
if (brief.mixSha256) {
  assert.equal(manifest.mix, "mix.wav");
  assert.equal(sha("mix.wav"), brief.mixSha256);
  const [a] = probe("mix.wav");
  assert.deepEqual([+a.sample_rate, +a.duration_ts], [48000, total * 1600]);
  const audio = execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-xerror",
      "-i",
      "preview.mp4",
      "-vn",
      "-ac",
      "1",
      "-ar",
      "48000",
      "-f",
      "f32le",
      "-",
    ],
    { cwd, maxBuffer: total * 6400 + 65536 },
  );
  const pcm = new Float32Array(
    audio.buffer,
    audio.byteOffset,
    audio.length / 4,
  );
  assert.ok(Math.abs(pcm.length - total * 1600) <= 1024);
  let peak = 0;
  for (const sample of pcm) peak = Math.max(peak, Math.abs(sample));
  if (peak < 0.001 || peak >= 1) flags.push("check mix peak " + peak);
}
check("preview.mp4", total, !!brief.mixSha256);
console.log(
  JSON.stringify({
    look: brief.look,
    total,
    flags,
    creativeReview: "required",
  }),
);
if (flags.length) process.exitCode = 2;
