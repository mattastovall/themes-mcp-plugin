// Local inspection, kept separate from the shared per-frame evaluator.
// Downsample spatially before decimating time. Keep source presentation times.
import { execFileSync, spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { measureFrame, analyzeProperties } from "./motion-properties.mjs";

import { regionTracker } from "./region-motion.mjs";
import { connectedRegions } from "./rig-measure.mjs";

// Compare colored details independently. A large carrier can otherwise hide
// movement of much smaller marks on its surface. Classes are shared across
// panes and time. They describe pixels, never object identities.
const classes = [
  "",
  "red",
  "green",
  "yellow",
  "blue",
  "magenta",
  "cyan",
  "light",
  "dark",
];
function classify(rgb, bg, target) {
  const labels = new Uint8Array(rgb.length / 3);
  const brightBackdrop = bg && Math.max(...bg) >= 130;
  for (let j = 0, i = 0; i < rgb.length; j++, i += 3) {
    const r = rgb[i],
      g = rgb[i + 1],
      b = rgb[i + 2];
    if (target) {
      const [x, y, z] = target.color;
      if ((r - x) ** 2 + (g - y) ** 2 + (b - z) ** 2 <= target.radius ** 2)
        labels[j] = 1;
      continue;
    }
    if (
      bg &&
      Math.max(Math.abs(r - bg[0]), Math.abs(g - bg[1]), Math.abs(b - bg[2])) <
        35
    )
      continue;
    const hi = Math.max(r, g, b),
      lo = Math.min(r, g, b),
      mid = (hi + lo) / 2;
    if (hi - lo < 40) {
      if (hi > 140) labels[j] = 7;
      else if (brightBackdrop && hi < 96) labels[j] = 8;
    } else if (hi >= 64)
      labels[j] = (r > mid ? 1 : 0) + (g > mid ? 2 : 0) + (b > mid ? 4 : 0);
  }
  return labels;
}

// Only use gap filling to diagnose counts. Keep areas, centers and overlap
// on the original pixels. Never carry bridges across a row or another gap.
function bridgedCount(data, k, w, h, gap, minimum) {
  const mask = new Uint8Array(data.length);
  for (let i = 0; i < data.length; i++) {
    if (data[i] !== k) continue;
    mask[i] = 1;
    for (const step of [1, w]) {
      const limit = step === 1 ? w - 1 - (i % w) : h - 1 - Math.floor(i / w);
      for (let d = 1; d <= Math.min(gap + 1, limit); d++) {
        if (data[i + d * step] !== k) continue;
        for (let j = 1; j < d; j++) mask[i + j * step] = 1;
        break;
      }
    }
  }
  return connectedRegions(w, h, (_x, _y, i) => mask[i], minimum).length;
}

function compareLayers(labels, w, h, target, bridge) {
  const n = w * h,
    [a, b] = labels;
  const hist = labels.map(() => new Uint32Array(classes.length));
  const both = new Uint32Array(classes.length);
  for (let i = 0; i < n; i++) {
    hist[0][a[i]]++;
    if (b) {
      hist[1][b[i]]++;
      if (a[i] === b[i]) both[a[i]]++;
    }
  }
  const layers = {};
  for (let k = 1; k < classes.length; k++) {
    const union = hist[0][k] + (hist[1]?.[k] ?? 0) - both[k];
    if (union < Math.max(8, n * 0.0008)) continue;
    const parts = labels.map((data, pane) => {
      const pixels = hist[pane][k];
      const countCheck = bridge
        ? {
            bridgedCount: pixels
              ? bridgedCount(data, k, w, h, bridge, Math.max(4, n * 0.00012))
              : 0,
          }
        : {};
      if (!pixels) return { area: 0, count: 0, ...countCheck };
      const regions = connectedRegions(
        w,
        h,
        (_x, _y, j) => data[j] === k,
        Math.max(4, n * 0.00012),
      );
      const total = regions.reduce((s, c) => s + c.area, 0);
      const center = (axis) =>
        regions.reduce((s, c) => s + c[axis] * c.area, 0) / total;
      return {
        area: pixels / n,
        count: regions.length,
        ...countCheck,
        ...(total ? { x: center("x") / w, y: center("y") / h } : {}),
      };
    });
    layers[target ? "target" : classes[k]] = {
      reference: parts[0],
      render: parts[1],
      overlap: b ? both[k] / union : undefined,
    };
  }
  return layers;
}
function layerSummary(rows) {
  const names = new Set(rows.flatMap((r) => Object.keys(r.layers)));
  const result = [];
  for (const name of names) {
    const valid = rows.filter((r) => r.layers[name]);
    const area = (r) =>
      Math.max(r.layers[name].reference.area, r.layers[name].render?.area ?? 0);
    const peak = valid.reduce((a, b) => (area(a) >= area(b) ? a : b));
    // Preserve short, visible flashes and explicitly targeted events.
    if (
      name !== "target" &&
      area(peak) < 0.01 &&
      valid.length < Math.min(rows.length, Math.max(3, rows.length * 0.05))
    )
      continue;
    const counts = valid.map((r) => r.layers[name].reference.count);
    const summary = {
      name,
      samples: valid.length,
      peakArea: area(peak),
      peakFrame: peak.index,
      peakMs: peak.ms,
      countRange: [Math.min(...counts), Math.max(...counts)],
    };
    if (valid[0].layers[name].render) {
      const overlap = (r) => r.layers[name].overlap;
      const countErrors = (key) =>
        valid.filter(
          (r) => r.layers[name].reference[key] !== r.layers[name].render[key],
        );
      const errors = countErrors("count");
      summary.countDisagreements = errors.length;
      if (errors.length) summary.firstCountDifference = errors[0].index;
      if (valid[0].layers[name].reference.bridgedCount !== undefined)
        summary.bridgedDisagreements = countErrors("bridgedCount").length;
      // Keep the smallest marks in the trace but avoid selecting a nearly
      // invisible fringe as the representative disagreement.
      const clear = valid.filter((r) => area(r) >= summary.peakArea * 0.1);
      const worst = clear.reduce((a, b) => (overlap(a) <= overlap(b) ? a : b));
      summary.meanOverlap =
        valid.reduce((s, r) => s + overlap(r), 0) / valid.length;
      summary.worstVisible = {
        index: worst.index,
        ms: worst.ms,
        ...worst.layers[name],
      };
    }
    result.push(summary);
  }
  return result.sort((a, b) => b.peakArea - a.peakArea);
}

// Look for a return across independent measured properties, including user
// probes. Compare the full overlap, not just two similar frames at a turn.
export function findRecurrence(rows, properties, side = "reference") {
  if (rows.length < 8) return null;
  const channels = [];
  // Rank each side independently. A large discrepancy on one side should
  // not change the channels chosen on the other.
  const strength = (p) => (p[side]?.range ?? 0) / (p.tolerance || 1);
  const requested = properties.filter((p) => p.requested);
  const ranked = (requested.length ? requested : [...properties]).sort(
    (a, b) => strength(b) - strength(a) || a.key.localeCompare(b.key),
  );
  for (const p of ranked) {
    const s = p[side];
    if (!s || s.status !== "varying" || s.samples !== rows.length || s.period)
      continue;
    const v = rows.map((r) => r.values[p.key]);
    const avg = v.reduce((a, b) => a + b, 0) / v.length;
    const sd = Math.sqrt(v.reduce((a, x) => a + (x - avg) ** 2, 0) / v.length);
    if (sd > 0)
      channels.push({ key: p.key, values: v.map((x) => (x - avg) / sd) });
    if (channels.length >= 16) break;
  }
  if (!channels.length) return null;
  const times = rows.map((r) => r.ms);
  const errors = [];
  for (let lag = 1; lag <= Math.floor(rows.length / 2); lag++) {
    const n = rows.length - lag;
    let sum = 0;
    for (const { values: v } of channels) {
      let err = 0;
      for (let i = lag; i < rows.length; i++)
        err += Math.min(2.5, Math.abs(v[i] - v[i - lag]));
      sum += err / n;
    }
    errors.push(sum / channels.length);
  }
  // A loop must depart before it returns. Resolve the first strong local
  // minimum, skipping held poses and near matches on slow one-way drifts.
  for (let lag = 3; lag <= errors.length; lag++) {
    const score = errors[lag - 1];
    if (
      score > 0.32 ||
      score >= errors[lag - 2] ||
      (lag < errors.length && score > errors[lag])
    )
      continue;
    if (Math.max(...errors.slice(0, lag - 1)) < Math.max(0.72, score * 3))
      continue;
    const gaps = times
      .slice(lag)
      .map((t, i) => t - times[i])
      .sort((a, b) => a - b);
    const ms = gaps[Math.floor(gaps.length / 2)];
    if (!(ms > 0) || gaps.at(-1) - gaps[0] > Math.max(0.1, ms * 0.015))
      continue;
    const first = rows[0],
      second = rows[lag];
    return {
      samples: lag,
      ms,
      from: first.index,
      to: second.index,
      pairs: rows.length - lag,
      normalizedError: Math.round(score * 1e4) / 1e4,
      signals: channels.map((c) => c.key),
    };
  }
  return null;
}

// Repeating occupancy or brightness can conceal a change of identity,
// orientation or color. Test the already decoded crop at the proposed lag
// and its multiples. Compare all candidates on the same exposure pairs.
export function checkPictureReturn(
  rows,
  interval,
  bytes,
  { width, height, panes = 1, pane = 0 },
) {
  const lag = interval.samples;
  const maxLag = Math.floor((2 * rows.length) / 3);
  const count = Math.min(4, Math.floor(maxLag / lag));
  const pairs = rows.length - count * lag;
  const rowSize = width * panes * 3,
    size = height * rowSize;
  const candidates = [];
  for (let k = 1; k <= count; k++) {
    const step = k * lag,
      delta = step * size;
    let total = 0;
    for (let i = 0; i < pairs; i++) {
      for (let y = 0; y < height; y++) {
        const start = i * size + y * rowSize + pane * width * 3;
        for (let j = start; j < start + width * 3; j++)
          total += Math.abs(bytes[j] - bytes[j + delta]);
      }
    }
    candidates.push({
      samples: step,
      to: rows[step].index,
      ms: rows[step].ms - rows[0].ms,
      meanRgbError:
        Math.round((100 * total) / (pairs * width * height * 3)) / 100,
    });
  }
  const first = candidates[0];
  const closer = candidates
    .slice(1)
    .find(
      (c) =>
        c.meanRgbError < first.meanRgbError * 0.55 &&
        first.meanRgbError - c.meanRgbError > 2,
    );
  return { pairs, candidates, closer: closer?.to ?? null };
}

export function inspectMotion(file, options = {}) {
  const {
    panes = 1,
    startFrame = 0,
    frames,
    edge = 224,
    box = [0, 0, 1, 1],
    bridge = 0,
  } = options;
  if (!Number.isInteger(bridge) || bridge < 0 || bridge > 4)
    throw Error("Use bridge from 0 to 4 analysis pixels");
  if (
    ![1, 2].includes(panes) ||
    !Number.isSafeInteger(startFrame) ||
    startFrame < 0 ||
    (frames !== undefined && (!Number.isSafeInteger(frames) || frames < 1)) ||
    !Number.isInteger(edge) ||
    edge < 32 ||
    edge > 512 ||
    !Array.isArray(box) ||
    box.length !== 4 ||
    !box.every(Number.isFinite) ||
    box[0] < 0 ||
    box[1] < 0 ||
    box[2] <= 0 ||
    box[3] <= 0 ||
    box[0] + box[2] > 1 ||
    box[1] + box[3] > 1
  )
    throw Error(
      "Use a positive frame range, 32–512 px long edge and normalized box [x,y,width,height]",
    );
  const path = resolve(file);
  const source = JSON.parse(
    execFileSync(
      "ffprobe",
      [
        "-v",
        "error",
        "-protocol_whitelist",
        "file",
        "-select_streams",
        "v:0",
        "-show_entries",
        "stream=width,height,nb_frames,duration,avg_frame_rate:format=duration",
        "-of",
        "json",
        path,
      ],
      { timeout: 15000 },
    ),
  );
  const [video] = source.streams;
  const [n, d] = video.avg_frame_rate.split("/").map(Number);
  const total =
    Number(video.nb_frames) ||
    Math.ceil((Number(video.duration ?? source.format.duration) * n) / d);
  if (video.width % panes || !(total > 0 && Number.isFinite(total)))
    throw Error("Expected equal panes and a timed movie");
  const sw = video.width / panes,
    sh = video.height,
    scale = Math.min(1, edge / Math.max(sw * box[2], sh * box[3]));
  const w = Math.round(sw * box[2] * scale),
    h = Math.round(sh * box[3] * scale);
  if (w < 2 || h < 2) throw Error("Select a larger crop");
  const size = w * h * 3 * panes;
  const maxFrames = Math.min(1800, Math.floor((96 * 1024 * 1024) / size));
  const requested = Math.min(
    frames ?? Infinity,
    Math.max(1, total - startFrame),
  );
  const stride = Math.max(1, Math.ceil(requested / maxFrames));
  const filter = [
    "trim=start_frame=" +
      startFrame +
      (frames ? ":end_frame=" + (startFrame + frames) : ""),
  ];
  if (stride > 1) filter.push("select=not(mod(n\\," + stride + "))");
  // Crop each pane before scaling so a tiny ROI does not inflate the decode.
  const crop = (k) =>
    "crop=" +
    Math.round(sw * box[2]) +
    ":" +
    Math.round(sh * box[3]) +
    ":" +
    (k * sw + Math.round(sw * box[0])) +
    ":" +
    Math.round(sh * box[1]) +
    ":exact=1,scale=" +
    w +
    ":" +
    h +
    ":flags=area,format=rgb24";
  const graph =
    filter.join(",") +
    "," +
    (panes === 1
      ? crop(0)
      : "split[a][b];[a]" +
        crop(0) +
        "[l];[b]" +
        crop(1) +
        "[r];[l][r]hstack") +
    ",showinfo";

  // showinfo on stderr provides the actual VFR clock. spawnSync keeps both
  // streams available and bounds the raw buffer even for incorrect metadata.
  const result = spawnSync(
    "ffmpeg",
    [
      "-nostdin",
      "-hide_banner",
      "-nostats",
      "-noautorotate",
      "-protocol_whitelist",
      "file",
      "-i",
      path,
      "-an",
      "-filter_complex",
      "[0:v:0]" + graph,
      "-frames:v",
      String(maxFrames + 1),
      "-fps_mode",
      "passthrough",
      "-f",
      "rawvideo",
      "-",
    ],
    { timeout: 120000, maxBuffer: (maxFrames + 1) * size + 4 * 1024 * 1024 },
  );
  if (result.error) throw result.error;
  const log = result.stderr.toString();
  if (result.status !== 0)
    throw Error("Motion decode failed: " + log.slice(-500));
  const bytes = result.stdout;
  const base = log.match(/config in time_base: (\d+)\/(\d+)/);
  const times = Array.from(
    log.matchAll(/Parsed_showinfo_.*?\bn:\s*\d+\s+pts:\s*(-?\d+)/g),
    (m) =>
      base
        ? Math.round((Number(m[1]) * Number(base[1]) * 1e6) / Number(base[2])) /
          1000
        : NaN,
  );
  if (
    !times.length ||
    bytes.length !== size * times.length ||
    times.some((t) => !Number.isFinite(t))
  )
    throw Error("No complete timed frames in range");
  const truncated = times.length > maxFrames;
  const tracks = Array.from({ length: panes }, () =>
    regionTracker(options.regions),
  );
  const previous = [];
  const rows = Array.from({ length: panes }, () => []);
  for (let i = 0; i < Math.min(times.length, maxFrames); i++) {
    const labels = [];
    for (let k = 0; k < panes; k++) {
      let rgb = bytes.subarray(i * size, (i + 1) * size);
      if (panes === 2) {
        const src = rgb;
        rgb = Buffer.allocUnsafe(w * h * 3);
        for (let row = 0; row < h; row++) {
          const from = (row * panes + k) * w * 3;
          src.copy(rgb, row * w * 3, from, from + w * 3);
        }
      }
      rows[k].push(
        measureFrame(
          {
            rgb,
            previous: previous[k],
            track: tracks[k],
            width: w,
            height: h,
            index: startFrame + i * stride,
            ms: times[i],
            pane: k,
          },
          options,
        ),
      );
      labels.push(classify(rgb, rows[k][i].background, options.target));
      previous[k] = rgb;
    }
    rows[0][i].layers = compareLayers(labels, w, h, options.target, bridge);
  }
  const layers = layerSummary(rows[0]);
  const { properties, timing, local, findings, inspect } = analyzeProperties(
    rows[0],
    rows[1],
    options,
  );
  const coverage = {
    startFrame,
    lastFrame: rows[0].at(-1).index,
    samples: rows[0].length,
    stride,
    truncated,
    box,
    width: w,
    height: h,
  };
  // Favor the requested direction, then the stronger family of opposing
  // edges in the reference. A moving object can have edges on both axes.
  const direction = options.focus?.find((k) =>
    [
      "width",
      "x",
      "changeX",
      "detailX",
      "height",
      "y",
      "changeY",
      "detailY",
    ].includes(k),
  );
  const recurrence = { reference: findRecurrence(rows[0], properties) };
  if (panes === 2) {
    recurrence.render = findRecurrence(rows[1], properties, "render");
    if (recurrence.reference?.samples !== recurrence.render?.samples)
      findings.unshift({
        key: "recurrence",
        status: "check repetition",
        reference: recurrence.reference?.ms ?? null,
        render: recurrence.render?.ms ?? null,
      });
  }
  for (const [pane, side] of ["reference", "render"].entries()) {
    const interval = recurrence[side];
    if (!interval) continue;
    interval.picture = checkPictureReturn(rows[pane], interval, bytes, {
      width: w,
      height: h,
      panes,
      pane,
    });
    if (interval.picture.closer != null)
      findings.unshift({
        key: "recurrence." + side,
        status: "check longer picture return",
        at: {
          index: interval.picture.closer,
          ms: rows[pane].find((row) => row.index === interval.picture.closer)
            .ms,
        },
      });
  }
  const returns = Object.values(recurrence)
    .filter(Boolean)
    .flatMap((r) => [r.from, r.to, r.picture.closer].filter((i) => i != null));
  const energy = (key) => rows[0].reduce((s, row) => s + row.values[key], 0);
  const scanAxis = direction
    ? ["height", "y", "changeY", "detailY"].includes(direction)
      ? "y"
      : "x"
    : energy("detailY") > 1.35 * energy("detailX")
      ? "y"
      : "x";
  return {
    coverage: { ...coverage, bridge },
    recurrence,
    properties,
    timing,
    local,
    findings,
    layers,
    inspect: [
      ...new Set([
        ...inspect.slice(0, 6),
        ...returns,
        ...layers.slice(0, 4).map((l) => l.worstVisible?.index ?? l.peakFrame),
        ...inspect.slice(6),
      ]),
    ]
      .slice(0, 12)
      .sort((a, b) => a - b),
    scanAxis,
    rows,
  };
}
