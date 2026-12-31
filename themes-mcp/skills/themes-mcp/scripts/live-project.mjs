// Local, one-way publication. The browser can read immutable versions and
// acknowledge its own view. Only the local writer can advance the project.
import { randomBytes, createHash } from "node:crypto";
import { createReadStream, constants } from "node:fs";
import { copyFile, link, mkdir, readFile, readdir, realpath, rename, rm, stat, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import { homedir } from "node:os";
import { basename, join, resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { spawn } from "node:child_process";
import { pipeline } from "node:stream/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { liveAssets } from "./live-assets.mjs";
import { editorFile } from "./editor-file.mjs";

const root = join(homedir(), ".themes", "live-v1");
const key = () => randomBytes(32).toString("hex");
const hash = value => createHash("sha256").update(value).digest("hex");
const thread = () => hash(process.env.CODEX_THREAD_ID || process.cwd());
const secret = { mode: 0o600, flag: "wx" };
const read = async file => JSON.parse(await readFile(file, "utf8"));
const optional = async file => {
  try { return await read(file); } catch (e) { if (e.code !== "ENOENT") throw e; }
};
function folder(id) {
  if (!/^[0-9a-f]{64}$/.test(id)) throw Error("Invalid project or session");
  return join(root, id);
}
async function atomic(path, data, exclusive = false) {
  const temp = path + "." + key();
  try {
    await writeFile(temp, JSON.stringify(data), secret);
    if (exclusive) await link(temp, path);
    else await rename(temp, path);
  } finally { await rm(temp, {force:true}); }
}
const metadata = (id, version) => join(folder(id), version + ".json");
const snapshot = (id, digest) => join(folder(id), digest + ".themes");
const channel = (id, session) => {
  if (!/^[a-f0-9]{64}$/.test(session)) throw Error("Invalid session");
  return join(folder(id), "link-" + session);
};
async function versions(id) {
  return (await readdir(folder(id))).filter(f => /^\d+\.json$/.test(f))
    .map(f => parseInt(f,10)).sort((a,b) => b-a);
}
export async function head(id) {
  const [version] = await versions(id);
  return version ? read(metadata(id, version)) : null;
}
async function bind(file, id) {
  const path = join(root, "path-" + hash(await realpath(file)));
  try { await atomic(path, { id }, true); } catch (e) {
    if (e.code !== "EEXIST") throw e;
    return (await read(path)).id;
  }
  return id;
}

export async function publish(id, expected, file) {
  const name = basename(file);
  if (!/^[^/\\]+\.themes$/i.test(name) || !(await stat(file)).isFile()) throw Error("Expected a .themes file");
  await mkdir(folder(id), { recursive: true, mode: 0o700 });
  const temp = snapshot(id, key());
  try {
    await copyFile(file, temp, constants.COPYFILE_FICLONE | constants.COPYFILE_EXCL);
    const { sha256, layers, seconds, fps } = await editorFile(temp);
    const bytes = (await stat(temp)).size;
    const prior = await head(id);
    if (prior?.sha256 === sha256) return prior;
    const version = (prior?.version ?? 0) + 1;
    if (expected !== version - 1) throw Error("Stale base. Review the current head before publishing.");
    try { await link(temp, snapshot(id, sha256)); }
    catch (e) { if (e.code !== "EEXIST") throw e; }
    const next = { version, sha256, bytes, name, layers, seconds, fps, parent: prior?.sha256 ?? null };
    // The exclusive link is the commit point. Two processes cannot both win.
    try { await atomic(metadata(id, version), next, true); }
    catch (e) {
      if (e.code !== "EEXIST") throw e;
      const winner = await head(id);
      if (winner.sha256 === sha256) return winner;
      throw Error("Stale base. Another publisher won.");
    }
    await bind(file, id);
    return next;
  } finally { await rm(temp, {force:true}); }
}

const origins = new Set(["https://www.themegen.ai", "https://themegen.ai"]);
const idle = 30 * 60 * 1000;
export async function serve(id, session, loadAsset) {
  const assets = liveAssets(loadAsset);
  const base = channel(id, session);
  const descriptor = base + ".themes-live";
  const ticket = key(), token = key();
  const started = Date.now();
  let last = started, tab, active = 0, port;
  const server = createServer(async (req,res) => {
    const origin = req.headers.origin;
    const reply = (code, data = {}) => {
      res.writeHead(code, {"Content-Type":"application/json"});
      res.end(JSON.stringify(data));
    };
    const host = "127.0.0.1:" + port;
    if (req.headers.host !== host) return reply(403);
    if (req.method === "GET") return assets(req,res);
    if (origin !== "http://"+host && !origins.has(origin)) return reply(403);
    res.setHeader("Access-Control-Allow-Origin",origin);
    res.setHeader("Access-Control-Allow-Methods","POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers","Authorization, Content-Type");
    res.setHeader("Access-Control-Allow-Private-Network","true");
    res.setHeader("Cache-Control","no-store");
    res.setHeader("X-Content-Type-Options","nosniff");
    if (req.method === "OPTIONS") return reply(204);
    if (req.method !== "POST") return reply(405);
    const pairing = req.url === "/themes-live/pair";
    if (req.headers.authorization !== "Bearer " + (pairing ? ticket : token)) return reply(403);
    active++;
    try {
      let raw = "";
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 4096) return reply(413);
      }
      const body = JSON.parse(raw);
      if (body.project !== id || !/^[a-f0-9-]{36}$/.test(body.tab)) return reply(400);
      if (pairing) {
        if (tab || Date.now()-started > 300000) return reply(403);
        tab = body.tab;
        await rm(descriptor, { force:true });
        return reply(200,{ token });
      }
      if (tab !== body.tab) return reply(403);
      last = Date.now();
      if (req.url === "/themes-live/disconnect") {
        reply(200); server.close(); return;
      }
      if (req.url === "/themes-live/head") {
        const current = await head(id);
        if (Number.isSafeInteger(body.version)) {
          const {version, sha256, state, visible, frame} = body;
          const presented = state === "presented" && visible === true && !!frame?.documentDigest &&
            Number.isSafeInteger(frame.tick) && frame.tick >= 0;
          await atomic(base + ".view", { tab, version, sha256, state, visible, presented,
            frame: presented ? frame : undefined, time: Date.now() });
        }
        return reply(200,current);
      }
      if (req.url === "/themes-live/history") {
        const rows = (await versions(id)).slice(0,100);
        return reply(200,await Promise.all(rows.map(n => read(metadata(id,n)))));
      }
      if (req.url === "/themes-live/archive" && Number.isSafeInteger(body.version)) {
        const row = await read(metadata(id,body.version));
        res.writeHead(200,{"Content-Type":"application/octet-stream","Content-Length":row.bytes});
        await pipeline(createReadStream(snapshot(id,row.sha256)), res);
        return;
      }
      reply(404);
    } catch { if (!res.headersSent) reply(400); else res.destroy(); }
    finally { active--; }
  });
  server.requestTimeout = 15000;
  await new Promise((done, reject) => server.once("error",reject).listen(0,"127.0.0.1",done));
  port = server.address().port;
  const info = { pid: process.pid, port, session, descriptor, editorUrl: "http://127.0.0.1:"+port+"/edit/project" };
  await atomic(descriptor,{format:"themes-live/1",port,project:id,ticket});
  await atomic(base + ".info",info);
  const timer = setInterval(async () => {
    if (!active && (Date.now()-last > (tab ? idle : 300000) || await optional(base+".stop"))) server.close();
  },2000);
  server.once("close", async () => {
    clearInterval(timer);
    await Promise.all([".info",".themes-live",".stop",".view"].map(ext => rm(base+ext,{force:true})));
  });
  return { server, info };
}

