// Offline .themes review for Fields rigs and 3D sweeps. This module only runs in its own Node
// process. The editor provides the document reader, Fields evaluator and Skia.
import { createHash } from "node:crypto";
import { gunzipSync } from "node:zlib";
import { mkdtemp, writeFile, readFile, rm, link } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { existsSync, realpathSync } from "node:fs";
import { pathToFileURL, fileURLToPath } from "node:url";
import { spawn } from "node:child_process";
import { pipeline } from "node:stream/promises";
import { once } from "node:events";

export async function loadRuntime() {
  const bytes = gunzipSync(
    await readFile(new URL("./rig-runtime.mjs.gz", import.meta.url)),
  );
  const dir = await mkdtemp(join(tmpdir(), "themes-rig-"));
  try {
    const path = join(dir, "editor.mjs");
    await writeFile(path, bytes, { mode: 0o600, flag: "wx" });
    return await import(pathToFileURL(path).href);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

// The editor's software surface flushes a full unpremultiplied RGBA buffer.
// Copy it before Skia frees the surface. Keep pixels available for the cache.
class Pixels {
  constructor(data, width, height) {
    Object.assign(this, { data, width, height });
  }
}
class Surface {
  constructor(width, height) {
    Object.assign(this, { width, height });
  }
  getContext(kind) {
    if (kind !== "2d") throw Error("This rig needs a WebGL renderer");
    return this;
  }
  putImageData(image, x, y) {
    if (x || y || image.width !== this.width || image.height !== this.height)
      throw Error("Unexpected partial raster");
    this.data = new Uint8Array(image.data);
  }
  drawImage(image, ...args) {
    // Inter's atlas copies and point-text crops are unscaled rectangles.
    const [sx, sy, w, h, dx, dy, dw, dh] =
      args.length === 2
        ? [0, 0, image.width, image.height, ...args, image.width, image.height]
        : args;
    if (
      !image.data ||
      w !== dw ||
      h !== dh ||
      ![sx, sy, w, h, dx, dy].every(Number.isInteger)
    )
      unsupported("Scaled source raster");
    this.data ??= new Uint8Array(this.width * this.height * 4);
    const start = Math.max(0, -dx, -sx),
      end = Math.min(w, this.width - dx, image.width - sx);
    if (end <= start) return;
    for (
      let row = Math.max(0, -dy, -sy);
      row < Math.min(h, this.height - dy, image.height - sy);
      row++
    ) {
      const i = 4 * ((row + sy) * image.width + sx);
      this.data.set(
        image.data.subarray(i + start * 4, i + end * 4),
        4 * ((row + dy) * this.width + dx + start),
      );
    }
  }
  getImageData(x, y, width, height) {
    if (x || y || width !== this.width || height !== this.height || !this.data)
      throw Error("Unsupported crop");
    return new Pixels(this.data, width, height);
  }
}
const unsupported = (what) => {
  throw Error(
    what +
      " requires the full Themes renderer. Set THEMES_RENDER_BIN to a current renderer if available.",
  );
};

// Parallel auditions in one Node process share these two host adapters.
let users = 0,
  prior;
export async function* frames(...args) {
  if (users++ === 0) {
    prior = [globalThis.OffscreenCanvas, globalThis.ImageData];
    globalThis.OffscreenCanvas = Surface;
    globalThis.ImageData = Pixels;
  }
  try {
    yield* renderFrames(...args);
  } finally {
    if (--users === 0) {
      for (const [i, name] of ["OffscreenCanvas", "ImageData"].entries()) {
        if (prior[i] === undefined) delete globalThis[name];
        else globalThis[name] = prior[i];
      }
    }
  }
}
async function* renderFrames(
  api,
  doc,
  comp,
  count,
  media,
  selected,
  samples,
  options = {},
) {
  const raster = await api.Rasterizer.create(),
    k = raster.kit;
  raster.strictEffects = !!options.strict;
  raster.onEffectSource = options.onEffectSource;
  const { width, height, fps } = comp;
  const surface = k.MakeSurface(width, height);
  if (!surface) throw Error("Could not allocate review surface");
  const canvas = surface.getCanvas(),
    paint = new k.Paint();
  const info = {
    width,
    height,
    alphaType: k.AlphaType.Unpremul,
    colorType: k.ColorType.RGBA_8888,
    colorSpace: k.ColorSpace.SRGB,
  };
  // CanvasKit normally copies the browser canvas through document.createElement.
  // These software surfaces already hold the exact RGBA bytes.
  k.MakeImageFromCanvasImageSource = ({ width, height, data }) =>
    k.MakeImage({ ...info, width, height }, data, 4 * width);
  // The editor clears to the composition RGBA directly. Only Fields paint
  // colors are converted from linear to sRGB inside the shared rasterizer.
  const background = k.Color4f(...comp.background);
  try {
    const images = new Map();
    let budget = 32 * 1024 * 1024;
    for (const asset of Object.values(doc.assets)) {
      if (asset.kind !== "image" || !media.has(asset.sha256)) continue;
      const { width, height, sha256: id } = asset;
      budget -= width * height;
      if (budget < 0) unsupported("Large artwork");
      const source = k.MakeImageFromEncoded(
        new Uint8Array(await media.get(id).arrayBuffer()),
      );
      if (!source) unsupported("Image " + asset.id);
      try {
        if (source.width() !== width || source.height() !== height)
          unsupported("Image orientation");
        const pixels = new Surface(width, height);
        pixels.data = source.readPixels(0, 0, { ...info, width, height });
        if (!pixels.data) unsupported("Image pixels");
        images.set(asset.id, { id, revision: id, width, height, pixels });
      } finally {
        source.delete();
      }
    }
    function sourceAt(layer, time) {
      if (layer.content.kind === "media") {
        const image = images.get(layer.content.assetId);
        if (!image) unsupported("Media " + layer.id);
        return image;
      }
      if (!["shape", "text"].includes(layer.content.kind))
        unsupported(layer.content.kind);
      return raster.resolve(layer, time);
    }
    for (let i = 0; i < (selected?.length ?? count); i++) {
      const n = selected?.[i] ?? i;
      const started = performance.now();
      const tick = Math.floor(
        (n * doc.ticksPerSecond * fps.denominator) / fps.numerator,
      );
      canvas.clear(background);
      raster.beginVisualFrame();
      for (const id of comp.layerOrder) {
        const src = comp.layers[id];
        if (
          src.hidden ||
          tick < src.start ||
          tick >= src.start + src.duration ||
          src.content.kind === "null"
        )
          continue;
        const layer = api.evaluateRelatedLayer(
          doc,
          doc.rootCompositionId,
          src,
          tick,
        );
        const time = tick - layer.start + (layer.animationOffset ?? 0);
        const {
          matrix: [a, b, c, d, x, y],
          opacity,
          reveal,
          spatial,
          projective,
        } = api.evaluateGeometry(comp, layer, tick);
        if (!opacity) continue;
        if (
          reveal ||
          spatial ||
          projective ||
          layer.effects?.length ||
          layer.masks?.length ||
          layer.matte ||
          layer.visualModifiers?.length ||
          layer.blend !== "normal"
        )
          unsupported("Compositing on " + id);
        const kind = layer.content.kind;
        const resolveLayerSourceRaster = (targetId, graphTick) => {
          const target = comp.layers[targetId];
          if (!target) unsupported("Artwork " + targetId);
          const at = Math.max(
            0,
            graphTick + layer.start - (layer.animationOffset ?? 0),
          );
          return sourceAt(
            { ...target, visualModifiers: undefined },
            Math.max(0, at - target.start + (target.animationOffset ?? 0)),
          );
        };
        const srcRaster =
          kind === "visualProgram"
            ? raster.resolveVisualLayerRaster(doc, layer, time, undefined, {
                resolveLayerSourceRaster,
              })
            : sourceAt(layer, time);
        const {
          pixels,
          localBounds: box = { x: 0, y: 0, width: 1, height: 1 },
        } = srcRaster;
        if (!pixels.data) unsupported("Empty raster on " + id);
        const image = k.MakeImage(
          { ...info, width: pixels.width, height: pixels.height },
          pixels.data,
          4 * pixels.width,
        );
        if (!image) throw Error("Could not paint " + id);
        canvas.save();
        try {
          canvas.concat([a, c, x, b, d, y, 0, 0, 1]);
          paint.setAlphaf(opacity);
          canvas.drawImageRectOptions(
            image,
            k.XYWHRect(0, 0, pixels.width, pixels.height),
            k.XYWHRect(box.x, box.y, box.width, box.height),
            k.FilterMode.Linear,
            k.MipmapMode.None,
            paint,
          );
        } finally {
          canvas.restore();
          image.delete();
        }
      }
      const rgba = Buffer.from(canvas.readPixels(0, 0, info));
      if (selected)
        samples.push({
          frame: n,
          renderMs: performance.now() - started,
          sha256: createHash("sha256").update(rgba).digest("hex"),
        });
      yield rgba;
    }
  } finally {
    paint.delete();
    surface.dispose();
    raster.dispose();
  }
}
export async function render(api, input, output, selected, options = {}) {
  const {
    document: doc,
    graph,
    media,
  } = options.project ?? (await api.readProject(input));
  if (graph) unsupported("Project choices");
  const comp = doc.compositions[doc.rootCompositionId];
  const { width, height, fps, duration } = comp;
  const rate = fps.numerator + "/" + fps.denominator;
  const count = Math.ceil(
    (duration * fps.numerator) / (doc.ticksPerSecond * fps.denominator),
  );
  if (count > 18000 || width * height > 8294400)
    unsupported("Long or oversized exports");
  const samples = [];
  if (
    selected &&
    (selected.length > 240 ||
      selected.some((n) => !Number.isSafeInteger(n) || n < 0 || n >= count))
  )
    throw Error("Choose up to 240 zero-based frames within the composition");
  const dir = await mkdtemp(join(dirname(output), ".rig-"));
  try {
    const movie = join(dir, "review.mp4");
    const child = spawn(
      "ffmpeg",
      [
        "-nostdin",
        "-v",
        "error",
        "-n",
        "-f",
        "rawvideo",
        "-pix_fmt",
        "rgba",
        "-s",
        width + "x" + height,
        "-r",
        rate,
        "-i",
        "pipe:0",
        "-an",
        "-vf",
        "pad=ceil(iw/2)*2:ceil(ih/2)*2",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "14",
        "-pix_fmt",
        "yuv420p",
        "-movflags",
        "+faststart",
        movie,
      ],
      { stdio: ["pipe", "ignore", "inherit"] },
    );
    const done = once(child, "close");
    try {
      const [, [code]] = await Promise.all([
        pipeline(
          frames(api, doc, comp, count, media, selected, samples, options),
          child.stdin,
        ),
        done,
      ]);
      if (code !== 0) throw Error("FFmpeg encoding failed");
      await link(movie, output);
    } finally {
      if (child.exitCode === null) child.kill();
      await done.catch(() => {});
    }
    return {
      output,
      renderer: "Themes Skia + Fields",
      audio: false,
      frames: selected?.length ?? count,
      ...(selected ? { samples } : {}),
      rate,
      revision: doc.revision,
    };
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}
async function main([input, output, ...rest]) {
  if (input === "--help")
    return console.log(
      "node rig-render.mjs INPUT.themes OUTPUT.mp4 [--frames 0,9,0] (silent Fields preview) or rig INPUT.themes [CHANGE.json OUTPUT.themes]",
    );
  const api = await loadRuntime();
  if (input === "rig")
    return console.log(JSON.stringify(await api.rigCommand([output, ...rest])));
  const selected =
    rest.length === 2 && rest[0] === "--frames" && /^\d+(,\d+)*$/.test(rest[1])
      ? rest[1].split(",").map(Number)
      : undefined;
  if (
    !input?.endsWith(".themes") ||
    !output?.endsWith(".mp4") ||
    (rest.length && !selected)
  )
    throw Error("Use --help");
  console.log(JSON.stringify(await render(api, input, output, selected)));
}
if (
  process.argv[1] &&
  !process.argv[1].startsWith("-") &&
  existsSync(process.argv[1]) &&
  realpathSync(fileURLToPath(import.meta.url)) === realpathSync(process.argv[1])
)
  main(process.argv.slice(2)).catch((error) => {
    const hint = {
      visual_instance_budget:
        "Limit each stream to 256 vectors/images or 100000 sprites. Count repeated artwork before stacking. Use dotGrid for particles or built-in dust.",
      visual_vertex_budget:
        "Limit the output to 4096 vertices including holes. Reduce samples or repeat one painted layer with r.layer(id).",
      visual_collection_identity:
        "Check repeated source IDs before sorting. Combine related paths in a single source first.",
    }[error.message];
    console.error(error.message, hint ?? "");
    process.exitCode = 1;
  });
