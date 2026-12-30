// Per-exposure measurements shared by reference review and the overview worker.
// Coordinates and area are fractions of the selected picture. No OCR, object
// labels or assumed rig. Missing evidence must stay missing through comparison.
import { connectedRegions } from "./rig-measure.mjs";

import { regionLimits } from "./region-motion.mjs";

const round = (n) => Math.round(n * 1e5) / 1e5;
const mean = (a) => a.reduce((v, x) => v + x, 0) / a.length;
const quantile = (sorted, q) => sorted[Math.round((sorted.length - 1) * q)];
const sorted = (a) => a.slice().sort((a, b) => a - b);
const distance = (a, b, period) => {
  const d = a - b;
  return period ? d - period * Math.round(d / period) : d;
};

// Noise floors for selecting candidate traces, not acceptance thresholds.
const signals = {
  x: [0.012, "width"],
  y: [0.012, "height"],
  width: [0.02, "width"],
  height: [0.02, "height"],
  area: [0.004, "frame"],
  axis: [5, "degrees", 180],
  squareAxis: [4, "degrees", 90],
  elongation: [0.06, "ratio"],
  fill: [0.05, "ratio"],
  presence: [0.9, "foreground detected"],
  count: [0.9, "components"],
  holes: [0.9, "enclosed regions"],
  holeFill: [0.06, "ratio"],
  holeWidthSpread: [0.08, "ratio"],
  change: [0.015, "frame"],
  changeX: [0.06, "width"],
  changeY: [0.06, "height"],
  sizeSpread: [0.08, "ratio"],
  spacing: [0.01, "diagonal"],
  gapSpread: [0.01, "diagonal"],
  red: [3, "8-bit"],
  green: [3, "8-bit"],
  blue: [3, "8-bit"],
  light: [3, "8-bit"],
  contrast: [3, "8-bit"],
  detailX: [1, "8-bit"],
  detailY: [1, "8-bit"],
};
const limits = Object.fromEntries(
  Object.entries(signals).map(([key, [tolerance, unit, period]]) => [
    key,
    { tolerance, unit, period },
  ]),
);

function palette(rgb, n, width, height, channels) {
  const edge = [[], [], []];
  const add = (i) => {
    for (let k = 0; k < channels; k++) edge[k].push(rgb[i * channels + k]);
  };
  for (let i = 0; i < width; i++) {
    add(i);
    add(n - width + i);
  }
  for (let i = 1; i < height - 1; i++) {
    add(i * width);
    add(i * width + width - 1);
  }
  const background = edge
    .slice(0, channels)
    .map((a) => quantile(sorted(a), 0.5));
  // Do not infer a silhouette when the boundary itself has no stable color.
  const matches = edge[0].filter((_, j) =>
    background.every((v, k) => Math.abs(v - edge[k][j]) < 24),
  );
  return matches.length >= edge[0].length * 0.7 ? background : null;
}

