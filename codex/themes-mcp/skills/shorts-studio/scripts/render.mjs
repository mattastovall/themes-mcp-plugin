import { createCanvas } from "@napi-rs/canvas";
import { createHash } from "node:crypto";
import { spawn, execFileSync } from "node:child_process";
import { once } from "node:events";
import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve, join } from "node:path";
import { pathToFileURL } from "node:url";
import { draw, examples } from "./scenes.mjs";

const [source, folder] = process.argv.slice(2);
if (!source || !folder)
  throw Error("node scripts/render.mjs LOOK|story.mjs NEW_DIRECTORY");
const standard = Object.hasOwn(examples, source);
const story = standard
  ? {
      look: source,
      title: examples[source][0],
      shots: examples[source]
        .slice(1)
        .map((caption) => ({ frames: 60, caption })),
    }
  : (await import(pathToFileURL(resolve(source)).href)).default;
const { look, title, shots, mix, paint } = story;
if (
  !Object.hasOwn(examples, look) ||
  typeof title !== "string" ||
  !title.trim() ||
  title.length > 120 ||
  !Array.isArray(shots) ||
  !shots.length ||
  shots.length > 100 ||
  (!standard && typeof paint !== "function" && shots.some((s) => !s.video))
)
  throw Error("Expected a look, title, shots and original paint function");
const total = shots.reduce((sum, s) => {
  if (
    !Number.isInteger(s.frames) ||
    s.frames <= 0 ||
    (s.caption !== undefined &&
      (typeof s.caption !== "string" ||
        !s.caption.trim() ||
        s.caption.length > 24 ||
        /[\r\n]/.test(s.caption)))
  )
    throw Error("Invalid shot duration or caption");
  return sum + s.frames;
}, 0);
if (total > 5400) throw Error("180 seconds maximum");
const out = resolve(folder);
mkdirSync(out);
const file = (name) => join(out, name);
const hash = (name) =>
  createHash("sha256")
    .update(readFileSync(file(name)))
    .digest("hex");
const run = (input, ...args) =>
  execFileSync("ffmpeg", ["-v", "error", "-nostdin", "-n", ...args], {
    cwd: out,
    input,
  });
const ff = (...args) => run(undefined, ...args);
const probe = (name) =>
  JSON.parse(
    execFileSync("ffprobe", [
      "-v",
      "error",
      "-show_streams",
      "-of",
      "json",
      file(name),
    ]),
  ).streams;
const sampleRate = 48000,
  samples = total * 1600;
