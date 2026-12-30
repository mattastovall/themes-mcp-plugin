import { inlineResult } from "./inline-reference.mjs";
// node edit-update.mjs update.json NEW_PRIVATE_DIRECTORY [--inline]
import { execFileSync } from "node:child_process";
import { mkdirSync, mkdtempSync, readFileSync, rmSync, statSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";
import { randomUUID } from "node:crypto";
import { reviewRange, reviewRangeCss } from "./review-range.mjs";
import { speechRows, speechView, speechCss, speechClock } from "./review-speech.mjs";

const single = process.argv[2] === "--video";
const [manifest, destination, option] = process.argv.slice(single ? 3 : 2);
if (!manifest || !destination || (option && option !== "--inline"))
  throw Error("Expected update.json or --video FILE and a fresh output directory, optionally --inline");
const dir = resolve(destination);
const { title, summary, clips, moments = [], script, transcript, checks = [], start = 0, stripLabels, focus } = single ? {
  title: basename(manifest), summary: "Video review", clips: [{label: "Full cut", file: resolve(manifest)}],
  moments: [],
} : JSON.parse(readFileSync(manifest, "utf8"));
const label = (text) => typeof text === "string" && text.trim().length > 0;
if (!label(title) || !label(summary) || !Array.isArray(checks) || !checks.every(label))
  throw Error("Supply a title, summary and optional list of verified checks");
if (!Array.isArray(clips) || !clips.length || clips.length > 5 ||
    clips.some(c => !label(c?.file) || !label(c.label)))
  throw Error("Expected one to five labeled clips");
if (stripLabels !== undefined && (clips.length !== 1 || !Array.isArray(stripLabels) ||
    stripLabels.length < 2 || stripLabels.length > 5 || !stripLabels.every(label)))
  throw Error("Use stripLabels only for one movie with two to five equal-width views");

const limits = ["-v", "error", "-protocol_whitelist", "file", "-format_whitelist", "mov,matroska,webm"];
const run = (command, args) => execFileSync(command, args, { encoding: "utf8", timeout: 120000 });
const files = clips.map(c => resolve(dirname(manifest), c.file));
const videos = files.map(file => {
  if (!statSync(file).isFile()) throw Error("Expected a local video file");
  const result = run("ffprobe", [...limits,
    "-show_entries", "stream=codec_type,codec_name,width,height,start_time,duration,avg_frame_rate:format=duration",
    "-of", "json", file]);
  const { streams, format } = JSON.parse(result);
  const v = streams.find(s => s.codec_type === "video");
  const duration = Number(v?.duration ?? format.duration);
  if (!v?.width || !v.height || !Number.isFinite(duration) || duration <= 0 || (clips.length > 1 && duration > 60))
    throw Error("Use a playable video. Limit synchronized comparisons to 60 seconds.");
  const sound = streams.find(s => s.codec_type === "audio");
  return { ...v, duration, audio: !!sound, compatible: v.codec_name === "h264" && (!sound || sound.codec_name === "aac") };
});
const first = videos[0];
if (stripLabels && first.width % stripLabels.length) throw Error("Expected equal-width views in the movie");
if (videos.some(v => v.width !== first.width || v.height !== first.height ||
    v.avg_frame_rate !== first.avg_frame_rate || Math.abs(v.duration - first.duration) > 0.001 ||
    Math.abs(Number(v.start_time ?? 0)) > 0.001))
  throw Error("Use matching dimensions, cadence and duration with a zero-based video clock");
if (!Number.isFinite(start) || start < 0 || !Array.isArray(moments) || (!single && !moments.length && !script && !transcript) ||
    moments.some((m, i) => !label(m?.label) || !label(m.note) || !Number.isFinite(m.at) ||
      m.at < start || m.at >= start + first.duration || (i && m.at <= moments[i-1].at)))
  throw Error("Supply ordered moments with at, label and note inside the excerpt on the source clock");
const initial = focus ?? moments[0]?.at ?? start;
if (!Number.isFinite(initial) || initial < start || initial >= start + first.duration)
  throw Error("Supply a focus time inside the movie on the source clock");

// Only pass review text and source times to the page. Never interpolate
// missing word times from text length or send a complete revision object.
const fromMs = Math.round(start * 1000), untilMs = Math.round((start + first.duration) * 1000);
function timed(rows, kind) {
  if (!Array.isArray(rows) || !rows.length) throw Error("Expected " + kind);
  return rows.map(({text, startMs, endMs, uncertain}, i) => {
    if (!label(text) || !Number.isSafeInteger(startMs) || !Number.isSafeInteger(endMs) ||
        startMs < (i ? rows[i-1].endMs : fromMs) || endMs <= startMs || endMs > untilMs)
      throw Error("Expected ordered " + kind + " within the source time window");
    return {text:text.trim(), startMs, endMs, ...(uncertain ? {uncertain:true} : {})};
  });
}
const words = transcript?.words?.length ? timed(transcript.words, "transcript words") : [];
const cues = transcript && !words.length ? timed(transcript.cues, "transcript cues") : [];
let lines = [];
if (script) {
  if (script.lines) lines = timed(script.lines, "script lines");
  else if (label(script.text)) lines = script.text.split(/\r?\n/).filter(label).map(text => ({text}));
  else throw Error("Supply script.text or timed script.lines");
  // Bind an exact read to the script. A differing line stays line-timed
  // or plain text rather than borrowing unrelated word boundaries.
  const tokens = lines.map(line => line.text.trim().split(/\s+/));
  const key = text => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, "");
  let cursor = 0;
  const exact = (parts, candidates) => parts.length === candidates.length &&
    parts.every((part, i) => key(part) && key(part) === key(candidates[i].text));
  const full = exact(tokens.flat(), words);
  lines.forEach((line, i) => {
    const parts = tokens[i];
    const matched = line.startMs != null
      ? words.filter(w => w.startMs >= line.startMs && w.endMs <= line.endMs)
      : full ? words.slice(cursor, cursor + parts.length) : [];
    cursor += parts.length;
    if (!exact(parts, matched)) return;
    line.startMs ??= matched[0].startMs;
    line.endMs ??= matched.at(-1).endMs;
    if (matched.some(word => word.uncertain)) line.uncertain = true;
    line.words = matched.map((w, j) => ({...w, text:parts[j]}));
  });
}
function tracks(begin, end) {
  const within = rows => rows.filter(r => r.startMs == null || (r.startMs < end && r.endMs > begin));
  const dialogue = words.length ? speechRows(within(words), { minWords: 4, detail:true }) : within(cues);
  const scriptLines = within(lines).map(line => {
    if (!line.words) return line;
    const visible = within(line.words);
    return {...line, words:visible, text:visible.map(w => w.text).join(" ")};
  }).filter(line => line.text);
  return [
    ...(dialogue.length ? [{name:"Transcript", rows:dialogue}] : []),
    ...(scriptLines.length ? [{name:"Script", rows:scriptLines}] : []),
  ];
}

