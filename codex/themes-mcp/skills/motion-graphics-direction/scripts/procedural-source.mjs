// Explicit local, offline bake. This module is never imported by a player,
// by the project reader or by the web worker. No host Python fallback.
import { createHash, randomUUID } from "node:crypto";
import { execFileSync, spawnSync } from "node:child_process";
import { frames, loadRuntime } from "./rig-render.mjs";
import { effectRecipe, withRecipe, checkNames } from "./effect-core.mjs";

const digest = (bytes) => createHash("sha256").update(bytes).digest("hex");
const driver = String.raw`import json, sys
meta=json.loads(sys.stdin.buffer.readline())
scope={'__name__':'themes_recipe'}
exec(compile(meta['script'],'effect.py','exec'),scope)
size=meta['width']*meta['height']*4
for step in meta['steps']:
    data=sys.stdin.buffer.read(size)
    assert len(data)==size
    out=scope['render'](data,meta['width'],meta['height'],step['time'],step['controls'])
    if not isinstance(out,(bytes,bytearray)) or len(out)!=size:
        raise ValueError("render must return width * height * 4 bytes of RGBA")
    sys.stdout.buffer.write(out)
`;

function runPython(image, meta, rgba) {
  if (!/^sha256:[0-9a-f]{64}$/.test(image))
    throw Error("Choose a trusted local image by full Docker image ID");
  const [config] = JSON.parse(
    execFileSync("docker", ["image", "inspect", image], {
      timeout: 10000,
      encoding: "utf8",
    }),
  );
  if (config.Id !== image || Object.keys(config.Config.Volumes ?? {}).length)
    throw Error("Use a local image without volumes");
  const name = "themes-bake-" + randomUUID();
  const args = [
    "run",
    "--name",
    name,
    "--pull=never",
    "--rm",
    "-i",
    "--network=none",
    "--read-only",
    "--user=65534:65534",
    "--workdir=/",
    "--cap-drop=ALL",
    "--security-opt=no-new-privileges",
    "--memory=512m",
    "--memory-swap=512m",
    "--cpus=1",
    "--pids-limit=16",
    "--ulimit=cpu=25:26",
    "--ulimit=nofile=64:64",
    "--log-driver=none",
    "--env=OPENBLAS_NUM_THREADS=1",
    "--entrypoint=/usr/bin/python3",
    image,
    "-I",
    "-B",
    "-c",
    driver,
  ];
  const result = spawnSync("docker", args, {
    input: Buffer.concat([Buffer.from(JSON.stringify(meta) + "\n"), rgba]),
    timeout: 35000,
    killSignal: "SIGKILL",
    maxBuffer: rgba.length + 65536,
  });
  if (
    result.error ||
    result.status !== 0 ||
    result.stdout?.length !== rgba.length
  ) {
    const cleanup = spawnSync("docker", ["rm", "-f", name], {
      timeout: 10000,
      encoding: "utf8",
    });
    if (cleanup.status && !cleanup.stderr?.includes("No such container"))
      throw Error("Check cleanup of " + name);
    const reason = result.stderr
      ?.toString()
      .slice(-800)
      .replace(/[^\x20-\x7e\n]/g, "");
    throw Error(
      "Python bake failed: " +
        (result.error?.message ??
          (reason || "expected exact RGBA frame bytes")),
    );
  }
  return result.stdout;
}

function layout(width, height, count) {
  let best;
  for (let columns = 1; columns <= count; columns++) {
    const w = width * columns,
      h = height * Math.ceil(count / columns);
    if (
      w <= 8192 &&
      h <= 8192 &&
      w * h <= 16777216 &&
      (!best || w * h < best.w * best.h)
    )
      best = { w, h, columns };
  }
  if (!best)
    throw Error("Reduce bake duration or resolution to fit one 16 MP atlas");
  return best;
}
async function atlasPNG(api, bytes, width, height, { w, h, columns }) {
  const pixels = Buffer.alloc(w * h * 4);
  for (let frame = 0; frame < bytes.length / (4 * width * height); frame++) {
    for (let y = 0; y < height; y++) {
      const dest =
        4 *
        ((Math.floor(frame / columns) * height + y) * w +
          (frame % columns) * width);
      const src = 4 * (frame * height + y) * width;
      bytes.copy(pixels, dest, src, src + width * 4);
    }
  }
  const raster = await api.Rasterizer.create(),
    k = raster.kit;
  let image;
  try {
    image = k.MakeImage(
      {
        width: w,
        height: h,
        colorSpace: k.ColorSpace.SRGB,
        colorType: k.ColorType.RGBA_8888,
        alphaType: k.AlphaType.Unpremul,
      },
      new Uint8Array(pixels),
      w * 4,
    );
    return Buffer.from(image.encodeToBytes(k.ImageFormat.PNG, 100));
  } finally {
    image?.delete();
    raster.dispose();
  }
}

function attach(program, layerId, recipe) {
  if (program.outputNodeId === "cacheOutput") {
    if (
      !program.nodes.some(
        (n) => n.id === "cacheLayer" && n.params.layerId === layerId,
      )
    )
      throw Error("Cache graph changed");
    return withRecipe(program, recipe);
  }
  const nodes = [
    ...program.nodes,
    { id: "cacheLayer", op: "layerSource", params: { layerId }, inputs: {} },
    {
      id: "cacheImage",
      op: "repeat",
      inputs: { source: "cacheLayer" },
      params: { count: 1 },
    },
    {
      id: "cacheSlot",
      op: "capture",
      inputs: { source: "cacheImage" },
      params: { fields: { themesSampler: "1" } },
    },
    {
      id: "cacheOutput",
      op: "stack",
      inputs: { a: program.outputNodeId, b: "cacheSlot" },
      params: {},
    },
  ];
  return withRecipe({ ...program, nodes, outputNodeId: "cacheOutput" }, recipe);
}

