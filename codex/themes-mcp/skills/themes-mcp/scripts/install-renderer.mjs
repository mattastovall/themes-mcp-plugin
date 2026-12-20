// Run with Bun. --check performs no writes or network requests.
import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { access, chmod, lstat, mkdir, mkdtemp, rm, symlink } from "node:fs/promises";
import { constants } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";

const url = "https://github.com/mattastovall/themes-mcp-plugin/releases/download/renderer-v1.0.0/themes-render-1.0.0.tar.gz";
const sha256 = "c58bd7698378555fe9ac00ab99de666c2cd3cb0d9a48337eb96b03a51198edef";
const prefix = join(homedir(), ".local");
const bin = join(prefix, "bin", "themes-render");
const share = join(prefix, "share", "themes-render");
const executable = async path => path && await access(path, constants.X_OK).then(() => true, () => false);

async function main() {
  const [flag, ...extra] = process.argv.slice(2);
  if (extra.length || !["--check", "--consent"].includes(flag))
    throw Error("Run --check first. Use --consent only after the user agrees to install Themes Renderer.");
  if (!["darwin", "linux"].includes(process.platform)) throw Error("Requires macOS or Linux.");
  const current = Bun.which("themes-render") || (await executable(bin) ? bin : null);
  const chrome = [process.env.CHROME_BIN, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/chromium", "/usr/bin/chromium-browser", "/usr/bin/google-chrome"];
  const missing = [];
  if (!(await Promise.all(chrome.map(executable))).some(Boolean)) missing.push("Chrome or Chromium (or set CHROME_BIN)");
  if (!Bun.which("ffmpeg") && !await executable(process.env.FFMPEG_BIN || process.env.FFMPEG_PATH)) missing.push("FFmpeg");
  if (!current && !Bun.which("tar")) missing.push("tar");
  console.log(JSON.stringify({ current, missing, destination: bin }));
  if (flag === "--check" || current) return;
  if (missing.length) throw Error("Missing prerequisites. Nothing installed.");
  if (await lstat(bin).catch(e => { if (e.code !== "ENOENT") throw e; }))
    throw Error("Destination occupied. Nothing replaced.");
  const response = await fetch(url, { signal: AbortSignal.timeout(90000) });
  if (!response.ok) throw Error("Renderer download failed: HTTP " + response.status);
  const bytes = Buffer.from(await response.arrayBuffer());
  if (createHash("sha256").update(bytes).digest("hex") !== sha256)
    throw Error("Renderer checksum mismatch. Nothing installed.");
  await mkdir(join(prefix, "bin"), {recursive:true});
  await mkdir(share, {recursive:true});
  const dir = await mkdtemp(join(share, "release-"));
  try {
    execFileSync("tar", ["-xzf", "-", "-C", dir], {input:bytes});
    const cli = join(dir, "scripts/story-cut/themes-render");
    await chmod(cli, 0o755);
    execFileSync(cli, ["--help"], {timeout:10000});
    await symlink(cli, bin);
  } catch (error) {
    await rm(dir, {recursive:true, force:true});
    throw error;
  }
  console.log("Installed " + bin);
}
main().catch(error => { console.error(error.message); process.exitCode = 1; });