// One decoded strip keeps every view on one playhead, even during a seek.
// No shell, user filter expressions, remote resources or source paths in the page.
const scale = Math.min(1, 1440 / files.length / first.width, 900 / first.height);
const width = Math.max(2, 2 * Math.round(first.width * scale / 2));
const height = Math.max(2, 2 * Math.round(first.height * scale / 2));
const views = files.map((_, i) => `[${i}:v:0]scale=${width}:${height},setsar=1[v${i}]`);
const stack = files.length === 1 ? "[v0]null" :
  files.map((_, i) => `[v${i}]`).join("") + `hstack=inputs=${files.length}:shortest=1`;
mkdirSync(dir, { mode: 0o700 });
const video = join(dir, "preview.mp4");
const copy = files.length === 1 && first.compatible;
run("ffmpeg", ["-nostdin", "-n", ...files.flatMap(file => [...limits, "-threads", "2", "-i", file]),
  ...(copy ? ["-map", "0:v:0", "-c", "copy"] : [
    "-filter_complex", [...views, stack + "[out]"].join(";"), "-map", "[out]",
    "-c:v", "libx264", "-threads", "4", "-preset", "veryfast", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac"]),
  "-map", "0:a:0?", "-map_metadata", "-1", "-map_chapters", "-1",
  "-movflags", "+faststart", video]);
const poster = join(dir, "focus.jpg");
run("ffmpeg", ["-nostdin", "-n", "-v", "error", "-ss", String(initial - start),
  "-i", video, "-frames:v", "1", "-vf", "scale=min(840\\,iw):-2", "-q:v", "2", poster]);
if (!statSync(poster).size) throw Error("Missing preview frame");

// The packaged portable controls already carry the product tokens and Inter.
const theme = readFileSync(new URL("../../portable-controls/scripts/theme.css", import.meta.url), "utf8")
  .replace(/^@font-face.*font-weight:500;.*$/m, "");
const data = {
  title, summary, start, initial, checks, labels: stripLabels ?? clips.map(c => c.label), boardId: randomUUID(),
  tracks: tracks(fromMs, untilMs),
  ratio: copy ? first.width / first.height : width * files.length / height, audio: first.audio,
  moments: moments.map(({ at, label, note }) => ({ at, label, note })),
};
const template = readFileSync(new URL("edit-update.html", import.meta.url), "utf8");
const templateWithStyles = template.replace("/*PORTABLE_THEME*/", () => theme)
  .replace("/*SPEECH_CSS*/", () => data.tracks.length ? speechCss : "")
  .replace("/*SPEECH_SCRIPT*/", () => data.tracks.length ? [speechView, speechClock].join("\n") : "")
  .replace("/*RANGE_CSS*/", () => reviewRangeCss)
  .replace("/*RANGE_SCRIPT*/", () => reviewRange.toString());
const render = (html, config) => html.replace("__EDIT_UPDATE__", () => JSON.stringify(config).replaceAll("<", "\\u003c"));
const board = join(dir, "index.html");
writeFileSync(board, render(templateWithStyles, data), { flag: "wx", mode: 0o600 });
const output = { board, poster, video };

// Keep the full local review alongside the compact conversation copy.
function inlinePreview(temp) {
  const small = join(temp, "small.mp4");
  const image = join(temp, "small.jpg");
  // For long movies show a labeled excerpt around the requested moment.
  // Keep the source clock and do not change the board or its playhead.
  const excerpt = first.duration > 60;
  const duration = excerpt ? 15 : first.duration;
  const offset = excerpt ? Math.min(first.duration - duration, Math.max(0, initial - start - 3)) : 0;
  const inlineData = excerpt ? {
    ...data, tracks: tracks(Math.round((start+offset)*1000), Math.round((start+offset+duration)*1000)), title: title + " · 15s excerpt", start: start + offset,
    moments: data.moments.filter(m => m.at >= start + offset && m.at < start + offset + duration),
  } : data;
  const size = duration > 36 ? 360 : duration > 20 ? 432 : data.labels.length > 3 ? 900 : 540;
  const resize = `scale=${size}:${size}:force_original_aspect_ratio=decrease:force_divisible_by=2`;
  const audioRate = duration > 20 ? 28 : 40;
  const bitrate = Math.min(1200, Math.floor(4600 / duration) - (first.audio ? audioRate : 0));
  const args = ["-v", "error", "-nostdin", "-n", "-ss", String(offset), "-i", video,
    ...(excerpt ? ["-t", String(duration)] : []), "-vf", resize, "-pix_fmt", "yuv420p",
    "-c:v", "libx264", "-threads", "4", "-b:v", bitrate + "k",
    "-passlogfile", join(temp, "size")];
  run("ffmpeg", [...args, "-pass", "1", "-an", "-f", "null", "-"]);
  run("ffmpeg", [...args, "-pass", "2", "-ac", "1", "-c:a", "aac", "-b:a", audioRate + "k", "-movflags", "+faststart", small]);
  run("ffmpeg", ["-v", "error", "-nostdin", "-n", "-i", poster, "-vf", resize,
    "-frames:v", "1", "-q:v", "3", image]);
  const inlineCss = readFileSync(new URL("edit-update-inline.css", import.meta.url), "utf8");
  const fragment = render(templateWithStyles.slice(templateWithStyles.indexOf("<main"), templateWithStyles.lastIndexOf("</html>")), inlineData)
    .replace('data-controls-theme="dark">', () => `data-inline data-controls-theme="dark"><style>${inlineCss}</style>`)
    .replace('src="preview.mp4"', `src="data:video/mp4;base64,${readFileSync(small).toString("base64")}"`)
    .replace('poster="focus.jpg"', `poster="data:image/jpeg;base64,${readFileSync(image).toString("base64")}"`);
  if (Buffer.byteLength(fragment) < 1000000) {
    const path = join(dir, "edit-update.html");
    writeFileSync(path, fragment, { flag: "wx", mode: 0o600 });
    Object.assign(output, inlineResult(path));
    if (excerpt) output.excerpt = {start:inlineData.start, duration};
  } else {
    console.error("Preview exceeds the inline size limit. Use the local board.");
  }
}
if (option === "--inline") {
  const temp = mkdtempSync(join(dir, ".encode-"));
  try { inlinePreview(temp); }
  catch (error) { console.error("Inline preview unavailable. Use the local board.", error.message); }
  finally { rmSync(temp, { recursive: true, force: true }); }
}
console.log(JSON.stringify(output));
