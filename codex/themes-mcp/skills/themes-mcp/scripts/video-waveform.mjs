// Source clock throughout. Only the selected window leaves this helper.
import { timeline, drawTimeline } from "./video-timeline.mjs";
import { audioWindow, frames, scanPicture } from "./video-evidence.mjs";

const rate = 24; // Stereo pairs per millisecond in audioWindow
const width = 1344;
const db = (v) => (v ? Math.round(200 * Math.log10(v / 32768)) / 10 : null);

export function measureWaveform(pcm, startMs, endMs, precedingMs = 0) {
  const samples = rate * (endMs - startMs);
  const bins = new Float32Array(width);
  const levels = [];
  let peak = 0,
    peakMs = null,
    power = 0;
  // Peak across channels preserves attacks even for opposite polarities.
  const pairs = Math.min(
    samples,
    Math.floor(pcm.length / 4) - precedingMs * rate,
  );
  for (let i = -precedingMs * rate; i < pairs; i++) {
    const offset = (i + precedingMs * rate) * 4;
    const l = pcm.readInt16LE(offset),
      r = pcm.readInt16LE(offset + 2);
    const value = Math.max(Math.abs(l), Math.abs(r));
    const hop = Math.floor(i / (10 * rate)) + 1;
    levels[hop] = Math.max(levels[hop] ?? 0, value);
    if (i < 0) continue;
    power += l * l + r * r;
    if (value > peak) {
      peak = value;
      peakMs = startMs + Math.floor(i / rate);
    }
    const x = Math.floor((i * width) / samples);
    bins[x] = Math.max(bins[x], value);
  }
  const onsetsMs = [];
  for (let i = 1; i < levels.length; i++) {
    const previous = levels[i - 1] ?? 0;
    const t = startMs + (i - 1) * 10;
    if (i === 1 && !precedingMs && startMs > 0) continue;
    if (
      levels[i] > previous * 2 &&
      levels[i] - previous >= Math.max(185, peak * 0.12) &&
      t - (onsetsMs.at(-1) ?? -Infinity) >= 80
    )
      onsetsMs.push(t);
  }
  return {
    bins,
    peak,
    metrics: {
      decodedMs: Math.max(0, Math.round(pairs / rate)),
      peakMs,
      samplePeakDbFS: db(peak),
      rmsDbFS: db(pairs > 0 ? Math.sqrt(power / (2 * pairs)) : 0),
      onsetsMs,
    },
  };
}

function alignment(kind, timeMs, onsetsMs) {
  let nearest = null;
  for (const t of onsetsMs) {
    if (
      Math.abs(t - timeMs) <= 250 &&
      (nearest === null || Math.abs(t - timeMs) < Math.abs(nearest - timeMs))
    )
      nearest = t;
  }
  return {
    kind,
    timeMs,
    onsetMs: nearest,
    deltaMs: nearest === null ? null : nearest - timeMs,
  };
}

// The rubric judge can reuse just the measured times without generating pictures.
export async function waveformTiming(
  file,
  map,
  startMs,
  endMs,
  ffmpeg = "ffmpeg",
) {
  const lead = Math.min(10, startMs);
  const pcm =
    map.audioCodec === null
      ? Buffer.alloc(0)
      : await audioWindow(file, startMs - lead, endMs, ffmpeg, "s16le");
  const sound = measureWaveform(pcm, startMs, endMs, lead);
  const cuts =
    map.cutsMs ?? (await scanPicture(file, ffmpeg, { startMs, endMs })).cutsMs;
  const cutsMs = cuts.filter(
    (t) => Number.isInteger(t) && t >= startMs && t < endMs,
  );
  return { ...sound, cutsMs, pcm, lead };
}

