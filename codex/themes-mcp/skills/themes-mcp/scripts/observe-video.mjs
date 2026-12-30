// node observe-video.mjs MOVIE PRIVATE_DIRECTORY ACTION [START_MS END_MS [FPS EDGE]]
import { createHash } from "node:crypto";
import { waveform } from "./video-waveform.mjs";
import { createReadStream } from "node:fs";
import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve, join } from "node:path";
import {
  withinMovie,
  videoMap,
  speechMap,
  overview,
  sparseFrames,
  frames,
  transcriptWindow,
  audioWindow,
} from "./video-evidence.mjs";

const [movie, directory, action, ...args] = process.argv.slice(2);
if (
  !movie ||
  !directory ||
  ![
    "overview",
    "get_frames",
    "get_transcript",
    "get_audio",
    "get_waveform",
    "get_timeline",
    "motion_sheet",
    "letter_motion",
    "stroke_motion",
    "properties",
  ].includes(action)
)
  throw Error(
    "Expected MOVIE DIRECTORY overview|get_frames|get_audio|get_timeline|get_waveform|get_transcript|motion_sheet|letter_motion|stroke_motion|properties",
  );
const file = resolve(movie),
  dir = resolve(directory);
const hash = createHash("sha256");
for await (const chunk of createReadStream(file)) hash.update(chunk);
const sourceSha256 = hash.digest("hex");
const save = async (name, bytes) => {
  const path = join(dir, name);
  await writeFile(path, bytes, { flag: "wx", mode: 0o600 }).catch(
    async (error) => {
      if (
        error.code !== "EEXIST" ||
        !(await readFile(path)).equals(Buffer.from(bytes))
      )
        throw error;
    },
  );
  return path;
};
const load = async (name) =>
  JSON.parse(await readFile(join(dir, name), "utf8"));
await mkdir(dir, { recursive: true, mode: 0o700 });
let map;
try {
  map = await load("map.json");
  if (map.sourceSha256 !== sourceSha256)
    throw Error("Render changed. Use a fresh directory.");
} catch (error) {
  if (error.code !== "ENOENT" || !["overview", "motion_sheet", "letter_motion", "stroke_motion", "properties"].includes(action)) throw error;
  map = { sourceSha256, ...(await speechMap(file, await videoMap(file))) };
  await save("map.json", JSON.stringify(map, null, 2));
}
try {
  const timed = await load("words.json").catch(error=>{
    if(error.code==="ENOENT")return load("rough.json");
    throw error;
  });
  if(timed.alignment==="chunk" && timed.assetSha256===sourceSha256){
    map.transcript={source:"sanoasr_rough_chunks",cues:withinMovie(timed.cues,map.durationMs)};
  }else{
  if (timed.assetSha256 !== sourceSha256 || timed.alignment !== "word")
    throw Error("Whisper transcript must match the exact movie");
  map.transcript = {
    source: "local-whisper",
    cues: withinMovie(
      timed.words.map((w) => ({
        startMs: Math.round(w.start / 240),
        endMs: Math.round(w.end / 240),
        text: w.text,
      })),
      map.durationMs,
    ),
  };
  }
} catch (error) {
  if (error.code !== "ENOENT") throw error;
}
const [start, end, fps, edge] = args.map(Number);
if (
  action !== "overview" &&
  action !== "motion_sheet" &&
  action !== "letter_motion" &&
  action !== "stroke_motion" &&
  action !== "properties" &&
  !(start >= 0 && end > start && end <= map.durationMs)
)
  throw Error("Select a window inside the movie in milliseconds");
const result = { sourceSha256, action };
if (action === "properties" || action === "overview") {
  const { inspectMotion } = await import(
    "../../motion-graphics-direction/scripts/rig-inspect.mjs"
  );
  const { propertyOverview } = await import(
    "../../motion-graphics-direction/scripts/motion-properties.mjs"
  );
  const options =
    action === "properties" && args.length ? JSON.parse(args[0]) : {};
  if (
    !options ||
    typeof options !== "object" ||
    Array.isArray(options) ||
    args.length > 1 ||
    options.probes
  )
    throw Error(
      "Provide one JSON options object. Use the module API for custom measurements.",
    );
  try {
    const motion = inspectMotion(file, options);
    const key = createHash("sha256")
      .update(JSON.stringify(motion))
      .digest("hex")
      .slice(0, 12);
    const trace = await save(
      "properties-" + key + ".json",
      JSON.stringify(motion),
    );
    const { rows, ...report } = motion;
    result.motionProperties = {
      ...(action === "overview" ? propertyOverview(motion) : report),
      trace,
    };
  } catch (error) {
    if (action === "properties") throw error;
    result.motionProperties = {
      status: "unavailable",
      reason:
        "Use a shorter properties window or inspect the original pictures.",
    };
  }
}
if (action === "letter_motion" || action === "stroke_motion") {
  const { inspectStrokes } = await import(
    "../../motion-graphics-direction/scripts/rig-measure.mjs"
  );
  const [startFrame = 0, frames = 120, top = 0, bottom] = args
    .slice(0, 4)
    .map(Number);
  const axis = args[4] ?? "x";
  const { png, summary, details, detailTiming } = inspectStrokes(file, {
    startFrame,
    frames,
    top,
    bottom,
    axis,
  });
  const stem = ["strokes", axis, startFrame, frames, top, bottom ?? "end"].join(
    "-",
  );
  result.strokes = {
    scan: await save(stem + ".png", png),
    tracks: await save(stem + ".json", JSON.stringify(details)),
    axis,
    bands: summary,
    detailTiming,
    startFrame,
    count: details.count,
    note: "Frame indices within each track are relative to startFrame. Compare opposing edges, softness and position. Verify phase candidates visually.",
  };
}
if (action === "motion_sheet") {
  const { motionSheet } = await import("./motion-sheet.mjs");
  Object.assign(result, await motionSheet({ file, dir, map, args, save, load }));
}
if (action === "overview") Object.assign(result, overview(map));
if (action === "get_waveform" || action === "get_timeline") {
  const markers = args.slice(2).map(Number);
  const { evidence, svg } = await waveform(
    file,
    map,
    start,
    end,
    markers,
    "ffmpeg",
    action === "get_timeline",
  );
  Object.assign(result, { startMs: start, endMs: end }, evidence);
  if (svg)
    result.board = await save(
      (action === "get_timeline" ? "timeline-" : "") +
        [start, end, ...markers].join("-") +
        ".svg",
      svg,
    );
}
if (action === "get_audio")
  result.wav = await save(
    start + "-" + end + ".wav",
    await audioWindow(file, start, end),
  );
if (action === "get_transcript")
  result.transcript = transcriptWindow(map.transcript, start, end);
if (action === "overview" || action === "get_frames") {
  const decoded =
    action === "overview"
      ? await sparseFrames(file, map)
      : await frames(file, start, end, fps, edge);
  result.frames = [];
  for (const { timestampMs, bytes } of decoded)
    result.frames.push({
      timestampMs,
      path: await save(timestampMs + "-" + (edge ?? 320) + ".jpg", bytes),
    });
}
console.log(JSON.stringify(result, null, 2));
