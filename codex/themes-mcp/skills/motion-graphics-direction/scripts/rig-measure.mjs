// Stream RGB frames without Python, OpenCV or a whole-clip memory buffer.
import { spawn, execFileSync } from "node:child_process";
import { resolve } from "node:path";

export async function* videoFrames(path, { fps } = {}) {
  const file = resolve(path);
  const [width, height] = execFileSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-select_streams",
      "v:0",
      "-show_entries",
      "stream=width,height",
      "-of",
      "csv=p=0",
      file,
    ],
    { encoding: "utf8" },
  )
    .trim()
    .split(",")
    .map(Number);
  const size = width * height * 3;
  if (!Number.isSafeInteger(size) || size <= 0 || size > 3 * 8192 * 4320)
    throw Error("Expected a video up to 8K");
  if (fps !== undefined && !(Number.isFinite(fps) && fps > 0 && fps <= 240))
    throw Error("Invalid frame rate");
  const child = spawn(
    "ffmpeg",
    [
      "-nostdin",
      "-v",
      "error",
      "-noautorotate",
      "-i",
      file,
      "-map",
      "0:v:0",
      ...(fps ? ["-vf", "fps=" + fps] : []),
      "-fps_mode",
      "passthrough",
      "-pix_fmt",
      "rgb24",
      "-f",
      "rawvideo",
      "pipe:1",
    ],
    { stdio: ["ignore", "pipe", "inherit"] },
  );
  let failure;
  child.on("error", (error) => (failure = error));
  const done = new Promise((resolve) => child.once("close", resolve));
  try {
    let index = 0,
      pos = 0,
      rgb = Buffer.allocUnsafe(size);
    for await (const chunk of child.stdout) {
      let i = 0;
      while (i < chunk.length) {
        const n = chunk.copy(rgb, pos, i, i + size - pos);
        i += n;
        pos += n;
        if (pos === size) {
          yield { index: index++, width, height, rgb };
          rgb = Buffer.allocUnsafe(size);
          pos = 0;
        }
      }
    }
    const code = await done;
    if (failure) throw failure;
    if (code !== 0 || pos || !index) throw Error("Incomplete video decode");
  } finally {
    if (child.exitCode === null) child.kill();
    await done;
  }
}

// Eight-connected components. Centroids use composition pixel coordinates,
// bounds use exclusive right and bottom edges. Retain small marks explicitly.
export function regions(
  { width, height, rgb },
  matches,
  { minArea = 1, axis = false } = {},
) {
  if (
    !Number.isSafeInteger(width) ||
    !Number.isSafeInteger(height) ||
    width <= 0 ||
    height <= 0 ||
    rgb.length !== 3 * width * height
  )
    throw Error("Expected RGB24");
  return connectedRegions(
    width,
    height,
    (x, y, i) => matches(rgb[i * 3], rgb[i * 3 + 1], rgb[i * 3 + 2], x, y),
    minArea,
    axis,
  );
}

export function connectedRegions(
  width,
  height,
  inside,
  minArea = 1,
  axis = false,
) {
  const stride = width + 2,
    mask = new Uint8Array(stride * (height + 2));
  let count = 0;
  for (let y = 0, i = 0; y < height; y++)
    for (let x = 0; x < width; x++, i++) {
      if (inside(x, y, i)) {
        mask[(y + 1) * stride + x + 1] = 1;
        count++;
      }
    }
  const queue = new Int32Array(count),
    found = [];
  const neighbors = [
    -stride - 1,
    -stride,
    -stride + 1,
    -1,
    1,
    stride - 1,
    stride,
    stride + 1,
  ];
  for (let start = 0; start < mask.length; start++) {
    if (!mask[start]) continue;
    let left = width,
      top = height,
      right = 0,
      bottom = 0,
      sx = 0,
      sy = 0,
      xx = 0,
      xy = 0,
      yy = 0,
      area = 1;
    queue[0] = start;
    mask[start] = 0;
    for (let i = 0; i < area; i++) {
      const at = queue[i],
        x = (at % stride) - 1,
        y = Math.floor(at / stride) - 1;
      left = Math.min(x, left);
      top = Math.min(y, top);
      right = Math.max(x + 1, right);
      bottom = Math.max(y + 1, bottom);
      sx += x;
      sy += y;
      if (axis) {
        xx += x * x;
        xy += x * y;
        yy += y * y;
      }
      for (const offset of neighbors)
        if (mask[at + offset]) {
          mask[at + offset] = 0;
          queue[area++] = at + offset;
        }
    }
    if (area >= minArea) {
      const region = {
        x: sx / area + 0.5,
        y: sy / area + 0.5,
        left,
        top,
        right,
        bottom,
        area,
      };
      if (axis) {
        // Principal axis of the visible silhouette, ambiguous by 180°.
        const a = xx - (sx * sx) / area,
          b = yy - (sy * sy) / area,
          c = 2 * (xy - (sx * sy) / area);
        const anisotropy = Math.hypot(a - b, c);
        region.confidence = a + b > 0 ? anisotropy / (a + b) : 0;
        region.axis =
          region.confidence > 1e-8
            ? (Math.atan2(c, a - b) * 90) / Math.PI
            : null;
      }
      found.push(region);
    }
  }
  return found.sort((a, b) => b.area - a.area);
}

