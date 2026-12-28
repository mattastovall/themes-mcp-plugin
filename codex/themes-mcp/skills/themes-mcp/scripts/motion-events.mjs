export const motionUnits = {
  time: "ms from presentation start, zero-based frames, inclusive endpoints",
  speed: "frame diagonals/s, mean capped at spatial p99",
  area: "fraction moving at least 0.35 analysis px/pair",
  fast: "median upper quartile, diagonals/s",
  x: "widths/s right",
  y: "heights/s down",
  scale: "log linear size/s, positive growing",
  roll: "degrees/s clockwise",
  residual: "textured-area flow after similarity fit, diagonals/s",
  directions: "flow weights from right clockwise in 45 degree bins",
  radial:
    "mean [inward,outward] diagonals/s by center, middle, edge (elliptical radii .38 and .78). Peak values use up to five pairs. Translation can show both signs.",
  support: "inlier fraction, convex hull area fraction",
  accel: "diagonals/s²",
  luma: "mean 0–1",
  change: "mean absolute luma change",
  audio: "stereo RMS 0–1 per frame",
  subject: "tracked box center rates x/y and log geometric mean size/s",
};
export const motionLimits = [
  "Missing flow is unknown. Gaps break derivatives and holds. Small or textureless movement can be missed.",
  "Dominant image transform need not be camera motion. Residual includes parallax and tracking error.",
  "Scene changes include flashes. Holds describe low flow only. Tempo, accents and joins are candidates.",
];

// Samples describe (previous PTS, current PTS]. Never differentiate across a gap.
const round = (x) => Math.round(x * 10000) / 10000;
const finite = Number.isFinite;
const median = (a) => a.sort((x, y) => x - y)[Math.floor(a.length / 2)];
const sign = (x, threshold) => (Math.abs(x) < threshold ? 0 : Math.sign(x));

function rates(rows, key, i, end) {
  // Extrapolate two measured interval velocities to the endpoint, including for VFR.
  const j = end ? i - 1 : i + 1;
  if (!finite(rows[i]?.[key]) || !finite(rows[j]?.[key])) return null;
  const dt = (n) => rows[n].ms - rows[n - 1].ms;
  return round(
    rows[i][key] + ((rows[i][key] - rows[j][key]) * dt(i)) / (dt(i) + dt(j)),
  );
}

function atJoin(rows, at) {
  const channels = {};
  for (const [key, floor] of Object.entries({
    x: 0.08,
    y: 0.08,
    scale: 0.12,
    roll: 6,
  })) {
    const a = rates(rows, key, at - 1, true),
      b = rates(rows, key, at + 1, false);
    if (a == null || b == null) continue;
    const left = sign(a, floor),
      right = sign(b, floor);
    const state =
      !left && !right
        ? "quiet"
        : !left
          ? "start"
          : !right
            ? "stop"
            : left !== right
              ? "reversal"
              : Math.abs(a - b) <= 0.25 * Math.max(Math.abs(a), Math.abs(b))
                ? "carry"
                : "rate change";
    channels[key] = { before: a, after: b, state };
  }
  return {
    at,
    ms: rows[at].ms,
    inspect: [Math.max(0, at - 3), Math.min(rows.length - 1, at + 2)],
    channels,
  };
}

// Optional measured boxes in frame fractions. Use null when the track is lost.
export function attachTrack(rows, boxes) {
  if (!Array.isArray(boxes) || boxes.length !== rows.length)
    throw Error("One box or null per decoded frame required");
  boxes.forEach((box, i) => {
    if (box === null) return;
    if (
      !Array.isArray(box) ||
      box.length !== 4 ||
      !box.every(finite) ||
      box[2] <= 0 ||
      box[3] <= 0
    )
      throw Error("Invalid tracked box at frame " + i);
    const prev = boxes[i - 1];
    if (!prev || rows[i].gap) return;
    const dt = (rows[i].ms - rows[i - 1].ms) / 1000;
    const [x, y, w, h] = box,
      [a, b, c, d] = prev;
    rows[i].subject = {
      ms: rows[i].ms,
      x: round((x - a + (w - c) / 2) / dt),
      y: round((y - b + (h - d) / 2) / dt),
      scale: round(Math.log(((w / c) * h) / d) / 2 / dt),
    };
  });
}

