// .themes file I/O (THEMES01, adcut-composition/v1) and native comparison.
// Read ../references/rig-review.md before building or matching a reference.
import { inspectPathResolution, scanFidelity } from "./rig-fidelity.mjs";
import { inspectMotion } from "./rig-inspect.mjs";
import { inspectStrokes, strokeFindings } from "./rig-measure.mjs";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";
import {
  openSync,
  closeSync,
  fstatSync,
  lstatSync,
  unlinkSync,
  mkdirSync,
  writeFileSync,
  existsSync,
  realpathSync,
} from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const run = (binary, args) =>
  execFileSync(binary, args, {
    encoding: "utf8",
    maxBuffer: 128 * 1024 * 1024,
    timeout: 300000,
  }).trim();
function native(args) {
  const bin = process.env.THEMES_RENDER_BIN;
  if (bin) return run(bin, args[0] === "rig" ? args : [...args, "--software"]);
  const cli = fileURLToPath(new URL("./rig-render.mjs", import.meta.url));
  return run(process.versions.bun ? "node" : process.execPath, [cli, ...args]);
}
export function readRig(path) {
  const doc = JSON.parse(native(["rig", resolve(path)]));
  if (!doc.compositions?.[doc.rootCompositionId])
    throw Error(
      "Expected a project document. Check themes-render rig support.",
    );
  return doc;
}
export function saveRig(input, doc, result, output, changedLayers = []) {
  const operations = [
    ...changedLayers.map((layer) => ({
      type: "putLayer",
      compositionId: doc.rootCompositionId,
      layer,
    })),
    ...result.operations,
  ];
  const change = resolve(output + ".json");
  const patch = JSON.stringify({
    ...result,
    id: doc.id,
    revision: doc.revision,
    operations,
  });
  const fd = openSync(change, "wx", 0o600);
  try {
    writeFileSync(fd, patch);
    return JSON.parse(native(["rig", resolve(input), change, resolve(output)]));
  } catch (error) {
    // Failed validation should leave the output name available for a retry.
    // Keep a successful save's patch and never remove a replacement file.
    const own = fstatSync(fd),
      current = lstatSync(change, { throwIfNoEntry: false });
    if (
      !existsSync(output) &&
      current?.ino === own.ino &&
      current.dev === own.dev
    )
      unlinkSync(change);
    throw error;
  } finally {
    closeSync(fd);
  }
}
function probe(path) {
  const {
    streams: [v],
    format,
  } = JSON.parse(
    run("ffprobe", [
      "-v",
      "error",
      "-select_streams",
      "v:0",
      "-show_entries",
      "stream=width,height,duration,avg_frame_rate,nb_frames:format=duration",
      "-of",
      "json",
      path,
    ]),
  );
  const [n, d] = v.avg_frame_rate.split("/").map(Number);
  const duration = Number(v.duration ?? format.duration);
  if (!(duration > 0 && d > 0 && n > 0)) throw Error("Expected timed video");
  return {
    width: v.width,
    height: v.height,
    duration,
    fps: n / d,
    rate: v.avg_frame_rate,
    frames: Number(v.nb_frames) || Math.round((duration * n) / d),
  };
}
const ff = (args) => run("ffmpeg", ["-v", "error", "-nostdin", "-n", ...args]);
function contactSheet(pair, sheet, frames) {
  const cols = frames.length > 6 ? 2 : 1;
  ff([
    "-i",
    pair,
    "-vf",
    "select='" +
      frames.map((f) => "eq(n," + f + ")").join("+") +
      "',scale=" +
      (cols === 1 ? 1120 : 760) +
      ":560:force_original_aspect_ratio=decrease,tile=" +
      cols +
      "x" +
      Math.ceil(frames.length / cols) +
      ":padding=4",
    "-frames:v",
    "1",
    "-q:v",
    "2",
    sheet,
  ]);
}

// Rank the largest visual discrepancies to inspect, not to declare a match.
// The recorded cursor and handles can dominate an otherwise close comparison.
function reviewPeaks(pair, fps) {
  const stats = ff([
    "-i",
    pair,
    "-vf",
    "split[l][r];[l]crop=iw/2:ih:0:0,format=gbrp[x];[r]crop=iw/2:ih:iw/2:0,format=gbrp[y];[x][y]blend=all_mode=difference,format=yuv444p,signalstats,metadata=mode=print:key=lavfi.signalstats.YAVG:file=-",
    "-f",
    "null",
    "-",
  ]);
  const byError = Array.from(
    stats.matchAll(/lavfi\.signalstats\.YAVG=([0-9.e+-]+)/gi),
    ([, value], i) => ({ i, error: Number(value) }),
  ).sort((a, b) => b.error - a.error);
  if (!byError.length) throw Error("Unable to measure comparison frames.");
  const peaks = [];
  for (const { i } of byError) {
    if (
      peaks.every((p) => Math.abs(i - p) >= Math.max(3, Math.round(0.4 * fps)))
    )
      peaks.push(i);
    if (peaks.length === 2) break;
  }
  return peaks;
}