function geometry(mask, w, h, components, holes) {
  const parts = components.filter(
    (c) => c.area >= Math.max(4, components[0].area * 0.085),
  );
  if (!parts.length || parts.length > 512) return {};
  const total = parts.reduce((s, c) => s + c.area, 0);
  const x = parts.reduce((s, c) => s + c.x * c.area, 0) / total;
  const y = parts.reduce((s, c) => s + c.y * c.area, 0) / total;
  const width =
    Math.max(...parts.map((c) => c.right)) -
    Math.min(...parts.map((c) => c.left));
  const height =
    Math.max(...parts.map((c) => c.bottom)) -
    Math.min(...parts.map((c) => c.top));
  const values = {
    count: parts.length,
    area: total / (w * h),
    x: x / w,
    y: y / h,
    width: width / w,
    height: height / h,
    fill: total / (width * height),
  };
  values.holes = holes.length;
  if (holes.length) {
    values.holeFill = mean(
      holes.map((p) => p.area / ((p.right - p.left) * (p.bottom - p.top))),
    );
    const widths = holes.map((p) => p.right - p.left),
      avg = mean(widths);
    values.holeWidthSpread = Math.sqrt(
      mean(widths.map((v) => (v / avg - 1) ** 2)),
    );
  }
  if (parts.length > 1) {
    const areas = parts.map((p) => p.area);
    values.sizeSpread = Math.sqrt(
      mean(areas.map((a) => ((a * parts.length) / total - 1) ** 2)),
    );
    const gaps = parts.map((p) => {
      let nearest = Infinity;
      for (const q of parts)
        if (p !== q)
          nearest = Math.min(nearest, Math.hypot(p.x - q.x, p.y - q.y));
      return nearest / Math.hypot(w, h);
    });
    values.spacing = mean(gaps);
    values.gapSpread = Math.sqrt(
      mean(gaps.map((g) => (g - values.spacing) ** 2)),
    );
  }
  // Second and fourth central moments distinguish a rotating rectangle and
  // a square. Angle is ambiguous by a half or quarter turn respectively.
  const main = parts[0];
  if (main.area < 0.8 * total || main.area < 25) return values;
  values.elongation = main.confidence;
  if (main.confidence > 0.18) values.axis = main.axis;
  else if (main.confidence < 0.11) {
    let a = 0,
      b = 0,
      r = 0;
    for (let j = main.top; j < main.bottom; j++)
      for (let i = main.left; i < main.right; i++) {
        if (!mask[j * w + i]) continue;
        const dx = i + 0.5 - main.x,
          dy = j + 0.5 - main.y;
        const u = dx * dx - dy * dy,
          v = 2 * dx * dy;
        a += u * u - v * v;
        b += 2 * u * v;
        r += u * u + v * v;
      }
    if (Math.hypot(a, b) > 0.19 * r)
      values.squareAxis = (Math.atan2(-b, -a) * 45) / Math.PI;
  }
  return values;
}

