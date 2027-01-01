import { projectEffect } from "./project-effect.mjs";
import { inspectArchitecture, organize } from "./project-architecture.mjs";
import { createHash, randomUUID } from "node:crypto";
import { openAsBlob } from "node:fs";
import { basename } from "node:path";
import { loadRuntime } from "../../motion-graphics-direction/scripts/rig-render.mjs";

const ticksPerSecond = 240000;
const positive = (n) => Number.isSafeInteger(n) && n > 0;
const smooth = [0.33, 0.33, 0.67, 0.67];

export async function writeTimeline(
  path,
  {
    name,
    width,
    height,
    fps,
    frames,
    assets = [],
    fonts = [],
    layers,
    markers = [],
    architecture = [],
    projectEffects = [],
    flatReason,
  },
) {
  const step = ticksPerSecond / fps;
  if (
    !path.endsWith(".themes") ||
    ![width, height, frames, fps, step].every(positive)
  )
    throw Error(
      "Expected a .themes path, positive dimensions and frame count, and an exact integer frame clock",
    );
  const comp = {
    id: "main",
    name,
    width,
    height,
    duration: frames * step,
    fps: { numerator: fps, denominator: 1 },
    background: [0, 0, 0, 1],
    markers: markers.map(({ frame, ...marker }) => {
      if (!Number.isSafeInteger(frame) || frame < 0 || frame >= frames)
        throw Error("Invalid marker frame " + marker.id);
      return { ...marker, time: frame * step };
    }),
    layers: {},
    layerOrder: [],
  };
  const doc = {
    format: "adcut-composition/v1",
    id: randomUUID(),
    revision: 0,
    name,
    ticksPerSecond,
    rootCompositionId: comp.id,
    compositions: { main: comp },
    assets: {},
    fontAssets: {},
  };
  for (const definition of projectEffects) projectEffect(doc, definition);
  const media = new Map();
  async function embed(file, mime) {
    const blob = await openAsBlob(file, { type: mime });
    const hash = createHash("sha256");
    for await (const block of blob.stream()) hash.update(block);
    const sha256 = hash.digest("hex");
    media.set(sha256, blob);
    return { sha256, sizeBytes: blob.size };
  }
  for (const { id, file, mime, name = basename(file) } of fonts) {
    if (id in doc.fontAssets) throw Error("Duplicate font " + id);
    doc.fontAssets[id] = { id, name, mime, ...(await embed(file, mime)) };
  }
  for (const {
    file,
    id,
    kind,
    mime,
    width,
    height,
    frames,
    name = basename(file),
  } of assets) {
    if (id in doc.assets || !positive(frames))
      throw Error("Invalid asset " + id);
    const { sha256 } = await embed(file, mime);
    doc.assets[id] = {
      id,
      name,
      kind,
      mime,
      width,
      height,
      duration: frames * step,
      sha256,
    };
  }
  const ranges = [];
  for (const {
    id,
    name,
    parentId,
    labelColor,
    pivot,
    start,
    end,
    assetId,
    sourceFrame = 0,
    timing,
    content,
    transform = {},
    blend = "normal",
    effects = [],
  } of layers) {
    if (
      id in comp.layers ||
      !Number.isSafeInteger(start) ||
      start < 0 ||
      !positive(end - start) ||
      end > frames
    )
      throw Error("Invalid layer range or duplicate id " + id);
    function channel(input, scale = 1) {
      if (Number.isFinite(input)) return { value: input * scale, keys: [] };
      let last = -1;
      if (!Array.isArray(input) || !input.length)
        throw Error("Missing keys in " + id);
      const keys = input.map(([frame, value, curve = smooth]) => {
        if (
          !Number.isSafeInteger(frame) ||
          frame <= last ||
          frame > end - start ||
          !Number.isFinite(value)
        )
          throw Error("Invalid local key in " + id);
        last = frame;
        if (curve === "hold" || curve === "linear")
          return {
            time: frame * step,
            value: value * scale,
            interpolation: curve,
          };
        return {
          time: frame * step,
          value: value * scale,
          interpolation: "bezier",
          curve,
        };
      });
      return { value: keys[0].value, keys };
    }
    const asset = doc.assets[assetId];
    if (
      !!assetId === !!content ||
      (assetId && !asset) ||
      (timing && asset?.kind !== "video")
    )
      throw Error("Expected one source for " + id);
    if (
      asset &&
      asset.kind !== "image" &&
      (timing
        ? timing.some(([, f]) => f < 0 || f >= asset.duration / step)
        : !Number.isSafeInteger(sourceFrame) ||
          sourceFrame < 0 ||
          (sourceFrame + end - start) * step > asset.duration)
    )
      throw Error("Source outside media in " + id);
    const source = content ?? {
      kind: "media",
      assetId,
      sourceStart: timing ? 0 : sourceFrame * step,
      rate: { numerator: 1, denominator: 1 },
    };
    if (timing)
      source.remap = {
        mode: "sourceTime",
        channel: channel(timing, step),
        audio: "mute",
        boundary: "clamp",
      };
    const values = {
      x: 0,
      y: 0,
      width,
      height,
      scaleX: 1,
      scaleY: 1,
      rotation: 0,
      opacity: 1,
      ...transform,
    };
    comp.layers[id] = {
      id,
      name,
      ...(parentId !== undefined ? { parentId } : {}),
      ...(labelColor !== undefined ? { labelColor } : {}),
      ...(pivot ? { pivot: { x: channel(pivot.x), y: channel(pivot.y) } } : {}),
      start: start * step,
      duration: (end - start) * step,
      content: source,
      transform: Object.fromEntries(
        Object.entries(values).map(([k, v]) => [k, channel(v)]),
      ),
      effects,
      blend,
    };
    comp.layerOrder.push(id);
    if (asset?.kind !== "audio" && source.kind !== "null")
      ranges.push([start, end]);
  }
  // Resolve forward references after building the paint stack. Never reorder art
  // to make a controller appear above its children in the timeline.
  for (const layer of Object.values(comp.layers)) {
    const seen = new Set([layer.id]);
    let node = layer;
    while (node.parentId !== undefined) {
      if (!Object.hasOwn(comp.layers, node.parentId) || seen.has(node.parentId))
        throw Error("Missing or cyclic parent for " + layer.id);
      seen.add(node.parentId);
      node = comp.layers[node.parentId];
    }
  }
  let covered = 0;
  for (const [start, end] of ranges.sort((a, b) => a[0] - b[0])) {
    if (start > covered) break;
    covered = Math.max(end, covered);
  }
  if (covered !== frames) throw Error("Missing picture at frame " + covered);
  const { saveProject, readProject } = await loadRuntime();
  const project = architecture.length ? organize(doc, architecture) : doc;
  const { scenes } = inspectArchitecture(project);
  if (scenes.length === 1 && scenes[0].roots > 20 && !flatReason?.trim())
    throw Error(
      "Plan scene precomps and controllers in architecture or explain a required flat stack in flatReason. See project-architecture.md",
    );
  await saveProject(path, project, media);
  return (await readProject(path)).document;
}