// Short pitched transients with a vowel-like harmonic tail, timed to each cut.
function score() {
  const track = new Float32Array(samples);
  function note(at, hz, d, gain) {
    const start = Math.round(at * sampleRate);
    for (let i = 0; i < d * sampleRate && start + i < samples; i++) {
      const t = i / sampleRate,
        phase = t * hz * Math.PI * 2;
      track[start + i] +=
        gain *
        Math.min(1, 150 * t) *
        Math.exp((-5 * t) / d) *
        (Math.sin(phase) +
          0.28 * Math.sin(phase * 2.005) +
          0.14 * Math.sin(phase * 3.01));
    }
  }
  const key = 164.81 * 2 ** (Object.keys(examples).indexOf(look) / 12);
  let start = 0;
  shots.forEach(({ frames }, i) => {
    let dur = frames / 30,
      base = key * [1, 4 / 3, 1.5, 1.125][i % 4];
    note(start, base / 2, dur, 0.32);
    [1, 1.5, 2, 2.5].forEach((mult, k) =>
      note(
        start + dur * [0, 0.19, 0.5, 0.75][k],
        mult * base,
        dur * 0.76,
        0.17,
      ),
    );
    if (look === "engineering")
      for (let n = 0; n < dur; n += Math.PI / 11.2)
        note(start + n, 1150, 0.08, 0.1);
    if (look === "cel" && i) note(start + 0.76, 720, 0.19, 0.28);
    start += dur;
  });
  for (let i = 0; i < samples; i++)
    track[i] *= Math.min(1, (samples - i) / 4800);
  run(
    Buffer.from(track.buffer),
    "-f",
    "f32le",
    "-ar",
    "48000",
    "-ac",
    "1",
    "-i",
    "pipe:0",
    "-c:a",
    "pcm_s16le",
    "mix.wav",
  );
}
if (mix) {
  const input = resolve(mix);
  ff(
    "-i",
    input,
    "-vn",
    "-ar",
    "48000",
    "-af",
    "aresample=48000,atrim=end_sample=" + samples,
    "-c:a",
    "pcm_s16le",
    "mix.wav",
  );
} else if (standard) score();
if (mix || standard) {
  const [audio] = probe("mix.wav");
  if (+audio.duration_ts !== samples)
    throw Error("Mix must cover the entire sequence at 48kHz");
}
const canvas = createCanvas(1080, 1920);
const encode = [
  "-c:v",
  "libx264",
  "-threads",
  "3",
  "-preset",
  "veryfast",
  "-crf",
  "15",
  "-pix_fmt",
  "yuv420p",
  "-movflags",
  "+faststart",
];
let frame = 0;
const brief = { kind: "illustrated-short", look, title, shots: [] };
const manifest = {};
const subtitles = [];
function clock(f) {
  const ms = Math.round((f * 1000) / 30);
  return new Date(ms).toISOString().slice(11, 23).replace(".", ",");
}
for (const [i, shot] of shots.entries()) {
  const name = "shot-" + i + ".mp4";
  const { frames, caption } = shot;
  if (caption)
    subtitles.push(
      [
        subtitles.length + 1,
        clock(frame) + " --> " + clock(frame + frames),
        caption,
        "",
      ].join("\n"),
    );
  if (shot.video) {
    ff(
      "-i",
      resolve(shot.video),
      "-an",
      "-vf",
      "fps=30,setsar=1",
      "-frames:v",
      String(frames),
      ...encode,
      name,
    );
    ff(
      "-ss",
      String(Math.floor(frames / 2) / 30),
      "-i",
      name,
      "-frames:v",
      "1",
      "key-" + i + ".png",
    );
    frame += frames;
  } else {
    const proc = spawn(
      "ffmpeg",
      [
        "-nostdin",
        "-v",
        "error",
        "-n",
        "-f",
        "rawvideo",
        "-pixel_format",
        "rgba",
        "-video_size",
        "1080x1920",
        "-framerate",
        "30",
        "-i",
        "pipe:0",
        ...encode,
        name,
      ],
      { cwd: out, stdio: ["pipe", "ignore", "inherit"] },
    );
    const finished = once(proc, "close");
    proc.stdin.on("error", () => proc.kill());
    try {
      for (let local = 0; local < frames; local++, frame++) {
        const ctx = canvas.getContext("2d");
        ctx.clearRect(0, 0, 1080, 1920);
        draw(canvas, look, frame, total, i + local / frames, paint);
        if (local === Math.floor(frames / 2))
          writeFileSync(
            file("key-" + i + ".png"),
            canvas.toBuffer("image/png"),
          );
        await new Promise((ok, fail) =>
          proc.stdin.write(canvas.data(), (error) =>
            error ? fail(error) : ok(),
          ),
        );
      }
    } finally {
      proc.stdin.end();
    }
    if ((await finished)[0] !== 0) throw Error("Encoder failed for " + name);
  }
  const [v] = probe(name);
  if (
    +v.nb_frames !== frames ||
    v.width !== 1080 ||
    v.height !== 1920 ||
    v.avg_frame_rate !== "30/1"
  )
    throw Error("Shot format mismatch");
  brief.shots.push({ frames, caption, sha256: hash(name) });
  manifest["shot-" + i] = name;
}
writeFileSync(
  file("sequence.txt"),
  Object.values(manifest)
    .map((name) => "file '" + name + "'")
    .join("\n") + "\n",
);
const audio = [];
if (mix || standard) {
  brief.mixSha256 = hash("mix.wav");
  manifest.mix = "mix.wav";
  audio.push("-i", "mix.wav", "-c:a", "aac", "-b:a", "192k");
}
writeFileSync(file("captions.srt"), subtitles.join("\n") + "\n");
const overlay = subtitles.length
  ? [
      "-vf",
      "subtitles=captions.srt:force_style='FontName=Arial,Bold=1,FontSize=11,Outline=1,MarginV=77,Alignment=2,WrapStyle=2'",
      ...encode,
    ]
  : ["-c:v", "copy"];
ff(
  "-f",
  "concat",
  "-safe",
  "1",
  "-i",
  "sequence.txt",
  ...audio,
  ...overlay,
  "preview.mp4",
);
const streams = probe("preview.mp4");
if (
  +streams.find((s) => s.codec_type === "video")?.nb_frames !== total ||
  streams.some((s) => s.codec_type === "audio") !== !!audio.length
)
  throw Error("Preview stream mismatch");
ff("-xerror", "-i", "preview.mp4", "-f", "null", "-");
for (const [key, value] of Object.entries({
  brief,
  manifest,
  receipt: {
    previewSha256: hash("preview.mp4"),
    total,
    look,
    source: standard ? "study" : "custom",
    audio: mix ? "supplied" : standard ? "synthesized" : "silent",
    review: "pending",
  },
}))
  writeFileSync(file(key + ".json"), JSON.stringify(value, null, 2) + "\n");
console.log(look, total, file("preview.mp4"));
