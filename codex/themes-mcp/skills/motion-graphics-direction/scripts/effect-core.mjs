// Shared by the authoring SDK and both pinned Skia hosts. The native v1
// schema hashes control descriptions, but excludes presentation metadata.
// Keep a versioned recipe on the mix control so edits invalidate the program.
export const effectPrefix = "themes-effect/v1\n";
export const mixId = "themesEffectMix";
export function effectRecipe(program) {
  const text = program?.controls.find((c) => c.id === mixId)?.description;
  if (typeof text !== "string" || !text.startsWith(effectPrefix)) return;
  if (text.length > 65536) throw Error("Effect recipe exceeds 64 KiB");
  const recipe = JSON.parse(text.slice(effectPrefix.length));
  if (
    !recipe ||
    !["shader", "python"].includes(recipe.kind) ||
    typeof recipe.name !== "string" ||
    !recipe.name.trim() ||
    recipe.name.length > 80
  )
    throw Error("Unknown effect recipe");
  return recipe;
}

export function checkNames(names, max = 31) {
  if (
    !Array.isArray(names) ||
    names.length > max ||
    new Set(names).size !== names.length ||
    names.some(
      (n) =>
        typeof n !== "string" ||
        !/^[a-zA-Z]\w{0,62}$/.test(n) ||
        [
          "constructor",
          "prototype",
          "time",
          "resolution",
          "originalLayer",
          "inputLayer",
          mixId,
        ].includes(n),
    )
  )
    throw Error("Use unique, non-reserved effect identifiers");
}

// Only a single entry point, scalar uniforms and literal, non-nested for
// loops. Reject unsupported syntax *before* handing shared data to Skia.
// Count work on the token stream, including every iteration of each loop.
export function shaderPlan(source, samplers, uniforms) {
  if (
    typeof source !== "string" ||
    !source.length ||
    source.length > 8192 ||
    /[^\t\n\r -~]/.test(source)
  )
    throw Error("Use 1–8192 ASCII characters of SkSL");
  const clean = source.replace(/\/\/[^\r\n]*|\/\*[\s\S]*?\*\//g, (m) =>
    m.replace(/[^\r\n]/g, " "),
  );
  const tokens = [
    ...clean.matchAll(
      /[A-Za-z_]\w*|\d+(?:\.\d*)?(?:[eE][+-]?\d+)?|\+\+|--|\S/g,
    ),
  ];
  let i = 0;
  function fail(reason) {
    const at = tokens[i]?.index ?? clean.length;
    throw Error(
      "SkSL line " +
        clean.slice(0, at).split(/\r\n?|\n/).length +
        ": " +
        reason,
    );
  }
  function token(n = 0) {
    return tokens[i + n]?.[0];
  }
  function take(value) {
    if (token() !== value) fail("expected " + value);
    i++;
  }
  const children = [],
    values = [],
    seen = new Set();
  while (token() === "uniform") {
    i++;
    const type = token(),
      name = token(1);
    if (seen.has(name)) fail("duplicate uniform " + name);
    if (type === "shader" && samplers.includes(name)) children.push(name);
    else if (
      (type === "float2" && name === "resolution") ||
      (type === "float" &&
        (["time", "seed"].includes(name) || uniforms.includes(name)))
    )
      values.push(name);
    else fail("unsupported or unbound uniform " + name);
    seen.add(name);
    i += 2;
    take(";");
  }
  if (!["half4", "float4"].includes(token()))
    fail("use a single half4 main(float2 p)");
  i++;
  take("main");
  take("(");
  take("float2");
  if (!/^[a-zA-Z]\w*$/.test(token() ?? "")) fail("expected coordinate name");
  i++;
  take(")");
  take("{");
  let depth = 1,
    parens = 0,
    multiplier = 1,
    loopDepth = 0,
    work = 0,
    samples = 0,
    loop;
  while (i < tokens.length) {
    const t = token();
    if (
      !depth ||
      [
        "#",
        "[",
        "]",
        "\\",
        "while",
        "do",
        "switch",
        "uniform",
        "main",
        "struct",
        "$",
      ].includes(t)
    )
      fail("unsupported shader syntax " + t);
    if (t === "for") {
      if (loop || parens) fail("no nested loops");
      i++;
      take("(");
      take("int");
      loop = token();
      if (!/^[a-zA-Z]\w*$/.test(loop ?? "")) fail("expected loop index");
      i++;
      take("=");
      take("0");
      take(";");
      take(loop);
      take("<");
      if (!/^[1-9]\d?$/.test(token() ?? "") || Number(token()) > 64)
        fail("loop limit must be 1–64");
      multiplier = Number(token());
      i++;
      take(";");
      if (token() === "++") {
        i++;
        take(loop);
      } else {
        take(loop);
        take("++");
      }
      take(")");
      take("{");
      loopDepth = ++depth;
      continue;
    }
    if (
      t === loop &&
      (["++", "--"].includes(token(-1)) ||
        ["++", "--"].includes(token(1)) ||
        (token(1) === "=" && token(2) !== "=") ||
        (["+", "-", "*", "/", "%", "^", "|", "&"].includes(token(1)) &&
          token(2) === "="))
    )
      fail("loop indices are read-only");
    if (t === "(") parens++;
    if (t === ")") parens--;
    if (t === "{") depth++;
    if (t === "}") {
      if (depth === loopDepth) {
        multiplier = 1;
        loopDepth = 0;
        loop = undefined;
      }
      depth--;
    }
    if (depth > 16 || parens > 24 || parens < 0) fail("shader nesting limit");
    if (t === "eval") samples += multiplier;
    work += multiplier;
    if (work > 8192 || samples > 96 || i > 1600)
      fail("render cost exceeds budget");
    i++;
  }
  if (depth || parens) fail("unclosed block");
  return { children, values, samples, work };
}

