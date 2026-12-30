import { inlineResult } from "./inline-reference.mjs";
// node creative-choice.mjs NEW_INLINE.html question.json [question.json ...]
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { dirname, extname, resolve } from "node:path";
import { randomUUID } from "node:crypto";

const [output, ...paths] = process.argv.slice(2);
if (!output?.endsWith(".html") || !paths.length || paths.length > 4)
  throw Error("Supply a new .html output and one to four local question manifests");

function label(value) {
  if (typeof value !== "string" || !value.trim() || value.length > 300)
    throw Error("Provide short, nonempty project, question and option labels");
  return value.trim();
}

function question(path) {
  const { project, question, options, file } = JSON.parse(readFileSync(path, "utf8"));
  if (!Array.isArray(options) || options.length < 2 || options.length > 4)
    throw Error("Provide two to four alternatives in addition to custom input");
  const choices = options.map(o => ({ label: label(o.label), file: o.file }));
  if (new Set(choices.map(o => o.label)).size !== choices.length)
    throw Error("Give each choice a distinct label");
  if (choices.some(o => o.file) && (file || !choices.every(o => o.file)))
    throw Error("Provide one common preview or a preview for every option");
  return { project: label(project), question: label(question), options: choices, file };
}

// Transcode only local preview media. Never embed paths, metadata or untrusted markup.
function preview(path, file, width, crf) {
  if (file === undefined) return;
  const image = /\.(png|jpe?g|webp)$/i.test(file);
  if (!image && extname(file).toLowerCase() !== ".mp4")
    throw Error("Use a local MP4, JPEG, PNG or WebP preview");
  const args = image ? ["-frames:v", "1", "-c:v", "mjpeg", "-q:v", "4", "-f", "image2pipe"]
    : ["-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", String(crf),
       "-bf", "0", "-movflags", "frag_keyframe+empty_moov+default_base_moof", "-f", "mp4"];
  const data = execFileSync("ffmpeg", ["-v", "error", "-nostdin", "-protocol_whitelist", "file",
    "-i", resolve(dirname(path), file), "-map", "0:v:0", "-map_metadata", "-1", "-an",
    "-vf", "scale=" + width + ":" + width + ":force_original_aspect_ratio=decrease:force_divisible_by=2",
    ...args, "pipe:1"], { maxBuffer: 8_000_000 });
  if (!data.length) throw Error("Empty preview");
  return "data:" + (image ? "image/jpeg" : "video/mp4") + ";base64," + data.toString("base64");
}

const questions = paths.map(question);
if (new Set(questions.map(q => q.project)).size !== paths.length)
  throw Error("Use distinct project labels so replies are unambiguous");
const template = readFileSync(new URL("creative-choice.html", import.meta.url), "utf8")
  .replaceAll("themes-choice-root", "choice-" + randomUUID());
function build() {
  for (const [width, crf] of [[640, 23], [480, 27], [360, 30]]) {
    const payload = questions.map(({ project, question, options, file }, i) => ({
      project, question, media: preview(paths[i], file, width, crf),
      options: options.map(o => ({ label: o.label, media: preview(paths[i], o.file, width, crf) })),
    }));
    const html = template.replace("__QUESTIONS__", () => JSON.stringify(payload).replaceAll("<", "\\u003c"));
    if (Buffer.byteLength(html) >= 1_000_000) continue;
    writeFileSync(output, html, { flag: "wx", mode: 0o600 });
    console.log(JSON.stringify(inlineResult(resolve(output))));
    return;
  }
  throw Error("Use shorter excerpts or separate questions to fit the inline player");
}
build();