// Fit source samples in property units. Split at source keys and discontinuities.
// The one-third time handles make x(t) linear, so the error check evaluates the
// same cubic as the editor. Preserve exact authored handles when available.
export function fitMotion(
  values,
  { tolerance = 0, anchors = [], holds = [] } = {},
) {
  if (
    !values.length ||
    !values.every(Number.isFinite) ||
    !Number.isFinite(tolerance) ||
    tolerance < 0
  )
    throw Error("Expected finite samples and nonnegative tolerance");
  const last = values.length - 1;
  const steps = new Set(holds);
  const boundaries = [...new Set([0, ...anchors, ...holds, last])].sort(
    (a, b) => a - b,
  );
  if (boundaries.some((f) => !Number.isInteger(f) || f < 0 || f > last))
    throw Error("Invalid source frame");
  if (!anchors.length && !holds.length && values.every((v) => v === values[0]))
    return values[0];
  const keys = [];
  for (let i = 1; i < boundaries.length; i++) {
    const pending = [[boundaries[i - 1], boundaries[i]]];
    while (pending.length) {
      const [a, b] = pending.pop(),
        delta = values[b] - values[a],
        span = b - a;
      if (steps.has(a)) {
        if (values.slice(a, b).some((v) => v !== values[a]))
          throw Error("Hold crosses a change in source values");
        keys.push([a, values[a], "hold"]);
        continue;
      }
      const bound = (v) => Math.min(1, Math.max(0, v));
      // Fit both ordinates together. Endpoints are fixed and extrema split below.
      let aa = 0,
        ab = 0,
        bb = 0,
        ay = 0,
        by = 0;
      for (let j = a + 1; delta && j < b; j++) {
        const t = (j - a) / span,
          u = 3 * t * (1 - t) ** 2,
          v = 3 * t * t * (1 - t);
        const y = (values[j] - values[a]) / delta - t ** 3;
        aa += u * u;
        ab += u * v;
        bb += v * v;
        ay += u * y;
        by += v * y;
      }
      const determinant = aa * bb - ab * ab;
      // A two-frame interval has only a midpoint. Solve its one constraint
      // with equal handles, leaving the ordinary linear case unchanged.
      const mid =
        span === 2 && delta ? (values[a + 1] - values[a]) / delta : 0.5;
      const handle = bound((mid - 0.125) / 0.75);
      const p = determinant
        ? bound((ay * bb - by * ab) / determinant)
        : mid === 0.5
          ? 1 / 3
          : handle;
      const q = determinant
        ? bound((by * aa - ay * ab) / determinant)
        : mid === 0.5
          ? 2 / 3
          : handle;
      let worst = tolerance,
        split;
      for (let j = a + 1; j < b; j++) {
        const u = (j - a) / span;
        const y =
          values[a] +
          delta * (3 * u * (1 - u) * ((1 - u) * p + u * q) + u ** 3);
        const error = Math.abs(y - values[j]);
        if (error > worst) {
          worst = error;
          split = j;
        }
      }
      if (split) pending.push([split, b], [a, split]);
      else keys.push([a, values[a], [1 / 3, p, 2 / 3, q]]);
    }
  }
  return [...keys, [last, values[last]]];
}