export function measureFrame(
  { width, height, rgb, gray, index, ms, pane = 0, previous, track },
  { target, probes = {} } = {},
) {
  const n = width * height,
    pixels = rgb ?? gray,
    channels = rgb ? 3 : 1;
  if (
    !Number.isSafeInteger(width) ||
    !Number.isSafeInteger(height) ||
    width < 2 ||
    height < 2 ||
    pixels?.length !== n * channels
  )
    throw Error("Expected a full RGB24 or grayscale picture");
  if (
    target &&
    (!rgb ||
      !Array.isArray(target.color) ||
      target.color.length !== 3 ||
      !target.color.every((x) => Number.isFinite(x) && x >= 0 && x <= 255) ||
      !(
        Number.isFinite(target.radius) &&
        target.radius >= 0 &&
        target.radius <= 442
      ))
  )
    throw Error("Use target {color:[r,g,b],radius} in RGB units");
  const bg = target?.color ?? palette(pixels, n, width, height, channels);
  let red = 0,
    green = 0,
    blue = 0,
    sum = 0,
    squares = 0,
    dx = 0,
    dy = 0,
    max = 0;
  const light = new Uint8Array(n),
    delta = new Float32Array(n);
  for (let i = 0, p = 0; i < n; i++, p += channels) {
    const r = pixels[p],
      g = rgb ? pixels[p + 1] : r,
      b = rgb ? pixels[p + 2] : r;
    red += r;
    green += g;
    blue += b;
    const v = (light[i] = (77 * r + 150 * g + 29 * b) >> 8);
    sum += v;
    squares += v * v;
    if (i % width) dx += Math.abs(v - light[i - 1]);
    if (i >= width) dy += Math.abs(v - light[i - width]);
    if (bg) {
      const d =
        (r - bg[0]) ** 2 + (rgb ? (g - bg[1]) ** 2 + (b - bg[2]) ** 2 : 0);
      delta[i] = d;
      max = Math.max(d, max);
    }
  }
  const values = {
    light: sum / n,
    contrast: Math.sqrt(Math.max(0, squares / n - (sum / n) ** 2)),
    detailX: dx / (n - height),
    detailY: dy / (n - width),
  };
  if (rgb)
    Object.assign(values, { red: red / n, green: green / n, blue: blue / n });
  let mask = null,
    components = [],
    holes = [];
  if (bg) {
    const threshold = Math.max(22 ** 2 * channels, max * 0.12);
    mask = Uint8Array.from(delta, (d) =>
      target ? d <= target.radius ** 2 : d >= threshold,
    );
    values.presence = 0;
    if (mask.includes(1)) {
      components = connectedRegions(
        width,
        height,
        (_x, _y, i) => mask[i],
        4,
        true,
      );
      if (components.length) values.presence = 1;
      // An outline chain can merge into a single component while the enclosed
      // interiors still reveal changes in spacing and shape.
      if (components.length && components[0].area > n * 0.002) {
        const negative = connectedRegions(
          width,
          height,
          (_x, _y, i) => !mask[i],
          Math.max(9, n * 0.001),
        ).filter(
          (q) => q.left && q.top && q.right < width && q.bottom < height,
        );
        holes = negative.filter((q) => q.area >= negative[0].area * 0.04);
      }
      Object.assign(values, geometry(mask, width, height, components, holes));
    }
  }
  // Local change survives global cancellation, including two identical
  // objects exchanging colors. Preserve each tile rather than only the centroid.
  let activity;
  if (previous) {
    const tiles = new Uint32Array(16);
    const counts = new Uint32Array(16);
    let changed = 0,
      sx = 0,
      sy = 0;
    for (let i = 0, p = 0; i < n; i++, p += channels) {
      const delta = Math.max(
        Math.abs(previous[p] - pixels[p]),
        rgb ? Math.abs(previous[p + 1] - pixels[p + 1]) : 0,
        rgb ? Math.abs(previous[p + 2] - pixels[p + 2]) : 0,
      );
      const tile =
        Math.floor(((i % width) * 4) / width) +
        4 * Math.floor((Math.floor(i / width) * 4) / height);
      counts[tile]++;
      if (delta < 20) continue;
      tiles[tile]++;
      changed++;
      sx += (i % width) + 0.5;
      sy += Math.floor(i / width) + 0.5;
    }
    activity = Array.from(tiles, (v, k) =>
      counts[k] ? round(v / counts[k]) : 0,
    );
    values.change = changed / n;
    if (changed >= Math.max(5, n * 0.001)) {
      values.changeX = sx / changed / width;
      values.changeY = sy / changed / height;
    }
  }
  const regions = track?.(
    {
      width,
      height,
      rgb,
      gray,
      mask,
      components,
      holes,
      index,
      ms,
      pane,
      previous,
    },
    values,
  );
  for (const [name, probe] of Object.entries(probes)) {
    const value = probe.measure({
      width,
      height,
      rgb,
      gray,
      index,
      ms,
      pane,
      mask,
      components,
      holes,
      previous,
      regions: regions?.samples,
    });
    if (value != null && !Number.isFinite(value))
      throw Error("Expected a finite value or null for " + name);
    if (value != null) values[name] = value;
  }
  return {
    index,
    ms,
    values,
    activity,
    regions: regions?.trace,
    background: target ? null : bg,
  };
}

