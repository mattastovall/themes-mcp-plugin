// Compare BEFORE shrinking the image. Average absolute RGB differences over
// small tiles so a disappearing outline cannot cancel a neighboring stroke.
import { execFileSync } from "node:child_process";
import { join, resolve } from "node:path";
import { writeFileSync } from "node:fs";

const ff = (args, options = {}) =>
  execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-nostdin",
      "-xerror",
      "-filter_complex_threads",
      "2",
      ...args,
    ],
    { maxBuffer: 64 * 1024 * 1024, timeout: 600000, ...options },
  );
const inputs = (files, start) =>
  files.flatMap((path) => [
    "-threads",
    "2",
    "-ss",
    String(start),
    "-i",
    resolve(path),
  ]);
const round = (x) => Math.round(x * 1000) / 1000;

export function detailMetrics(data, w, h) {
  // Packed RGB panes, left is the reference. Report observed quantities,
  // never infer a particular shutter or lens from a single edge.
  const side = w * 3,
    stride = side * 2;
  if (data.length !== stride * h) throw Error("Incomplete comparison crop");
  const totals = [0, 0, 0],
    energy = [0, 0],
    soft = [0, 0],
    bright = [0, 0];
  const changes = [0, 0],
    halo = [0, 0],
    contours = [0, 0];
  let error = 0,
    peak = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const k = y * stride + x * 3;
      for (let ch = 0; ch < 3; ch++) {
        const d = data[k + side + ch] - data[k + ch];
        totals[ch] += d;
        error += Math.abs(d);
        peak = Math.max(peak, Math.abs(d));
      }
      for (let p = 0; p < 2; p++) {
        const i = k + p * side;
        const level = Math.max(data[i], data[i + 1], data[i + 2]);
        if (level >= 180) bright[p]++;
        if (level >= 18 && level < 96) halo[p]++;
        if (!x || !y) continue;
        const dx = Math.max(
          ...[0, 1, 2].map((c) => Math.abs(data[i + c] - data[i + c - 3])),
        );
        const dy = Math.max(
          ...[0, 1, 2].map((c) => Math.abs(data[i + c] - data[i + c - stride])),
        );
        const g = Math.max(dx, dy);
        if (g > 32) contours[p]++;
        if (g >= 4 && g <= 20) soft[p]++;
        energy[p] += g * g;
        changes[p] += g;
      }
    }
  const stats = (p) => ({
    edgeStrength: round(energy[p] / Math.max(changes[p], 1)),
    strongEdges: contours[p],
    gradualEdges: soft[p],
    dimPixels: halo[p],
    highlights: bright[p],
  });
  return {
    meanAbsoluteRGB: round(error / (w * h * 3)),
    maxChannelError: peak,
    rgbBias: totals.map((v) => round(v / (w * h))),
    reference: stats(0),
    candidate: stats(1),
  };
}

function inspectCrop(files, folder, item, info, index) {
  const { fps, width, height, frames } = info;
  const w = Math.min(width, 256),
    h = Math.min(height, 256);
  const x = Math.max(0, Math.min(width - w, Math.floor(item.x - w / 2))) & ~1;
  const y = Math.max(0, Math.min(height - h, Math.floor(item.y - h / 2))) & ~1;
  const start = Math.max(0, item.frame - 1),
    count = Math.min(frames, item.frame + 2) - start;
  const crop =
    "format=rgb24,crop=" + [w, h, x, y].join(":") + ",setpts=PTS-STARTPTS";
  const bytes = ff([
    ...inputs(files, start / fps),
    "-filter_complex",
    "[0:v]" + crop + "[a];[1:v]" + crop + "[b];[a][b]hstack=shortest=1",
    "-an",
    "-frames:v",
    String(count),
    "-pix_fmt",
    "rgb24",
    "-f",
    "rawvideo",
    "-",
  ]);
  const rows = [],
    pixels = w * h * 6,
    out = Buffer.alloc(w * h * 9 * count);
  for (let n = 0; n < count; n++) {
    const frame = bytes.subarray(n * pixels, (n + 1) * pixels);
    rows.push({ frame: start + n, ...detailMetrics(frame, w, h) });
    for (let j = 0; j < h; j++) {
      const at = (n * h + j) * w * 9,
        off = j * w * 6;
      frame.copy(out, at, off, off + w * 6);
      for (let i = 0; i < w * 3; i++)
        out[at + w * 6 + i] = Math.min(
          255,
          3 * Math.abs(frame[off + i] - frame[off + i + w * 3]),
        );
    }
  }
  const file = join(folder, "detail-" + index + "-" + item.frame + ".png");
  const png = ff(
    [
      "-f",
      "rawvideo",
      "-pix_fmt",
      "rgb24",
      "-s",
      w * 3 + "x" + h * count,
      "-i",
      "pipe:0",
      "-frames:v",
      "1",
      "-c:v",
      "png",
      "-f",
      "image2pipe",
      "-",
    ],
    { input: out },
  );
  writeFileSync(file, png, { flag: "wx", mode: 0o600 });
  return {
    ...item,
    seconds: round(item.frame / fps),
    crop: { x, y, w, h },
    rows,
    file,
  };
}