// Inspect a fixed ink band even when the copy changes. Compare adjacent
// block averages, not individual grain specks. No cross-strip comparisons.
export function inkProfile(
  { width, height, rgb },
  {
    x = 0,
    y = 0,
    w = width - x,
    h = height - y,
    threshold = 68,
    bands = 6,
    block = 6,
  } = {},
) {
  if (
    ![width, height, x, y, w, h, threshold, bands, block].every(
      Number.isSafeInteger,
    ) ||
    width < 1 ||
    height < 1 ||
    rgb.length !== width * height * 3 ||
    x < 0 ||
    y < 0 ||
    x + w > width ||
    y + h > height ||
    threshold < 0 ||
    threshold > 255 ||
    bands < 1 ||
    bands > 64 ||
    block < 1 ||
    block > 256 ||
    w < bands * block * 2 ||
    h < block * 2
  )
    throw Error("Use a valid RGB24 crop with at least 2×2 blocks per ink band");
  let total = 0;
  const strips = Array.from({ length: bands }, (_, i) => {
    const start = x + Math.floor((i * w) / bands);
    const end = x + Math.floor(((i + 1) * w) / bands);
    const cols = Math.floor((end - start) / block),
      rows = Math.floor(h / block);
    const sums = new Float64Array(cols);
    let lit = 0,
      dx = 0,
      dy = 0;
    for (let row = y; row < y + h; row += block) {
      let prev = 0;
      for (let col = start, j = 0; col < end; col += block, j++) {
        let sum = 0;
        for (let yy = row; yy < Math.min(y + h, row + block); yy++) {
          let p = (yy * width + col) * 3;
          for (let xx = col; xx < Math.min(end, col + block); xx++, p += 3) {
            const v = Math.max(rgb[p], rgb[p + 1], rgb[p + 2]);
            sum += v;
            if (v > threshold) lit++;
          }
        }
        // Cropped boundary blocks still count towards foreground coverage.
        if (j >= cols || row + block > y + h) continue;
        if (j) dx += Math.abs(sum - prev);
        if (row > y) dy += Math.abs(sum - sums[j]);
        prev = sums[j] = sum;
      }
    }
    total += lit;
    return {
      coverage: lit / ((end - start) * h),
      contrastX: dx / (rows * (cols - 1) * block * block),
      contrastY: dy / (cols * (rows - 1) * block * block),
    };
  });
  return { coverage: total / (w * h), bands: strips };
}

