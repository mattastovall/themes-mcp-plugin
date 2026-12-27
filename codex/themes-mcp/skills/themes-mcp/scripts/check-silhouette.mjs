// node check-silhouette.mjs MATTE FIRST COUNT [JSON_OPTIONS]
import { spawn } from "node:child_process";
import { once } from "node:events";
import { resolve } from "node:path";
import { probeVideo } from "./video-evidence.mjs";
import { checkSilhouette, measureSilhouette, validPerformance } from "./silhouette.mjs";

async function main([movie, start, length, options = "{}", ...extra]) {
  if (movie === "--cues") {
    const from = Number(length), to = Number(options), fps = Number(extra[0]);
    if (!start || !Number.isInteger(from) || !Number.isInteger(to) || from < 0 || to > 1e10 ||
        to <= from || to - from > 12000 || extra.length !== 1 || !(fps >= 0.01 && fps <= 1000))
      throw Error("Expected --cues MIX START_MS END_MS FPS, up to 12 seconds on the delivery clock");
    const { waveformTiming } = await import("./video-waveform.mjs");
    const { metrics } = await waveformTiming(resolve(start), { cutsMs: [] }, from, to);
    if (metrics.decodedMs < to - from - 1) throw Error("Incomplete audio window");
    const cues = metrics.onsetsMs.map(cueMs => ({ cueMs, frame: Math.round(cueMs * fps / 1000) }));
    console.log(JSON.stringify({ fps, from, to, cues }, null, 2));
    if (!cues.length) process.exitCode = 1;
    return;
  }
  const first = Number(start), count = Number(length);
  if (!movie || extra.length || !Number.isInteger(first) || first < 0 || first > 1e8 ||
      !Number.isInteger(count) || count < 3 || count > 300)
    throw Error("Expected local MATTE FIRST COUNT [JSON_OPTIONS], 3–300 frames");
  const { threshold = 128, offset = 0, label = "lead", exitEdge, minGrowth,
    tolerance, minChange, transformEnd, wingbeats, timing, ...unknown } = JSON.parse(options);
  if (!validPerformance({ transformEnd, wingbeats, timing, firstFrame: first + offset, exitEdge }, count))
    throw Error("Use an absolute transformEnd in this window, wingbeats 1–20 and timing with an exitEdge, event and cueMs.");
  if (Object.keys(unknown).length || typeof label !== "string" || !label.trim() || label.length > 80 ||
      !Number.isInteger(threshold) || threshold < 1 || threshold > 255 ||
      !Number.isInteger(offset) || offset < 0 || first + offset > 1e8 ||
      (exitEdge !== undefined && !["left", "right", "top", "bottom"].includes(exitEdge)) ||
      (minGrowth !== undefined && (!exitEdge || !Number.isFinite(minGrowth) || minGrowth < 1 || minGrowth > 1000)) ||
      [minChange, tolerance].some(x => x !== undefined && (!Number.isFinite(x) || x < 0 || x > 1)))
    throw Error("Invalid silhouette options. Use label, offset, threshold, exitEdge, minGrowth, tolerance or minChange.");

  const file = resolve(movie);
  const { width, height, fps } = await probeVideo(file);
  const decoder = spawn("ffmpeg", [
    "-nostdin", "-nostats", "-hide_banner", "-xerror", "-protocol_whitelist", "file",
    "-format_whitelist", "mov,matroska,webm", "-noautorotate", "-threads", "2", "-i", file,
    "-map", "0:V:0", "-an", "-vf", `trim=start_frame=${first}:end_frame=${first + count},format=gray,showinfo`,
    "-fps_mode", "passthrough", "-f", "rawvideo", "pipe:1",
  ], { timeout: 60000, stdio: ["ignore", "pipe", "pipe"] });
  let log = "";
  decoder.stderr.setEncoding("utf8").on("data", chunk => { log = (log + chunk).slice(-512000); });
  const done = once(decoder, "close");
  const buffer = new Uint8Array(width * height), frames = [];
  let used = 0;
  try {
    for await (const chunk of decoder.stdout) {
      for (let i = 0; i < chunk.length;) {
        const n = Math.min(buffer.length - used, chunk.length - i);
        buffer.set(chunk.subarray(i, i + n), used);
        used += n;
        i += n;
        if (used === buffer.length) {
          frames.push(measureSilhouette(buffer, width, height, threshold));
          used = 0;
        }
      }
    }
  } catch (error) {
    decoder.kill();
    await done;
    throw error;
  }
  const [code] = await done;
  if (code !== 0) throw Error("Could not decode the entire matte. " + log.slice(-400));
  const pts = Array.from(log.matchAll(/\bpts_time:\s*([\d.e+-]+)/g), m => Number(m[1]));
  if (used || frames.length !== count || pts.length !== count)
    throw Error("Incomplete matte window. Include only decoded frames within the movie.");
  if (pts.some((t, i) => i && Math.abs((t - pts[i - 1]) * fps - 1) > 0.1))
    throw Error("Uneven frame timing. Render a constant-rate matte at the project frame rate.");
  const check = { kind: "silhouette", width, height, label, firstFrame: first + offset,
    exitEdge, minGrowth, tolerance, minChange, transformEnd, wingbeats, timing, frames };
  const result = checkSilhouette(check, fps);
  console.log(JSON.stringify({ result, input: { fps, checks: [check] } }, null, 2));
  if (!result.pass) process.exitCode = 1;
}

main(process.argv.slice(2)).catch(error => {
  console.error(error.message);
  process.exitCode = 2;
});