function summarize(rows, key, { tolerance, period, unit }) {
  let prev,
    unwrapped = 0,
    fastest = null,
    low = null,
    high = null;
  const measured = [];
  for (const row of rows) {
    const value = row.values[key];
    if (value == null) {
      prev = null;
      continue;
    }
    if (prev) {
      const step = distance(value, prev.values[key], period);
      unwrapped += step;
      if (!fastest || Math.abs(step) > Math.abs(fastest.step))
        fastest = { index: row.index, ms: row.ms, step: round(step) };
    } else unwrapped = value;
    const point = { index: row.index, ms: row.ms, value: round(unwrapped) };
    if (!low || unwrapped < low.value) low = point;
    if (!high || unwrapped > high.value) high = point;
    measured.push(unwrapped);
    prev = row;
  }
  const n = measured.length;
  if (n < 3 || !fastest || n < rows.length * 0.5)
    return { status: "unresolved", samples: n, unit };
  const series = sorted(measured);
  const range = round(quantile(series, 0.95) - quantile(series, 0.05));
  return {
    status:
      range >= tolerance
        ? "varying"
        : high.value - low.value >= tolerance
          ? "transient"
          : "steady",
    samples: n,
    unit,
    period,
    range,
    low,
    high,
    fastest,
  };
}

function discrepancy(rows, other, key, { tolerance, period }, ref, out) {
  let worst = null,
    total = 0,
    n = 0;
  for (let i = 0; i < rows.length; i++) {
    const a = rows[i].values[key],
      b = other[i].values[key];
    if (a == null || b == null) continue;
    const error = Math.abs(distance(a, b, period));
    n++;
    total += error;
    if (!worst || error > worst.error)
      worst = {
        index: rows[i].index,
        ms: rows[i].ms,
        error: round(error),
        reference: round(a),
        render: round(b),
      };
  }
  if (
    n < 3 ||
    n < ref.samples * 0.6 ||
    out.status === "unresolved" ||
    ref.status === "unresolved"
  )
    return { status: "unresolved", paired: n };
  // Temporal offsets are estimates. Reject flat, ambiguous or gapped traces.
  let lag;
  if (
    n === rows.length &&
    n >= 10 &&
    !period &&
    ref.status === "varying" &&
    out.status === "varying"
  ) {
    const candidates = [];
    for (
      let k = -Math.min(24, Math.floor(n / 4));
      k <= Math.min(24, Math.floor(n / 4));
      k++
    ) {
      let error = 0;
      for (let i = Math.max(0, -k); i < Math.min(n, n - k); i++)
        error += Math.abs(rows[i].values[key] - other[i + k].values[key]);
      candidates.push({ k, error: error / (n - Math.abs(k)) });
    }
    candidates.sort((a, b) => a.error - b.error);
    const best = candidates[0],
      j = Math.max(0, -best.k);
    if (
      best.k &&
      best.error < (0.5 * total) / n &&
      candidates[1].error > best.error + tolerance * 0.05
    ) {
      const offsets = rows
        .slice(j, Math.min(n, n - best.k))
        .map((r, i) => other[i + j + best.k].ms - r.ms);
      lag = { samples: best.k, ms: round(quantile(sorted(offsets), 0.5)) };
    }
  }
  const expected =
    key === "change" || key.endsWith(".change") ? rows.length - 1 : rows.length;
  const status =
    worst.error < tolerance
      ? n < expected
        ? "partial"
        : "within-floor"
      : ref.status !== "steady" && out.status === "steady"
        ? "missing variation"
        : ref.status === "steady" && out.status !== "steady"
          ? "extra variation"
          : "different";
  return { status, paired: n, meanError: round(total / n), worst, lag };
}

function amplitude(summary) {
  return summary?.status === "transient"
    ? summary.high.value - summary.low.value
    : (summary?.range ?? 0);
}

