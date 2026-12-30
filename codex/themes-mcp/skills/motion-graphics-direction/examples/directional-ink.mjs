import { slider } from "../scripts/rig-sdk.mjs";

export function directionalInk() {
  return {
    name: "Directional ink bleed",
    controls: {
      density: slider(0.85, 0, 2),
      trailLength: slider(120, 0, 400, [], "Distance"),
      angle: slider(0, -180, 180),
      decay: slider(2, 0.1, 8),
    },
    source: `uniform shader inputLayer;
uniform float density;
uniform float trailLength;
uniform float angle;
uniform float decay;

half4 main(float2 p) {
  float a = radians(angle);
  float2 dir = float2(cos(a), sin(a));
  half4 original = inputLayer.eval(p);
  half4 trail = half4(0);
  float total = 0;
  for (int i = 0; i < 32; i++) {
    float t = float(i) / 31.0;
    float weight = exp(-t * decay);
    trail += inputLayer.eval(p - dir * trailLength * t) * weight;
    total += weight;
  }
  trail = saturate(trail * (density / total));
  return original + trail * (1 - original.a);
}`,
  };
}
