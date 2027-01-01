// Native project programs are data. The document parser enforces the bounded
// shader grammar and the renderer checks the digest before compilation.
import { createHash } from "node:crypto";

export function projectEffect(doc, {id, label, body, passes = 1, controls = {}}, settings = {}) {
  if (!/^themes\.project\.[a-z][a-z0-9._-]{0,47}$/.test(id) ||
      typeof label !== "string" || !label.trim() || label.length > 120 ||
      !Number.isInteger(passes) || passes < 1 || passes > 3 ||
      typeof body !== "string" || !body.trim() || body.length > 8192 ||
      /#|\b(?:while|do|for|discard|uniform|void)\b/.test(body) ||
      !/\bresult\s*=/.test(body)) throw Error("Invalid project effect definition");
  const keys = Object.keys(controls).sort();
  if (keys.length > 8 || Object.keys(settings).some(k => !keys.includes(k)))
    throw Error("Unknown or excess effect controls");
  const parameters = {}, presentation = {}, values = {};
  for (const [order, key] of keys.entries()) {
    const { min, max, initial, name = key, help = name, step = 0.01 } = controls[key];
    const value = Object.hasOwn(settings, key) ? settings[key] : initial;
    if (!/^[a-z][a-zA-Z0-9]{0,23}$/.test(key) || key === "constructor" || key === "prototype" ||
        ![min, max, initial, step, value].every(Number.isFinite) || step <= 0 ||
        initial < min || initial > max || value < min || value > max ||
        !new RegExp("\\bp_" + key + "\\b").test(body))
      throw Error("Invalid or unused effect control " + key);
    parameters[key] = { kind: "number", default: initial, min, max };
    presentation[key] = { label:name, help, step, order, animatable:true };
    values[key] = value;
  }
  const definition = {id, version:1, label, parameters, passes, body, authorKind:"agent"};
  const contentHash = createHash("sha256").update(JSON.stringify({
    ...definition, parameters: Object.entries(parameters)
  })).digest("hex");
  const existing = doc.programs?.[id];
  if (existing && existing.contentHash !== contentHash)
    throw Error("Conflicting program. Use a new effect ID for changed source.");
  doc.programs ??= {};
  doc.effectMetadata ??= {};
  doc.programs[id] ??= {...definition, schemaVersion:"adcut-effect-program/v1", contentHash};
  doc.effectMetadata[contentHash] ??= {contentHash, controls:presentation};
  return {id, enabled:true, parameters:values};
}