export function analyzeProperties(
  rows,
  other,
  { focus = [], probes = {}, sequences = [], regions } = {},
) {
  if (
    other &&
    (other.length !== rows.length ||
      rows.some((r, i) => r.index !== other[i].index || r.ms !== other[i].ms))
  )
    throw Error("Compare only frames on the same clock");
  const known = { ...limits, ...regionLimits(regions) };
  const configs = { ...known, ...probes };
  for (const [key, p] of Object.entries(probes)) {
    if (
      !/^[a-zA-Z][\w.-]{0,63}$/.test(key) ||
      key in known ||
      typeof p.measure !== "function" ||
      !(Number.isFinite(p.tolerance) && p.tolerance > 0) ||
      (p.period != null && !(Number.isFinite(p.period) && p.period > 0))
    )
      throw Error(
        "Provide a unique property name, measure, positive tolerance and optional positive period",
      );
  }
  if (!Array.isArray(focus) || !focus.every((k) => Object.hasOwn(configs, k)))
    throw Error(
      "Unknown focus property. Choose from " + Object.keys(configs).join(", "),
    );
  if (
    !Array.isArray(sequences) ||
    sequences.some(
      (keys) =>
        !Array.isArray(keys) ||
        keys.length < 2 ||
        keys.some((k) => !Object.hasOwn(configs, k)),
    )
  )
    throw Error("Choose two or more known properties per sequence");
  const timing = sequences.map((keys) => ({
    keys,
    reference: sequenceTiming(rows, keys, configs),
    render: other && sequenceTiming(other, keys, configs),
  }));
  const requested = new Set([
    ...focus,
    ...Object.keys(probes),
    ...sequences.flat(),
  ]);
  const properties = [];
  for (const [key, c] of Object.entries(configs)) {
    const reference = summarize(rows, key, c);
    const render = other && summarize(other, key, c);
    // Constant motion has a steady velocity. A flat velocity trace can
    // still distinguish a scrolling texture from an unmoving one.
    const sustained =
      /\.(change|dx|dy|drift|residual)$/.test(key) &&
      [reference, render].some(
        (v) =>
          v?.status === "steady" &&
          Math.abs(v.high.value + v.low.value) / 2 >= c.tolerance,
      );
    if (
      !sustained &&
      !requested.has(key) &&
      ![reference, render].some(
        (v) => v?.status === "varying" || v?.status === "transient",
      )
    )
      continue;
    const comparison =
      other && discrepancy(rows, other, key, c, reference, render);
    // A one-frame flash or disappearance can have a zero percentile range.
    const strength =
      Math.max(
        sustained
          ? Math.max(
              Math.abs(reference.high?.value ?? 0),
              Math.abs(render?.high?.value ?? 0),
            )
          : 0,
        amplitude(reference),
        amplitude(render),
        comparison?.worst?.error ?? 0,
      ) / c.tolerance;
    properties.push({
      key,
      tolerance: c.tolerance,
      reference,
      render,
      comparison,
      score: round(strength),
      requested: requested.has(key),
    });
  }
  properties.sort(
    (a, b) => Number(b.requested) - Number(a.requested) || b.score - a.score,
  );
  const findings = properties
    .filter((p) =>
      other
        ? p.comparison.status !== "within-floor"
        : p.reference.status === "unresolved",
    )
    .map((p) => ({
      key: p.key,
      status: p.comparison?.status ?? "unresolved",
      at: p.comparison?.worst,
    }));
  const local = [];
  for (let tile = 0; tile < 16; tile++) {
    let peak, referencePeak, renderPeak;
    for (let i = 1; i < rows.length; i++) {
      const a = rows[i].activity?.[tile],
        b = other?.[i].activity?.[tile];
      if (a == null || (other && b == null)) continue;
      if (a >= 0.025 && (!referencePeak || a > referencePeak.value))
        referencePeak = { index: rows[i].index, ms: rows[i].ms, value: a };
      if (b >= 0.025 && (!renderPeak || b > renderPeak.value))
        renderPeak = { index: rows[i].index, ms: rows[i].ms, value: b };
      const value = other ? Math.abs(a - b) : a;
      if (value >= 0.025 && (!peak || value > peak.value))
        peak = {
          index: rows[i].index,
          ms: rows[i].ms,
          value: round(value),
          reference: a,
          render: b,
        };
    }
    if (peak)
      local.push({
        ...peak,
        referencePeak,
        renderPeak,
        box: [(tile % 4) / 4, Math.floor(tile / 4) / 4, 0.25, 0.25],
      });
  }
  local.sort((a, b) => b.value - a.value);
  const evidence = new Set();
  for (const region of local.slice(0, 2)) evidence.add(region.index);
  for (const group of timing)
    for (const event of [
      ...group.reference.events,
      ...(group.render?.events ?? []),
    ])
      if (event && evidence.size < 8) evidence.add(event.index);
  const regional = properties.filter(
    (p) => !Object.hasOwn(limits, p.key) && !Object.hasOwn(probes, p.key),
  );
  for (const p of regional.slice(0, 2)) {
    const event = p.comparison?.worst ?? p.reference.fastest;
    if (event && evidence.size < 10) evidence.add(event.index);
  }
  for (const p of properties) {
    for (const event of [
      p.comparison?.worst,
      p.reference.fastest,
      p.reference.low,
      p.reference.high,
    ]) {
      if (event && evidence.size < 12) evidence.add(event.index);
    }
  }
  for (const group of timing) {
    if (
      group.render &&
      (group.reference.order !== group.render.order ||
        group.reference.order === "unresolved" ||
        group.reference.intervalsMs.some(
          (v, i) => v !== group.render.intervalsMs[i],
        ))
    )
      findings.push({
        sequence: group.keys,
        status: "check order and intervals",
      });
  }
  return {
    properties,
    timing,
    local: local.slice(0, 4),
    findings,
    inspect: [...evidence].sort((a, b) => a - b),
  };
}