export async function status(id,session) {
  const base = channel(id,session);
  const info = await optional(base+".info");
  const view = await optional(base+".view");
  const current = await head(id);
  const recent = info && view && Date.now()-view.time < 5000;
  const displayed = !!(recent && view.presented && current.version === view.version && current.sha256 === view.sha256);
  return {project:id,session, head:current, pid:info?.pid, port:info?.port, editorUrl:info?.editorUrl, view, displayed};
}

async function open(file, explicit) {
  await mkdir(root,{recursive:true,mode:0o700});
  const id = explicit || await bind(file,key());
  await mkdir(folder(id),{recursive:true,mode:0o700});
  const current = await head(id) || await publish(id,0,file);
  const binding = join(folder(id),"thread-" + thread());
  await atomic(join(root,"current-" + thread()),{id});
  const saved = await optional(binding);
  if (saved) {
    const state = await status(id,saved.session);
    if (state.pid && state.view && Date.now()-state.view.time < 15000) return state;
  }
  const session = key(), base = channel(id,session);
  const helper = spawn(process.execPath,[fileURLToPath(import.meta.url),"serve",id,session],{
    stdio:"ignore", detached:true, cwd:folder(id), env:{HOME:homedir(),PATH:process.env.PATH}
  });
  helper.unref();
  for (let i=0;i<100;i++) {
    const info = await optional(base+".info");
    if (info) {
      await atomic(binding,{session});
      return {project:id,head:current,...info,displayed:false};
    }
    await sleep(100);
  }
  throw Error("Local companion did not start");
}

async function run([action,id,arg,file]) {
  if (action === "serve") { await serve(id,arg); return; }
  if (action === "current") {
    const current = await optional(join(root,"current-" + thread()));
    if (!current) return {connected:false};
    const {session} = await read(join(folder(current.id),"thread-" + thread()));
    const state = await status(current.id,session);
    return {...state, archive:snapshot(current.id,state.head.sha256)};
  }
  if (action === "open") return open(resolve(id));
  if (action === "attach") {
    const row = await head(id);
    return open(snapshot(id,row.sha256),id);
  }
  if (action === "publish") return publish(id,Number(arg),resolve(file));
  if (action === "history") return Promise.all((await versions(id)).map(n => read(metadata(id,n))));
  if (action === "stop") return atomic(channel(id,arg)+".stop",true);
  if (action === "status") return status(id,arg);
  if (action === "wait") {
    const version = Number(file);
    for(let i=0;i<120;i++) {
      const state = await status(id,arg);
      if (state.head.version !== version) throw Error("Requested version is not current");
      if (state.displayed) return state;
      if (state.view?.state === "conflict" && Date.now()-state.view.time < 5000)
        throw Error("Saved. Editor has local edits waiting for review.");
      await sleep(500);
    }
    throw Error("Saved. No matching visible frame acknowledgment.");
  }
  throw Error("Use open FILE, publish PROJECT BASE_VERSION FILE, attach PROJECT, history PROJECT, status|stop PROJECT SESSION, wait PROJECT SESSION VERSION");
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await run(process.argv.slice(2));
    if (result) console.log(JSON.stringify(result));
  } catch (e) { console.error(e.message); process.exitCode = 1; }
}