// Measure opposed edges at half local contrast. Ink area and a fixed
// threshold both grow with defocus even when the underlying stem is rigid.
function strokeRuns(row) {
  const smooth = Float32Array.from(
    row,
    (v, i) => ((row[i - 1] ?? v) + 2 * v + (row[i + 1] ?? v)) / 4,
  );
  let lo = 0,
    hi = 0,
    sign = 0;
  const turns = [];
  for (let i = 0; i < smooth.length; i++) {
    if (smooth[i] < smooth[lo]) {
      lo = i;
      if (sign < 0) hi = i;
    }
    if (smooth[i] > smooth[hi]) {
      hi = i;
      if (sign > 0) lo = i;
    }
    if (smooth[hi] - smooth[lo] < 36) continue;
    if (hi > lo && sign <= 0) {
      turns.push(lo);
      lo = hi;
      sign = 1;
    } else if (hi < lo && sign >= 0) {
      turns.push(hi);
      hi = lo;
      sign = -1;
    }
  }
  if (sign) turns.push(sign > 0 ? hi : lo);
  const edges = [];
  for (let i = 1; i < turns.length; i++) {
    const start = turns[i - 1],
      end = turns[i],
      d = smooth[end] - smooth[start];
    const crossing = (fraction) => {
      const level = smooth[start] + fraction * d;
      let j = start + 1;
      while (j < end && (smooth[j] - level) * d < 0) j++;
      return j - 0.5 + (level - smooth[j - 1]) / (smooth[j] - smooth[j - 1]);
    };
    edges.push({
      x: crossing(0.5),
      rising: d > 0,
      soft: crossing(0.8) - crossing(0.2),
    });
  }
  const runs = [];
  for (let i = 1; i < edges.length; i++) {
    const a = edges[i - 1],
      b = edges[i];
    if (!a.rising || b.rising) continue;
    const width = b.x - a.x,
      softness = (a.soft + b.soft) / 2;
    if (width >= 4 && width > 1.6 * softness)
      runs.push({
        left: a.x,
        right: b.x,
        width,
        center: (a.x + b.x) / 2,
        softness,
      });
  }
  return runs;
}

const round = (x) => Math.round(x * 100) / 100;
function extent(values) {
  return Math.max(...values) - Math.min(...values);
}

// One row per exposure, x in pixels. Never bridge a missing or merged pair.
// These are visible strokes, not OCR identities. Preserve the raw edge tracks.
export function strokeMotion(rows) {
  if (
    !rows.length ||
    !rows[0].length ||
    rows.some((r) => r.length !== rows[0].length)
  )
    throw Error("Expected one scanline of equal width per frame");
  let active = [];
  const tracks = [];
  for (const [frame, row] of rows.entries()) {
    const next = [];
    for (const run of strokeRuns(row)) {
      let match,
        best = Infinity;
      for (const track of active) {
        const prev = track.samples.at(-1);
        const cost = Math.max(
          Math.abs(run.left - prev.left),
          Math.abs(run.right - prev.right),
        );
        if (
          cost >= best ||
          cost > Math.max(4, prev.width * 0.45) ||
          Math.abs(run.width - prev.width) > Math.max(3, prev.width * 0.33)
        )
          continue;
        best = cost;
        match = track;
      }
      if (!match) {
        match = { first: frame, samples: [] };
        tracks.push(match);
      } else active.splice(active.indexOf(match), 1);
      match.samples.push(
        Object.fromEntries(Object.entries(run).map(([k, v]) => [k, round(v)])),
      );
      next.push(match);
    }
    active = next;
  }
  return tracks
    .filter((t) => t.samples.length >= 5)
    .map(({ first, samples }) => {
      const widths = samples.map((s) => s.width);
      const range = extent(widths),
        peak = Math.max(...widths);
      const softnessChange = extent(samples.map((s) => s.softness));
      const displacement = extent(samples.map((s) => s.center));
      // A quantized boundary or broadening halo is weak evidence for scale.
      const stretch = range > Math.max(2, 0.13 * peak, 1.5 * softnessChange);
      return {
        first,
        last: first + samples.length - 1,
        x: round(samples[0].center),
        stretch,
        widthChange: round(range),
        centerTravel: round(displacement),
        softnessChange: round(softnessChange),
        narrowest: first + widths.indexOf(Math.min(...widths)),
        widest: first + widths.indexOf(peak),
        samples,
      };
    });
}