// Compare temporal changes within each half of the synchronized movie. A
// difference in spelling or paint can dominate the spatial error throughout
// a shot, while one missed hold may be almost invisible in the peak ranking.
function reviewTiming(pair, folder, fps) {
  function deltas(x) {
    const stats = ff([
      "-i",
      pair,
      "-vf",
      "crop=iw/2:ih:" +
        x +
        ":0,scale=320:-2,format=yuv444p,signalstats," +
        "metadata=mode=print:key=lavfi.signalstats.YDIF:file=-",
      "-f",
      "null",
      "-",
    ]);
    return Array.from(
      stats.matchAll(/lavfi\.signalstats\.YDIF=([0-9.e+-]+)/gi),
      ([, v]) => Number(v),
    );
  }
  const reference = deltas("0"),
    render = deltas("iw/2");
  if (!reference.length || reference.length !== render.length)
    throw Error("Incomplete motion comparison");
  // Threshold each side independently. Values below the floor are often
  // codec noise. Keep the raw measurements for subtle movement and grain.
  function threshold(values) {
    const sorted = values.slice().sort((a, b) => a - b);
    return Math.max(0.12, sorted[Math.floor(sorted.length * 0.9)] * 0.08);
  }
  const a = threshold(reference),
    b = threshold(render);
  const misses = [],
    extra = [];
  const rows = ["frame,seconds,reference_luma_change,render_luma_change"];
  for (let i = 0; i < reference.length; i++) {
    rows.push([i, (i / fps).toFixed(6), reference[i], render[i]].join(","));
    if (reference[i] > a && render[i] <= b) misses.push(i);
    if (render[i] > b && reference[i] <= a) extra.push(i);
  }
  const csv = join(folder, "motion.csv");
  writeFileSync(csv, rows.join("\n") + "\n", { flag: "wx", mode: 0o600 });
  const strongest = (indices, values) =>
    indices.reduce(
      (best, i) => (best == null || values[i] > values[best] ? i : best),
      null,
    );
  const peaks = [strongest(misses, reference), strongest(extra, render)].filter(
    (v) => v !== null,
  );
  const frames = [...new Set(peaks.flatMap((i) => [i - 1, i, i + 1]))]
    .filter((i) => i >= 0 && i < reference.length)
    .sort((a, b) => a - b);
  const sheet = frames.length ? join(folder, "timing.jpg") : null;
  if (sheet) contactSheet(pair, sheet, frames);
  return {
    csv,
    sheet,
    frames,
    referenceThreshold: a,
    renderThreshold: b,
    referenceOnly: misses.length,
    renderOnly: extra.length,
  };
}

// Compare the decoded originals before resizing or retiming the review pair.
export function compareDelivery(reference, movie) {
  function decode(path) {
    const streams = JSON.parse(
      run("ffprobe", [
        "-v",
        "error",
        "-show_entries",
        "stream=codec_type,width,height,start_time,duration,sample_rate,channels,channel_layout",
        "-of",
        "json",
        path,
      ]),
    ).streams;
    const video = streams.find((s) => s.codec_type === "video");
    const audio = streams.filter((s) => s.codec_type === "audio");
    const input = ["-v", "error", "-xerror", "-nostdin", "-i", path];
    const frames = run("ffmpeg", [
      ...input,
      "-map",
      "0:v:0",
      "-fps_mode",
      "passthrough",
      "-enc_time_base",
      "1:1000000",
      "-pix_fmt",
      "rgb24",
      "-f",
      "framehash",
      "-",
    ])
      .split("\n")
      .filter((line) => line && !line.startsWith("#"));
    if (!frames.length) throw Error("No decoded video frames");
    const sound = audio.map((stream, i) => [
      stream,
      run("ffmpeg", [
        ...input,
        "-map",
        "0:a:" + i,
        "-c:a",
        "pcm_s32le",
        "-f",
        "hash",
        "-",
      ]),
    ]);
    return { video, frames, sound };
  }
  const a = decode(reference),
    b = decode(movie);
  let differentFrames = 0,
    firstDifference = null,
    lastDifference = null;
  for (let i = 0; i < Math.max(a.frames.length, b.frames.length); i++) {
    if (a.frames[i] === b.frames[i]) continue;
    differentFrames++;
    firstDifference ??= i;
    lastDifference = i;
  }
  const sameVideoFormat = JSON.stringify(a.video) === JSON.stringify(b.video);
  const sameAudio = JSON.stringify(a.sound) === JSON.stringify(b.sound);
  return {
    decodedMatch: sameVideoFormat && sameAudio && !differentFrames,
    sameVideoFormat,
    sameAudio,
    differentFrames,
    firstDifference,
    lastDifference,
    referenceFrames: a.frames.length,
    renderFrames: b.frames.length,
  };
}

