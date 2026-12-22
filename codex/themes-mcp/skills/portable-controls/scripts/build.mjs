// node build.mjs panel.json preview.html [trusted-template.html]
import { readFile, writeFile } from "node:fs/promises";
import { validatePanel, validatePresets } from "./controls.mjs";

const [source, out, template] = process.argv.slice(2);
if (!source || !out?.endsWith(".html"))
  throw new Error(
    "Usage: node build.mjs panel.json preview.html [trusted-template.html]",
  );
const spec = JSON.parse(await readFile(source, "utf8"));
const scene = !template && spec.preview?.kind === "scene";
if (!scene) {
  validatePanel(spec);
  validatePresets(spec);
}
const runtime = await readFile(
  new URL("./controls.mjs", import.meta.url),
  "utf8",
);
const css = await readFile(new URL("./theme.css", import.meta.url), "utf8");
const artwork = !template && spec.preview?.kind === "artwork";
const html = template
  ? await readFile(template, "utf8")
  : scene ? `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>body{margin:0;--panel-height:100dvh}</style><div id="scene"></div><!-- controls -->`
  : artwork ? `<!doctype html>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<style>
body{margin:0;background:var(--color-main);color:var(--color-11);font:14px Inter,system-ui,sans-serif}
main{--panel-height:100dvh;display:grid;grid-template-columns:minmax(0,1fr) clamp(330px,34%,450px)}
#controls{overflow:auto;min-height:0}
@media(max-width:640px){main{grid-template-columns:100%}}
</style>
<main><article aria-label="Live preview"></article><div id="controls"></div></main>
<!-- controls -->` : `<!doctype html>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>Controls</title>
<style>body{margin:0;background:var(--color-main);color:var(--color-11);font:14px Inter,sans-serif}main{max-width:420px;margin:auto}pre{padding:0 18px;white-space:pre-wrap;overflow-wrap:anywhere}</style>
<main><div id="controls"></div><pre></pre></main>
<script>window.preview=v=>document.querySelector('pre').textContent=JSON.stringify(v,null,2)</script>
<!-- controls -->`;
const marker = "<!-- controls -->";
if (html.split(marker).length !== 2)
  throw new Error("Expected one <!-- controls --> in template");
const script = `<style>${css}</style>
<script type="module">
document.documentElement.dataset.controlsTheme=new URLSearchParams(location.search).get("theme")==="light"?"light":"dark";
${runtime}
const spec=${JSON.stringify(spec).replaceAll("<", "\\u003c")};
document.title=spec.title;
${artwork ? await readFile(new URL("./frame-export.mjs", import.meta.url), "utf8") +
  await readFile(new URL("./artwork.mjs", import.meta.url), "utf8") +
  '\nwindow.preview=mountArtwork(document.querySelector("article"),spec.preview,spec.title);' : ""}
${scene ? await readFile(new URL("./frame-export.mjs", import.meta.url),"utf8") +
  "\nconst SCENE_CSS="+JSON.stringify(await readFile(new URL("./scene.css",import.meta.url),"utf8"))+";\n"+
  await readFile(new URL("./scene.mjs",import.meta.url),"utf8")+
  '\nwindow.panel=mountScene(document.getElementById("scene"),spec,{onChange:window.preview});'
  : "window.panel=mountControls(document.getElementById('controls'),spec,{standalone:true,onChange:window.preview,onApply:window.applySettings});"}
</script>`;
await writeFile(
  out,
  html.replace(marker, () => script),
  { flag: "wx" },
);