// Require independent positions with overlapping visible intervals. Compare
// interior extrema only. Endpoint minima are usually lost or merged strokes.
export function strokePhase(tracks) {
  const events = [];
  for (const t of tracks.filter((t) => t.stretch)) {
    const w = t.samples.map((s) => s.width);
    for (let i = 2; i < w.length - 2; i++) {
      if (w[i] >= w[i - 1] || w[i] > w[i + 1]) continue;
      const rise =
        Math.min(
          Math.max(...w.slice(Math.max(0, i - 8), i)),
          Math.max(...w.slice(i + 1, i + 9)),
        ) - w[i];
      if (rise > Math.max(2, 0.15 * w[i], t.softnessChange))
        events.push({
          track: t,
          frame: t.first + i,
          x: t.samples[i].center,
          rise: round(rise),
        });
    }
  }
  const waves = [];
  for (const sign of [1, -1]) {
    const ordered = events.slice().sort((a, b) => sign * (a.x - b.x));
    const paths = [];
    for (const e of ordered) {
      let path = [];
      for (const p of paths) {
        const last = p.at(-1),
          dt = e.frame - last.frame;
        if (
          dt > 0 &&
          dt <= 6 &&
          Math.abs(e.x - last.x) > 8 &&
          last.track.last >= e.track.first &&
          e.track.last >= last.track.first &&
          p.length > path.length &&
          !p.some((other) => other.track === e.track)
        )
          path = p;
      }
      paths.push([...path, e]);
    }
    const best = paths.sort((a, b) => b.length - a.length)[0];
    if (best?.length >= 3)
      waves.push({
        direction: sign > 0 ? "left-to-right" : "right-to-left",
        minima: best.map(({ frame, x, rise }) => ({ frame, x, rise })),
      });
  }
  waves.sort((a, b) => b.minima.length - a.minima.length);
  return waves[0] && waves[0].minima.length !== waves[1]?.minima.length
    ? waves[0]
    : null;
}

// A color wipe or a focus pull can sweep independently of geometry. Time
// the recovery of horizontal detail without using it as a scale estimate.
export function detailSweep(energy) {
  const onsets = energy[0].map((_, j) => {
    const values = energy.map((row) => row[j]);
    const floor = Math.min(...values),
      peak = Math.max(...values);
    if (peak - floor < 0.35) return null;
    const level = (peak + floor) / 2;
    const i = values.findIndex(
      (v, k) =>
        k > 0 && values[k - 1] < level && v >= level && values[k + 1] >= level,
    );
    if (i < 0) return null;
    return round(i - 1 + (level - values[i - 1]) / (values[i] - values[i - 1]));
  });
  const valid = onsets.flatMap((t, i) => (t === null ? [] : [{ t, i }]));
  const slopes = [];
  for (const a of valid)
    for (const b of valid)
      if (b.i > a.i) slopes.push((b.t - a.t) / (b.i - a.i));
  // Discard outlying edge bands that are already sharp as the shot opens.
  // Fit the largest coherent group, then prefer the smallest timing error.
  const fits = [];
  for (const slope of slopes)
    for (const { t, i } of valid) {
      const offset = t - i * slope;
      const error = (p) => Math.abs(p.t - offset - p.i * slope);
      const support = valid.filter((p) => error(p) <= 1.5);
      if (
        support.length < Math.max(4, valid.length * 0.7) ||
        extent(support.map((p) => p.i)) < 4
      )
        continue;
      fits.push({
        slope,
        support,
        error: support.reduce((s, p) => s + error(p), 0),
      });
    }
  fits.sort((a, b) => b.support.length - a.support.length || a.error - b.error);
  if (!fits.length || Math.abs(fits[0].slope) < 0.3)
    return { onsets, direction: null };
  const { slope, support } = fits[0];
  return {
    onsets,
    direction: slope < 0 ? "right-to-left" : "left-to-right",
    framesPerBand: round(slope),
    support: support.length,
  };
}

