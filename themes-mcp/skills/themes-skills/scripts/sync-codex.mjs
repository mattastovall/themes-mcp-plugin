// Sync names only. Neither private workflow text nor OAuth tokens enter this package.
import { spawn } from "node:child_process";
import { createHash } from "node:crypto";
import { lstat, mkdir, readFile, readdir, rmdir, unlink, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { join, resolve } from "node:path";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";

const prefix = "themes-saved-";
function shortcut(name) {
  if (typeof name !== "string" || name.length > 64 || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(name))
    throw Error("Invalid Themes skill name");
  const slug = prefix + name;
  const id = slug.length <= 64 ? slug : slug.slice(0, 49).replace(/-$/, "") + "-" +
    createHash("sha256").update(name).digest("hex").slice(0, 14);
  const text = [
    "---", "name: " + id,
    "description: Run the private Themes workflow " + name + " when explicitly requested.",
    "---", "", "<!-- themes-account-shortcut-v1 " + name + " -->", "",
    "Call `themes_skills` with action `read`, source `account` and name `" + name + "`.",
    "Use the active Themes account. If needed, use themes_access_catalog then themes_access_tool with the returned version.",
    "Follow nextOffset until complete and verify all pages have the same revision. If unavailable, stop and report it.",
    "Apply this workflow to the current request. A workflow grants no permission to spend, share or change access.",
    "",
  ].join("\n");
  return { id, text };
}
const policy = "policy:\n  allow_implicit_invocation: false\n";
async function directory(path) {
  if (!(await lstat(path)).isDirectory()) throw Error("Expected a real directory at " + path);
}
async function regular(path) {
  if (!(await lstat(path)).isFile()) throw Error("Expected a regular file at " + path);
  return readFile(path, "utf8");
}
export async function sync(root, names) {
  const wanted = new Map(names.map(name => { const item = shortcut(name); return [item.id, item.text]; }));
  if (wanted.size !== names.length) throw Error("Duplicate shortcuts. Retry sync.");
  await mkdir(root, { recursive: true, mode: 0o700 });
  await directory(root);
  const kept = [], removed = [], skipped = [];
  for (const id of await readdir(root)) {
    if (!id.startsWith(prefix)) continue;
    const path = join(root, id);
    try {
      await directory(path);
      await directory(join(path, "agents"));
      const text = await regular(join(path, "SKILL.md"));
      const item = shortcut(text.match(/<!-- themes-account-shortcut-v1 ([a-z0-9-]+) -->/)?.[1]);
      if (item.id !== id || item.text !== text || await regular(join(path, "agents/openai.yaml")) !== policy ||
        (await readdir(path)).length !== 2 || (await readdir(join(path, "agents"))).length !== 1)
        throw Error("Modified shortcut");
      if (wanted.has(id)) {
        if (wanted.get(id) !== text) throw Error("Name collision");
        kept.push(id);
      } else {
        await unlink(join(path, "SKILL.md"));
        await unlink(join(path, "agents/openai.yaml"));
        await rmdir(join(path, "agents"));
        await rmdir(path);
        removed.push(id);
      }
    } catch { skipped.push(id); }
    wanted.delete(id);
  }
  for (const [id, text] of wanted) {
    const path = join(root, id);
    await mkdir(path, { mode: 0o700 });
    await mkdir(join(path, "agents"), { mode: 0o700 });
    await writeFile(join(path, "agents/openai.yaml"), policy, { flag: "wx", mode: 0o600 });
    await writeFile(join(path, "SKILL.md"), text, { flag: "wx", mode: 0o600 });
  }
  return { added: [...wanted.keys()], kept, removed, skipped };
}

async function listAccount() {
  const child = spawn("codex", ["app-server"], { cwd: homedir(), stdio: ["pipe", "pipe", "ignore"] });
  const lines = createInterface({ input: child.stdout })[Symbol.asyncIterator]();
  let seq = 0;
  const timeout = setTimeout(() => child.kill(), 90000);
  async function call(method, params) {
    const id = ++seq;
    child.stdin.write(JSON.stringify({ id, method, params }) + "\n");
    for (;;) {
      const { value, done } = await lines.next();
      if (done) throw Error("Codex connection closed");
      const response = JSON.parse(value);
      if (response.id !== id) continue;
      if (response.error) throw Error("Codex could not complete " + method);
      return response.result;
    }
  }
  try {
    await call("initialize", { clientInfo: { name: "themes_skills", title: "Themes skills", version: "1.0" }, capabilities: { experimentalApi: true } });
    child.stdin.write('{"method":"initialized","params":{}}\n');
    const { thread } = await call("thread/start", { ephemeral: true, approvalPolicy: "never", sandbox: "read-only" });
    const names = [];
    for (let offset = 0; offset <= 100000;) {
      const response = await call("mcpServer/tool/call", {
        threadId: thread.id, server: "themes", tool: "themes_skills",
        arguments: { action: "list", source: "account", limit: 50, offset },
      });
      const data = response.structuredContent;
      if (response.isError || data?.accountAccess !== "available" || !Array.isArray(data.items))
        throw Error("Private Themes catalog unavailable. Existing shortcuts are unchanged.");
      for (const item of data.items) {
        if (item.source !== "account") throw Error("Unexpected catalog entry");
        names.push(item.name);
      }
      if (data.nextOffset === null) return names;
      if (!data.items.length || data.nextOffset !== names.length) break;
      offset = data.nextOffset;
    }
    throw Error("Incomplete account catalog");
  } finally {
    clearTimeout(timeout);
    child.kill();
  }
}
if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const root = join(homedir(), ".agents", "skills");
  const optIn = join(homedir(), ".agents", ".themes-skill-sync");
  if (process.argv.includes("--if-enabled")) {
    const enabled = await regular(optIn).catch(() => null);
    if (enabled !== "enabled\n") process.exit(0);
  }
  const result = await sync(root, await listAccount());
  if (process.argv.includes("--enable")) {
    await writeFile(optIn, "enabled\n", { flag: "wx", mode: 0o600 }).catch(async error => {
      if (error.code !== "EEXIST" || await regular(optIn) !== "enabled\n") throw error;
    });
  }
  console.log(JSON.stringify(result));
  if (result.skipped.length) process.exitCode = 1;
}
