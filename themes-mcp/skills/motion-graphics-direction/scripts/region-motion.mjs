// Normalize each measured window independently. Registration removes translation
// and changes of extent, not rotation, perspective, occlusion or changes of identity.
const W = 48,
  H = 32;
const features = {
  left: [0.01, "crop width"],
  top: [0.01, "crop height"],
  width: [0.02, "crop width"],
  height: [0.02, "crop height"],
  light: [4, "8-bit"],
  contrast: [4, "8-bit"],
  chroma: [5, "8-bit"],
  detail: [2, "8-bit"],
  gradientX: [1, "8-bit/grid step"],
  gradientY: [1, "8-bit/grid step"],
  edgeX: [0.025, "region width"],
  edgeY: [0.025, "region height"],
  spreadX: [0.02, "region width"],
  spreadY: [0.02, "region height"],
  change: [5, "8-bit"],
  dx: [0.018, "region width/sample"],
  dy: [0.026, "region height/sample"],
  drift: [0.025, "region diagonal/sample"],
  residual: [5, "8-bit"],
};
function validBox(b) {
  return (
    Array.isArray(b) &&
    b.length === 4 &&
    b.every(Number.isFinite) &&
    b[0] >= 0 &&
    b[1] >= 0 &&
    b[2] > 0 &&
    b[3] > 0 &&
    b[0] + b[2] <= 1.0000001 &&
    b[1] + b[3] <= 1.0000001
  );
}
const defaults = [{ name: "inside" }];
function plans(regions = defaults) {
  if (!Array.isArray(regions) || regions.length > 8)
    throw Error("Choose at most eight regions");
  const names = new Set();
  return regions.map(
    ({ name, box = [0, 0, 1, 1], follow = "foreground", locate }) => {
      if (
        typeof name !== "string" ||
        !/^[a-zA-Z]\w{0,23}$/.test(name) ||
        names.has(name) ||
        !validBox(box) ||
        !["foreground", "largest", "frame"].includes(follow) ||
        (locate !== undefined && typeof locate !== "function")
      )
        throw Error(
          "Use a unique region name, normalized box, and foreground, largest or frame tracking",
        );
      names.add(name);
      return { name, box, follow, locate };
    },
  );
}
export function regionLimits(regions) {
  const out = {};
  for (const { name } of plans(regions))
    for (const [key, [tolerance, unit]] of Object.entries(features))
      out[name + "." + key] = { tolerance, unit };
  return out;
}
function extent(plan, input) {
  const { components, width, height } = input;
  if (plan.locate) {
    const b = plan.locate(input);
    if (b == null) return null;
    if (!validBox(b))
      throw Error("Region locator must return a normalized box or null");
    return b;
  }
  if (plan.follow === "frame") return [0, 0, 1, 1];
  if (!components.length) return null;
  const main = components[0];
  // An ambiguous largest component is not an identity tracker.
  if (plan.follow === "largest" && components[1]?.area >= main.area * 0.92)
    return null;
  const parts =
    plan.follow === "largest"
      ? [main]
      : components.filter((p) => p.area >= main.area * 0.085);
  if (parts.length > 512) return null;
  const x = Math.min(...parts.map((p) => p.left)),
    y = Math.min(...parts.map((p) => p.top));
  return [
    x / width,
    y / height,
    (Math.max(...parts.map((p) => p.right)) - x) / width,
    (Math.max(...parts.map((p) => p.bottom)) - y) / height,
  ];
}
function patch(input, box) {
  const { width, height, rgb, gray } = input,
    pixels = rgb ?? gray,
    channels = rgb ? 3 : 1;
  const out = new Uint8Array(W * H * channels);
  const coord = (pos, size, length, t) =>
    Math.min(
      length - 1,
      Math.max(
        0,
        Math.min(
          (pos + size) * length - 1,
          Math.max(pos * length, (pos + size * t) * length - 0.5),
        ),
      ),
    );
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const a = coord(box[0], box[2], width, (x + 0.5) / W);
      const b = coord(box[1], box[3], height, (y + 0.5) / H);
      const i = Math.floor(a),
        j = Math.floor(b),
        u = a - i,
        v = b - j;
      const p = (i + j * width) * channels,
        dx = i + 1 < width ? channels : 0,
        dy = j + 1 < height ? width * channels : 0;
      for (let k = 0; k < channels; k++) {
        const q = p + k;
        out[(x + y * W) * channels + k] = Math.round(
          (1 - v) * ((1 - u) * pixels[q] + u * pixels[q + dx]) +
            v * ((1 - u) * pixels[q + dy] + u * pixels[q + dy + dx]),
        );
      }
    }
  return out;
}
// Mutual local patch matches. Reject flat patches, ambiguous repeats and
// boundary hits rather than inventing a motion vector for a disappearing mark.
function match(a, b, p) {
  let best = Infinity,
    next = Infinity,
    offset;
  for (let y = -3; y <= 3; y++)
    for (let x = -3; x <= 3; x++) {
      const d = x + y * W;
      let error = 0;
      for (let j = -2; j <= 2 && error < next; j++)
        for (let i = p + j * W - 2; i <= p + j * W + 2; i++)
          error += Math.abs(a[i] - b[i + d]);
      if (error < best) {
        next = best;
        best = error;
        offset = { x, y, d, error: best / 25 };
      } else if (error < next) next = error;
    }
  return best + 25 < next &&
    best < 25 * 32 &&
    Math.abs(offset.x) < 3 &&
    Math.abs(offset.y) < 3
    ? offset
    : null;
}
function flow(a, b) {
  const matches = [];
  for (let y = 7; y < H - 7; y += 5)
    for (let x = 7; x < W - 7; x += 5) {
      const p = x + y * W;
      let energy = 0;
      for (let j = -2; j <= 2; j++)
        for (let i = p + j * W - 2; i <= p + j * W + 2; i++)
          energy += Math.abs(a[i] - a[p]);
      if (energy < 25 * 8) continue;
      const m = match(a, b, p);
      if (!m || match(b, a, p + m.d)?.d !== -m.d) continue;
      matches.push({
        x: x / W,
        y: y / H,
        dx: m.x / W,
        dy: m.y / H,
        error: m.error,
      });
    }
  return matches;
}
function describe(data, channels, old) {
  const n = W * H,
    luma = new Uint8Array(n);
  let sum = 0,
    sq = 0,
    change = 0,
    chroma = 0,
    gradX = 0,
    gradY = 0,
    weight = 0,
    sx = 0,
    sy = 0,
    xx = 0,
    yy = 0;
  for (let i = 0; i < n; i++) {
    const p = i * channels,
      r = data[p],
      g = channels === 3 ? data[p + 1] : r,
      b = channels === 3 ? data[p + 2] : r;
    const l = (luma[i] = (77 * r + 150 * g + 29 * b) >> 8);
    sum += l;
    sq += l * l;
    chroma += Math.max(r, g, b) - Math.min(r, g, b);
    const x = i % W,
      y = Math.floor(i / W);
    let w = 0;
    for (let k = p; k < p + channels; k++) {
      if (old) change += Math.abs(data[k] - old.data[k]);
      const dx = x ? Math.abs(data[k] - data[k - channels]) : 0;
      const dy = y ? Math.abs(data[k] - data[k - W * channels]) : 0;
      gradX += dx;
      gradY += dy;
      w += dx + dy;
    }
    weight += w;
    sx += x * w;
    sy += y * w;
    xx += x * x * w;
    yy += y * y * w;
  }
  const values = {
    light: sum / n,
    contrast: Math.sqrt(Math.max(0, sq / n - (sum / n) ** 2)),
    detail: weight / n / channels,
    gradientX: gradX / (H * (W - 1) * channels),
    gradientY: gradY / (W * (H - 1) * channels),
  };
  if (channels === 3) values.chroma = chroma / n;
  if (values.detail > 1) {
    values.edgeX = (sx / weight + 0.5) / W;
    values.edgeY = (sy / weight + 0.5) / H;
    values.spreadX =
      Math.sqrt(Math.max(0, xx / weight - (sx / weight) ** 2)) / W;
    values.spreadY =
      Math.sqrt(Math.max(0, yy / weight - (sy / weight) ** 2)) / H;
  }
  const matches = old ? flow(old.luma, luma) : [];
  if (old) values.change = change / n / channels;
  if (matches.length >= 3) {
    const mean = (f) => matches.reduce((s, m) => s + f(m), 0) / matches.length;
    values.dx = mean((m) => m.dx);
    values.dy = mean((m) => m.dy);
    values.drift = mean(
      (m) =>
        Math.hypot((m.dx - values.dx) * W, (m.dy - values.dy) * H) /
        Math.hypot(W, H),
    );
    values.residual = mean((m) => m.error);
  }
  return { values, matches, luma };
}
export function regionTracker(regions) {
  const plan = plans(regions),
    history = new Map();
  return (input, values) => {
    const trace = Object.create(null),
      samples = Object.create(null);
    for (const spec of plan) {
      const { name, box } = spec,
        base = extent(spec, input);
      const old = history.get(name);
      history.delete(name);
      if (!base) continue;
      const [x, y, w, h] = base;
      const rect = [x + w * box[0], y + h * box[1], w * box[2], h * box[3]];
      if (rect[2] * input.width < 4 || rect[3] * input.height < 4) continue;
      const channels = input.rgb ? 3 : 1,
        data = patch(input, rect);
      const prev = input.previous && old?.channels === channels ? old : null;
      const d = describe(data, channels, prev);
      history.set(name, { data, channels, luma: d.luma });
      const all = {
        left: rect[0],
        top: rect[1],
        width: rect[2],
        height: rect[3],
        ...d.values,
      };
      for (const [key, v] of Object.entries(all))
        values[name + "." + key] = Math.round(v * 1e5) / 1e5;
      trace[name] = { box: rect, matches: d.matches.length };
      samples[name] = {
        ...trace[name],
        width: W,
        height: H,
        channels,
        data,
        previous: prev?.data,
        vectors: d.matches,
      };
    }
    return { trace, samples };
  };
}
