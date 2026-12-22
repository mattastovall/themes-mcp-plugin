import { recoveryArchive } from "./recovery-archive.mjs";
// Run with Bun on the user's own computer. A ticket is a bearer secret, never an argument.
import { createHash, randomUUID } from "node:crypto";
import { access, mkdir, mkdtemp, readFile, rm, statfs, writeFile } from "node:fs/promises";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";

const home = join(homedir(), ".local/share/themes-render");
const device = join(home, "device-id");
const cli = Bun.which("themes-render") || join(homedir(), ".local/bin/themes-render");
const uuid = /^[\da-f]{8}-(?:[\da-f]{4}-){3}[\da-f]{12}$/i;

async function check(pair) {
  if (!["darwin", "linux"].includes(process.platform)) throw Error("Use a supported Mac or Linux desktop.");
  const chrome = [
    process.env.CHROME_BIN,
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    Bun.which("chromium"),
    Bun.which("chromium-browser"),
    Bun.which("google-chrome"),
  ];
  const executable = async (p) =>
    p &&
    (await access(p, 1).then(
      () => true,
      () => false,
    ));
  if (!(await executable(cli))) throw Error("Themes Renderer is missing. Ask before installing.");
  const version = Bun.spawn([cli, "--help"], { stdout: "pipe", stderr: "ignore" });
  const help = await new Response(version.stdout).text();
  if ((await version.exited) || !help.includes("--fetch-media") || !help.includes("OUTPUT.mp4"))
    throw Error("Update Themes Renderer with permission.");
  if (!(await Promise.all(chrome.map(executable))).some(Boolean))
    throw Error("Chrome or Chromium is required.");
  const ffmpeg = process.env.FFMPEG_BIN || Bun.which("ffmpeg");
  if (!(await executable(ffmpeg))) throw Error("FFmpeg is required.");
  const enc = Bun.spawn([ffmpeg, "-hide_banner", "-encoders"], { stdout: "pipe", stderr: "ignore" });
  const codecs = await new Response(enc.stdout).text();
  if ((await enc.exited) || !codecs.includes("libx264") || !codecs.includes(" aac "))
    throw Error("H.264 and AAC encoding are required.");
  const fs = await statfs(tmpdir());
  if (fs.bavail * fs.bsize < 1024 ** 3) throw Error("Free at least 1 GiB for the render.");
  let id = await readFile(device, "utf8").catch((e) => {
    if (e.code !== "ENOENT") throw e;
    return null;
  });
  if (pair && !id) {
    await mkdir(home, { recursive: true, mode: 0o700 });
    id = randomUUID();
    await writeFile(device, id, { mode: 0o600, flag: "wx" });
  }
  if (id && !uuid.test(id)) throw Error("Invalid local device identity.");
  return {
    deviceId: id || randomUUID(),
    paired: !!id,
    label: process.platform === "darwin" ? "This Mac" : "This Linux computer",
    ready: true,
  };
}

async function run() {
  const capabilities = await check(false);
  const { exportId, token, deviceId } = await Bun.stdin.json();
  if (
    ![exportId, token, deviceId].every((v) => typeof v === "string" && uuid.test(v)) ||
    (capabilities.paired && capabilities.deviceId !== deviceId)
  )
    throw Error("Invalid ticket or wrong device.");
  const post = async (action, fields = {}) => {
    const response = await fetch("https://www.themegen.ai/api/story-production/recovery/" + exportId, {
      method: "POST",
      redirect: "error",
      headers: { authorization: "Bearer " + token, "content-type": "application/json" },
      body: JSON.stringify({ action, ...fields }),
      signal: AbortSignal.timeout(120000),
    });
    if (!response.ok)
      throw Error("Recovery " + action + " failed (" + response.status + "). Refresh the production.");
    return response.json();
  };
  const dir = await mkdtemp(join(tmpdir(), "themes-recovery-"));
  const input = join(dir, "cut.adcut"),
    out = join(dir, "render.mp4");
  let timer,
    child,
    stopped = false;
  const controller = new AbortController();
  const stop = () => {
    controller.abort();
    stopped = true;
    child?.kill();
  };
  process.once("SIGINT", stop);
  process.once("SIGTERM", stop);
  try {
    const snapshot = await post("download");
    timer = setInterval(() => post("heartbeat").catch(stop), 15000);
    const archive = await recoveryArchive(snapshot, controller.signal);
    const fs = await statfs(dir);
    if (fs.bavail * fs.bsize < archive.size + 1024 ** 3) throw Error("Free more space for this render.");
    await writeFile(input, await archive.bytes(), { flag: "wx", mode: 0o600 });
    if (stopped) throw Error("Stopped.");
    console.error("Rendering the saved revision…");
    child = Bun.spawn([cli, input, out], {
      stdin: "ignore",
      stdout: "ignore",
      stderr: "ignore",
      cwd: dir,
    });
    const code = await child.exited;
    child = null;
    clearInterval(timer);
    if (code || stopped) throw Error("Local rendering stopped. Check source codecs, device and connection.");
    const bytes = await readFile(out);
    const proof = { bytes: bytes.length, sha256: createHash("sha256").update(bytes).digest("hex") };
    const receipt = JSON.parse(await readFile(out + ".themes.json", "utf8"));
    if (proof.sha256 !== receipt.sha256 || receipt.revision !== snapshot.document.revision)
      throw Error("Render receipt mismatch.");
    const { url } = await post("upload", proof);
    const dest = new URL(url);
    if (
      dest.protocol !== "https:" ||
      !/(^|\.)[a-f0-9]{32}\.r2\.cloudflarestorage\.com$/.test(dest.hostname) ||
      !dest.searchParams.has("X-Amz-Signature") ||
      stopped
    )
      throw Error("Upload unavailable.");
    console.error("Uploading and verifying the MP4…");
    const upload = await fetch(dest, {
      method: "PUT",
      headers: { "Content-Type": "video/mp4", "If-None-Match": "*" },
      redirect: "error",
      body: bytes,
      signal: AbortSignal.timeout(240000),
    });
    if (!upload.ok || stopped) throw Error("Upload failed or canceled.");
    return await post("complete", proof);
  } catch (error) {
    await post("abort").catch(() => {});
    throw error;
  } finally {
    clearInterval(timer);
    process.off("SIGINT", stop);
    process.off("SIGTERM", stop);
    await rm(dir, { recursive: true, force: true });
  }
}
try {
  const action = process.argv[2];
  if (!["check", "pair", "run"].includes(action)) throw Error("Choose check, pair or run.");
  console.log(JSON.stringify(action === "run" ? await run() : await check(action === "pair")));
} catch (error) {
  console.error(
    /^(Use |Themes |Update Themes|Chrome |FFmpeg|H.264|Free |Invalid |Recovery |Stopped|Local rendering|Render receipt|Source |Upload )/.test(
      error.message,
    )
      ? error.message
      : "Recovery unavailable. Refresh the production.",
  );
  process.exitCode = 1;
}
