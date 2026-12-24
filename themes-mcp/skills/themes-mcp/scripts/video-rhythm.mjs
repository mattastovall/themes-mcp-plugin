// Portable DSP from AdCut 5c8714e4b worker/src/media-analysis/operations/analyzeRhythmMap.ts.
// The plugin supplies already decoded samples at the analysis rate. No worker or model required.
const FRAME_SIZE = 1024;
const HOP_SIZE = 480; // 20 ms at 24 kHz, so a 500 ms pulse fits without half-time aliasing.
const MIN_BPM = 60;
const MAX_BPM = 180;
const clamp01 = (value) => Math.min(1, Math.max(0, value));
const normalize = (values) => {
  const maximum = Math.max(...values, Number.EPSILON);
  return values.map((value) => clamp01(value / maximum));
};
const fftMagnitudes = (samples) => {
  const size = samples.length;
  const real = samples.slice();
  const imaginary = new Float64Array(size);
  for (let index = 1, reversed = 0; index < size; index += 1) {
    let bit = size >> 1;
    while (reversed & bit) {
      reversed ^= bit;
      bit >>= 1;
    }
    reversed ^= bit;
    if (index < reversed) {
      const temporary = real[index] ?? 0;
      real[index] = real[reversed] ?? 0;
      real[reversed] = temporary;
    }
  }
  for (let length = 2; length <= size; length <<= 1) {
    const angle = (-2 * Math.PI) / length;
    const phaseReal = Math.cos(angle);
    const phaseImaginary = Math.sin(angle);
    for (let offset = 0; offset < size; offset += length) {
      let currentReal = 1;
      let currentImaginary = 0;
      for (let position = 0; position < length / 2; position += 1) {
        const even = offset + position;
        const odd = even + length / 2;
        const oddReal =
          (real[odd] ?? 0) * currentReal -
          (imaginary[odd] ?? 0) * currentImaginary;
        const oddImaginary =
          (real[odd] ?? 0) * currentImaginary +
          (imaginary[odd] ?? 0) * currentReal;
        const evenReal = real[even] ?? 0;
        const evenImaginary = imaginary[even] ?? 0;
        real[even] = evenReal + oddReal;
        imaginary[even] = evenImaginary + oddImaginary;
        real[odd] = evenReal - oddReal;
        imaginary[odd] = evenImaginary - oddImaginary;
        const nextReal =
          currentReal * phaseReal - currentImaginary * phaseImaginary;
        currentImaginary =
          currentReal * phaseImaginary + currentImaginary * phaseReal;
        currentReal = nextReal;
      }
    }
  }
  const magnitudes = new Float64Array(size / 2);
  for (let index = 0; index < magnitudes.length; index += 1) {
    magnitudes[index] = Math.hypot(real[index] ?? 0, imaginary[index] ?? 0);
  }
  return magnitudes;
};
const extractFrameFeatures = (audio) => {
  const features = [];
  let previousMagnitudes = new Float64Array(FRAME_SIZE / 2);
  for (let start = 0; start < audio.samples.length; start += HOP_SIZE) {
    const frame = new Float64Array(FRAME_SIZE);
    let squares = 0;
    for (let index = 0; index < FRAME_SIZE; index += 1) {
      const sample = audio.samples[start + index] ?? 0;
      const windowed =
        sample *
        (0.5 - 0.5 * Math.cos((2 * Math.PI * index) / (FRAME_SIZE - 1)));
      frame[index] = windowed;
      squares += sample * sample;
    }
    const magnitudes = fftMagnitudes(frame);
    let totalSpectralEnergy = 0;
    let bassEnergy = 0;
    let spectralFlux = 0;
    for (let bin = 1; bin < magnitudes.length; bin += 1) {
      const magnitude = magnitudes[bin] ?? 0;
      const frequency = (bin * audio.sampleRate) / FRAME_SIZE;
      const spectralEnergy = magnitude * magnitude;
      totalSpectralEnergy += spectralEnergy;
      if (frequency <= 250) bassEnergy += spectralEnergy;
      spectralFlux += Math.max(0, magnitude - (previousMagnitudes[bin] ?? 0));
    }
    features.push({
      timeMs: Math.min(
        audio.durationMs,
        Math.round(((start + FRAME_SIZE / 2) / audio.sampleRate) * 1000),
      ),
      energy: Math.sqrt(squares / FRAME_SIZE),
      bassEnergy:
        totalSpectralEnergy > 0 ? Math.sqrt(bassEnergy) / FRAME_SIZE : 0,
      spectralFlux,
    });
    previousMagnitudes = magnitudes;
  }
  return features;
};
const estimateTempo = (input) => {
  if (input.features.length < 8 || input.durationMs < 1500) {
    return {
      bpm: null,
      confidence: 0,
      stability: "unknown",
      beatsMs: [],
      downbeatsMs: [],
    };
  }
  const flux = normalize(input.features.map((feature) => feature.spectralFlux));
  const framesPerMinute = (60 * input.sampleRate) / HOP_SIZE;
  let bestLag = 0;
  let bestScore = 0;
  let totalPower = 0;
  for (const value of flux) totalPower += value * value;
  const minimumLag = Math.max(1, Math.round(framesPerMinute / MAX_BPM));
  const maximumLag = Math.min(
    flux.length - 1,
    Math.round(framesPerMinute / MIN_BPM),
  );
  for (let lag = minimumLag; lag <= maximumLag; lag += 1) {
    let score = 0;
    for (let index = lag; index < flux.length; index += 1) {
      score += (flux[index] ?? 0) * (flux[index - lag] ?? 0);
    }
    if (score > bestScore) {
      bestScore = score;
      bestLag = lag;
    }
  }
  if (bestLag === 0 || totalPower <= Number.EPSILON) {
    return {
      bpm: null,
      confidence: 0,
      stability: "unknown",
      beatsMs: [],
      downbeatsMs: [],
    };
  }
  const beatPeriodMs = ((bestLag * HOP_SIZE) / input.sampleRate) * 1000;
  const strongestIndex = flux.reduce(
    (best, value, index) => (value > (flux[best] ?? 0) ? index : best),
    0,
  );
  const anchorMs = input.features[strongestIndex]?.timeMs ?? 0;
  const firstBeatMs = ((anchorMs % beatPeriodMs) + beatPeriodMs) % beatPeriodMs;
  const beatsMs = [];
  for (
    let timeMs = firstBeatMs;
    timeMs <= input.durationMs;
    timeMs += beatPeriodMs
  ) {
    beatsMs.push(Math.round(timeMs));
  }
  const confidence = clamp01(
    (bestScore / Math.max(totalPower, Number.EPSILON)) * 2,
  );
  const localPeakOffsets = flux.flatMap((value, index) => {
    if (
      value < 0.25 ||
      value < (flux[index - 1] ?? 0) ||
      value < (flux[index + 1] ?? 0)
    )
      return [];
    const timeMs = input.features[index]?.timeMs ?? 0;
    const nearestBeat = beatsMs.reduce(
      (nearest, beat) =>
        Math.abs(beat - timeMs) < Math.abs(nearest - timeMs) ? beat : nearest,
      beatsMs[0] ?? 0,
    );
    return [Math.abs(timeMs - nearestBeat) / beatPeriodMs];
  });
  const meanOffset =
    localPeakOffsets.length > 0
      ? localPeakOffsets.reduce((sum, value) => sum + value, 0) /
        localPeakOffsets.length
      : 1;
  const stability =
    confidence < 0.2 ? "unknown" : meanOffset <= 0.16 ? "stable" : "variable";
  return {
    bpm: Math.round((60000 / beatPeriodMs) * 10) / 10,
    confidence,
    stability,
    beatsMs,
    downbeatsMs: beatsMs.filter((_, index) => index % 4 === 0),
  };
};
const aggregateEnergyWindows = (input) => {
  const energy = normalize(input.features.map((feature) => feature.energy));
  const bass = normalize(input.features.map((feature) => feature.bassEnergy));
  const flux = normalize(input.features.map((feature) => feature.spectralFlux));
  const windowCount = Math.min(input.windows, input.features.length);
  return Array.from({ length: windowCount }, (_, windowIndex) => {
    const start = Math.floor(
      (windowIndex * input.features.length) / windowCount,
    );
    const end = Math.max(
      start + 1,
      Math.floor(((windowIndex + 1) * input.features.length) / windowCount),
    );
    const count = Math.max(1, end - start);
    const average = (values) => {
      let sum = 0;
      for (let index = start; index < end; index += 1)
        sum += values[index] ?? 0;
      return clamp01(sum / count);
    };
    return {
      startMs: Math.round((windowIndex / windowCount) * input.durationMs),
      endMs: Math.max(
        1,
        Math.round(((windowIndex + 1) / windowCount) * input.durationMs),
      ),
      normalizedEnergy: average(energy),
      normalizedBassEnergy: average(bass),
      normalizedSpectralFlux: average(flux),
    };
  });
};
const findTransitions = (input) => {
  const windowDurationMs =
    input.durationMs / Math.max(1, input.energyWindows.length);
  const comparisonSpan = Math.max(
    1,
    Math.round(2000 / Math.max(1, windowDurationMs)),
  );
  const mean = (start, end, key) => {
    let sum = 0;
    let count = 0;
    for (
      let index = Math.max(0, start);
      index < Math.min(input.energyWindows.length, end);
      index += 1
    ) {
      sum += input.energyWindows[index]?.[key] ?? 0;
      count += 1;
    }
    return count > 0 ? sum / count : 0;
  };
  const scored = input.energyWindows
    .flatMap((window, index) => {
      if (
        index < comparisonSpan ||
        index + comparisonSpan >= input.energyWindows.length
      )
        return [];
      const energyDelta =
        mean(index, index + comparisonSpan, "normalizedEnergy") -
        mean(index - comparisonSpan, index, "normalizedEnergy");
      const bassEnergyDelta =
        mean(index, index + comparisonSpan, "normalizedBassEnergy") -
        mean(index - comparisonSpan, index, "normalizedBassEnergy");
      const spectralFlux = window.normalizedSpectralFlux;
      const previousFlux = mean(
        index - comparisonSpan,
        index,
        "normalizedSpectralFlux",
      );
      const onsetDensityRatio = spectralFlux / Math.max(0.05, previousFlux);
      const score = clamp01(
        Math.abs(energyDelta) * 0.5 +
          Math.abs(bassEnergyDelta) * 0.2 +
          spectralFlux * 0.3,
      );
      if (score < 0.14 || (Math.abs(energyDelta) < 0.06 && spectralFlux < 0.3))
        return [];
      const kind =
        energyDelta < -0.08
          ? "energy_drop"
          : spectralFlux >= 0.5
            ? "impact"
            : "energy_lift";
      let boundaryIndex = index;
      let boundaryScore = Number.NEGATIVE_INFINITY;
      for (
        let candidateIndex = index;
        candidateIndex <
        Math.min(input.energyWindows.length, index + comparisonSpan);
        candidateIndex += 1
      ) {
        const current = input.energyWindows[candidateIndex];
        const previous = input.energyWindows[candidateIndex - 1];
        if (!current || !previous) continue;
        const change = current.normalizedEnergy - previous.normalizedEnergy;
        const signedChange = kind === "energy_drop" ? -change : change;
        const candidateScore =
          signedChange + current.normalizedSpectralFlux * 0.2;
        if (candidateScore > boundaryScore) {
          boundaryScore = candidateScore;
          boundaryIndex = candidateIndex;
        }
      }
      return [
        {
          timeMs: input.energyWindows[boundaryIndex]?.startMs ?? window.startMs,
          kind,
          confidence: score,
          evidence: {
            energyDelta,
            bassEnergyDelta,
            spectralFlux,
            onsetDensityRatio,
          },
        },
      ];
    })
    .sort((left, right) => right.confidence - left.confidence);
  const selected = scored
    .reduce((accepted, candidate) => {
      if (accepted.length >= input.maximumTransitions) return accepted;
      if (
        accepted.some(
          (existing) =>
            Math.abs(existing.timeMs - candidate.timeMs) <
            input.minimumSpacingMs,
        )
      )
        return accepted;
      return [...accepted, candidate];
    }, [])
    .sort((left, right) => left.timeMs - right.timeMs);
  return selected.map((candidate, index) => ({
    ...candidate,
    id: `transition-${index + 1}`,
  }));
};
const inferSections = (input) => {
  const boundaries = [
    0,
    ...input.transitions.map((transition) => transition.timeMs),
    input.durationMs,
  ].filter(
    (value, index, values) => index === 0 || value > (values[index - 1] ?? -1),
  );
  return boundaries.slice(0, -1).map((startMs, index) => {
    const endMs = boundaries[index + 1] ?? input.durationMs;
    const contained = input.energyWindows.filter(
      (window) => window.startMs >= startMs && window.startMs < endMs,
    );
    const average =
      contained.length > 0
        ? contained.reduce((sum, window) => sum + window.normalizedEnergy, 0) /
          contained.length
        : 0;
    const startEnergy = contained[0]?.normalizedEnergy ?? average;
    const endEnergy =
      contained[contained.length - 1]?.normalizedEnergy ?? average;
    const trend = endEnergy - startEnergy;
    const kind =
      trend > 0.18
        ? "build"
        : trend < -0.18
          ? "breakdown"
          : average >= 0.58
            ? "high_energy"
            : average <= 0.28
              ? "low_energy"
              : "unknown";
    return {
      id: `section-${index + 1}`,
      startMs,
      endMs: Math.max(startMs + 1, endMs),
      kind,
      confidence: clamp01(Math.abs(trend) + Math.abs(average - 0.5)),
    };
  });
};
export const analyzeRhythmMapSamples = (input) => {
  const audio = input.audio;
  const features = extractFrameFeatures(audio);
  const tempo = estimateTempo({
    features,
    sampleRate: audio.sampleRate,
    durationMs: audio.durationMs,
  });
  const energyWindows = aggregateEnergyWindows({
    features,
    durationMs: audio.durationMs,
    windows: input.energyWindows,
  });
  const transitionCandidates = findTransitions({
    energyWindows,
    durationMs: audio.durationMs,
    maximumTransitions: input.maximumTransitions,
    minimumSpacingMs: input.minimumTransitionSpacingMs,
  });
  const sections = inferSections({
    energyWindows,
    transitions: transitionCandidates,
    durationMs: audio.durationMs,
  });
  const recommended = [...transitionCandidates]
    .filter((candidate) => candidate.kind !== "energy_drop")
    .sort((left, right) => right.confidence - left.confidence)[0];
  const limitations = [];
  if (tempo.stability === "unknown")
    limitations.push("No reliable tempo grid was detected.");
  if (tempo.stability === "variable")
    limitations.push(
      "The detected tempo varies; beat anchors are approximate.",
    );
  if (tempo.downbeatsMs.length > 0)
    limitations.push(
      "Downbeat phase is inferred from the beat grid rather than independently classified.",
    );
  if (transitionCandidates.length === 0)
    limitations.push("No strong energy or section transition was detected.");
  return {
    schemaVersion: "rhythm-map/v1",
    durationMs: audio.durationMs,
    tempo,
    energyWindows,
    transitionCandidates,
    sections,
    recommendedTransitionId: recommended?.id ?? null,
    limitations,
  };
};