// Explicit ranges only. Preparing evidence must never invoke a paid service.
export function prepareReviewPair(reference, movie, folder, ranges) {
  const a = probe(resolve(reference)),
    b = probe(resolve(movie));
  if (
    a.width !== b.width ||
    a.height !== b.height ||
    Math.abs(a.fps - b.fps) > 1e-6 ||
    a.frames !== b.frames
  )
    throw Error("Match dimensions, frame count and frame rate first.");
  let total = 0,
    end = 0;
  if (!Array.isArray(ranges) || !ranges.length || ranges.length > 24)
    throw Error("Provide explicit review ranges");
  const intervals = ranges.map((range) => {
    if (
      !Array.isArray(range) ||
      range.length !== 2 ||
      !range.every(Number.isSafeInteger) ||
      range[0] < end ||
      range[1] <= range[0] ||
      range[1] > a.frames
    )
      throw Error("Use ordered, non-overlapping [first, end) frame ranges");
    const start = total;
    end = range[1];
    total += end - range[0];
    return { source: range, startSeconds: start / 8, endSeconds: total / 8 };
  });
  if (total > 480) throw Error("Limit each evidence clip to 480 frames");
  const select = ranges
    .map(([lo, hi]) => "between(n," + lo + "," + (hi - 1) + ")")
    .join("+");
  const scale = Math.min(1, 1536 / (a.width * 2), 832 / a.height);
  const width = 4 * Math.max(1, Math.round((a.width * scale) / 2)),
    height = 2 * Math.max(1, Math.round((a.height * scale) / 2));
  mkdirSync(folder, { mode: 0o700 });
  const file = resolve(folder, "paired.mp4");
  // Select on each source's decoded frame index before stacking. A timestamp
  // offset must never pull extra frames into an authorized excerpt.
  const trim = "select='" + select + "',settb=1/8,setpts=N";
  ff([
    "-i",
    resolve(reference),
    "-i",
    resolve(movie),
    "-filter_complex",
    "[0:v:0]" +
      trim +
      "[a];[1:v:0]" +
      trim +
      "[b];[a][b]hstack=shortest=1,scale=" +
      width +
      ":" +
      height +
      ":flags=lanczos[v]",
    "-map",
    "[v]",
    "-map_metadata",
    "-1",
    "-map_chapters",
    "-1",
    "-an",
    "-r",
    "8",
    "-c:v",
    "libx264",
    "-crf",
    "13",
    "-pix_fmt",
    "yuv420p",
    file,
  ]);
  const actual = probe(file);
  if (actual.frames !== total || actual.fps !== 8)
    throw Error("Incomplete evidence clip");
  const manifest = {
    file,
    sha256: createHash("sha256").update(readFileSync(file)).digest("hex"),
    sourceRate: a.rate,
    fps: 8,
    frames: total,
    intervals,
    layout: ["reference", "candidate"],
  };
  writeFileSync(
    join(folder, "coverage.json"),
    JSON.stringify(manifest, null, 2),
    { flag: "wx", mode: 0o600 },
  );
  return manifest;
}

