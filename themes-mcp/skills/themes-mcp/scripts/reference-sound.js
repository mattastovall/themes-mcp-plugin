// Inline alongside the Themes SDK. Schedule in absolute seconds against picture.
window.ThemesSound = function ({ duration, rate = 48000, seed = 42 }) {
  const buffer = new AudioBuffer({
    length: Math.round(duration * rate),
    numberOfChannels: 2,
    sampleRate: rate,
  });
  const l = buffer.getChannelData(0),
    r = buffer.getChannelData(1),
    events = [];
  const random = () =>
    (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 2147483648 - 1;
  function cue(
    kind,
    at,
    {
      length = 0.25,
      hz = 220,
      to = hz,
      gain = 0.1,
      pan = 0,
      attack = 0.003,
      decay = 2,
      noise = 0,
    } = {},
  ) {
    if (
      !["tone", "hit", "air", "rise", "bed", "tick"].includes(kind) ||
      ![length, hz, to, gain, pan, attack, decay, noise, at].every(
        Number.isFinite,
      ) ||
      length <= 0 ||
      hz <= 0 ||
      to <= 0 ||
      Math.abs(pan) > 1 ||
      at < 0 ||
      at >= duration ||
      noise < 0 ||
      noise > 1 ||
      attack < 0 ||
      decay < 0
    )
      throw Error("Invalid audio cue");
    events.push({ kind, at, length });
    const start = Math.round(at * rate),
      frames = Math.round(length * rate);
    let phase = 0,
      filtered = 0;
    for (let i = 0; i < frames && i + start < l.length; i++) {
      const u = i / frames,
        t = i / rate;
      const freq = hz * (to / hz) ** u;
      phase += (2 * Math.PI * freq) / rate;
      filtered += (random() - filtered) * Math.min(1, (6.28 * freq) / rate);
      const env =
        Math.min(1, t / Math.max(attack, 1 / rate)) *
        Math.min(1, (length - t) * 200);
      let v = Math.sin(phase) * (1 - noise) + filtered * noise;
      if (kind === "air" || kind === "rise")
        v = filtered * (kind === "rise" ? u * u : Math.sin(Math.PI * u));
      if (kind === "hit") v += 0.7 * random() * Math.exp(-t * 110);
      if (kind === "tick") v += 0.3 * random();
      if (kind === "bed") v = 0.6 * v + 0.4 * Math.sin(phase * 1.003);
      v *=
        gain *
        env *
        (kind === "bed" || kind === "rise" || kind === "air"
          ? 1
          : (1 - u) ** decay);
      l[start + i] += v * Math.sqrt(1 - pan);
      r[start + i] += v * Math.sqrt(1 + pan);
    }
  }
  // Stereo stem, linear gain automation and post-fader cross-channel repeats.
  function mix(
    stem,
    { gain = [[0, 1]], delay = 0.18, send = 0, feedback = 0.35 } = {},
  ) {
    if (
      !stem ||
      stem === buffer ||
      stem.numberOfChannels !== 2 ||
      stem.sampleRate !== rate ||
      ![delay, send, feedback].every(Number.isFinite) ||
      delay < 1 / rate ||
      send < 0 ||
      send > 1 ||
      feedback < 0 ||
      feedback > 0.9 ||
      !Array.isArray(gain) ||
      !gain.length ||
      gain.some(
        (key, i) =>
          !Array.isArray(key) ||
          key.length !== 2 ||
          !key.every(Number.isFinite) ||
          key[0] < 0 ||
          key[1] < 0 ||
          (i && key[0] <= gain[i - 1][0]),
      )
    )
      throw Error("Invalid stereo bus");
    const a = stem.getChannelData(0),
      b = stem.getChannelData(1);
    const size = send ? Math.min(l.length, Math.round(delay * rate)) : 0;
    const left = new Float32Array(size),
      right = new Float32Array(size);
    let k = 0,
      lp = 0,
      rp = 0;
    const filter = 1 - Math.exp((-2 * Math.PI * 3800) / rate);
    for (let i = 0; i < l.length; i++) {
      const t = i / rate;
      while (k + 1 < gain.length && gain[k + 1][0] <= t) k++;
      const [start, level] = gain[k],
        next = gain[k + 1];
      const volume = next
        ? level +
          ((next[1] - level) * Math.max(0, t - start)) / (next[0] - start)
        : level;
      const x = (a[i] ?? 0) * volume,
        y = (b[i] ?? 0) * volume;
      if (size) {
        const j = i % size;
        lp += filter * (right[j] - lp);
        rp += filter * (left[j] - rp);
        left[j] = x * send + lp * feedback;
        right[j] = y * send + rp * feedback;
      }
      l[i] += x + lp;
      r[i] += y + rp;
    }
  }
  function finish(headroom = -2) {
    if (headroom > 0 || !Number.isFinite(headroom))
      throw Error("Invalid headroom");
    let peak = 0;
    for (let i = 0; i < l.length; i++)
      peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]));
    if (!peak || !Number.isFinite(peak)) throw Error("No audible cues");
    const scale = 10 ** (headroom / 20) / peak;
    for (let i = 0; i < l.length; i++) {
      l[i] *= scale;
      r[i] *= scale;
    }
    return buffer;
  }
  // Minimize squared semitone travel, preserving voice order and each pitch
  // class once. A larger leap costs more than several small steps.
  function voice(previous, notes, { low = 48, high = 76 } = {}) {
    const midi = (n) => Number.isInteger(n) && n >= 0 && n <= 127;
    if (
      !Array.isArray(notes) ||
      notes.length < 2 ||
      notes.length > 6 ||
      !notes.every(midi) ||
      !Array.isArray(previous) ||
      !previous.every(midi) ||
      (previous.length && previous.length !== notes.length) ||
      !midi(low) ||
      !midi(high) ||
      high <= low
    )
      throw Error("Invalid voicing");
    const pcs = new Set(notes.map((n) => n % 12));
    if (pcs.size !== notes.length) throw Error("Duplicate pitch class");
    const target = (previous.length ? previous : notes)
      .slice()
      .sort((a, b) => a - b);
    const memo = new Map();
    function solve(i, start, mask) {
      if (i === notes.length) return { cost: 0, chord: [] };
      const key = start * 4096 + mask;
      if (memo.has(key)) return memo.get(key);
      let best = { cost: Infinity };
      for (let n = start; n <= high; n++) {
        const bit = 1 << n % 12;
        if (!pcs.has(n % 12) || mask & bit) continue;
        const step = (n - target[i]) ** 2;
        if (step >= best.cost) continue;
        const next = solve(i + 1, n + 1, mask | bit);
        if (step + next.cost < best.cost)
          best = { cost: step + next.cost, chord: [n, ...next.chord] };
      }
      memo.set(key, best);
      return best;
    }
    const result = solve(0, low, 0);
    if (!result.chord) throw Error("Widen the voicing range");
    return result.chord;
  }
  // Register limits the bandwidth. Upper harmonics decay sooner.
  function note(
    midi,
    at,
    {
      length = 0.6,
      gain = 0.1,
      pan = 0,
      attack = 0.012,
      release = 0.2,
      decay = 1,
      partials = [1, 0.35, 0.12],
      vibrato = 0,
      detune = 0,
      velocity = 1,
      bend = 0,
      glide = 0.08,
      vibratoDelay = 0,
      swell = 0,
    } = {},
  ) {
    if (
      ![
        midi,
        at,
        length,
        gain,
        pan,
        attack,
        release,
        decay,
        vibrato,
        detune,
        velocity,
        bend,
        glide,
        vibratoDelay,
        swell,
      ].every(Number.isFinite) ||
      midi < 0 ||
      midi > 127 ||
      at < 0 ||
      at >= duration ||
      length <= 0 ||
      attack < 0 ||
      release < 0 ||
      decay < 0 ||
      gain < 0 ||
      Math.abs(pan) > 1 ||
      velocity < 0 ||
      velocity > 1 ||
      Math.abs(bend) > 2400 ||
      glide <= 0 ||
      vibratoDelay < 0 ||
      swell < 0 ||
      swell > 1 ||
      Math.abs(detune) > 1200 ||
      Math.abs(vibrato) > 100 ||
      !Array.isArray(partials) ||
      !partials.length ||
      partials.length > 32 ||
      !partials.every(Number.isFinite)
    )
      throw Error("Invalid note");
    const hz = 440 * 2 ** ((midi - 69 + detune / 100) / 12);
    const weights = partials.filter(
      (_, i) =>
        hz * (i + 1) * 2 ** ((Math.abs(vibrato) + Math.max(0, bend)) / 1200) <
        rate / 2,
    );
    const norm = weights.reduce((sum, w) => sum + Math.abs(w), 0);
    if (!norm || !Number.isFinite(norm)) throw Error("No audible partials");
    const start = Math.round(at * rate),
      count = Math.min(l.length - start, Math.round(length * rate));
    if (count < 3) throw Error("Note too short");
    // A light strike excites fewer upper partials and takes longer to speak.
    const levels = weights.map(
      (w, k) => (gain * w * velocity ** (1 + k * 0.35)) / norm,
    );
    const onset = attack * rate * (2 - velocity);
    const fall = levels.map((_, k) =>
      Math.exp((-decay * (1 + 0.65 * k)) / rate),
    );
    const left = Math.sqrt(1 - pan),
      right = Math.sqrt(1 + pan);
    let phase = 0;
    for (let i = 0; i < count; i++) {
      const t = i / rate;
      const env =
        (1 - swell + swell * Math.sin((Math.PI * i) / (count - 1))) *
        Math.min(1, i / Math.max(1, onset)) *
        Math.min(1, (count - 1 - i) / Math.max(1, release * rate));
      let value = 0;
      for (let k = 0; k < levels.length; k++) {
        value += levels[k] * Math.sin((k + 1) * phase);
        levels[k] *= fall[k];
      }
      l[start + i] += value * env * left;
      r[start + i] += value * env * right;
      const depth =
        vibratoDelay === 0
          ? 1
          : Math.max(0, Math.min(1, (t - vibratoDelay) / 0.08));
      const cents =
        bend * Math.max(0, 1 - t / glide) ** 2 +
        (vibrato ? vibrato * depth * Math.sin(2 * Math.PI * 5.3 * t) : 0);
      phase += ((2 * Math.PI * hz) / rate) * (cents ? 2 ** (cents / 1200) : 1);
    }
    events.push({ kind: "note", midi, at, length: count / rate });
  }
  return { buffer, note, voice, cue, mix, finish, events };
};
