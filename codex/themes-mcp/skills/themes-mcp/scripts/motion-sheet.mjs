import { createHash } from "node:crypto";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { readFile, stat } from "node:fs/promises";
import { basename, relative, sep, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { soundtrack } from "./motion-audio.mjs";
import {
  attachTrack,
  describeMotion,
  brief,
  motionUnits,
  motionLimits,
} from "./motion-events.mjs";

const run = promisify(execFile);
const here = (name) => new URL(name, import.meta.url);
const digest = (value) => createHash("sha256").update(value).digest("hex");
const read = (name) => readFile(here(name), "utf8");

export async function motionSheet({ file, dir, map, args, save, load }) {
  if (map.durationMs > 180000)
    throw Error("Use a clip of at most 180 seconds for a motion sheet");
  const options = args.filter((a) => a !== "--embed");
  if (options.length > 1)
    throw Error("Expected optional track JSON and --embed");
  const input = options.length
    ? JSON.parse(await readFile(resolve(options[0]), "utf8"))
    : null;
  if (
    input &&
    (input.sourceSha256 !== map.sourceSha256 || (!input.boxes && !input.cutsMs))
  )
    throw Error("Supply source-matched boxes and/or cut times");
  const cuts = input?.cutsMs ?? map.cutsMs;
  if (
    !Array.isArray(cuts) ||
    !cuts.every(
      (t, i) =>
        Number.isFinite(t) &&
        t > 0 &&
        t < map.videoEndMs &&
        (!i || t > cuts[i - 1]),
    )
  )
    throw Error("Expected ordered cut times inside video");
  const speech = map.transcript.cues.map(({ startMs, endMs }) => ({
    startMs,
    endMs,
  }));
  const version = digest(
    (await read("motion-sheet.py")) +
      (await read("motion-events.mjs")) +
      (await read("motion-audio.mjs")) +
      (await read("motion-sheet.mjs")) +
      (await read("video-rhythm.mjs")) +
      (await read("video-waveform.mjs")),
  );
  const identity = digest(
    JSON.stringify([
      version,
      map.sourceSha256,
      cuts,
      input,
      speech,
      map.transcript.source,
    ]),
  );
  const key = "motion-" + identity.slice(0, 16);
  let sheet = await load(key + ".json").catch((e) => {
    if (e.code !== "ENOENT") throw e;
    return null;
  });
  const cached = !!sheet;
  if (
    sheet &&
    (sheet.identity !== identity || sheet.sourceSha256 !== map.sourceSha256)
  )
    throw Error("Motion sheet cache mismatch");
  if (!sheet) {
    const script = fileURLToPath(here("motion-sheet.py"));
    const python = process.env.THEMES_MOTION_PYTHON;
    const proc = run(
      python || "uv",
      python
        ? ["-B", script, file]
        : ["run", "--no-project", "--script", script, file],
      { encoding: "utf8", maxBuffer: 40 * 1024 * 1024, timeout: 600000 },
    );
    proc.child.stdin.on("error", () => {}); // execFile reports interpreter launch and decoder failures.
    proc.child.stdin.end(JSON.stringify(cuts));
    const { stdout } = await proc;
    const decoded = JSON.parse(stdout);
    const { frames } = decoded;
    if (cuts.length !== frames.filter((r) => r.gap === "scene").length)
      throw Error("Cuts must resolve to distinct incoming video frames");
    if (frames[0].ms < 0 || frames.at(-1).ms > map.durationMs + 0.51)
      throw Error("Presentation clock outside source");
    if (input?.boxes) attachTrack(frames, input.boxes);
    const events = describeMotion(frames);
    const audio = await soundtrack(file, map, frames);
    sheet = {
      schema: "motion-sheet/v1",
      identity,
      version,
      sourceSha256: map.sourceSha256,
      durationMs: map.durationMs,
      fps: map.fps,
      width: map.width,
      height: map.height,
      cutSource: input?.cutsMs ? "supplied" : "scene candidates",
      speech,
      speechSource: map.transcript.source,
      units: motionUnits,
      limits: motionLimits,
      ...decoded,
      events,
      audio,
    };
    await save(key + ".json", JSON.stringify(sheet));
  }
  const summary = brief(sheet);
  const agent = await save(key + "-brief.json", JSON.stringify(summary));
  const embedded = args.includes("--embed");
  if (embedded && (await stat(file)).size > 100 * 1024 * 1024)
    throw Error("Use linked mode above 100 MiB");
  const movie = embedded
    ? "data:video/" +
      (file.toLowerCase().endsWith(".webm") ? "webm" : "mp4") +
      ";base64," +
      (await readFile(file)).toString("base64")
    : relative(dir, file).split(sep).map(encodeURIComponent).join("/");
  const fonts = await Promise.all(
    [400, 500, 600].map(async (weight) => {
      const url = here(
        "../../../../../adobe/src/js/assets/fonts/inter-latin-" +
          weight +
          ".woff2",
      );
      const bytes = await readFile(url).catch(() => null);
      return bytes
        ? "@font-face{font-family:Inter;font-weight:" +
            weight +
            ";src:url(data:font/woff2;base64," +
            bytes.toString("base64") +
            ")}"
        : "";
    }),
  );
  const template = (await read("motion-sheet.html")).replace(
    "/*LOCAL_FONTS*/",
    fonts.join(""),
  );
  const html = template.replace("__MOTION_PAYLOAD__", () =>
    JSON.stringify({
      sheet,
      movie,
      name: basename(file),
      peaks: summary.peaks,
    }).replaceAll("<", "\\u003c"),
  );
  const board = await save(
    key + "-" + digest(html).slice(0, 10) + ".html",
    html,
  );
  return {
    board,
    agent,
    data: resolve(dir, key + ".json"),
    cached,
    frameCount: sheet.frames.length,
    measuredPairs: sheet.frames.filter((r) => r.speed != null).length,
    fitPairs: sheet.frames.filter((r) => r.x != null).length,
    moves: sheet.events.moves.length,
    joins: sheet.events.joins.length,
    holds: sheet.events.holds.length,
    read: "Use the compact brief for structure, then the frame data and matching movie at important events.",
  };
}
