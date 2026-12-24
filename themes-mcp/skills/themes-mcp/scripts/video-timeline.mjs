import { analyzeRhythmMapSamples } from "./video-rhythm.mjs";
import { motionTrace, transcriptWindow } from "./video-evidence.mjs";

function music(pcm, lead, startMs, durationMs) {
  // Analyze the stronger stereo channel without cancellation on antiphase material.
  const n = Math.min(durationMs * 24, pcm.length / 4 - lead * 24);
  const samples = new Float32Array(n);
  let a = 0,
    b = 0;
  const read = (i, c) => pcm.readInt16LE((i + lead * 24) * 4 + c) / 32768;
  for (let i = 0; i < n; i++) {
    a += read(i, 0) ** 2;
    b += read(i, 2) ** 2;
  }
  for (let i = 0; i < n; i++) samples[i] = read(i, b > a ? 2 : 0);
  const r = analyzeRhythmMapSamples({
    audio: { samples, sampleRate: 24000, durationMs },
    energyWindows: Math.ceil(durationMs / 100),
    maximumTransitions: 6,
    minimumTransitionSpacingMs: 650,
  });
  const range = (item) => ({
    ...item,
    startMs: item.startMs + startMs,
    endMs: item.endMs + startMs,
  });
  const shift = (times) =>
    times.filter((t) => t < durationMs).map((t) => t + startMs);
  return {
    tempo: {
      ...r.tempo,
      beatsMs: shift(r.tempo.beatsMs),
      downbeatsMs: shift(r.tempo.downbeatsMs),
    },
    sections: r.sections.map(range),
    transitions: r.transitionCandidates.map((t) => ({
      ...t,
      timeMs: t.timeMs + startMs,
    })),
    energy: r.energyWindows.map((w) => [
      w.startMs + startMs,
      ...[
        w.normalizedEnergy,
        w.normalizedBassEnergy,
        w.normalizedSpectralFlux,
      ].map((x) => Math.round(1000 * x) / 1000),
    ]),
    energyColumns: [
      "startMs",
      "rmsRelative",
      "bassRelative",
      "spectralFluxRelative",
    ],
    limitations: r.limitations,
  };
}

export async function timeline(
  file,
  map,
  start,
  end,
  ff,
  cuts,
  pcm,
  lead,
  decodedMs,
) {
  const motion = await motionTrace(file, start, end, cuts, ff);
  const rhythm = decodedMs ? music(pcm, lead, start, decodedMs) : null;
  const words = map.transcript
    ? transcriptWindow(map.transcript, start, end, 24)
    : { source: "unavailable", cues: [] };
  return { rhythm, motion, words };
}

const escapeText = (s) =>
  String(s).replace(
    /[<>&]/g,
    (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;" })[c],
  );
export function drawTimeline({ motion, rhythm, words }, x, start, end) {
  const svg = [];
  const text = (left, y, s, fill = "#c4d2e1") =>
    svg.push(
      `<text x="${left}" y="${y}" font-size="17" fill="${fill}">${escapeText(s)}</text>`,
    );
  const rule = (t, top, bottom, color) =>
    svg.push(
      `<path stroke="${color}" stroke-width="2" d="M${x(t)} ${top} V${bottom}"/>`,
    );
  const height = Math.max(0.01, ...motion.samples.map((s) => s.change));
  text(
    48,
    452,
    "Motion   /   relative picture change, cuts suppressed",
    "#94c2ff",
  );
  for (const s of motion.samples)
    rule(s.timeMs, 518 - (52 * s.change) / height, 518, "#94c2ff");
  for (const s of motion.impacts) rule(s.timeMs, 522, 532, "#ffc96c");
  const tempo = rhythm?.tempo;
  text(
    48,
    563,
    tempo?.bpm
      ? tempo.bpm +
          " BPM   /   " +
          tempo.stability +
          "   /   estimated beats and downbeats"
      : "Tempo unavailable",
    "#71dcca",
  );
  for (const t of tempo?.beatsMs ?? []) rule(t, 579, 601, "#71dcca");
  for (const t of tempo?.downbeatsMs ?? []) rule(t, 571, 610, "#fcfcff");
  const band = (a, b, y, s, color) => {
    const left = x(Math.max(start, a)),
      w = x(Math.min(b, end)) - left;
    if (w < 2) return;
    svg.push(
      `<rect fill="${color}" x="${left}" y="${y}" width="${w - 1}" height="31"/>`,
    );
    if (w > 50) text(left + 6, y + 21, s.slice(0, Math.floor((w - 12) / 17)));
  };
  for (const s of rhythm?.sections ?? [])
    band(s.startMs, s.endMs, 622, s.kind.replaceAll("_", " "), "#214642");
  for (const s of rhythm?.transitions ?? [])
    rule(s.timeMs, 616, 654, "#ffc96c");
  text(48, 683, "Transcript   /   " + words.source);
  for (const c of words.cues) band(c.startMs, c.endMs, 694, c.text, "#363350");
  return svg.join("");
}
