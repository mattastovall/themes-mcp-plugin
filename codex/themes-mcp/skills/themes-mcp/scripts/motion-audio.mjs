import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { measureWaveform } from "./video-waveform.mjs";
import { analyzeRhythmMapSamples } from "./video-rhythm.mjs";

const run = promisify(execFile);

export async function soundtrack(
  file,
  map,
  rows,
  ffmpeg = "ffmpeg",
  timeout = 60000,
) {
  if (!map.audioCodec) return null;
  const { durationMs } = map;
  const { stdout: pcm } = await run(
    ffmpeg,
    [
      "-nostdin",
      "-v",
      "error",
      "-protocol_whitelist",
      "file",
      "-format_whitelist",
      "mov,matroska,webm",
      "-copyts",
      "-start_at_zero",
      "-i",
      file,
      "-map",
      "0:a:0",
      "-vn",
      "-af",
      "aresample=async=1:first_pts=0",
      "-t",
      String(durationMs / 1000),
      "-ac",
      "2",
      "-ar",
      "24000",
      "-f",
      "s16le",
      "-",
    ],
    {
      encoding: "buffer",
      maxBuffer: durationMs * 96 + 65536,
      timeout,
      killSignal: "SIGKILL",
    },
  );
  const { metrics } = measureWaveform(pcm, 0, durationMs);
  const samples = new Float32Array(pcm.length / 4);
  let a = 0,
    b = 0;
  for (let i = 0; i < pcm.length; i += 4) {
    a += pcm.readInt16LE(i) ** 2;
    b += pcm.readInt16LE(i + 2) ** 2;
  }
  for (let i = 0; i < samples.length; i++)
    samples[i] = pcm.readInt16LE(i * 4 + (a >= b ? 0 : 2)) / 32768;
  for (let i = 0; i < rows.length; i++) {
    const start = Math.round(rows[i].ms * 24),
      end = Math.min(
        samples.length,
        Math.round((rows[i + 1]?.ms ?? durationMs) * 24),
      );
    let total = 0;
    for (let j = start; j < end; j++)
      total +=
        (pcm.readInt16LE(4 * j) ** 2 + pcm.readInt16LE(4 * j + 2) ** 2) / 2;
    if (end > start)
      rows[i].audio = Number(
        (Math.sqrt(total / (end - start)) / 32768).toFixed(5),
      );
  }
  if (!samples.length) return { ...metrics, tempo: null };
  const { tempo, limitations } = analyzeRhythmMapSamples({
    audio: { samples, sampleRate: 24000, durationMs },
    energyWindows: Math.ceil(durationMs / 100),
    maximumTransitions: 8,
    minimumTransitionSpacingMs: 650,
  });
  return { ...metrics, tempo, limitations };
}
