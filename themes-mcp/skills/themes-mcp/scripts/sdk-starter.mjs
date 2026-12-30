// Resolve relative to this installed plugin, even outside a Themes checkout.
import { copyFileSync, constants, existsSync, readFileSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";

const [input, output] = process.argv.slice(2);
if (!input || !output?.endsWith(".html")) throw Error("Expected starter ID or selected.offline and a new .html file");
const match = input.match(/^https:\/\/www\.themegen\.ai\/creative\/(1\.2\.1|1\.8\.0)\/([a-z0-9-]+)\.offline\.html$/);
const id = match?.[2] ?? input;
const version = id === "product-film" ? "1.8.0" : "1.2.1";
if (!/^[a-z0-9-]+$/.test(id) || (match && version !== match[1])) throw Error("No matching pinned SDK version");
const base = new URL("../../../starters/", import.meta.url);
const source = fileURLToPath(new URL(id + ".html", base));
const scene = new URL(id + ".js", base);
if (!existsSync(source) || !existsSync(scene)) throw Error("Missing bundled starter. Use the exact selected.offline URL.");
if (!readFileSync(source).includes(readFileSync(scene))) throw Error("Bundled scene and player differ");
copyFileSync(source, output, constants.COPYFILE_EXCL);
const editable = resolve(output);
const canvas = readFileSync(scene, "utf8").match(/engine["']?:\s*["']canvas["']/);
const render = fileURLToPath(new URL("./canvas-render.mjs", import.meta.url));
console.log(JSON.stringify({ id, version, source, editable,
  ...(canvas && { silentCanvasExport: [process.execPath, render, editable, "NEW.mp4"],
    note: "After editing, run this argument list from a project with Playwright and FFmpeg. No native canvas module required." })
}));