// Slit scans preserve consecutive changes that sparse contact sheets omit.
// Bounded decode for short review windows. The comparison uses the same
// columns and exposure indices on both sides, even when the copy changes.
export function inspectStrokes(
  file,
  {
    startFrame = 0,
    frames = 120,
    top = 0,
    bottom,
    panes = 1,
    dark = "auto",
    axis = "x",
    box,
  } = {},
) {
  const [w, h] = execFileSync(
    "ffprobe",
    [
      "-v",
      "error",
      "-select_streams",
      "v:0",
      "-show_entries",
      "stream=width,height",
      "-of",
      "csv=p=0",
      resolve(file),
    ],
    { encoding: "utf8" },
  )
    .trim()
    .split(",")
    .map(Number);
  let left = 0,
    span = w / panes;
  if (box) {
    if (!Array.isArray(box) || box.length !== 4 || !box.every(Number.isFinite))
      throw Error("Expected a normalized crop");
    left = Math.round((box[0] * w) / panes);
    top = Math.round(box[1] * h);
    span = Math.round((box[2] * w) / panes);
    bottom = top + Math.round(box[3] * h);
    if (left < 0 || span < 1 || left + span > w / panes)
      throw Error("Invalid horizontal crop");
  }
  bottom ??= h;
  if (
    ![w, h, top, bottom, startFrame, frames].every(Number.isSafeInteger) ||
    w < 8 ||
    top < 0 ||
    bottom > h ||
    bottom <= top ||
    startFrame < 0 ||
    frames < 1 ||
    frames > 240 ||
    ![1, 2].includes(panes) ||
    w % panes
  )
    throw Error("Use a valid vertical crop and 1–240 consecutive video frames");
  const vertical = axis === "y";
  if (!["x", "y"].includes(axis) || ![true, false, "auto"].includes(dark))
    throw Error("Use axis x or y and dark true, false or auto");
  const width = Math.min(vertical ? bottom - top : span, 1280),
    cols = width * panes,
    bands = Math.min(48, vertical ? span : bottom - top);
  const crop = (k) =>
    "crop=" +
    span +
    ":" +
    (bottom - top) +
    ":" +
    ((k * w) / panes + left) +
    ":" +
    top +
    ":exact=1";
  const graph =
    "trim=start_frame=" +
    startFrame +
    ":end_frame=" +
    (startFrame + frames) +
    "," +
    (span === w / panes
      ? "crop=iw:" + (bottom - top) + ":0:" + top + ":exact=1"
      : panes === 1
        ? crop(0)
        : "split[a][b];[a]" +
          crop(0) +
          "[l];[b]" +
          crop(1) +
          "[r];[l][r]hstack") +
    ",scale=" +
    (vertical ? bands * panes : cols) +
    ":" +
    (vertical ? width : bands) +
    ":flags=area,format=rgb24";
  const bytes = execFileSync(
    "ffmpeg",
    [
      "-nostdin",
      "-v",
      "error",
      "-noautorotate",
      "-i",
      resolve(file),
      "-an",
      "-filter_complex",
      "[0:v:0]" + graph,
      "-fps_mode",
      "passthrough",
      "-f",
      "rawvideo",
      "-",
    ],
    { timeout: 120000, maxBuffer: cols * bands * frames * 3 + 65536 },
  );
  const count = bytes.length / (cols * bands * 3);
  if (!Number.isInteger(count) || !count)
    throw Error("No complete scanlines in range");
  const pixel = (i, x, y) =>
    3 *
    (i * cols * bands +
      (vertical
        ? (x % width) * bands * panes + Math.floor(x / width) * bands + y
        : y * cols + x));
  const inverted = Array.from({ length: panes }, (_, k) => {
    if (dark !== "auto") return dark;
    let bright = 0;
    for (let j = 0; j < bands; j++)
      for (const edge of [0, width - 1]) {
        const p = pixel(0, k * width + edge, j);
        if ((bytes[p] + bytes[p + 1] + bytes[p + 2]) / 3 > 128) bright++;
      }
    return bright > bands;
  });
  const orient = (direction) =>
    vertical && direction
      ? direction === "right-to-left"
        ? "bottom-to-top"
        : "top-to-bottom"
      : direction;
  const profile = (i, y) => {
    const row = new Uint8Array(cols);
    for (let x = 0; x < cols; x++) {
      const p = pixel(i, x, y);
      const brightness = Math.max(bytes[p], bytes[p + 1], bytes[p + 2]);
      row[x] = inverted[Math.floor(x / width)]
        ? 255 - Math.min(bytes[p], bytes[p + 1], bytes[p + 2])
        : brightness;
    }
    return row;
  };
  // Choose levels on the reference only. Avoid selecting five nearly
  // identical rows through a high-contrast static border.
  const levels = Array.from({ length: bands }, (_, y) => {
    let score = 0;
    for (let i = 0; i < count; i += Math.max(1, Math.floor(count / 24))) {
      const a = profile(i, y);
      for (let x = 3; x < width; x++)
        score += Math.max(0, Math.abs(a[x] - a[x - 3]) - 18);
    }
    return { y, score };
  }).sort((a, b) => b.score - a.score);
  const chosen = [];
  for (const { y, score } of levels) {
    if (chosen.length >= 5 || score < levels[0].score * 0.15) break;
    if (
      chosen.every(
        (k) => Math.abs(y - k) >= Math.max(1, Math.floor(bands / 20)),
      )
    )
      chosen.push(y);
  }
  const scans = [];
  const stride = Math.max(1, Math.round(width / 135));
  const sweeps = Array.from({ length: panes }, (_, k) => {
    const energy = Array.from({ length: count }, (_, i) => {
      const bins = Array(8).fill(0);
      for (const y of chosen) {
        const line = profile(i, y);
        for (let x = 0; x < width - stride; x++) {
          const a = x + k * width;
          bins[Math.floor((x * 8) / width)] += Math.max(
            0,
            Math.abs(line[a] - line[a + stride]) - 35,
          );
        }
      }
      return bins.map((v) => round((v * 8) / (chosen.length * width)));
    });
    const timing = detailSweep(energy);
    return { ...timing, direction: orient(timing.direction), energy };
  });
  const slices = chosen
    .sort((a, b) => a - b)
    .map((y) => {
      const rows = Array.from({ length: count }, (_, i) => profile(i, y));
      scans.push(...rows, new Uint8Array(cols));
      return {
        [vertical ? "x" : "y"]: vertical
          ? round(left + ((y + 0.5) * span) / bands)
          : round(top + ((y + 0.5) * (bottom - top)) / bands),
        panes: Array.from({ length: panes }, (_, k) => {
          const tracks = strokeMotion(
            rows.map((row) => row.subarray(k * width, (k + 1) * width)),
          );
          const phase = strokePhase(tracks);
          if (phase) phase.direction = orient(phase.direction);
          return { tracks, phase };
        }),
      };
    });
  const summary = slices.map((s) => ({
    [vertical ? "x" : "y"]: vertical ? s.x : s.y,
    panes: s.panes.map(({ tracks, phase }) => ({
      tracked: tracks.length,
      changingWidth: tracks.filter((t) => t.stretch).length,
      phase,
    })),
  }));
  const png = execFileSync(
    "ffmpeg",
    [
      "-v",
      "error",
      "-f",
      "rawvideo",
      "-pix_fmt",
      "gray",
      "-s",
      cols + "x" + scans.length,
      "-i",
      "-",
      "-vf",
      "scale=iw:ih*" + Math.max(1, Math.ceil(155 / count)) + ":flags=neighbor",
      "-frames:v",
      "1",
      "-c:v",
      "png",
      "-f",
      "image2pipe",
      "-",
    ],
    { input: Buffer.concat(scans), maxBuffer: 16 * 1024 * 1024 },
  );
  return {
    png,
    summary,
    detailTiming: sweeps.map(({ energy, ...timing }) => timing),
    details: {
      startFrame,
      count,
      width,
      axis,
      inverted,
      sourceWidth: vertical ? bottom - top : span,
      origin: vertical ? top : left,
      slices,
      sweeps,
    },
  };
}

