// Reviewer only. Never copy the original, a time map or source identifiers into a creator packet.
import { randomInt, randomUUID } from "node:crypto";
import { mkdirSync, readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export function listeningSamples(media, out) {
  const length = Math.min(1.6, media.duration / 24);
  if (length < 0.35)
    throw Error("Too short to isolate samples. Use a descriptive brief.");
  const slots = [0, 1, 2, 3];
  for (let i = slots.length - 1; i > 0; i--) {
    const j = randomInt(i + 1);
    [slots[i], slots[j]] = [slots[j], slots[i]];
  }
  if (slots.every((x, i) => x === i)) slots.reverse();
  mkdirSync(out);
  for (const i of slots) {
    const part = media.duration / 4;
    const from =
      i * part + 0.1 * part + (randomInt(1000) / 1000) * (0.8 * part - length);
    media.ff(
      "-vn",
      "-af",
      "atrim=start=" + from + ":duration=" + length + ",asetpts=PTS-STARTPTS",
      "-map_metadata",
      "-1",
      "-ac",
      "2",
      "-ar",
      "24000",
      "-bitexact",
      join(out, randomUUID() + ".wav"),
    );
  }
}
export function checkBundle(html, blocked = []) {
  // The offline SDK includes an empty review player in a template literal.
  // Keep rejecting other tags, including this player with any source added.
  const issues = [];
  if (
    /(?:<video\b(?! playsinline aria-label="Current film"><\/video>)|data:video\/|[\w/-]\.(?:mp4|webm|mov)[?#"']|video\.twimg\.com|\breferenceFilm\b|\bforeign_landing_url\b|\blisten-\d+\.wav|\b(?:shotTimings|referenceTimeline|referenceShots|referenceVideo)\b)/i.test(
      html,
    )
  )
    issues.push("source media or timeline markers");
  if (blocked.some((value) => value && html.includes(value)))
    issues.push("private source identifier or bytes");
  return issues;
}
function cuts(frames) {
  const cuts = [],
    size = 32 * 18;
  for (let i = size; i < frames.length; i += size) {
    let sum = 0;
    for (let j = 0; j < size; j++)
      sum += Math.abs(frames[i + j] - frames[i + j - size]);
    if (sum / size > 26 && i / size - (cuts.at(-1) ?? -10) > 2)
      cuts.push(i / size);
  }
  return cuts;
}
export function overlap(a, b) {
  const x = cuts(a),
    y = cuts(b);
  const n = x.filter((t) => y.some((u) => Math.abs(t - u) <= 1)).length;
  return {
    similarCutPattern:
      Math.min(x.length, y.length) >= 5 &&
      n / Math.max(x.length, y.length) > 0.7,
  };
}
// Compare short normalized PCM windows around peaks, independent of gain and cut offset.
// Ignore quiet windows and require multiple matches to avoid mistaking a shared tone for a track.
export function matchingAudio(a, b) {
  function anchors(data) {
    const points = [];
    for (let i = 2400; i + 4800 < data.length; i += 4800) {
      let peak = i;
      for (let j = i; j < i + 4800; j += 2)
        if (Math.abs(data[j]) > Math.abs(data[peak])) peak = j;
      if (Math.abs(data[peak]) > 0.015 && peak + 2400 < data.length)
        points.push(peak);
    }
    return points;
  }
  const indexes = new Map();
  function key(x, i) {
    let k = 0;
    for (let j = -240; j < 240; j += 30) k = 2 * k + Number(x[i + j] > 0);
    return k;
  }
  for (const i of anchors(a)) {
    const k = key(a, i);
    if (!indexes.has(k)) indexes.set(k, []);
    indexes.get(k).push(i);
  }
  let matches = 0;
  for (const j of anchors(b)) {
    for (const i of indexes.get(key(b, j)) ?? []) {
      let xx = 0,
        yy = 0,
        xy = 0;
      for (let k = -2400; k < 2400; k += 6) {
        const x = a[i + k],
          y = b[j + k];
        xx += x * x;
        yy += y * y;
        xy += x * y;
      }
      if (xy > 0.985 * Math.sqrt(xx * yy)) {
        if (++matches >= 3) return true;
        break;
      }
    }
  }
  return false;
}
export function audit(ref, candidate, source, excerpts) {
  const blocked = [ref.reference, ref.file, ref.file.split("/").pop()];
  const html = readFileSync(source, "utf8");
  if (excerpts)
    for (const file of readdirSync(excerpts)) {
      if (!file.endsWith(".wav")) continue;
      const data = readFileSync(join(excerpts, file));
      blocked.push(file, data.toString("base64").slice(96, 608));
    }
  const issues = checkBundle(html, blocked);
  if (matchingAudio(ref.pcm, candidate.pcm))
    issues.push("reused audio windows");
  if (candidate.reference === ref.reference) issues.push("source file reused");
  if (overlap(ref.pictures, candidate.pictures).similarCutPattern)
    issues.push("high cut overlap");
  // Exact matching samples in a decoded, non-flat luma strip are suspicious.
  const stride = 32 * 18,
    known = new Set();
  for (let i = 0; i < ref.pictures.length; i += stride) {
    const x = ref.pictures.subarray(i, i + stride);
    if (Math.max(...x) - Math.min(...x) > 50) known.add(x.toString("base64"));
  }
  let reused = 0;
  for (let i = 0; i < candidate.pictures.length; i += stride)
    if (
      known.has(candidate.pictures.subarray(i, i + stride).toString("base64"))
    )
      reused++;
  if (reused >= 3) issues.push("matching decoded frames");
  return {
    issues,
    checks:
      "Static identifiers and media markers, file digest, decoded luma frames, PCM similarity, hard-cut pattern. Manual originality and audio review still required.",
  };
}