export function describeMotion(rows) {
  const joins = [],
    moves = [],
    holds = [],
    reversals = [];
  const tracked = rows.map((r) => r.subject ?? { ms: r.ms });
  const hasTrack = tracked.some((r) => r.x != null);
  let from = 1;
  const finish = (end) => {
    if (end <= from) return;
    const part = rows.slice(from, end);
    const local = (i, radius) => {
      let a = i,
        b = i;
      while (a > from && rows[i].ms - rows[a - 1].ms <= radius) a--;
      while (b + 1 < end && rows[b + 1].ms - rows[i].ms <= radius) b++;
      return rows.slice(a, b + 1);
    };
    for (let i = from; i < end; i++) {
      const r = rows[i],
        prev = rows[i - 1];
      const near = local(i, 55);
      r.envelope = round(near.reduce((s, v) => s + v.speed, 0) / near.length);
      if (i > from)
        r.accel = round(
          ((r.envelope - prev.envelope) * 2000) / (r.ms - rows[i - 2].ms),
        );
      for (const key of ["x", "y", "scale", "roll"]) {
        if (!finite(r[key]) || i === from || !finite(prev[key])) continue;
        const floor = key === "roll" ? 10 : 0.15;
        if (sign(r[key], floor) * sign(prev[key], floor) !== -1) continue;
        // Require sustained opposing directions, rather than a single noisy fit.
        if (
          i >= from + 2 &&
          i + 1 < end &&
          rows[i - 2][key] * prev[key] > floor ** 2 &&
          rows[i + 1][key] * r[key] > floor ** 2
        )
          reversals.push({ at: i, ms: r.ms, channel: key });
      }
    }
    // A brief dip inside a move is not a hold. Only bridge inside one valid run.
    const active = part.map(
      (r) => r.envelope >= 0.015 || (r.speed >= 0.004 && r.area > 0.08),
    );
    for (let i = 0; i < active.length; ) {
      let j = i + 1;
      while (j < active.length && active[j] === active[i]) j++;
      if (
        !active[i] &&
        i > 0 &&
        j < active.length &&
        part[j - 1].ms - part[i - 1].ms < 120
      )
        active.fill(true, i, j);
      i = j;
    }
    for (let i = 0; i < active.length; ) {
      let j = i + 1;
      while (j < active.length && active[j] === active[i]) j++;
      const start = from + i - 1,
        last = from + j - 1;
      const span = {
        start,
        end: last,
        startMs: rows[start].ms,
        endMs: rows[last].ms,
      };
      if (active[i]) {
        const best = (key, dir = 1) => {
          let frame = null;
          for (let k = start + 1; k <= last; k++)
            if (
              finite(rows[k][key]) &&
              (frame === null || dir * rows[k][key] > dir * rows[frame][key])
            )
              frame = k;
          return frame;
        };
        const peak = best("envelope"),
          attack = best("accel"),
          brake = best("accel", -1);
        moves.push({
          ...span,
          peak,
          speed: rows[peak].envelope,
          attack: rows[attack]?.accel > 0 ? attack : null,
          brake: rows[brake]?.accel < 0 ? brake : null,
        });
      } else if (span.endMs - span.startMs >= 190) holds.push(span);
      i = j;
    }
  };
  for (let i = 1; i <= rows.length; i++) {
    if (i < rows.length && !rows[i].gap) continue;
    finish(i);
    if (rows[i]?.gap === "scene") {
      const join = atJoin(rows, i);
      if (hasTrack) join.subject = atJoin(tracked, i).channels;
      joins.push(join);
    }
    from = i + 1;
  }
  // Retain both the per-shot spans and the evidence connecting a channel across them.
  const starts = new Map(moves.map((m, i) => [m.start, i]));
  const ends = new Map(moves.map((m, i) => [m.end, i]));
  for (const join of joins) {
    if (ends.has(join.at - 1) && starts.has(join.at)) {
      join.adjacentMoves = [ends.get(join.at - 1), starts.get(join.at)];
    }
  }
  const settles = holds.filter((h) => ends.has(h.start)).map((h) => h.start);
  return { moves, holds, joins, reversals, settles };
}

