// For trusted local Themes Canvas scenes. No remote browser or server.
import { execFileSync, spawn } from "node:child_process";
import { createRequire } from "node:module";
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, linkSync, rmSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { pathToFileURL } from "node:url";
import { once } from "node:events";
import { pipeline } from "node:stream/promises";

const [input, target] = process.argv.slice(2);
if (!input || !target) throw Error("Expected SCENE.html NEW.mp4 or --node NEW_DIRECTORY");
const output = resolve(target);

function prepareNode() {
  // Reuse the pinned Shorts Studio native binding, never mutate the host project.
  mkdirSync(output, { mode: 0o700 });
  for (const file of ["package.json", "bun.lock"]) {
    copyFileSync(new URL("../../shorts-studio/" + file, import.meta.url), join(output, file));
  }
  execFileSync("bun", ["install", "--frozen-lockfile", "--ignore-scripts"], {
    cwd: output, stdio: ["ignore", "inherit", "inherit"]
  });
  const require = createRequire(join(output, "scene.cjs"));
  const { createCanvas, Path2D } = require("@napi-rs/canvas");
  const canvas = createCanvas(8, 8);
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#ed7123";
  ctx.fill(new Path2D("M0 0H8V8H0Z"));
  if (ctx.getImageData(3, 3, 1, 1).data.join() !== "237,113,35,255" ||
      canvas.toBuffer("image/png").readUInt32BE(0) !== 0x89504e47)
    throw Error("Canvas pixel or PNG check failed");
  return { directory: output, binding: require.resolve("@napi-rs/canvas"), node: process.version,
    usage: "Author .cjs in this directory with const {createCanvas, Path2D} = require('@napi-rs/canvas');" };
}

async function render() {
  if (!input.endsWith(".html") || !output.endsWith(".mp4") || existsSync(output))
    throw Error("Use a local SDK .html and a new .mp4 destination");
  const require = createRequire(import.meta.url);
  const paths = [process.cwd(), dirname(resolve(input)), resolve("packages/three")];
  let chromium;
  for (const name of ["playwright-core", "playwright"]) {
    try { chromium = require(require.resolve(name, { paths })).chromium; break; }
    catch (error) { if (error.code !== "MODULE_NOT_FOUND") throw error; }
  }
  if (!chromium) throw Error("Run from a project with Playwright or use Export in the offline HTML player.");
  const browser = await chromium.launch({ headless: true, chromiumSandbox: true,
    ...(existsSync(chromium.executablePath()) ? {} : { channel: "chrome" }) });
  let tmp;
  try {
    const page = await browser.newPage({ offline: true, serviceWorkers: "block" });
    const errors = [];
    page.on("pageerror", error => errors.push(error.message));
    await page.goto(pathToFileURL(resolve(input)).href);
    await page.waitForFunction(() => window.player?.canvas || document.querySelector("#error")?.textContent, null, {timeout:15000});
    const info = await page.evaluate(async () => {
      const { engine, frames, fps } = window.ThemesExample.settings;
      if (engine !== "canvas") throw Error("Use a 2D Canvas SDK starter");
      window.player.pause();
      await document.fonts.ready;
      const { width, height } = window.player.canvas;
      return { width, height, frames, fps };
    });
    const { width, height, frames, fps } = info;
    if (![width, height, frames].every(n => Number.isSafeInteger(n) && n > 0) ||
        width % 2 || height % 2 || !Number.isFinite(fps) || fps <= 0)
      throw Error("Use even dimensions, positive fps and a whole frame count");
    async function* pictures() {
      for (let i = 0; i < frames; i++) {
        const png = await page.evaluate(frame => {
          const p = window.player;
          p.seek(frame);
          if (p.frame !== frame) throw Error("Seek failed at frame " + frame);
          return p.canvas.toDataURL("image/png").split(",")[1];
        }, i);
        if (errors.length) throw Error(errors[0]);
        yield Buffer.from(png, "base64");
      }
    }
    tmp = mkdtempSync(join(dirname(output), ".themes-canvas-"));
    const movie = join(tmp, "render.mp4");
    const child = spawn("ffmpeg", ["-v","error","-nostdin","-f","image2pipe","-framerate",String(fps),
      "-i","pipe:0","-an","-c:v","libx264","-pix_fmt","yuv420p","-crf","15","-movflags","+faststart",movie],
      {stdio:["pipe","ignore","inherit"]});
    const [done, stream] = await Promise.allSettled([once(child,"close"),pipeline(pictures(), child.stdin)]);
    if (done.status === "rejected") throw done.reason;
    if (stream.status === "rejected") throw stream.reason;
    if (done.value[0] !== 0) throw Error("FFmpeg failed");
    const [v] = JSON.parse(execFileSync("ffprobe", ["-v","error","-count_frames","-of","json",
      "-show_entries","stream=nb_read_frames,width,height", movie])).streams;
    if (Number(v.nb_read_frames) !== frames || v.width !== width || v.height !== height)
      throw Error("Encoded frames differ from the SDK scene");
    linkSync(movie, output);
    return { output, ...info, silent:true };
  } finally {
    await browser.close();
    if (tmp) rmSync(tmp, {recursive:true,force:true});
  }
}
console.log(JSON.stringify(input === "--node" ? prepareNode() : await render()));
