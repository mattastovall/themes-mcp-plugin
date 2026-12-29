// .themes file I/O (THEMES01, adcut-composition/v1) and native comparison.
// Read ../references/rig-review.md before building or matching a reference.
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
      ":-2,tile=" +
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

export function compareRig(reference, movie, folder, indices = []) {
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
  const fit =
    "setpts=PTS-STARTPTS,fps=" +
    b.rate +
    ",scale=640:360:force_original_aspect_ratio=decrease,pad=640:360:(ow-iw)/2:(oh-ih)/2,setsar=1";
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
  const report = {
    pair,
    sheet,
    peaks,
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
      ),
    ),
  );
}
