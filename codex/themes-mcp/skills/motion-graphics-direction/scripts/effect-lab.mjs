// Node-only experimentation helpers. An audition never mutates the project.
import { readFile, writeFile, readdir, mkdir } from "node:fs/promises";
import { join } from "node:path";
import { loadRuntime, render, frames } from "./rig-render.mjs";
import { saveRig, compareRig } from "./rig-review.mjs";
import { effectRecipe, compileEffect, withRecipe } from "./effect-core.mjs";

let runtime;
const engine = () => (runtime ??= loadRuntime());
function definition(options) {
  if (options.kind === "shader") return options;
  const {
    source,
    passes,
    seed = 0,
    inputs = {},
    controls = {},
    name = "Trial",
  } = options;
  return {
    kind: "shader",
    name,
    passes: passes ?? [source],
    uniforms: Object.keys(controls),
    inputs: Object.keys(inputs),
    seed,
  };
}
async function compile(options, { width = 1, height = 1 } = {}) {
  const api = await engine(),
    raster = await api.Rasterizer.create();
  try {
    return {
      ok: true,
      ...compileEffect(raster.kit, definition(options), width, height),
    };
  } catch (e) {
    const lines = [
      ...e.message.matchAll(/(?:error:\s*|SkSL line )(\d+):/g),
    ].map((m) => Number(m[1]));
    return { ok: false, lines, message: e.message };
  } finally {
    raster.dispose();
  }
}
async function audition(input, { rigId, pass, source, build }) {
  const api = await engine();
  const project = await api.readProject(input);
  if (project.graph) throw Error("Choose a flat composition to audition");
  if (build) project.document = await api.applyRig(project.document, build);
  let doc = project.document;
  if (pass !== undefined || source !== undefined) {
    const program = doc.visualPrograms[rigId + "-fields"],
      recipe = effectRecipe(program);
    if (recipe?.kind !== "shader") throw Error("Choose a shader rig");
    const at = pass ?? recipe.passes.length;
    if (!Number.isInteger(at) || at < 1 || at > recipe.passes.length)
      throw Error("Pass indices start at 1");
    recipe.passes = recipe.passes.slice(0, at);
    if (source !== undefined) recipe.passes[at - 1] = source;
    doc = project.document = await api.applyRig(doc, {
      operations: [
        { type: "putVisualProgram", program: withRecipe(program, recipe) },
      ],
    });
  }
  const comp = doc.compositions[doc.rootCompositionId];
  return { api, project, doc, comp };
}
async function preview(input, output, options = {}) {
  const { api, project } = await audition(input, options);
  return render(api, input, output, options.frames, { project, strict: true });
}

async function benchmark(input, indices, options = {}) {
  const { api, project, doc, comp } = await audition(input, options);
  const { fps, width, height, duration } = comp;
  const count = Math.ceil(
    (duration * fps.numerator) / (fps.denominator * doc.ticksPerSecond),
  );
  if (
    width * height > 8294400 ||
    !Array.isArray(indices) ||
    !indices.length ||
    indices.length > 240 ||
    indices.some((i) => !Number.isSafeInteger(i) || i < 0 || i >= count)
  )
    throw Error("Choose 1–240 frame indices within a composition up to UHD");
  const samples = [];
  for await (const _ of frames(
    api,
    doc,
    comp,
    count,
    project.media,
    indices,
    samples,
    { strict: true },
  )) {
    // Discard RGBA before requesting the next sample.
  }
  const times = samples.map((s) => s.renderMs).sort((a, b) => a - b);
  return {
    samples,
    meanMs: times.reduce((a, b) => a + b, 0) / times.length,
    p95Ms: times[Math.ceil(times.length * 0.95) - 1],
    frameBudgetMs: (1000 * fps.denominator) / fps.numerator,
  };
}

async function publishToProject(input, doc, build, output) {
  const size = doc.compositions[doc.rootCompositionId];
  for (const op of build.operations) {
    if (op.type !== "putVisualProgram") continue;
    const recipe = effectRecipe(op.program);
    if (recipe?.kind === "shader") {
      const result = await compile(recipe, size);
      if (!result.ok) throw Error(result.message);
    }
  }
  return saveRig(input, doc, build, output);
}
export const shader = { compile, preview, inspect: preview };
// Replace just the implementation. Preserve artwork, sampler inputs, keys and
// any cached output until the caller explicitly regenerates the Python layer.
function revise(doc, rigId, source) {
  const program = doc.visualPrograms[rigId + "-fields"],
    recipe = effectRecipe(program);
  if (!recipe) throw Error("Choose an existing programmable rig");
  if (recipe.kind === "shader")
    recipe.passes = Array.isArray(source) ? source : [source];
  else {
    if (typeof source !== "string" || !source.trim() || source.length > 32768)
      throw Error("Supply Python source text");
    recipe.script = source;
  }
  return {
    operations: [
      { type: "putVisualProgram", program: withRecipe(program, recipe) },
    ],
  };
}
export const effect = {
  compare: compareRig,
  benchmark,
  publishToProject,
  revise,
  read: effectRecipe,
};

// Files are plain JSON authoring templates. Rebind input ports in the new
// composition. No imports, plugin registration or automatic script execution.
export function effectLibrary(folder) {
  const file = (id) => {
    if (!/^[a-z0-9][a-z0-9_-]{0,79}$/.test(id))
      throw Error("Use a short effect slug");
    return join(folder, id + ".effect.json");
  };
  const check = (entry) => {
    if (
      entry.version !== 1 ||
      !["shader", "proceduralGeometry", "proceduralSource"].includes(
        entry.method,
      ) ||
      !entry.options?.name?.trim() ||
      typeof entry.category !== "string" ||
      entry.options.input ||
      entry.options.inputs
    )
      throw Error("Save a named effect template without project ports");
    return entry;
  };
  async function read(id) {
    return check(JSON.parse(await readFile(file(id), "utf8")));
  }
  async function save(id, method, options, category = "") {
    const text = JSON.stringify(
      check({ version: 1, category, method, options }),
      (key, value) => {
        if (
          typeof value === "function" ||
          (value &&
            typeof value === "object" &&
            !Array.isArray(value) &&
            Object.getPrototypeOf(value) !== Object.prototype)
        )
          throw Error("Use a JSON template with expression strings");
        return value;
      },
      2,
    );
    if (text.length > 65536) throw Error("Template exceeds 64 KiB");
    await mkdir(folder, { recursive: true, mode: 0o700 });
    await writeFile(file(id), text, { flag: "wx", mode: 0o600 });
    return read(id);
  }
  async function search(query = "") {
    const found = [];
    for (const name of (
      await readdir(folder).catch((e) => {
        if (e.code === "ENOENT") return [];
        throw e;
      })
    ).sort()) {
      if (!/^[a-z0-9][a-z0-9_-]{0,79}\.effect\.json$/.test(name)) continue;
      const id = name.slice(0, -12),
        entry = await read(id);
      if (
        [id, entry.options.name, entry.category, entry.method]
          .join(" ")
          .toLowerCase()
          .includes(query.toLowerCase())
      )
        found.push({
          id,
          name: entry.options.name,
          category: entry.category,
          method: entry.method,
        });
    }
    return found;
  }
  return { read, save, search };
}
