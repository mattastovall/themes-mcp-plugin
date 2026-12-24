// Node 22+. Prepare weights separately. At inference a private Chromium context
// receives only PCM and locally verified assets. No listening port or upload.
import { readFile, mkdir, writeFile } from "node:fs/promises";
import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { createRequire } from "node:module";
import { homedir } from "node:os";
import { join } from "node:path";
const [mode, movie, directory, device = "wasm"] = process.argv.slice(2);
if (
  !["whisper", "sano"].includes(mode) ||
  !movie ||
  (!directory && movie !== "--prepare") ||
  !["wasm", "webgpu"].includes(device)
)
  throw Error(
    "Usage: node transcribe-browser.mjs whisper|sano --prepare OR whisper|sano movie.mp4 directory [wasm|webgpu]",
  );
const assets = JSON.parse(
  await readFile(new URL("speech-assets.json", import.meta.url), "utf8"),
);
const cache =
  process.env.THEMES_BROWSER_ASR_CACHE ||
  join(homedir(), ".cache", "themes", "speech-v1");
const files = new Map();
for (const [path, { url, sha256 }] of Object.entries(assets)) {
  if (path.startsWith("sano/") !== (mode === "sano")) continue;
  const target = join(cache, path);
  let bytes = await readFile(target).catch(() => null);
  if (!bytes && movie === "--prepare") {
    await mkdir(join(target, ".."), { recursive: true });
    const { stdout } = await promisify(execFile)(
      "curl",
      [
        "--proto",
        "=https",
        "--proto-redir",
        "=https",
        "-fsSL",
        "--max-time",
        "120",
        url,
      ],
      { encoding: "buffer", maxBuffer: 64 * 1024 ** 2 },
    );
    bytes = stdout;
    if (createHash("sha256").update(bytes).digest("hex") !== sha256)
      throw Error("Unexpected model asset: " + path);
    await writeFile(target, bytes, { flag: "wx" });
  }
  if (!bytes || createHash("sha256").update(bytes).digest("hex") !== sha256)
    throw Error(
      "Missing or invalid " +
        path +
        ". Prepare the model before using private media.",
    );
  files.set("/" + path, bytes);
}
if (movie === "--prepare") {
  console.log("Verified " + files.size + " assets in " + cache);
  process.exit(0);
}
const require = createRequire(join(process.cwd(), "package.json"));
const { chromium } = require("playwright-core");
const hash = createHash("sha256");
for await (const bytes of createReadStream(movie)) hash.update(bytes);
const assetSha256 = hash.digest("hex");
const run = promisify(execFile);
const { stdout } = await run("ffprobe", [
  "-v",
  "error",
  "-protocol_whitelist",
  "file",
  "-format_whitelist",
  "mov,matroska,webm",
  "-show_entries",
  "format=duration",
  "-of",
  "csv=p=0",
  movie,
]);
const duration = Number(stdout);
if (!(duration > 0 && duration <= 3600))
  throw Error("Expected a movie of at most one hour.");
const browser = await chromium.launch({
  headless: true,
  channel: process.env.THEMES_CHROME_CHANNEL || "chrome",
});
try {
  const context = await browser.newContext({ serviceWorkers: "block" });
  const origin = "https://speech.invalid";
  files.set(
    "/browser-speech.mjs",
    await readFile(new URL("browser-speech.mjs", import.meta.url)),
  );
  files.set(
    "/",
    Buffer.from("<!DOCTYPE html><title>Themes offline transcription</title>"),
  );
  await context.route("**/*", (route) => {
    const u = new URL(route.request().url()),
      path = u.pathname;
    if (u.origin !== origin || !files.has(path)) return route.abort();
    const contentType =
      path === "/"
        ? "text/html"
        : path.endsWith(".wasm")
          ? "application/wasm"
          : path.endsWith(".js") || path.endsWith(".mjs")
            ? "text/javascript"
            : path.endsWith(".json")
              ? "application/json"
              : "application/octet-stream";
    return route.fulfill({
      contentType,
      body: files.get(path),
      headers: {
        "Content-Security-Policy":
          "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; worker-src blob: 'self'",
      },
    });
  });
  const page = await context.newPage();
  await page.goto(origin);
  await page.evaluate(
    async ({ mode, device }) => {
      const { createRecognizer } = await import("/browser-speech.mjs");
      globalThis.recognize = await createRecognizer(mode, device);
    },
    { mode, device },
  );
  const units = [];
  for (let at = 0; at < duration; at += 26) {
    const begin = mode === "whisper" ? Math.max(0, at - 1) : at;
    const stop = Math.min(duration, at + (mode === "whisper" ? 27 : 26));
    const { stdout: pcm } = await run(
      "ffmpeg",
      [
        "-nostdin",
        "-v",
        "error",
        "-protocol_whitelist",
        "file",
        "-format_whitelist",
        "mov,matroska,webm",
        "-ss",
        String(begin),
        "-i",
        movie,
        "-t",
        String(stop - begin),
        "-map",
        "0:a:0",
        "-af",
        "aresample=async=1:first_pts=0",
        "-ac",
        "1",
        "-ar",
        "16000",
        "-f",
        "f32le",
        "pipe:1",
      ],
      { encoding: "buffer", maxBuffer: 2000000, timeout: 60000 },
    );
    if (pcm.length < 1600) continue;
    const results = await page.evaluate(
      (s) =>
        globalThis.recognize(
          new Float32Array(
            Uint8Array.from(atob(s), (x) => x.charCodeAt(0)).buffer,
          ),
        ),
      pcm.toString("base64"),
    );
    for (const part of results) {
      const mid = begin + (part.start + part.end) / 2;
      if (mid < at || mid >= at + 26 || !part.text.trim()) continue;
      const startMs = Math.round((begin + part.start) * 1000),
        endMs = Math.round(Math.min(duration, begin + part.end) * 1000);
      if (endMs > startMs)
        units.push({ text: part.text.trim(), startMs, endMs });
    }
  }
  if (!units.length) throw Error("No timed speech detected.");
  const analysisId = "browser-" + mode + "-" + assetSha256.slice(0, 20);
  const output =
    mode === "sano"
      ? { alignment: "chunk", cues: units }
      : {
          alignment: "word",
          words: units.map(({ startMs, endMs, text }, i) => ({
            id: analysisId + "-" + i,
            start: startMs * 240,
            end: endMs * 240,
            text,
          })),
        };
  await mkdir(directory, { recursive: true, mode: 0o700 });
  const path = join(directory, mode === "sano" ? "rough.json" : "words.json");
  await writeFile(
    path,
    JSON.stringify(
      { assetId: "render", assetSha256, analysisId, ...output },
      null,
      2,
    ),
    { mode: 0o600, flag: "wx" },
  );
  console.log(
    JSON.stringify({
      mode,
      path,
      count: units.length,
      alignment: output.alignment,
    }),
  );
} finally {
  await browser.close();
}
