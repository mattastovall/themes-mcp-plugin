import { checkNames, mixId, planEffect } from "./effect-core.mjs";

export const slider = (value, min, max, keys = [], label) => ({
  value,
  min,
  max,
  keys,
  label,
});
export const integer = (value, min = 0, max = 16777215, keys = [], label) => ({
  ...slider(value, min, max, keys, label),
  integer: true,
});

// Only the local authoring program calls these functions. The generated
// graph contains native expressions and ordinary keyframe channels.
export function effectTools({
  number,
  binding,
  node,
  stack,
  link,
  width,
  height,
  install,
}) {
  function parameter(key, spec) {
    if (spec && Object.hasOwn(spec, "value")) {
      const { value, min, max, keys, label, integer } = spec;
      if (
        integer &&
        ![value, min, max, ...(keys ?? []).map((k) => k[1])].every(
          Number.isSafeInteger,
        )
      )
        throw Error("Expected integers for " + key);
      number(
        key,
        value,
        min,
        max,
        keys,
        label ?? key[0].toUpperCase() + key.slice(1),
      );
      return integer ? "floor(" + key + "+0.5)" : key;
    }
    if (Number.isFinite(spec) || typeof spec === "string") return spec;
    return binding(spec);
  }
  function params(controls) {
    checkNames(Object.keys(controls));
    return Object.fromEntries(
      Object.entries(controls).map(([n, v]) => [n, parameter(n, v)]),
    );
  }
  function finish(input, inputs, controls, recipe, mix) {
    if (
      typeof recipe.name !== "string" ||
      !recipe.name.trim() ||
      recipe.name.length > 80
    )
      throw Error("Give the effect a name of 1–80 characters");
    link(input, "instances");
    const fields = { themesSampler: 0, themesMix: parameter(mixId, mix) };
    Object.values(params(controls)).forEach(
      (value, i) => (fields["themesU" + i] = value),
    );
    const output = stack(
      input.capture(fields),
      ...Object.values(inputs).map((source, i) => {
        link(source, "instances");
        return source.capture({ themesSampler: i + 1 });
      }),
    );
    install(output, recipe);
    return output;
  }
  function shader({
    name,
    input,
    inputs = {},
    controls = {},
    source,
    passes,
    seed = 0,
    mix = slider(1, 0, 1, [], "Mix"),
  }) {
    if (source !== undefined && passes !== undefined)
      throw Error("Use source or passes");
    const recipe = {
      kind: "shader",
      name,
      passes: passes ?? [source],
      seed,
      inputs: Object.keys(inputs),
      uniforms: Object.keys(controls),
    };
    planEffect(recipe, width, height);
    if (!mix || mix.min !== 0 || mix.max !== 1)
      throw Error("Mix needs a 0–1 slider");
    // A procedural material can ignore inputLayer entirely.
    return finish(
      input ??
        node("instances", "rectangle", { width, height }).paint([0, 0, 0, 0]),
      inputs,
      controls,
      recipe,
      mix,
    );
  }
  function proceduralSource({
    name,
    runtime = "python",
    script,
    dependencies = [],
    inputs,
    controls = {},
    output = { format: "rgba", cache: "frames" },
  }) {
    if (
      runtime !== "python" ||
      typeof script !== "string" ||
      !script.trim() ||
      script.length > 32768 ||
      output.format !== "rgba" ||
      output.cache !== "frames" ||
      !Array.isArray(dependencies) ||
      dependencies.length > 32 ||
      dependencies.some((s) => typeof s !== "string" || s.length > 128)
    )
      throw Error(
        "Supply Python source text, a dependency list and an RGBA frame cache",
      );
    if (!inputs?.artwork || Object.keys(inputs).length !== 1)
      throw Error("Provide one editable inputs.artwork stack");
    const recipe = {
      kind: "python",
      name,
      script,
      dependencies,
      output,
      uniforms: Object.keys(controls),
    };
    return finish(
      inputs.artwork,
      {},
      controls,
      recipe,
      slider(1, 0, 1, [], "Mix"),
    );
  }

  function proceduralGeometry({
    inputs = {},
    controls = {},
    samples = 128,
    generate,
    output = "instances",
    closed = false,
    style = {},
  }) {
    const { guide, instances } = inputs;
    if (
      !Number.isSafeInteger(samples) ||
      samples < 2 ||
      samples > 4096 ||
      (guide && instances)
    )
      throw Error("Use 2–4096 samples and one geometry input");
    if (guide) link(guide, "curve");
    if (instances) link(instances, "instances");
    const bindings = params(controls);
    const result =
      typeof generate === "function"
        ? generate({
            ...bindings,
            time: "time",
            u: "attr_u",
            index: "index",
            x: "x",
            y: "y",
          })
        : generate;
    if (!result || typeof result !== "object" || Array.isArray(result))
      throw Error("Return Fields expressions");
    if (output === "bezier") {
      const { points } = result;
      if (
        guide ||
        instances ||
        Object.keys(controls).length ||
        !Array.isArray(points) ||
        points.length !== 4 ||
        !points.every(
          (p) => Array.isArray(p) && p.length === 2 && p.every(Number.isFinite),
        )
      )
        throw Error(
          "Supply four static XY points. Animate handles with morphGuide.",
        );
      return node("curve", "bezierCurve", { points });
    }
    // Allow Math spelling at author time. The Fields compiler owns parsing,
    // function allowlisting, bounds, randomness and deterministic evaluation.
    const expr = (v) => {
      if (Number.isFinite(v)) return v;
      if (typeof v !== "string" || v.length > 1024 || /[{};\x60[\]]/.test(v))
        throw Error("Expected a bounded Fields expression");
      return v
        .replace(/\bMath\.PI\b/g, "pi")
        .replace(/\bMath\.(\w+)\s*\(/g, "$1(")
        .replace(/\b[a-zA-Z_]\w*\b/g, (n) =>
          Object.hasOwn(bindings, n) ? "(" + bindings[n] + ")" : n,
        );
    };
    const map = (fields) =>
      Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, expr(v)]));
    let points =
      instances ??
      guide?.frame(samples) ??
      node("instances", "sprites", {
        count: samples,
        columns: 1,
        stepX: 0,
        stepY: 0,
        size: style.size ?? 1,
      }).capture({ u: "index/" + (closed ? samples : samples - 1) });
    if (instances) points = points.capture({ u: "index/max(1,count-1)" });
    const {
      attributes,
      position,
      width: band,
      rotation,
      z,
      ...fields
    } = result;
    if (attributes) points = points.capture(map(attributes));
    if (position) {
      if (!Array.isArray(position) || position.length !== 2)
        throw Error("Expected [x, y]");
      [fields.x, fields.y] = position;
    }
    if (output !== "ribbon" && (band !== undefined || z !== undefined))
      throw Error(
        "Use ribbon output for width and z, or map scaleX and scaleY",
      );
    if (rotation !== undefined && output !== "ribbon")
      fields.rotation = rotation;
    if (Object.keys(fields).length) points = points.map(map(fields));
    if (output === "path") return points.curve(closed);
    if (output === "ribbon")
      return points.sweep({
        aspect: 0.04,
        sides: 8,
        cap: "flat",
        ...style,
        radius: "(" + expr(band ?? 20) + ")/2",
        roll: expr(rotation ?? 0),
        z: expr(z ?? 0),
        closed,
      });
    if (output !== "instances")
      throw Error("Choose instances, path, bezier or ribbon");
    return points;
  }
  return { shader, proceduralSource, proceduralGeometry };
}