export function brief(sheet, binMs = 500) {
  const { frames, sourceSha256, events, audio, durationMs, fps, cutSource } =
    sheet;
  const bins = [];
  let cursor = 1;
  for (let t = 0; t < durationMs; t += binMs) {
    const start = cursor;
    while (cursor < frames.length && frames[cursor].ms < t + binMs) cursor++;
    const block = frames.slice(start, cursor);
    const valid = block.filter((r) => finite(r.speed));
    const fitted = valid.filter((r) => finite(r.x));
    const values = (key) => block.map((r) => r[key]).filter(finite);
    const mid = (key) => {
      const a = values(key);
      return a.length ? round(median(a)) : null;
    };
    const avg = (key) => {
      const a = values(key);
      return a.length ? round(a.reduce((s, v) => s + v, 0) / a.length) : null;
    };
    const top = valid.reduce((p, r) => (!p || r.speed > p.speed ? r : p), null);
    bins.push([
      t,
      block.length - valid.length,
      avg("speed"),
      top?.speed ?? null,
      avg("area"),
      fitted.length,
      mid("x"),
      mid("y"),
      mid("scale"),
      mid("roll"),
      mid("residual"),
      avg("luma"),
      avg("change"),
      avg("audio"),
    ]);
  }
  const strong = events.moves.filter(
    (m) => m.speed >= 0.06 && m.endMs - m.startMs >= 80,
  );
  const peakFrames = [];
  for (let i = 1; i < frames.length; i++) {
    const v = frames[i].envelope;
    if (
      v > 0.08 &&
      v >= (frames[i - 1].envelope ?? 0) &&
      v > (frames[i + 1]?.envelope ?? 0)
    )
      peakFrames.push(i);
  }
  const peaks = [];
  for (const i of peakFrames.sort(
    (i, j) => frames[j].envelope - frames[i].envelope,
  )) {
    const r = frames[i];
    if (peaks.every((p) => Math.abs(p.ms - r.ms) > 400)) {
      let left = i,
        right = i;
      while (
        left > Math.max(1, i - 2) &&
        !frames[left - 1].gap &&
        r.ms - frames[left - 1].ms < 100
      )
        left--;
      while (
        right < Math.min(frames.length - 1, i + 2) &&
        !frames[right + 1].gap &&
        frames[right + 1].ms - r.ms < 100
      )
        right++;
      const neighborhood = frames.slice(left, right + 1);
      const local = neighborhood.filter((v) => v.x != null);
      const rates = local.length
        ? ["x", "y", "scale", "roll"].map((k) => median(local.map((v) => v[k])))
        : null;
      const radial = [0, 1, 2].map((zone) =>
        [0, 1].map((direction) =>
          round(
            neighborhood.reduce(
              (sum, v) => sum + (v.radial?.[zone][direction] ?? 0),
              0,
            ) / neighborhood.length,
          ),
        ),
      );
      peaks.push({
        at: i,
        ms: r.ms,
        speed: r.envelope,
        area: r.area,
        rates,
        fitCount: local.length,
        radial,
      });
    }
    if (peaks.length === 18) break;
  }
  return {
    schema: "motion-brief/v1",
    sourceSha256,
    durationMs,
    fps,
    frames: frames.length,
    cutSource,
    units: sheet.units,
    limits: sheet.limits,
    columns: [
      "startMs",
      "missingPairs",
      "meanSpeed",
      "maxSpeed",
      "movingArea",
      "fits",
      "x",
      "y",
      "scale",
      "roll",
      "residual",
      "luma",
      "change",
      "audio",
    ],
    bins,
    binMs,
    peaks,
    peakRateOrder: ["x", "y", "scale", "roll"],
    moves: strong.map((m) => [m.start, m.attack, m.peak, m.brake, m.end]),
    moveColumns: ["onset", "maxAccel", "peak", "maxBrake", "end"],
    holds: events.holds.map((h) => [h.start, h.end]),
    // Indices into the full move list would not address this filtered brief.
    joins: events.joins.map(({ adjacentMoves, ...join }) => join),
    settles: events.settles,
    reversals: events.reversals,
    beatEstimate: audio?.tempo?.bpm ?? null,
    beatStability: audio?.tempo?.stability ?? null,
    onsetsMs: audio?.onsetsMs ?? [],
    speechIntervalsMs: sheet.speech.map((s) => [s.startMs, s.endMs]),
  };
}
