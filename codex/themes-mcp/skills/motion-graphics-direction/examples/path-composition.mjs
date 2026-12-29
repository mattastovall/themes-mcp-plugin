import { rig } from "../scripts/rig-sdk.mjs";

// Live guide recipes. The caller supplies layer IDs and animates the existing
// source geometry. Hide original paint when it would double the output.
export function rolledType(
  doc,
  { id, layerId, restLength, text, size, gap, side = "negative" },
) {
  const r = rig(doc, { id, name: "Rolling type" });
  const axis = r.path(layerId);
  const lead = axis.roll({
    restLength: r.number(
      "rest",
      restLength,
      restLength * 0.75,
      restLength * 1.2,
      [],
      "Rest length (px)",
    ),
    dx: r.number("endX", 0, -restLength, restLength, [], "Endpoint X offset"),
    dy: r.number(
      "endY",
      0,
      -restLength / 2,
      restLength / 2,
      [],
      "Endpoint Y offset",
    ),
    side,
  });
  const ink = r.text(text, size, "inter-regular").slide(lead, {
    gap: r.number("spacing", gap, 0, 2 * gap, [], "Letter spacing"),
    offset: 0.5,
  });
  return r.build(
    r.stack(
      lead.stroke(
        r.number("lineWidth", 1, 0, 4, [], "Guide width"),
        [0.72, 0.78, 0.32, 1],
      ),
      ink,
    ),
  );
}

// Set phase and hue in the original path's frame. Clip only after deformation.
// Each short stroke shares its endpoints with its neighbours and has its own hue.
export function foldedReveal(
  doc,
  { id, layerId, maskLayerId, maskIndex = 0, folds = 14 },
) {
  if (!Number.isInteger(folds) || folds < 1 || folds > 100) {
    throw new RangeError("Use 1 to 100 whole folds");
  }
  const r = rig(doc, { id, name: "Folded reveal" });
  const path = r.path(layerId),
    edge = r.path(maskLayerId, { maskIndex });
  const width = r.number("thickness", 21, 1, 35, [], "Stroke width");
  r.number("depth", 36, 0, 55, [], "Fold depth");
  r.number("easePx", 56, 10, 110, [], "Taper distance");
  const folded = path
    .samples(folds * 40)
    .capture({
      order: "index",
      nx: "attr_pathNX",
      ny: "attr_pathNY",
      phase: "6.283185307*attr_pathU",
    })
    .field(edge)
    .capture({
      push:
        "depth*min(1,max(0,-attr_pathSigned/easePx))*clamp(6*sin(" +
        folds +
        "*attr_phase),-1,1)",
    })
    .map({ x: "x+attr_nx*attr_push", y: "y+attr_ny*attr_push" });
  // Share boundary samples instead of resampling each high-curvature piece.
  const strokes = Array.from({ length: 20 }, (_, i) => {
    const samples = folded.range("order", i * folds * 2, (i + 1) * folds * 2);
    const piece = (
      i === 19 ? r.stack(samples, folded.range("order", 0, 0)) : samples
    ).curve();
    const phase = (Math.max(0, (i + 0.5) / 20 - 0.25) * Math.PI * 8) / 3;
    const color = [0, 1, 2].map((c) =>
      Math.min(1, Math.max(0, 0.5 + Math.cos(phase - (c * 2 * Math.PI) / 3))),
    );
    return piece.sections(edge, { strokeWidth: width, color: [...color, 1] });
  });
  const outline = r.number("outline", 1.1, 0, 4, [], "Mask outline");
  const ring = r.number("guide", 1.2, 0, 4, [], "Ring guide");
  return r.build(
    r.stack(
      ...strokes,
      path.stroke(ring, [0.9, 0.95, 1, 0.8]),
      edge.stroke(outline, [0.94, 0.76, 0.16, 0.65]),
    ),
  );
}

// Use an open baseline and a closed guide (or one selected mask).
// The optional marker builder runs at authoring time only. A layer ID
// keeps the supplied artwork live, including edits after the file reopens.
export function waveCrossings(
  doc,
  {
    id = "crossings",
    baseline,
    boundary,
    marker,
    frequency = 3.5,
    amplitude = 94,
    frequencyKeys = [],
    amplitudeKeys = [],
    phase = 0,
    profile = 0.22,
    strokeWidth = 14,
  },
) {
  const r = rig(doc, { id, name: "Wave crossings" });
  const path = (ref) =>
    typeof ref === "string" ? r.path(ref) : r.path(ref.layerId, ref);
  const axis = Array.isArray(baseline) ? r.line(baseline) : path(baseline);
  const wave = axis.oscillate({
    frequency: r.number(
      "frequency",
      frequency,
      0,
      12,
      frequencyKeys,
      "Frequency (cycles)",
    ),
    amplitude: r.number(
      "amplitude",
      amplitude,
      0,
      doc.compositions[doc.rootCompositionId].height / 2,
      amplitudeKeys,
      "Amplitude (px)",
    ),
    phase: r.number("phase", phase, -360, 360, [], "Phase (degrees)"),
    profile: r.number("profile", profile, 0, 0.5, [], "Crest rounding"),
  });
  const mask = path(boundary);
  const align = r.number("followSlope", 1, 0, 1, [], "Follow slope");
  const attach = (items) => items.crossings(wave, mask, { align });
  const marks =
    typeof marker === "function" ? marker(r, attach) : attach(r.layer(marker));
  return r.build(r.stack(wave.stroke(strokeWidth, undefined, 256), marks), {
    animatePanel: true,
  });
}
