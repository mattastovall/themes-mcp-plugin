// Local media intake. Only public search words, Openverse IDs and selected Pexels IDs leave the machine.
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync, readdirSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

function save(file, value) {
  writeFileSync(file, JSON.stringify(value, null, 2), { flag: "wx" });
}
const hash = (b) => createHash("sha256").update(b).digest("hex");
const ff = (...args) =>
  execFileSync(
    "ffmpeg",
    ["-v", "error", "-nostdin", "-protocol_whitelist", "file,pipe", ...args],
    { timeout: 30000, maxBuffer: 16000000 },
  );
async function openverse(route, max) {
  const r = await fetch("https://api.openverse.org/v1/images/" + route, {
    signal: AbortSignal.timeout(15000),
    redirect: "error",
  });
  if (!r.ok) throw Error("Openverse " + r.status);
  return bounded(r, max);
}
async function bounded(r, max) {
  const chunks = [];
  let bytes = 0;
  for await (const c of r.body) {
    bytes += c.length;
    if (bytes > max) throw Error("Oversized response");
    chunks.push(c);
  }
  return Buffer.concat(chunks);
}
export async function photos(dir, query, count = 8) {
  if (
    !/^[\p{L}0-9 -]{2,65}$/u.test(query) ||
    !Number.isInteger(count) ||
    count < 1 ||
    count > 20
  )
    throw Error("Use a public search phrase and count 1..20");
  const params = new URLSearchParams({
    q: query,
    category: "photograph",
    license: "cc0",
    source: "stocksnap",
    mature: "false",
    page_size: String(Math.min(20, count + 4)),
  });
  const { results } = JSON.parse(await openverse("?" + params, 500000));
  mkdirSync(dir);
  const items = [];
  for (const item of results) {
    if (items.length >= count) break;
    if (
      !/^[0-9a-f-]{36}$/.test(item.id) ||
      item.source !== "stocksnap" ||
      item.license !== "cc0" ||
      item.mature ||
      !/^https:\/\/stocksnap\.io\/photo\//.test(item.foreign_landing_url)
    )
      continue;
    try {
      const data = await openverse(item.id + "/thumb/", 3000000);
      if (data[0] !== 255 || data[1] !== 216) continue;
      const file = "photo-" + hash(data).slice(0, 12) + ".jpg";
      if (items.some((i) => i.file === file)) continue;
      writeFileSync(join(dir, file), data, { flag: "wx" });
      items.push({
        file,
        title: item.title,
        credit: item.creator,
        source: item.foreign_landing_url,
        license: item.license_url,
        sha256: hash(data),
      });
    } catch (e) {
      if (e.code || /429/.test(e.message)) throw e;
      console.warn("Unavailable photo", item.id);
    }
  }
  save(join(dir, "sources.json"), items);
  if (!items.length)
    throw Error("No usable photographs. Revise the public search phrase.");
  return items;
}
export async function highResolutionPhotos(dir, ids) {
  if (
    !Array.isArray(ids) ||
    !ids.length ||
    ids.length > 20 ||
    ids.some((id) => typeof id !== "string" || !/^\d{3,10}$/.test(id))
  )
    throw Error("Use 1–20 numeric Pexels photo IDs");
  mkdirSync(dir);
  const items = [];
  for (const id of new Set(ids)) {
    const url =
      "https://images.pexels.com/photos/" +
      id +
      "/pexels-photo-" +
      id +
      ".jpeg";
    const response = await fetch(url, {
      redirect: "error",
      signal: AbortSignal.timeout(25000),
    });
    if (response.status === 404) continue;
    if (!response.ok) throw Error("Pexels " + response.status);
    const bytes = await bounded(response, 32 * 1024 * 1024);
    if (bytes[0] !== 255 || bytes[1] !== 216) throw Error("Expected JPEG");
    const [width, height] = execFileSync(
      "ffprobe",
      [
        "-v",
        "error",
        "-f",
        "mjpeg",
        "-show_entries",
        "stream=width,height",
        "-of",
        "csv=p=0",
        "pipe:0",
      ],
      { input: bytes, timeout: 10000 },
    )
      .toString()
      .trim()
      .split(",")
      .map(Number);
    if (!(width >= 1920 && height >= 1080 && width * height <= 80000000))
      continue;
    const data = execFileSync(
      "ffmpeg",
      [
        "-v",
        "error",
        "-f",
        "mjpeg",
        "-i",
        "pipe:0",
        "-frames:v",
        "1",
        "-map_metadata",
        "-1",
        "-vf",
        "scale='min(2880,iw)':-2",
        "-q:v",
        "2",
        "-f",
        "image2pipe",
        "-c:v",
        "mjpeg",
        "pipe:1",
      ],
      { input: bytes, maxBuffer: 20 * 1024 * 1024, timeout: 20000 },
    );
    const file = "photo-" + id + ".jpg";
    writeFileSync(join(dir, file), data, { flag: "wx" });
    items.push({
      file,
      source: "https://www.pexels.com/photo/" + id + "/",
      license: "https://www.pexels.com/license/",
      originalWidth: width,
      originalHeight: height,
      sha256: hash(data),
    });
  }
  save(join(dir, "sources.json"), items);
  if (!items.length) throw Error("No source met the 1920×1080 minimum");
  return items;
}