export function compareRig(
  reference,
  movie,
  folder,
  indices = [],
  options = {},
) {
  const a = probe(reference),
    b = probe(movie);
  if (a.duration + 0.5 / b.fps < b.duration)
    throw Error("Reference is shorter than the render. Use matching excerpts.");
  const frames = indices.length
    ? indices
    : Array.from({ length: Math.min(12, b.frames) }, (_, i) =>
        Math.round(
          (i * (b.frames - 1)) / Math.max(1, Math.min(12, b.frames) - 1),
        ),
      );
  if (
    frames.length > 24 ||
    frames.some(
      (f, i) =>
        !Number.isSafeInteger(f) ||
        f < 0 ||
        f >= b.frames ||
        (i && f <= frames[i - 1]),
    )
  )
    throw Error("Choose up to 24 increasing, zero-based render frames.");
  mkdirSync(folder, { mode: 0o700 });
  const pair = join(folder, "comparison.mp4"),
    sheet = join(folder, "frames.jpg");
  // The delivery canvas determines both panes. A fixed 16:9 fit shrinks
  // square type and leaves a large empty strip between its two exposures.
  const longEdge = Math.max(b.width, b.height);
  const side = (n) => Math.max(2, 2 * Math.round((320 * n) / longEdge));
  const size = side(b.width) + ":" + side(b.height);
  const fit =
    "setpts=PTS-STARTPTS,fps=" +
    b.rate +
    ",scale=" +
    size +
    ":force_original_aspect_ratio=decrease:force_divisible_by=2,pad=" +
    size +
    ":(ow-iw)/2:(oh-ih)/2,setsar=1";
  ff([
    "-i",
    reference,
    "-i",
    movie,
    "-filter_complex",
    "[0:v]" +
      fit +
      ",tpad=stop_mode=clone:stop=1[a];[1:v]" +
      fit +
      "[b];[a][b]hstack=shortest=1[v]",
    "-map",
    "[v]",
    "-an",
    "-c:v",
    "libx264",
    "-crf",
    "15",
    "-pix_fmt",
    "yuv420p",
    pair,
  ]);
  contactSheet(pair, sheet, frames);
  const peaks = reviewPeaks(pair, b.fps);
  const closeups = join(folder, "detail.jpg");
  const neighbors = [...new Set(peaks.flatMap((i) => [i - 1, i, i + 1]))]
    .filter((i) => i >= 0 && i < b.frames)
    .sort((a, b) => a - b);
  if (neighbors.length) contactSheet(pair, closeups, neighbors);
  const { rows, ...motion } = inspectMotion(pair, { ...options, panes: 2 });
  const trace = join(folder, "properties.json");
  writeFileSync(trace, JSON.stringify({ ...motion, rows }), {
    flag: "wx",
    mode: 0o600,
  });
  const evidence = motion.inspect.filter((i) => i >= 0 && i < b.frames);
  const motionSheet = evidence.length ? join(folder, "properties.jpg") : null;
  if (motionSheet) contactSheet(pair, motionSheet, evidence);
  // Use a contiguous native-rate follow-up at the strongest event. The
  // whole-clip trace is still available when a second pass needs a new window.
  const cue = motion.properties[0];
  const anchor =
    cue?.comparison?.worst?.index ?? cue?.reference.fastest?.index ?? 0;
  const first = Math.max(
    motion.coverage.startFrame,
    Math.min(motion.coverage.lastFrame - 119, anchor - 60),
  );
  const axis = options.axis ?? motion.scanAxis;
  const strokes = inspectStrokes(pair, {
    panes: 2,
    axis,
    startFrame: first,
    frames: Math.min(120, motion.coverage.lastFrame - first + 1),
    dark: options.dark,
    box: options.box,
  });
  const rotating = motion.properties.some(
    (p) =>
      ["axis", "squareAxis"].includes(p.key) &&
      p.reference.status === "varying",
  );
  const scan = join(folder, "strokes.png"),
    tracks = join(folder, "strokes.json");
  writeFileSync(scan, strokes.png, { flag: "wx", mode: 0o600 });
  writeFileSync(tracks, JSON.stringify(strokes.details), {
    flag: "wx",
    mode: 0o600,
  });
  const report = {
    fidelity: compareDelivery(reference, movie),
    native: scanFidelity(reference, movie, folder, a, b, options.ranges),
    pathRisks: options.project
      ? inspectPathResolution(readRig(options.project))
      : null,
    motion: { ...motion, trace, sheet: motionSheet },
    strokes: {
      scan,
      tracks,
      frames: strokes.details.count,
      startFrame: first,
      axis,
      inverted: strokes.details.inverted,
      bands: strokes.summary,
      detailTiming: strokes.detailTiming,
      findings: rotating
        ? [
            "Rotation changes projected widths. Verify the axis and local silhouette before interpreting a stretch.",
          ]
        : strokeFindings(strokes),
      note: "Time runs down each strip. Check width between paired edges separately from softness and position. Verify candidate minima on adjacent frames. Missing evidence is inconclusive.",
    },
    pair,
    sheet,
    peaks,
    timing: reviewTiming(pair, folder, b.fps),
    neighbors,
    closeups,
    reference: a,
    render: b,
    frames,
    seconds: frames.map((i) => Number((i / b.fps).toFixed(4))),
  };
  writeFileSync(join(folder, "review.json"), JSON.stringify(report, null, 2), {
    flag: "wx",
    mode: 0o600,
  });
  return report;
}
if (
  process.argv[1] &&
  existsSync(process.argv[1]) &&
  realpathSync(process.argv[1]) === realpathSync(fileURLToPath(import.meta.url))
) {
  const [reference, project, folder, frames, ...extra] = process.argv.slice(2);
  if (
    !folder ||
    extra.length ||
    !project?.endsWith(".themes") ||
    existsSync(folder)
  )
    throw Error(
      "node rig-review.mjs REFERENCE.mp4 COPY.themes NEW_FOLDER [0,1,2,48,49,50]",
    );
  const movie = resolve(folder + ".mp4");
  if (!existsSync(project))
    throw Error("Save the editable .themes project first.");
  native([resolve(project), movie]);
  console.log(
    JSON.stringify(
      compareRig(
        resolve(reference),
        movie,
        resolve(folder),
        frames?.split(",").map(Number),
        { project },
      ),
    ),
  );
}
