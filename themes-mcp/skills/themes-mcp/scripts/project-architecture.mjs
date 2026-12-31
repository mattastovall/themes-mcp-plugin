// Native document authoring. Layer order is back to front. All times are ticks.
const channel = (value) => ({ value, keys: [] });
const purple = "#ae8cff",
  orange = "#ffa052";
function check(ok, reason) {
  if (!ok) throw Error(reason);
}
function members(c, ids) {
  const set = new Set(ids);
  const items = c.layerOrder
    .filter((id) => set.has(id))
    .map((id) => c.layers[id]);
  check(
    items.length && items.length === ids.length,
    "Missing or repeated member in " + c.id,
  );
  return items;
}
function span(items) {
  const start = Math.min(...items.map((x) => x.start));
  return {
    start,
    duration: Math.max(...items.map((x) => x.start + x.duration)) - start,
  };
}
function layer(c, id, name, timing, content) {
  check(
    id && name && !Object.hasOwn(c.layers, id) && !(id in Object.prototype),
    "Invalid or duplicate layer " + id,
  );
  return {
    id,
    name,
    ...timing,
    content,
    hidden: false,
    locked: false,
    blend: "normal",
    effects: [],
    labelColor: content.kind === "null" ? orange : purple,
    transform: Object.fromEntries(
      Object.entries({
        x: 0,
        y: 0,
        width: c.width,
        height: c.height,
        scaleX: 1,
        scaleY: 1,
        rotation: 0,
        opacity: 1,
      }).map(([key, v]) => [key, channel(v)]),
    ),
  };
}

// A neutral, full-stage offset parent preserves the local coordinate system.
// Lift a channel only if both the clock and the authored curves are identical.
export function controller(c, { id, name, ids, lift = [] }) {
  const children = members(c, ids);
  const parent = children[0].parentId;
  check(
    children.every((x) => x.parentId === parent && !x.locked),
    "Select unlocked sibling roots for " + id,
  );
  const ctrl = layer(c, id, "CTRL " + name, span(children), { kind: "null" });
  if (parent) ctrl.parentId = parent;
  for (const axis of new Set(lift)) {
    const first = children.find((x) => x.duration === ctrl.duration)?.transform[
      axis
    ];
    check(
      ["x", "y"].includes(axis) &&
        first?.keys.length &&
        !first.expression &&
        children.every(
          (x) =>
            x.start === ctrl.start &&
            !x.animationOffset &&
            !x.transform[axis].expression &&
            (JSON.stringify(x.transform[axis]) === JSON.stringify(first) ||
              (first.keys.every((k) => k.interpolation === "hold") &&
                JSON.stringify(x.transform[axis]) ===
                  JSON.stringify({
                    ...first,
                    keys: first.keys.filter((k) => k.time < x.duration),
                  }))),
        ),
      "Shared translation mismatch on " + id + " / " + axis,
    );
    ctrl.transform[axis] = structuredClone(first);
  }
  for (const child of children) {
    child.parentId = id;
    for (const axis of lift) child.transform[axis] = channel(0);
  }
  c.layers[id] = ctrl;
  c.layerOrder.splice(c.layerOrder.indexOf(children.at(-1).id) + 1, 0, id);
  return ctrl;
}

export function instance(
  doc,
  host,
  source,
  {
    id,
    name,
    start = 0,
    sourceStart = 0,
    duration = source.duration - sourceStart,
  },
) {
  check(
    doc.compositions[source.id] === source &&
      doc.compositions[host.id] === host,
    "Unknown composition",
  );
  const visited = new Set();
  function visit(comp) {
    check(comp && comp !== host, "Missing or recursive composition");
    if (visited.has(comp)) return;
    visited.add(comp);
    for (const x of Object.values(comp.layers))
      if (x.content.kind === "composition")
        visit(doc.compositions[x.content.compositionId]);
  }
  visit(source);
  check(
    [start, sourceStart, duration].every(Number.isSafeInteger) &&
      start >= 0 &&
      sourceStart >= 0 &&
      duration > 0 &&
      sourceStart + duration <= source.duration &&
      start + duration <= host.duration,
    "Invalid instance time",
  );
  const item = layer(
    { ...source, layers: host.layers },
    id,
    name ?? source.name,
    { start, duration },
    { kind: "composition", compositionId: source.id, sourceStart },
  );
  check(!Object.hasOwn(host.layers, id), "Duplicate instance " + id);
  host.layers[id] = item;
  host.layerOrder.push(id);
  return item;
}