export function videos(root, query = "") {
  return readdirSync(root, { withFileTypes: true })
    .filter(
      (e) =>
        e.isFile() &&
        /\.(mov|mp4|m4v|webm)$/i.test(e.name) &&
        e.name.toLowerCase().includes(query.toLowerCase()),
    )
    .map((e) => e.name)
    .sort();
}
// Decode only a selected interval. No original container, metadata or soundtrack enters the film.
export function footage(root, dir, selection) {
  if (!Array.isArray(selection) || !selection.length || selection.length > 20)
    throw Error("Select 1–20 authorized clips");
  const allowed = new Set(videos(root)),
    items = [];
  mkdirSync(dir);
  for (const { id, name, start = 0, length } of selection) {
    if (
      !allowed.has(name) ||
      typeof id !== "string" ||
      !/^[a-z][a-z0-9-]{0,31}$/.test(id) ||
      !Number.isFinite(start) ||
      start < 0 ||
      !Number.isFinite(length) ||
      length < 0.125 ||
      length > 5
    )
      throw Error("Invalid footage selection");
    const folder = join(dir, id);
    mkdirSync(folder);
    ff(
      "-ss",
      String(start),
      "-i",
      join(root, name),
      "-map",
      "0:v:0",
      "-an",
      "-sn",
      "-dn",
      "-map_metadata",
      "-1",
      "-vf",
      "fps=24,scale=1280:720:force_original_aspect_ratio=increase,crop=1280:720,setsar=1",
      "-frames:v",
      String(Math.round(length * 24)),
      "-q:v",
      "3",
      join(folder, "%04d.jpg"),
    );
    const frames = readdirSync(folder)
      .sort()
      .map((file) => ({
        file,
        sha256: hash(readFileSync(join(folder, file))),
      }));
    if (
      frames.length !== Math.round(length * 24) ||
      new Set(frames.map((f) => f.sha256)).size < 3
    )
      throw Error("Insufficient moving frames for " + id);
    items.push({ id, name, start, fps: 24, width: 1280, height: 720, frames });
  }
  save(join(dir, "sources.json"), items);
  return items;
}

export function recordings(root, query = "") {
  const words = query.toLowerCase().split(/ +/);
  return readdirSync(root, { withFileTypes: true })
    .filter(
      (x) =>
        x.isFile() &&
        /\.(wav|aiff?|flac|mp3)$/i.test(x.name) &&
        words.every((w) => x.name.toLowerCase().includes(w)),
    )
    .map((x) => x.name)
    .sort();
}
export function trim(root, dir, selection) {
  if (!Array.isArray(selection) || !selection.length || selection.length > 40)
    throw Error("Select 1–40 effects");
  const allowed = new Set(recordings(root));
  mkdirSync(dir);
  const items = [];
  for (const { name, id, start = 0, length } of selection) {
    if (
      !allowed.has(name) ||
      !/^[a-z][a-z0-9-]{0,31}$/.test(id) ||
      !Number.isFinite(start) ||
      start < 0 ||
      !(length > 0 && length <= 12 && Number.isFinite(length))
    )
      throw Error("Invalid local effect selection");
    const file = id + ".wav";
    ff(
      "-ss",
      String(start),
      "-i",
      join(root, name),
      "-t",
      String(length),
      "-map",
      "0:a:0",
      "-map_metadata",
      "-1",
      "-ar",
      "48000",
      "-ac",
      "2",
      "-c:a",
      "pcm_s16le",
      join(dir, file),
    );
    const data = readFileSync(join(dir, file));
    if (data.length < 1024) throw Error("Empty sound " + id);
    items.push({
      file,
      name,
      start,
      requestedSeconds: length,
      sha256: hash(data),
    });
  }
  save(join(dir, "sources.json"), items);
  return items;
}
// Reviewer supplies the trusted ledgers separately from the creative project.
export function verifyDraws(result, manifests) {
  const known = new Map();
  for (const rows of manifests) {
    for (const row of rows) {
      if (row.frames)
        for (const frame of row.frames) known.set(frame.sha256, row);
      else known.set(row.sha256, row);
    }
  }
  const clips = new Map();
  let photos = 0;
  for (const id of new Set(result.drawnImages)) {
    const row = known.get(id);
    if (!row) throw Error("Drawn image missing from approved manifests");
    if (row.frames) clips.set(row, (clips.get(row) ?? 0) + 1);
    else photos++;
  }
  const distinctFrames = [...clips.values()];
  if (!photos && !distinctFrames.length)
    throw Error("No canvas JPEG draws recorded");
  return {
    photos,
    distinctFrames,
    movingClips: distinctFrames.filter((n) => n >= 3).length,
  };
}

