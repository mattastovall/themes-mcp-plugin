// Serve only public native editor assets. No incoming credentials, session
// identifiers, query strings or project data are forwarded to the website.
const page = `<!doctype html><html class="dark" lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<meta name="referrer" content="no-referrer"><title>Themes · Live editor</title>
<link rel="stylesheet" href="/editor-runtime/live-editor.css">
<body><div id="root">Opening Themes editor…</div>
<script type="module" src="/editor-runtime/live-editor.js"></script></body></html>`;
const types = {js:"text/javascript",mjs:"text/javascript",css:"text/css",wasm:"application/wasm",
  woff2:"font/woff2",onnx:"application/octet-stream",txt:"text/plain"};

async function getPublicAsset(file, revision) {
  const response = await fetch("https://www.themegen.ai/editor-runtime/" + file + "?build=" + revision, {
    redirect:"error", cache:"no-store", signal:AbortSignal.timeout(file === "editor-build.txt" ? 4000 : 45000)
  });
  if (!response.ok || response.headers.get("content-type")?.includes("text/html"))
    throw Error("Editor asset unavailable");
  return Buffer.from(await response.arrayBuffer());
}

export function liveAssets(load = getPublicAsset) {
  let build;
  let checking;
  async function refresh() {
    // Generate the probe here. Never pass a local URL or project id upstream.
    const probe = crypto.randomUUID();
    let revision;
    try {
      revision = (await load("editor-build.txt", probe)).toString().trim();
      if (!/^[a-f0-9]{64}$/.test(revision)) throw Error("Invalid editor build");
    } catch {
      // Stay usable during outages. Older deployments have no build marker.
      if (build?.verified) return;
      build = { revision: probe, cache: new Map() };
      return;
    }
    if (build?.revision !== revision) build = { revision, verified: true, cache: new Map() };
  }
  return async (req,res) => {
    const path = req.url.split("?")[0];
    res.setHeader("X-Content-Type-Options","nosniff");
    res.setHeader("Cross-Origin-Resource-Policy","same-origin");
    res.setHeader("Cache-Control","no-store");
    if (path === "/edit/project") {
      checking ??= refresh().finally(() => { checking = undefined; });
      await checking;
      if (build.verified) res.setHeader("X-Themes-Editor-Build", build.revision);
      res.setHeader("Content-Security-Policy","default-src 'self'; script-src 'self' blob: 'wasm-unsafe-eval'; style-src 'self' 'unsafe-inline' blob:; connect-src 'self' blob: data:; font-src 'self' data: blob:; img-src 'self' data: blob:; media-src 'self' blob: data:; worker-src 'self' blob:; frame-ancestors 'none'; base-uri 'none'; object-src 'none'");
      res.writeHead(200, {"Content-Type":"text/html; charset=utf-8"});
      res.end(page);
      return;
    }
    const match = /^\/editor-runtime\/([a-zA-Z0-9_-][a-zA-Z0-9_.-]{0,100}\.([a-z0-9]+))$/.exec(path);
    if (!match || !Object.hasOwn(types,match[2])) { res.writeHead(404); res.end(); return; }
    const [,file,ext] = match;
    build ??= { revision: crypto.randomUUID(), cache: new Map() };
    const {cache, revision} = build;
    try {
      if (!cache.has(file)) cache.set(file,load(file, revision));
      const bytes = await cache.get(file);
      res.writeHead(200, {"Content-Type":types[ext],"Content-Length":bytes.length});
      res.end(bytes);
    } catch {
      cache.delete(file);
      res.writeHead(502);
      res.end();
    }
  };
}