// Extract whole paint runs. Interleaved layers are safe only at disjoint times.
// Background-dependent adjustments require an explicit isolated scene decision.
export function precompose(doc, host, { id, name, ids, opaque = false }) {
  check(doc.compositions[host.id] === host, "Unknown host");
  const items = members(host, ids),
    inside = new Set(ids);
  check(id && !(id in doc.compositions) && name, "Invalid composition " + id);
  const timing = span(items);
  const first = host.layerOrder.indexOf(items[0].id);
  const crosses = (a, b) =>
    a.start < b.start + b.duration && b.start < a.start + a.duration;
  for (const [index, key] of host.layerOrder.entries()) {
    const x = host.layers[key];
    for (const dep of [
      x.parentId,
      x.matte?.layerId,
      x.content.captionBinding?.sourceLayerId,
    ])
      if (dep)
        check(
          inside.has(key) === inside.has(dep),
          "Split dependency " + key + " / " + dep,
        );
    check(
      !x.rig && !x.spatial,
      "Use runtime precomposeLayers for rig or spatial dependencies",
    );
    if (inside.has(key)) {
      check(
        !x.locked && x.blend === "normal",
        "Check backdrop or lock on " + key,
      );
    } else if (
      !x.hidden &&
      x.content.kind !== "null" &&
      doc.assets[x.content.assetId]?.kind !== "audio" &&
      crosses(x, timing)
    ) {
      check(
        !items.some(
          (a) =>
            a.content.kind === "adjustment" &&
            host.layerOrder.indexOf(a.id) > index &&
            crosses(x, a),
        ),
        "Split adjustment backdrop " + key,
      );
      check(!(opaque && index < first), "Opaque scene would cover " + key);
      if (index >= first)
        check(
          !items.some(
            (a) =>
              a.content.kind !== "null" &&
              host.layerOrder.indexOf(a.id) > index &&
              crosses(x, a),
          ),
          "Interleaved paint at " + key,
        );
    }
  }
  const scene = {
    id,
    name,
    width: host.width,
    height: host.height,
    fps: { ...host.fps },
    duration: timing.duration,
    background: opaque ? [...host.background] : [0, 0, 0, 0],
    markers: [],
    layers: {},
    layerOrder: items.map((x) => x.id),
  };
  const clip = layer(host, id, name, timing, {
    kind: "composition",
    compositionId: id,
    sourceStart: 0,
  });
  for (const x of items) {
    scene.layers[x.id] = { ...x, start: x.start - timing.start };
    delete host.layers[x.id];
  }
  doc.compositions[id] = scene;
  host.layerOrder = host.layerOrder.filter((k) => !inside.has(k));
  host.layerOrder.splice(first, 0, id);
  host.layers[id] = clip;
  return scene;
}

export function inspectArchitecture(doc) {
  const warnings = [],
    scenes = [],
    active = new Set(),
    seen = new Set();
  function walk(id) {
    const c = doc.compositions[id];
    check(c && !active.has(id), "Missing or cyclic composition " + id);
    if (seen.has(id)) return;
    seen.add(id);
    active.add(id);
    const all = members(c, c.layerOrder);
    check(
      all.length === Object.keys(c.layers).length,
      "Unlisted layers in " + id,
    );
    const roots = all.filter((x) => !x.parentId);
    if (roots.length > 20)
      warnings.push(id + ": " + roots.length + " top-level layers");
    const runs = new Map(),
      curves = new Map();
    for (const x of all) {
      let p = x;
      const chain = new Set();
      while (p.parentId) {
        check(
          !chain.has(p) && Object.hasOwn(c.layers, p.parentId),
          "Invalid parent chain " + x.id,
        );
        chain.add(p);
        p = c.layers[p.parentId];
      }
      if (x.content.kind === "composition") walk(x.content.compositionId);
      if (!x.name?.trim()) warnings.push(id + ": unnamed " + x.id);
      if (
        x.content.kind === "null" &&
        !x.rig &&
        !all.some((y) => y.parentId === x.id)
      )
        warnings.push(id + ": unused null " + x.id);
      if (!x.parentId && !["composition", "null"].includes(x.content.kind)) {
        const stem = x.name?.replace(/\d+/g, "#");
        runs.set(stem, 1 + (runs.get(stem) || 0));
      }
      for (const axis of ["x", "y"]) {
        const ch = x.transform[axis];
        if (ch.keys.length < 3) continue;
        const sig = JSON.stringify([axis, x.start, ch]);
        if (curves.has(sig))
          warnings.push(
            id + ": shared " + axis + " on " + curves.get(sig) + " and " + x.id,
          );
        curves.set(sig, x.id);
      }
    }
    for (const [name, n] of runs)
      if (n >= 5) warnings.push(id + ": repeated " + name + " × " + n);
    if (active.size > 4) warnings.push(id + ": deep nesting");
    scenes.push({
      id,
      name: c.name,
      roots: roots.length,
      layers: all.length,
      controllers: all.filter((x) => x.content.kind === "null").length,
    });
    active.delete(id);
  }
  walk(doc.rootCompositionId);
  for (const id of Object.keys(doc.compositions))
    if (!seen.has(id)) warnings.push("Unlinked composition " + id);
  return { scenes, warnings };
}

export function organize(doc, plan) {
  const result = structuredClone(doc);
  for (const { host = result.rootCompositionId, action, ...spec } of plan) {
    const c = result.compositions[host];
    check(c, "Unknown host " + host);
    if (action === "controller") controller(c, spec);
    else if (action === "scene") {
      precompose(result, c, spec);
      if (spec.marker)
        (c.markers ??= []).push({
          id: "cue-" + spec.id,
          time: c.layers[spec.id].start,
          name: spec.name,
          color: spec.marker,
        });
    } else if (action === "instance")
      instance(result, c, result.compositions[spec.source], spec);
    else throw Error("Unknown architecture action " + action);
  }
  inspectArchitecture(result);
  return result;
}