// Input is an independent inventory of source elements, not a list derived
// from the exported file. Structural checks cannot establish visual parity.
export function checkImport(doc, { frames, fps, elements }) {
  const comp = doc.compositions[doc.rootCompositionId];
  const step = doc.ticksPerSecond / fps;
  if (
    !Number.isSafeInteger(step) ||
    !positive(frames) ||
    comp.duration !== step * frames ||
    comp.fps.numerator !== fps * comp.fps.denominator
  )
    throw Error("Source clock mismatch");
  if (!elements?.length) throw Error("Missing source inventory");
  const ids = new Set();
  for (const {
    id,
    start,
    end,
    kind,
    text,
    font,
    channels = [],
    path = [],
    drivers = {},
    effects = [],
    typography = {},
  } of elements) {
    let owner = comp,
      offset = 0;
    for (const clip of path) {
      const x = owner.layers[clip];
      if (
        !x ||
        x.content.kind !== "composition" ||
        x.start > start * step - offset ||
        x.start + x.duration < end * step - offset ||
        x.content.remap ||
        x.content.rate
      )
        throw Error("Invalid or clipped composition path " + clip);
      offset += x.start - (x.content.sourceStart ?? 0);
      owner = doc.compositions[x.content.compositionId];
    }
    const address = JSON.stringify([...path, id]);
    const layer = Object.hasOwn(owner.layers, id)
      ? owner.layers[id]
      : undefined;
    if (!layer || ids.has(address) || !owner.layerOrder.includes(id))
      throw Error("Missing or reused source layer " + id);
    ids.add(address);
    if (
      layer.start + offset !== start * step ||
      layer.duration !== (end - start) * step
    )
      throw Error("Timing mismatch " + id);
    if (!kind || layer.content.kind !== kind)
      throw Error("Layer type mismatch " + id);
    if (
      kind === "text" &&
      (layer.content.text !== text || !font || layer.content.font !== font)
    )
      throw Error("Text or typeface mismatch " + id);
    for (const [field, expected] of Object.entries(typography)) {
      if (kind !== "text" || layer.content[field] !== expected)
        throw Error("Typography mismatch " + id + "." + field);
    }
    let index = 0;
    for (const effect of effects) {
      const stack = layer.effects ?? [];
      while (index < stack.length &&
        (!stack[index].enabled || stack[index].id !== effect.id)) index++;
      if (index === stack.length)
        throw Error("Missing or reordered effect " + id + "." + effect.id);
      const actual = stack[index++];
      for (const key of effect.animated ?? []) {
        const keys = actual.animation?.[key]?.keys;
        if (!keys?.some(k => k.value !== keys[0].value))
          throw Error("Missing effect motion " + id + "." + key);
      }
    }
    for (const property of channels) {
      let driver = layer;
      if (Object.hasOwn(drivers, property)) {
        const seen = new Set();
        while (driver.id !== drivers[property]) {
          if (seen.has(driver.id) || !owner.layers[driver.parentId])
            throw Error("Missing motion driver " + drivers[property]);
          seen.add(driver.id);
          driver = owner.layers[driver.parentId];
        }
      }
      const keys = driver.transform[property]?.keys;
      if (
        !keys ||
        keys.length < 2 ||
        !keys.some((k) => k.value !== keys[0].value)
      )
        throw Error("Missing motion " + id + "." + property);
    }
  }
}