export async function regenerate(
  input,
  rigId,
  output,
  { image, reviewedScript } = {},
) {
  if (!output.endsWith(".themes")) throw Error("Choose a new .themes project");
  const api = await loadRuntime();
  const { document: doc, graph, media, history } = await api.readProject(input);
  const compositionId = doc.rootCompositionId,
    comp = doc.compositions[compositionId];
  const layer = comp.layers[rigId + "-ink"],
    program = doc.visualPrograms[layer?.content.definitionId];
  const recipe = effectRecipe(program);
  if (
    graph ||
    recipe?.kind !== "python" ||
    !reviewedScript ||
    typeof reviewedScript !== "string" ||
    reviewedScript !== recipe.script
  )
    throw Error(
      "Review the exact Python source and supply reviewedScript for this flat project",
    );
  checkNames(recipe.uniforms);
  if (
    layer.animationOffset ||
    layer.transform.width.value !== comp.width ||
    layer.transform.height.value !== comp.height
  )
    throw Error(
      "Bake the untrimmed composition-sized source before transforming it",
    );
  const { width, height, fps } = comp;
  const interval = (doc.ticksPerSecond * fps.denominator) / fps.numerator;
  const selected = [],
    ticks = [];
  for (
    let frame = Math.ceil(layer.start / interval), at = layer.start;
    at < layer.start + layer.duration;
    frame++
  ) {
    if (selected.length >= 120) throw Error("Limit a bake to 120 frames");
    selected.push(frame);
    ticks.push(at - layer.start);
    at = Math.floor((frame + 1) * interval);
  }
  const atlas = layout(width, height, selected.length);
  const source = {
    ...comp,
    background: [0, 0, 0, 0],
    layerOrder: [layer.id],
    layers: {
      ...comp.layers,
      [layer.id]: {
        ...layer,
        hidden: false,
        transform: identity(width, height),
      },
    },
  };
  const steps = [],
    chunks = [];
  let attributes;
  for await (const rgba of frames(
    api,
    doc,
    source,
    selected.length,
    media,
    selected,
    [],
    {
      strict: true,
      onEffectSource(id, a) {
        if (id === layer.id) attributes = a;
      },
    },
  )) {
    const controls = Object.fromEntries(
      recipe.uniforms.map((n, i) => [n, attributes?.["themesU" + i]]),
    );
    if (!attributes || !Object.values(controls).every(Number.isFinite))
      throw Error("Missing source attributes");
    steps.push({ time: ticks[steps.length] / doc.ticksPerSecond, controls });
    chunks.push(rgba);
    attributes = undefined;
  }
  const bytes = Buffer.concat(chunks);
  const meta = { width, height, steps, script: reviewedScript };
  const rendered = runPython(image, meta, bytes);
  const png = await atlasPNG(api, rendered, width, height, atlas);
  const sha256 = digest(png),
    assetId = "cache-" + sha256,
    layerId = rigId + "-frames";
  const old = comp.layers[layerId];
  if (
    old &&
    (old.content.kind !== "media" ||
      !old.hidden ||
      !recipe.cache ||
      old.content.assetId !== "cache-" + recipe.cache.sha256 ||
      program.outputNodeId !== "cacheOutput")
  )
    throw Error("Cache layer name in use");
  recipe.cache = {
    sha256,
    image,
    ticks,
    columns: atlas.columns,
    sourceHash: digest(bytes),
    settingsHash: digest(JSON.stringify(meta)),
  };
  const asset = {
    id: assetId,
    kind: "image",
    mime: "image/png",
    name: recipe.name + " frames",
    width: atlas.w,
    height: atlas.h,
    sha256,
    duration: 0,
  };
  const cached = {
    id: layerId,
    name: asset.name,
    hidden: true,
    locked: false,
    start: layer.start,
    duration: layer.duration,
    blend: "normal",
    effects: [],
    transform: identity(asset.width, asset.height),
    content: {
      kind: "media",
      assetId,
      sourceStart: 0,
      rate: { numerator: 1, denominator: 1 },
    },
  };
  const operations = [
    { type: "putAsset", asset },
    { type: "putLayer", compositionId, layer: cached },
    { type: "putVisualProgram", program: attach(program, layerId, recipe) },
  ];
  if (
    old &&
    old.content.assetId !== assetId &&
    !Object.values(doc.compositions).some((c) =>
      Object.values(c.layers).some(
        (l) => l !== old && l.content.assetId === old.content.assetId,
      ),
    )
  )
    operations.push({ type: "removeAsset", assetId: old.content.assetId });
  const next = await api.applyRig(doc, { operations });
  media.set(sha256, new Blob([png], { type: asset.mime }));
  const projectHash = await api.saveProject(
    output,
    next,
    media,
    graph,
    history,
  );
  return { output, projectHash, frames: steps.length, sha256 };
}

function identity(width, height) {
  return Object.fromEntries(
    Object.entries({
      x: 0,
      y: 0,
      width,
      height,
      rotation: 0,
      scaleX: 1,
      scaleY: 1,
      opacity: 1,
    }).map(([k, value]) => [k, { value, keys: [] }]),
  );
}