/** @param {number[]} markersMs */
export async function waveform(
  file,
  map,
  startMs,
  endMs,
  markersMs = [],
  ffmpeg = "ffmpeg",
  extended = false,
) {
  if (
    ![startMs, endMs, ...markersMs].every(Number.isSafeInteger) ||
    startMs < 0 ||
    endMs <= startMs ||
    endMs > map.durationMs ||
    endMs - startMs > 12000 ||
    markersMs.length > 8 ||
    markersMs.some((t) => t < startMs || t >= endMs)
  )
    throw Error(
      "Select up to 12 seconds with up to eight markers inside the window.",
    );
  if (!extended && !map.audioCodec) return { evidence: { status: "no_audio" } };
  const { bins, peak, metrics, cutsMs, pcm, lead } = await waveformTiming(
    file,
    map,
    startMs,
    endMs,
    ffmpeg,
  );
  if (!extended && !metrics.decodedMs)
    return { evidence: { status: "no_samples" } };
  const analysis = extended
    ? await timeline(
        file,
        map,
        startMs,
        endMs,
        ffmpeg,
        cutsMs,
        pcm,
        lead,
        metrics.decodedMs,
      )
    : undefined;
  const markers = [...new Set(markersMs)].sort((a, b) => a - b);
  const events = [
    ...markers.map((t) => alignment("cue", t, metrics.onsetsMs)),
    ...cutsMs.map((t) => alignment("cut", t, metrics.onsetsMs)),
    ...(analysis?.motion.impacts ?? []).map((p) =>
      alignment("motion", p.timeMs, metrics.onsetsMs),
    ),
  ];
  const selected = [];
  for (const event of events) {
    if (selected.length === 3) break;
    if (!selected.some((e) => e.timeMs === event.timeMs)) selected.push(event);
  }
  if (!selected.length) {
    const t = metrics.onsetsMs[0];
    selected.push(
      alignment(
        t == null ? "window" : "attack",
        t ?? Math.floor((startMs + endMs) / 2),
        metrics.onsetsMs,
      ),
    );
  }
  const pairs = [];
  for (const event of selected.sort((a, b) => a.timeMs - b.timeMs)) {
    const radius = Math.ceil(2200 / map.fps);
    const a = Math.max(startMs, event.timeMs - radius),
      b = Math.min(endMs, event.timeMs + radius);
    const nearby = await frames(
      file,
      a,
      b,
      Math.min(120, map.fps * 2, 11000 / (b - a)),
      320,
      ffmpeg,
    );
    const before = nearby.filter((f) => f.timestampMs < event.timeMs).at(-1);
    const after = nearby.find((f) => f.timestampMs >= event.timeMs);
    pairs.push({ event, before, after });
  }
  const evidence = {
    ...(analysis ? { analysis } : {}),
    status: !map.audioCodec
      ? "no_audio"
      : !metrics.decodedMs
        ? "no_samples"
        : metrics.decodedMs < endMs - startMs
          ? "partial"
          : peak
            ? "ok"
            : "silent",
    startMs,
    endMs,
    ...metrics,
    markersMs: markers,
    cutCount: cutsMs.length,
    cutsMs: cutsMs.slice(0, 100),
    alignments: events.slice(0, 48),
    pictures: pairs.map(({ event, before, after }) => ({
      ...event,
      beforeMs: before?.timestampMs ?? null,
      afterMs: after?.timestampMs ?? null,
    })),
    limitations:
      "Candidate cuts and attacks only. deltaMs = attack minus cue or cut (negative leads, positive lags). Nearest attack within 250 ms, 10 ms hops. Verify by ear at speed. Up to 100 cuts and 48 alignments listed.",
  };
  return {
    evidence,
    timing: { metrics, cutsMs },
    svg: draw(evidence, pairs, bins, peak, cutsMs),
  };
}