// Compare reviewed take manifests with the sampled images in each character shot.
// A hash identifies media, not a person. Review visibility and state in the export.
export function verifyCast(result, cast) {
  const { appearances } = result;
  if (!appearances?.length) throw Error("No character shots recorded");
  const owners = new Map(),
    counts = new Map(),
    report = [];
  for (const [role, rows] of Object.entries(cast)) {
    if (!Array.isArray(rows) || !rows.length)
      throw Error("Supply an approved manifest for " + role);
    for (const row of rows)
      for (const entry of row.frames ?? [row]) {
        if (!/^[a-f0-9]{64}$/.test(entry.sha256))
          throw Error("Invalid approved asset digest");
        if (owners.has(entry.sha256) && owners.get(entry.sha256) !== role)
          throw Error("Ambiguous cast manifest");
        owners.set(entry.sha256, role);
      }
  }
  for (const { character, shot, frames, uses } of appearances) {
    const matched = new Set();
    let covered = 0;
    for (const ids of frames) {
      const approved = ids.filter((id) => owners.get(id) === character);
      if (ids.some((id) => owners.has(id) && owners.get(id) !== character))
        throw Error("Conflicting performer in shot " + shot);
      if (approved.length) covered++;
      for (const id of approved) matched.add(id);
    }
    if (!covered || covered < frames.length / 2)
      throw Error("Missing approved performer coverage in shot " + shot);
    if (uses === "footage" && matched.size < Math.min(3, frames.length))
      throw Error("Frozen performer in shot " + shot);
    counts.set(character, (counts.get(character) ?? 0) + 1);
    report.push({
      character,
      shot,
      covered,
      total: frames.length,
      distinct: matched.size,
    });
  }
  for (const role of Object.keys(cast))
    if ((counts.get(role) ?? 0) < 2)
      throw Error("Need a return shot for " + role);
  return report;
}

if (
  process.argv[1] &&
  pathToFileURL(process.argv[1]).href === import.meta.url
) {
  const [action, a, b, c] = process.argv.slice(2);
  if (action === "cast") {
    const read = (file) => JSON.parse(readFileSync(file, "utf8"));
    const cast = Object.fromEntries(
      process.argv.slice(4).map((pair) => {
        const split = pair.indexOf("=");
        if (split < 1) throw Error("Use role=approved/sources.json");
        return [pair.slice(0, split), read(pair.slice(split + 1))];
      }),
    );
    console.log(verifyCast(read(a), cast));
  } else if (action === "verify") {
    const read = (file) => JSON.parse(readFileSync(file, "utf8"));
    console.log(verifyDraws(read(a), process.argv.slice(4).map(read)));
  } else if (action === "photos-hd")
    console.log(
      (await highResolutionPhotos(a, process.argv.slice(4))).map((x) => x.file),
    );
  else if (action === "videos") console.log(videos(a, b));
  else if (action === "footage")
    console.log(
      footage(a, b, JSON.parse(readFileSync(c, "utf8"))).map((x) => x.id),
    );
  else if (action === "photos")
    console.log((await photos(a, b, Number(c ?? 8))).map((x) => x.file));
  else if (action === "sounds") console.log(recordings(a, b));
  else if (action === "trim")
    console.log(
      trim(a, b, JSON.parse(readFileSync(c, "utf8"))).map((x) => x.file),
    );
  else
    throw Error(
      'cast RESULT ROLE=MANIFEST... | verify RESULT MANIFEST... | photos-hd OUT ID... | videos ROOT [query] | footage ROOT OUT selections.json | photos OUT "public words" [count] | sounds ROOT [words] | trim ROOT OUT selections.json',
    );
}