// Any collection of scalar properties can be timed, even when they use
// different units. Measure the first sustained departure from a resting pose.
export function sequenceTiming(rows, keys, configs) {
  const events = keys.map((key) => {
    const { period, tolerance } = configs[key];
    const first = rows[0]?.values[key];
    if (first == null) return null;
    const delta = rows.map((r) =>
      r.values[key] == null
        ? null
        : Math.abs(distance(r.values[key], first, period)),
    );
    const peak = Math.max(...delta.filter((x) => x != null));
    if (peak < tolerance) return null;
    const threshold = Math.max(tolerance * 0.5, peak * 0.5);
    for (let i = 1; i < delta.length - 1; i++) {
      if (delta[i] == null) return null;
      if (delta[i] >= threshold && delta[i + 1] >= threshold)
        return { key, index: rows[i].index, ms: rows[i].ms };
    }
    return null;
  });
  if (events.includes(null)) return { events, order: "unresolved" };
  const intervalsMs = events.slice(1).map((e, i) => round(e.ms - events[i].ms));
  const order = intervalsMs.every((t) => t === 0)
    ? "simultaneous"
    : intervalsMs.every((t) => t > 0)
      ? "forward"
      : intervalsMs.every((t) => t < 0)
        ? "reverse"
        : "mixed";
  return { events, intervalsMs, order };
}

// A compact list for overviews. Keep per-sample values in the private trace.
export function propertyOverview({
  properties,
  inspect,
  coverage,
  local,
  layers,
  recurrence,
}) {
  return {
    coverage,
    inspect,
    local,
    layers,
    recurrence,
    interior: properties
      .filter(
        (p) =>
          p.key.startsWith("inside.") &&
          !["left", "top", "width", "height"].includes(p.key.slice(7)),
      )
      .slice(0, 4)
      .map(({ key, reference: r }) => ({
        key,
        status: r.status,
        samples: r.samples,
        range: r.range,
        unit: r.unit,
        peakChangeMs: r.fastest?.ms,
      })),
    signals: properties.slice(0, 8).map(({ key, reference: r }) => ({
      key,
      unit: r.unit,
      samples: r.samples,
      range: r.range,
      status: r.status,
      peakChangeMs: r.fastest?.ms,
      minimumMs: r.low?.ms,
      maximumMs: r.high?.ms,
    })),
    omitted: Math.max(0, properties.length - 8),
    note: "Candidate picture measurements. Check the marked samples for occlusions, cuts and camera movement. A blank result is inconclusive.",
  };
}
