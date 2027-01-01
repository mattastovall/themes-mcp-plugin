import { createHash } from "node:crypto";

// Native effect-program v1 uses a sorted parameter list in the content digest.
// All channels here are numeric and keyable in the editor.
const controls = {
  spread: [
    1.8,
    0,
    6,
    "Edge spread",
    "Expand bright contours before diffusion.",
  ],
  softness: [
    5,
    0,
    22,
    "Softness",
    "Set the diffusion radius in output pixels.",
  ],
  fringe: [
    0.65,
    0,
    2,
    "Warm fringe",
    "Tint light outside the original contour.",
  ],
  exposure: [0.12, -0.5, 1, "Exposure", "Raise or lower the diffused signal."],
  mix: [0.8, 0, 1, "Mix", "Blend the optical pass with the original."],
};

// Dilation, horizontal diffusion, then vertical diffusion and warm edge spill.
// Preserve premultiplied alpha, including the transparent area of a precomp.
const body = `
if (pass == 0) {
  vec2 dx = vec2(p_spread,0.0) / resolution;
  vec2 dy = vec2(0.0,p_spread) / resolution;
  vec4 wide = max(max(sampleAt(uv+dx),sampleAt(uv-dx)),max(sampleAt(uv+dy),sampleAt(uv-dy)));
  result = mix(result,max(result,wide),0.72);
} else {
  vec2 axis = vec2(1.0,0.0);
  if (pass == 2) axis = vec2(0.0,1.0);
  result = gaussian(axis,p_softness);
}
if (pass == 2) {
  vec4 base = texture(originalTexture,uv);
  vec4 soft = result;
  float edge = max(0.0,luminance(soft.rgb-base.rgb));
  vec3 warm = vec3(1.0,0.12,0.35) * p_fringe * edge;
  float alpha = min(1.0,soft.a + warm.r);
  vec3 light = clamp(soft.rgb * (1.0 + p_exposure) + warm,vec3(0.0),vec3(alpha));
  result = mix(base,vec4(light,alpha),p_mix);
}`;

export function opticalSpread(doc, values = {}) {
  const id = "themes.optical-spread";
  const parameters = {};
  const presentation = {};
  const settings = {};
  for (const [order, key] of Object.keys(controls).entries()) {
    const [initial, min, max, label, help] = controls[key];
    const value = values[key] ?? initial;
    if (!Number.isFinite(value) || value < min || value > max)
      throw Error("Invalid optical control " + key);
    parameters[key] = { kind: "number", default: initial, min, max };
    presentation[key] = { label, help, step: 0.01, order, animatable: true };
    settings[key] = value;
  }
  for (const key of Object.keys(values))
    if (!Object.hasOwn(controls, key))
      throw Error("Unknown optical control " + key);
  const definition = {
    id,
    version: 1,
    label: "Optical spread",
    parameters,
    passes: 3,
    body,
    authorKind: "agent",
  };
  const canonical = {
    ...definition,
    parameters: Object.keys(parameters)
      .sort()
      .map((k) => [k, parameters[k]]),
  };
  const contentHash = createHash("sha256")
    .update(JSON.stringify(canonical))
    .digest("hex");
  doc.programs ??= {};
  if (doc.programs[id] && doc.programs[id].contentHash !== contentHash)
    throw Error("Optical spread program ID is already in use");
  doc.programs[id] ??= {
    ...definition,
    schemaVersion: "adcut-effect-program/v1",
    contentHash,
  };
  doc.effectMetadata ??= {};
  doc.effectMetadata[contentHash] ??= { contentHash, controls: presentation };
  return { id, enabled: true, parameters: settings };
}
