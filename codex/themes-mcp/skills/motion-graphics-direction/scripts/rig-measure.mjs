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
  const stride = width + 2,
    mask = new Uint8Array(stride * (height + 2));
  let count = 0;
  for (let y = 0, i = 0; y < height; y++)
    for (let x = 0; x < width; x++, i += 3) {
      if (matches(rgb[i], rgb[i + 1], rgb[i + 2], x, y)) {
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