// Self-contained for local inspection. The MCP rasterizes this as one image.
function draw(data, pairs, bins, peak, cuts) {
  const { startMs, endMs, onsetsMs, markersMs, samplePeakDbFS, decodedMs } =
    data;
  const span = endMs - startMs;
  const x = (t) => 48 + Math.round((width * (t - startMs)) / span);
  const seconds = (t) => (t / 1000).toFixed(3) + "s";
  const ink = "#eef3fa",
    muted = "#a8b6c7",
    teal = "#63dacc",
    grid = "#2c394a";
  const colors = {
    cut: "#ff887d",
    cue: "#c5a4ff",
    attack: "#ffc96c",
    window: ink,
    motion: "#94c2ff",
  };
  const body = [];
  const label = (left, y, text, fill = ink, size = 20, anchor = "start") =>
    body.push(
      `<text x="${left}" y="${y}" fill="${fill}" font-size="${size}" text-anchor="${anchor}">${text}</text>`,
    );
  const line = (t, y, b, color, stroke = 2) =>
    body.push(
      `<path d="M${x(t)} ${y} V${b}" stroke="${color}" stroke-width="${stroke}"/>`,
    );
  label(48, 54, "Picture and sound", ink, 30);
  label(
    350,
    53,
    peak
      ? "Peak " + samplePeakDbFS + " dBFS"
      : data.status === "silent"
        ? "Silence"
        : "No audio coverage",
    teal,
  );
  label(
    1392,
    53,
    "Source time   /   " + seconds(startMs) + " – " + seconds(endMs),
    muted,
    20,
    "end",
  );
  const ticks = Math.min(8, span);
  for (let i = 0; i <= ticks; i++) {
    const t = startMs + Math.round((i * span) / ticks);
    line(t, 88, 331, grid, 1);
    label(
      x(t),
      360,
      seconds(t),
      muted,
      18,
      i === 0 ? "start" : i === ticks ? "end" : "middle",
    );
  }
  if (decodedMs < span)
    body.push(
      `<rect x="${x(startMs + decodedMs)}" y="88" width="${1392 - x(startMs + decodedMs)}" height="243" fill="${grid}"/>`,
    );
  body.push(`<path stroke="${grid}" d="M48 208H1392"/>`);
  const envelope = [];
  for (let i = 0; i < width; i++) {
    const height = Math.round((86 * bins[i]) / (peak || 1));
    if (height) envelope.push(`M${48 + i} ${208 - height}v${2 * height}`);
  }
  body.push(
    `<path d="${envelope.join("")}" stroke="${teal}" stroke-width="1.2"/>`,
  );
  for (const t of cuts) line(t, 88, 313, colors.cut);
  for (const t of markersMs) line(t, 126, 331, colors.cue);
  for (const t of onsetsMs) {
    line(t, 100, 300, colors.attack, 1);
    body.push(`<path fill="${colors.attack}" d="M${x(t) - 7} 92h14l-7 12z"/>`);
  }
  label(48, 409, "Cut", colors.cut);
  label(112, 409, "Cue", colors.cue);
  label(178, 409, "Attack", colors.attack);
  label(
    1392,
    409,
    "Nearest attack within 250 ms     /     − leads     + lags",
    muted,
    19,
    "end",
  );
  if (data.analysis)
    body.push(
      drawTimeline(data.analysis, x, startMs, endMs),
      '<g transform="translate(0 305)">',
    );
  pairs.forEach(({ event, before, after }, i) => {
    const cx = 48 + (width * (i + 0.5)) / pairs.length;
    const { kind, timeMs, deltaMs } = event;
    const offset =
      deltaMs === null
        ? "No nearby attack"
        : deltaMs === 0
          ? "Same 10 ms bin"
          : (deltaMs > 0 ? "+" : "") + deltaMs + " ms";
    label(
      cx,
      474,
      kind.toUpperCase() +
        "   " +
        seconds(timeMs) +
        (kind === "attack" ? "" : "    /    " + offset),
      colors[kind],
      21,
      "middle",
    );
    const w = Math.min(304, Math.floor(width / pairs.length / 2) - 18);
    [before, after].forEach((frame, j) => {
      const pos = cx + (j ? 5 : -w - 5);
      body.push(
        `<rect x="${pos}" y="494" width="${w}" height="160" fill="#080d13"/>`,
      );
      if (frame)
        body.push(
          `<image x="${pos}" y="494" width="${w}" height="160" preserveAspectRatio="xMidYMid meet" xlink:href="data:image/jpeg;base64,${frame.bytes.toString("base64")}"/>`,
        );
      label(
        pos + w / 2,
        686,
        frame ? seconds(frame.timestampMs) : "No frame",
        muted,
        19,
        "middle",
      );
    });
  });
  if (data.analysis) body.push("</g>");
  return `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="1440" height="${data.analysis ? 1025 : 720}" font-family="sans-serif"><rect width="1440" height="${data.analysis ? 1025 : 720}" fill="#101721"/>${body.join("")}</svg>`;
}