export function scanFidelity(reference, movie, folder, a, b, ranges = []) {
  if (
    a.width !== b.width ||
    a.height !== b.height ||
    a.frames !== b.frames ||
    Math.abs(a.fps - b.fps) > 1e-6
  )
    return {
      status: "unaligned",
      reason:
        "Match dimensions, frame count and frame rate before native comparison.",
    };
  const { width, height, frames, fps } = b;
  if (
    !Number.isSafeInteger(frames) ||
    frames < 1 ||
    !(fps > 0) ||
    frames > 36000
  )
    throw Error("Expected 1–36000 aligned frames");
  if (
    !Array.isArray(ranges) ||
    ranges.length > 24 ||
    ranges.some(
      (r) =>
        !Array.isArray(r) ||
        r.length !== 2 ||
        !r.every(Number.isSafeInteger) ||
        r[0] < 0 ||
        r[1] <= r[0] ||
        r[1] > frames,
    )
  )
    throw Error("Use up to 24 [startFrame,endFrame) ranges");
  const files = [reference, movie];
  const cols = Math.ceil(width / 32),
    lines = Math.ceil(height / 32),
    size = 3 * cols * lines;
  const batch = Math.max(1, Math.floor((48 * 1024 * 1024) / size));
  const timeline = [];
  for (let first = 0; first < frames; first += batch) {
    const count = Math.min(batch, frames - first);
    const prepare = "setpts=PTS-STARTPTS,format=gbrp";
    const data = ff([
      ...inputs(files, first / fps),
      "-filter_complex",
      "[0:v]" +
        prepare +
        "[a];[1:v]" +
        prepare +
        "[b];[a][b]blend=all_mode=difference:shortest=1,scale=" +
        cols +
        ":" +
        lines +
        ":flags=area,format=rgb24",
      "-frames:v",
      String(count),
      "-an",
      "-fps_mode",
      "passthrough",
      "-f",
      "rawvideo",
      "-",
    ]);
    if (data.length !== count * size)
      throw Error("Incomplete native comparison");
    for (let n = 0; n < count; n++) {
      let peak = -1,
        sum = 0,
        pos = 0;
      for (let k = 0; k < size; k += 3) {
        const i = n * size + k;
        const v = data[i] + data[i + 1] + data[i + 2];
        sum += v;
        if (v > peak) {
          peak = v;
          pos = k / 3;
        }
      }
      timeline.push({
        frame: first + n,
        tileError: round(peak / 3),
        meanError: round(sum / size),
        x: Math.floor((((pos % cols) + 0.5) * width) / cols),
        y: Math.floor(((Math.floor(pos / cols) + 0.5) * height) / lines),
      });
    }
  }
  const windows = ranges.length
    ? ranges
    : Array.from({ length: Math.min(8, frames) }, (_, i) => [
        Math.floor((i * frames) / Math.min(8, frames)),
        Math.floor(((i + 1) * frames) / Math.min(8, frames)),
      ]);
  const picks = new Map();
  const add = (r) => {
    if (r.tileError > 0) picks.set(r.frame, r);
  };
  for (const [start, end] of windows) {
    const region = timeline.slice(start, end);
    for (const key of ["tileError", "meanError"])
      add(region.reduce((best, r) => (r[key] > best[key] ? r : best)));
  }
  const trace = join(folder, "native-error.json");
  writeFileSync(trace, JSON.stringify(timeline), { flag: "wx", mode: 0o600 });
  const details = Array.from(picks.values(), (item, i) =>
    inspectCrop(files, folder, item, b, i),
  );
  return {
    status: details.length ? "review" : "no_measurable_tile_error",
    frames,
    windows,
    trace,
    details,
    note: "Each row is reference, candidate, 3x absolute error. Inspect neighboring frames. Rounded block errors and sample statistics cannot prove parity. Use compareDelivery on both exports and the reference.",
  };
}

// Flag local magnification before rendering. A parent transform, an expression
// or easing overshoot can increase magnification beyond the keyed dimensions.
export function inspectPathResolution(document) {
  const risks = [];
  for (const comp of Object.values(document.compositions)) {
    for (const layer of Object.values(comp.layers)) {
      if (layer.content.kind !== "shape" || layer.content.shape !== "path")
        continue;
      const t = layer.transform;
      const peak = (channel) =>
        (channel.keys ?? []).reduce(
          (p, k) => Math.max(p, Math.abs(k.value)),
          Math.abs(channel.value),
        );
      for (const [axis, scale] of [
        ["width", "scaleX"],
        ["height", "scaleY"],
      ]) {
        const design = Math.max(1, Math.min(4096, Math.ceil(t[axis].value)));
        const extent = peak(t[axis]) * peak(t[scale]);
        if (extent >= 2 * design)
          risks.push({
            composition: comp.id,
            layer: layer.id,
            axis,
            design,
            extent: round(extent),
            magnification: round(extent / design),
          });
      }
    }
  }
  return risks.sort((a, b) => b.magnification - a.magnification);
}
