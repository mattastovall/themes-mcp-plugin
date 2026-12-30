// Local inspection, kept separate from the shared per-frame evaluator.
// Downsample spatially before decimating time. Keep source presentation times.
import { execFileSync, spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { measureFrame, analyzeProperties } from "./motion-properties.mjs";

export function inspectMotion(file, options = {}) {
  const {
    panes = 1,
    startFrame = 0,
    frames,
    edge = 224,
    box = [0, 0, 1, 1],
  } = options;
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
  const previous = [];
  const rows = Array.from({ length: panes }, () => []);
  for (let i = 0; i < Math.min(times.length, maxFrames); i++)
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
            width: w,
            height: h,
            index: startFrame + i * stride,
            ms: times[i],
            pane: k,
          },
          options,
        ),
      );
      previous[k] = rgb;
    }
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
  const energy = (key) => rows[0].reduce((s, row) => s + row.values[key], 0);
  const scanAxis = direction
    ? ["height", "y", "changeY", "detailY"].includes(direction)
      ? "y"
      : "x"
    : energy("detailY") > 1.35 * energy("detailX")
      ? "y"
      : "x";
  return {
    coverage,
    properties,
    timing,
    local,
    findings,
    inspect,
    scanAxis,
    rows,
  };
}
