// Explicit local command for trusted SDK projects. No network access or uploads.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readFileSync, writeFileSync, mkdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import {
  listeningSamples,
  checkBundle,
  audit,
} from "./reference-isolation.mjs";
import { createRequire } from "node:module";

const hash = (file) =>
  createHash("sha256").update(readFileSync(file)).digest("hex");
const json = (f) => JSON.parse(readFileSync(f, "utf8"));
const save = (path, data) =>
  writeFileSync(path, JSON.stringify(data, null, 2), { flag: "wx" });
const run = (name, args) =>
  execFileSync(name, args, {
    maxBuffer: 64 * 1024 * 1024,
    timeout: 180000,
    stdio: ["ignore", "pipe", "pipe"],
  });
export function inspect(file, crop) {
  file = resolve(file);
  if (!statSync(file).isFile() || statSync(file).size > 512 * 1024 * 1024)
    throw Error("Expected a local movie under 512 MiB");
  const args = [
    "-protocol_whitelist",
    "file",
    "-format_whitelist",
    "mov,matroska,webm",
  ];
  const probe = JSON.parse(
    run("ffprobe", [
      "-v",
      "error",
      ...args,
      "-show_streams",
      "-show_format",
      "-of",
      "json",
      file,
    ]),
  );
  const video = probe.streams.find(
    (s) => s.codec_type === "video" && !s.disposition.attached_pic,
  );
  const duration = Number(video?.duration ?? probe.format.duration);
  if (
    !video ||
    !probe.streams.some((s) => s.codec_type === "audio") ||
    !(duration > 0 && duration <= 600)
  )
    throw Error("Require picture and sound, up to 600 seconds");
  if (crop && !/^\d+:\d+:\d+:\d+$/.test(crop))
    throw Error("Crop must be width:height:x:y");
  const videoFilter = crop ? "crop=" + crop + "," : "";
  const ff = (...out) =>
    run("ffmpeg", [
      "-nostdin",
      "-v",
      "error",
      ...args,
      "-i",
      file,
      "-t",
      String(duration),
      ...out,
    ]);
  const pcm = ff("-vn", "-ar", "12000", "-ac", "2", "-f", "f32le", "-");
  const data = new Float32Array(pcm.buffer, pcm.byteOffset, pcm.byteLength / 4);
  if (!data.some((x) => Math.abs(x) > 0.0001))
    throw Error("Silent track. Supply audible media.");
  const pictures = ff(
    "-an",
    "-vf",
    videoFilter + "fps=12,scale=32:18,format=gray",
    "-f",
    "rawvideo",
    "-",
  );
  if (!pictures.length) throw Error("No decoded frames");
  const meter = run("ffmpeg", [
    "-nostdin",
    "-v",
    "error",
    ...args,
    "-i",
    file,
    "-vn",
    "-af",
    "ebur128=metadata=1:peak=true,ametadata=print:file=-",
    "-f",
    "null",
    "-",
  ]).toString();
  const last = (k) =>
    Number(
      meter
        .split("lavfi.r128." + k + "=")
        .at(-1)
        .split("\n")[0],
    );
  const lufs = last("I"),
    peak = 20 * Math.log10(last("true_peak"));
  if (!Number.isFinite(peak) || !Number.isFinite(lufs) || lufs <= -70)
    throw Error("No measurable program loudness");
  return {
    file,
    duration,
    reference: hash(file),
    lufs,
    peak,
    pcm: data,
    pictures,
    ff,
    videoFilter,
  };
}
export function evidence(media, dir) {
  mkdirSync(dir);
  const { ff, videoFilter, duration, reference, lufs, peak } = media;
  ff(
    "-vn",
    "-ac",
    "2",
    "-ar",
    "16000",
    "-f",
    "segment",
    "-segment_time",
    "5",
    join(dir, "listen-%03d.wav"),
  );
  ff(
    "-an",
    "-vf",
    videoFilter + "fps=4,scale=240:-2,tile=4x5:padding=2",
    "-fps_mode",
    "passthrough",
    join(dir, "sheet-%03d.jpg"),
  );
  save(join(dir, "input.json"), {
    reference,
    duration,
    lufs,
    peak,
    videoFilter,
    instructions:
      "Read sheets in order (4 fps, 5s/page) and listen to every WAV (5s each, final may be shorter). Describe each interval by ear. Stop if omitted.",
  });
}
// Use the same timestamps for both decodes. Keep different aspect ratios visible.
function pairSheets(ref, result, dir) {
  const input = (movie) => [
    "-protocol_whitelist",
    "file",
    "-format_whitelist",
    "mov,matroska,webm",
    "-i",
    movie.file,
  ];
  const branch =
    "fps=4,scale=240:160:force_original_aspect_ratio=decrease,pad=240:160:(ow-iw)/2:(oh-ih)/2,setsar=1";
  run("ffmpeg", [
    "-nostdin",
    "-v",
    "error",
    ...input(ref),
    ...input(result),
    "-an",
    "-filter_complex",
    "[0:v:0]" +
      ref.videoFilter +
      branch +
      "[a];[1:v:0]" +
      branch +
      "[b];[a][b]hstack=shortest=1,tile=2x5:padding=3",
    "-fps_mode",
    "passthrough",
    join(dir, "pair-%03d.jpg"),
  ]);
}
const db = (x) => 10 * Math.log10(Math.max(1e-10, x));
function sample(media, shot) {
  const { start, end, cue } = shot,
    { pcm, pictures } = media;
  let energy = 0,
    n = 0,
    offsetMs = null,
    last = -100,
    best = 5;
  for (
    let i = Math.round(start * 24000);
    i < Math.min(pcm.length, end * 24000);
    i += 240
  ) {
    let power = 0;
    const stop = Math.min(i + 240, pcm.length, Math.round(end * 24000));
    for (let j = i; j < stop; j++) power += pcm[j] ** 2;
    n += stop - i;
    energy += power;
    const level = db(power / (stop - i)),
      delta = i / 24 - cue * 1000;
    if (
      i > Math.round(start * 24000) &&
      Math.abs(delta) <= 250 &&
      level > -55 &&
      level - last > best
    ) {
      offsetMs = Math.round(delta);
      best = level - last;
    }
    last = level;
  }
  const size = 32 * 18;
  const frames = pictures.subarray(
    Math.floor(start * 12) * size,
    Math.ceil(end * 12) * size,
  );
  let motion = 0;
  for (let k = size; k < frames.length; k++)
    motion += Math.abs(frames[k] - frames[k - size]);
  return {
    frames,
    offsetMs,
    level: db(energy / Math.max(1, n)),
    motion: motion / Math.max(1, frames.length - size) / 255,
  };
}
// Diagnostic only. Offbeats and silence can be deliberate editorial choices.
export function rhythm(movie, shots) {
  return shots.map(({ start, end }) => {
    const { motion, level } = sample(movie, { start, end });
    const { offsetMs } = sample(movie, {
      start: Math.max(0, start - 0.26),
      end: Math.min(movie.duration, start + 0.26),
      cue: start,
    });
    return {
      start,
      duration: +(end - start).toFixed(3),
      motion: +motion.toFixed(4),
      levelDb: +level.toFixed(1),
      attackOffsetMs: offsetMs,
    };
  });
}
// Plan annotations describe intent. Only decoded changes and attacks are observations.
export function pacing(movie, shots, fps) {
  const frame = (t) => Math.ceil(t * fps - 1e-6);
  const lengths = shots.map((s) => frame(s.end) - frame(s.start));
  let run = 1;
  return shots.map(({ start, end, timing = {}, uses }, i) => {
    const { entry, read, accent, hold } = timing;
    const exit = shots[i - 1]?.timing?.exit;
    const checks = [];
    const frames = lengths[i];
    run = i && Math.abs(frames - lengths[i - 1]) <= 1 ? run + 1 : 1;
    if (run === 4) checks.push("repeated-lengths");
    if (i >= 2 && lengths.slice(i - 2, i + 1).every((n) => n < fps * 0.25))
      checks.push("dense-cuts");
    const focusTravel =
      entry && exit
        ? +Math.hypot(entry[0] - exit[0], entry[1] - exit[1]).toFixed(3)
        : null;
    if (focusTravel > 0.5) checks.push("focus-jump");
    const readMargin = read
      ? frame(read.until) - frame(read.settled) - frame(read.needed)
      : null;
    if (readMargin !== null && readMargin < 0) checks.push("short-read");
    if (!read && uses === "type") checks.push("unknown-read");
    let attackErrorMs = null;
    if (accent) {
      const cue = accent.audio;
      attackErrorMs = sample(movie, {
        start: Math.max(0, cue - 0.26),
        end: Math.min(movie.duration, cue + 0.26),
        cue,
      }).offsetMs;
      if (attackErrorMs === null) checks.push("unconfirmed-attack");
      else if (Math.abs(attackErrorMs) > 2000 / fps) checks.push("check-sync");
    }
    // Exclude inter-shot cuts. Each comparison needs two samples inside the shot.
    const first = Math.ceil(start * 12 - 1e-6),
      stop = Math.min(Math.ceil(end * 12 - 1e-6), movie.pictures.length / 576);
    const activity = [];
    for (let j = first + 1; j < stop; j++) {
      let sum = 0;
      for (let k = j * 576; k < (j + 1) * 576; k++)
        sum += Math.abs(movie.pictures[k] - movie.pictures[k - 576]);
      activity.push(sum / (576 * 255));
    }
    const peak = activity.length ? Math.max(...activity) : null;
    if (!hold && frames >= fps * 1.5 && peak !== null && peak < 0.004)
      checks.push("quiet-picture");
    return {
      shot: i + 1,
      frames,
      hold: !!hold,
      focusTravel,
      readMargin,
      plannedLeadFrames: accent
        ? frame(accent.visual) - frame(accent.audio)
        : null,
      attackErrorMs,
      peakChangeFrame: peak
        ? Math.round(((first + 1 + activity.indexOf(peak)) * fps) / 12)
        : null,
      checks,
    };
  });
}
export function measure(a, b, shots) {
  return shots.map((s) => {
    const x = sample(a, s),
      y = sample(b, s);
    let error = 0;
    for (let i = 0; i < x.frames.length; i++)
      error += i < y.frames.length ? Math.abs(x.frames[i] - y.frames[i]) : 255;
    return {
      start: s.start,
      end: s.end,
      referenceDb: x.level,
      outputDb: y.level,
      referenceMotion: x.motion,
      outputMotion: y.motion,
      offsetMs: y.offsetMs,
      pictureError: error / Math.max(1, x.frames.length) / 255,
    };
  });
}
async function render(source, dir, gain, shots) {
  const require = createRequire(import.meta.url);
  const { chromium } = require(
    require.resolve("playwright-core", {
      paths: [process.cwd(), resolve("packages/three")],
    }),
  );
  const browser = await chromium.launch({
    channel: "chrome",
    chromiumSandbox: true,
  });
  try {
    const page = await browser.newPage({
      offline: true,
      serviceWorkers: "block",
    });
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => {
      if (m.type() === "error") errors.push(m.text().slice(0, 400));
    });
    const url = "https://offline.invalid/film";
    const html = readFileSync(source, "utf8");
    await page.route("**/*", (route) =>
      route.request().url() === url
        ? route.fulfill({
            body: html,
            contentType: "text/html",
            headers: {
              "Content-Security-Policy":
                "default-src 'none'; img-src data: blob:; media-src blob: data:; font-src data:; script-src 'unsafe-inline'; style-src 'unsafe-inline'; worker-src blob:; connect-src data: blob:",
            },
          })
        : route.abort(),
    );
    await page.addInitScript(() => {
      // Count distinct decoded assets actually submitted to the canvas during export.
      const used = new Set();
      const byFrame = new Map();
      const draw = CanvasRenderingContext2D.prototype.drawImage;
      CanvasRenderingContext2D.prototype.drawImage = function (image, ...args) {
        const result = draw.call(this, image, ...args);
        if (
          image instanceof HTMLImageElement &&
          image.src.startsWith("data:image/jpeg;base64,")
        ) {
          used.add(image);
          const frame = window.player?.frame;
          if (window.trackCast && Number.isInteger(frame)) {
            if (!byFrame.has(frame)) byFrame.set(frame, new Set());
            byFrame.get(frame).add(image);
          }
        }
        return result;
      };
      window.usedImages = used;
      window.castFrames = byFrame;
      // Count actual WebGL submissions per draw, including offscreen renderers.
      window.geometryDraws = 0;
      for (const type of [
        window.WebGLRenderingContext,
        window.WebGL2RenderingContext,
      ]) {
        if (!type) continue;
        for (const name of [
          "drawArrays",
          "drawElements",
          "drawArraysInstanced",
          "drawElementsInstanced",
        ]) {
          const fn = type.prototype[name];
          if (fn)
            type.prototype[name] = function (...args) {
              window.geometryDraws++;
              return fn.apply(this, args);
            };
        }
      }
    });
    await page.goto(url);
    await page
      .waitForFunction(
        () => window.player?.canvas && window.ThemesExample?.settings,
        null,
        { timeout: 60000 },
      )
      .catch(() => {
        throw Error(
          errors.join("; ") ||
            "Expose window.player and ThemesExample.settings. Use offline scripts.",
        );
      });
    const missing = await page.evaluate((shots) => {
      const { fps } = window.ThemesExample.settings;
      return shots
        .filter((s) => s.uses === "geometry")
        .filter((s) => {
          const before = window.geometryDraws;
          window.player.seek(Math.floor(((s.start + s.end) * fps) / 2));
          return before === window.geometryDraws;
        })
        .map((s) => s.start);
    }, shots);
    if (missing.length)
      throw Error(
        "Missing WebGL draw at geometry shots starting " +
          missing.join(", ") +
          ". Declare pre-rendered plates as footage.",
      );
    const dl = page.waitForEvent("download", { timeout: 180000 });
    dl.catch(() => {});
    const exporting = page.evaluate(
      async ({ gain, trackCast }) => {
        const { settings } = window.ThemesExample;
        if (!Number.isInteger(settings.frames) || !settings.fps)
          throw Error("Missing frames or fps");
        const track = window.ThemesExample.audio;
        if (!(track instanceof AudioBuffer))
          throw Error("Expose setup audio as ThemesExample.audio");
        if (gain)
          for (let c = 0; c < track.numberOfChannels; c++) {
            const a = track.getChannelData(c);
            for (let i = 0; i < a.length; i++) a[i] *= 10 ** (gain / 20);
          }
        window.usedImages.clear();
        window.trackCast = trackCast;
        Themes.download(
          await window.player.export({ mp4: true, bitrate: 12000000 }),
          "film.mp4",
        );
      },
      { gain, trackCast: shots.some((s) => s.character) },
    );
    const [download] = await Promise.all([dl, exporting]);
    await download.saveAs(join(dir, "film.mp4"));
    if (errors.length) throw Error(errors.join("; "));
    return await page.evaluate(async (shots) => {
      const ids = new Map();
      for (const image of window.usedImages) {
        const bytes = await (await fetch(image.src)).arrayBuffer();
        const digest = await crypto.subtle.digest("SHA-256", bytes);
        ids.set(
          image,
          Array.from(new Uint8Array(digest), (v) =>
            v.toString(16).padStart(2, "0"),
          ).join(""),
        );
      }
      const { fps, frames } = window.ThemesExample.settings;
      const appearances = [];
      shots.forEach(({ start, end, character, uses }, index) => {
        if (!character) return;
        const first = Math.ceil(start * fps - 1e-6),
          stop = Math.ceil(end * fps - 1e-6);
        if (stop > frames || first >= stop)
          throw Error("Invalid character shot boundaries");
        const samples = [];
        for (let n = first; n < stop; n++)
          samples.push(
            [...(window.castFrames.get(n) ?? [])].map((img) => ids.get(img)),
          );
        appearances.push({
          character,
          uses,
          shot: index + 1,
          first,
          frames: samples,
        });
      });
      return {
        fps,
        drawnImages: [...new Set(ids.values())],
        ...(appearances.length ? { appearances } : {}),
      };
    }, shots);
  } finally {
    await browser.close();
  }
}
export async function main([action, file, out, decision, source, crop]) {
  if (action === "listen") return listeningSamples(inspect(file), out);
  if (action === "audit") {
    const report = audit(
      inspect(file, source === "full" ? undefined : source),
      inspect(out),
      decision,
      crop,
    );
    console.log(JSON.stringify(report));
    if (report.issues.length)
      throw Error("Keep the candidate private and revise");
    return;
  }
  if (action === "author") {
    const plan = json(decision);
    if (plan.status !== "original" || !plan.shots?.length)
      throw Error("Use an independent creator plan");
    const issues = checkBundle(readFileSync(file, "utf8"));
    if (issues.length) throw Error(issues.join(", "));
    mkdirSync(out);
    const evidenceOfDraws = await render(file, out, 0, plan.shots);
    const movie = inspect(join(out, "film.mp4"));
    evidence(movie, join(out, "review"));
    // Compare decoded output, including crops and overlays, against the take log.
    if (evidenceOfDraws.appearances) {
      const picks = evidenceOfDraws.appearances.map(
        ({ first, frames }) =>
          "eq(n," + (first + Math.floor(frames.length / 2)) + ")",
      );
      movie.ff(
        "-an",
        "-vf",
        "select='" + picks.join("+") + "',scale=320:-2,tile=3x3:padding=3",
        "-fps_mode",
        "passthrough",
        join(out, "review", "cast-%03d.jpg"),
      );
    }
    save(join(out, "result.json"), {
      movie: movie.reference,
      duration: movie.duration,
      lufs: movie.lufs,
      peak: movie.peak,
      source: hash(file),
      ...evidenceOfDraws,
      rhythm: rhythm(movie, plan.shots),
      pacing: pacing(movie, plan.shots, evidenceOfDraws.fps),
    });
    return;
  }
  if (!action?.startsWith("private-"))
    throw Error(
      "Use listen MOVIE EXCERPTS, author HTML OUT PLAN, or reviewer-only audit MOVIE EXPORT HTML [CROP|full] [EXCERPTS].",
    );
  action = action.slice(8);
  if (!file || !out || !["prepare", "render", "compare"].includes(action))
    throw Error(
      "Use private-prepare, private-render or private-compare for explicit matching only.",
    );
  const ref = inspect(file, action === "prepare" ? decision : crop);
  if (action === "prepare") return evidence(ref, out);
  const plan = json(decision);
  if (
    !["ready-to-render", "study-only"].includes(plan.status) ||
    plan.reference !== ref.reference ||
    !plan.shots?.length ||
    !Number.isFinite(plan.duration) ||
    Math.abs(plan.duration - ref.duration) > 0.001
  )
    throw Error("Require the matching themes_sdk ready-to-render decision");
  mkdirSync(out);
  save(join(out, "decision.json"), plan);
  let gain = 0;
  try {
    for (let pass = 0; pass < 2; pass++) {
      const dir = join(out, "take-" + pass);
      mkdirSync(dir);
      if (action === "render") await render(source, dir, gain, plan.shots);
      const result = inspect(
        action === "render" ? join(dir, "film.mp4") : source,
      );
      evidence(result, join(dir, "review"));
      pairSheets(ref, result, join(dir, "review"));
      const report = {
        reference: ref.reference,
        movie: result.reference,
        duration: result.duration,
        referenceLufs: ref.lufs,
        outputLufs: result.lufs,
        peak: result.peak,
        measurements: measure(ref, result, plan.shots),
        playback: [],
      };
      save(join(dir, "render.json"), report);
      const change = Math.min(ref.lufs - result.lufs, -1.5 - result.peak);
      save(join(dir, "mix.json"), {
        gain,
        source: hash(source),
        remainingLU: ref.lufs - result.lufs,
      });
      if (action !== "render" || pass || Math.abs(change) < 0.5) break;
      gain = change;
    }
  } catch (error) {
    save(join(out, "failure.json"), {
      error: error.message,
      repair:
        "Fix the source and rerun in a fresh directory. Preserve the failure.",
    });
    throw error;
  }
}
if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url)
  await main(process.argv.slice(2));