// Compare evidence by scanline rather than claiming that any one track is
// a whole letter. A null direction on either side is never a positive match.
export function strokeFindings({ summary, detailTiming }) {
  const findings = [];
  const comparable = summary.filter(
    ({ panes: [a, b] }) => a.tracked >= 3 && b.tracked >= 3,
  );
  const stronger = comparable.filter(
    ({ panes: [a, b] }) =>
      a.changingWidth / a.tracked - b.changingWidth / b.tracked > 0.2,
  );
  if (stronger.length >= Math.max(2, comparable.length * 0.6))
    findings.push(
      "More sections change width in the reference. Check local scale, spacing and rotation before adding smear.",
    );
  const [a, b] = detailTiming;
  if (a.direction && a.direction !== b.direction)
    findings.push(
      "Detail returns " +
        a.direction +
        " in the reference. " +
        (b.direction
          ? "The render goes " + b.direction + "."
          : "The render has no clear order.") +
        " Check the reveal separately from width.",
    );
  if (
    a.direction &&
    a.direction === b.direction &&
    Math.abs(a.framesPerBand - b.framesPerBand) > 0.5
  )
    findings.push(
      "Detail travels in the same direction at a different rate. Compare the onset frames before adjusting the delay between elements.",
    );
  if (
    summary.some(
      ({ panes: [ref, out] }) =>
        ref.phase && ref.phase.direction !== out.phase?.direction,
    )
  )
    findings.push(
      "The order of measured width minima differs or is unresolved. Compare a zero-delay pass with the phased pass.",
    );
  return findings;
}