export function planEffect(recipe, width, height) {
  const { passes, inputs, uniforms, seed } = recipe;
  checkNames(inputs, 3);
  checkNames(uniforms);
  if (
    inputs.includes("seed") ||
    inputs.some((n) => uniforms.includes(n)) ||
    !Number.isSafeInteger(seed) ||
    seed < 0 ||
    seed > 16777215 ||
    !Array.isArray(passes) ||
    !passes.length ||
    passes.length > 4
  )
    throw Error("Use 1–4 passes, distinct names and a 24-bit seed");
  const samplers = ["inputLayer", "originalLayer", ...inputs];
  const plans = passes.map((s, i) => {
    try {
      return shaderPlan(s, samplers, uniforms);
    } catch (e) {
      throw Error("Pass " + (i + 1) + " · " + e.message);
    }
  });
  const pixels = width * height;
  const samples = plans.reduce((n, p) => n + p.samples, 0),
    work = plans.reduce((n, p) => n + p.work, 0);
  if (
    !Number.isSafeInteger(pixels) ||
    pixels < 1 ||
    pixels * (inputs.length + 3) > 33554432 ||
    samples > 128 ||
    pixels * samples > 192000000 ||
    pixels * work > 12000000000
  )
    throw Error("Effect exceeds the render budget at " + width + "×" + height);
  return { plans, samples, work };
}

export function compilePass(kit, source, plan) {
  if (!kit.RuntimeEffect?.Make)
    throw Error("SkSL unavailable in this renderer");
  let error;
  const effect = kit.RuntimeEffect.Make(source, (msg) => {
    error = msg;
  });
  if (!effect) throw Error(error || "SkSL compilation failed");
  if (
    effect.getUniformFloatCount() !==
    plan.values.reduce((s, n) => s + (n === "resolution" ? 2 : 1), 0)
  ) {
    effect.delete();
    throw Error("Unsupported SkSL uniform layout");
  }
  return effect;
}

export function compileEffect(kit, recipe, width, height) {
  const { plans, samples, work } = planEffect(recipe, width, height);
  for (const [i, source] of recipe.passes.entries()) {
    try {
      compilePass(kit, source, plans[i]).delete();
    } catch (err) {
      throw Error("Pass " + (i + 1) + " · " + err.message);
    }
  }
  return {
    samplesPerPixel: samples,
    weightedTokens: work,
    passes: plans.length,
  };
}

export function withRecipe(program, recipe) {
  const text = effectPrefix + JSON.stringify(recipe);
  const next = {
    ...program,
    controls: program.controls.map((c) =>
      c.id === mixId ? { ...c, description: text } : c,
    ),
  };
  if (!effectRecipe(next)) throw Error("Missing the effect's Mix control");
  return next;
}
