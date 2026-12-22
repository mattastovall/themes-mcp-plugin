// Browser module. The offline builder embeds this same source.
export function validatePanel(spec, patch = {}) {
  const check = (ok, key) => {
    if (!ok) throw new Error("Invalid control or value: " + key);
  };
  const label = (x) => typeof x === "string" && x.trim().length;
  check(
    label(spec?.title) && Array.isArray(spec.controls) && spec.controls.length,
    "panel",
  );
  check(
    patch && typeof patch === "object" && !Array.isArray(patch),
    "settings",
  );
  const ids = new Set();
  const values = {};
  for (const c of spec.controls) {
    const { id, type, min, max, step = 1, options } = c;
    check(
      label(id) &&
        /^[a-zA-Z][\w.-]*$/.test(id) &&
        !(id in Object.prototype) &&
        !ids.has(id) &&
        label(c.label),
      id,
    );
    ids.add(id);
    const v = Object.hasOwn(patch, id) ? patch[id] : c.value;
    switch (type) {
      case "slider": {
        const ticks = (v - min) / step;
        check(
          [min, max, v, step, ticks].every(Number.isFinite) &&
            min < max &&
            step > 0 &&
            v >= min &&
            v <= max &&
            Math.abs(ticks - Math.round(ticks)) < 1e-7,
          id,
        );
        break;
      }
      case "select":
        check(
          Array.isArray(options) && options.every(label) && options.includes(v),
          id,
        );
        break;
      case "toggle":
        check(typeof v === "boolean", id);
        break;
      case "text":
        check(typeof v === "string" && !/[\r\n]/.test(v), id);
        break;
      case "color":
        check(typeof v === "string" && /^#[a-f0-9]{6}$/i.test(v), id);
        break;
      case "xy":
      case "curve":
        check(
          Array.isArray(v) &&
            v.length === (type === "xy" ? 2 : 4) &&
            v.every(
              (n, i) =>
                Number.isFinite(n) &&
                (type === "curve" && i % 2
                  ? n >= -2 && n <= 3
                  : n >= 0 && n <= 1),
            ),
          id,
        );
        break;
      default:
        throw new Error("Unknown control type: " + type);
    }
    values[id] = structuredClone(v);
  }
  for (const id of Object.keys(patch)) check(ids.has(id), id);
  return values;
}

// Aim for about twenty major divisions, aligned with the field's legal ticks.
export function snapIncrement({ type, min, max, step = 1, unit = "" }) {
  if (type !== "slider") return 0.05;
  const span = max - min;
  const target = span / 20;
  const scale = 10 ** Math.floor(Math.log10(target));
  const nice = [1, 2, 5, 10]
    .map((n) => n * scale)
    .reduce((a, b) => (Math.abs(b - target) < Math.abs(a - target) ? b : a));
  const major = /^(°|deg|degrees?)$/i.test(unit) && span >= 90 ? 15 : nice;
  return +(Math.max(1, Math.round(major / step)) * step).toPrecision(12);
}

export function dragValue(raw, min, max, step, increment) {
  const bounded = Math.max(min, Math.min(raw, max));
  const coarse =
    increment && bounded > min && bounded < max
      ? Math.round(bounded / increment) * increment
      : bounded;
  // Round back onto the actual min-relative grid even for offset ranges.
  const ticks = Math.max(
    0,
    Math.min(
      Math.floor((max - min) / step + 1e-9),
      Math.round((coarse - min) / step + 1e-9),
    ),
  );
  return Math.max(min, Math.min(max, +(min + ticks * step).toPrecision(14)));
}

// Reusable history for JSON settings. Consecutive writes with the same
// gesture key share one undo point. No browser or storage APIs required.
export function createHistory(initial, limit = 100) {
  const past = [],
    future = [];
  let current = structuredClone(initial),
    group;
  const read = () => structuredClone(current);
  function move(from, to) {
    group = undefined;
    if (!from.length) return;
    to.push(current);
    current = from.pop();
    return read();
  }
  return {
    get canUndo() {
      return past.length > 0;
    },
    get canRedo() {
      return future.length > 0;
    },
    undo: () => move(past, future),
    redo: () => move(future, past),
    endGroup: () => {
      group = undefined;
    },
    record(next, key) {
      if (JSON.stringify(current) === JSON.stringify(next)) return;
      if (key === undefined || group !== key) {
        past.push(current);
        if (past.length > limit) past.shift();
      }
      group = key;
      current = structuredClone(next);
      future.length = 0;
    },
  };
}

export function mountControls(
  host,
  spec,
  { onChange, onApply, inline = false, standalone = false } = {},
) {
  const defaults = validatePanel(spec);
  const presets = validatePresets(spec);
  let values = structuredClone(defaults);
  const root = host.shadowRoot ?? host.attachShadow({ mode: "open" });
  root.replaceChildren();
  function add(parent, tag, text, attrs = {}) {
    const el = document.createElement(tag);
    if (text != null) el.textContent = text;
    for (const [key, val] of Object.entries(attrs)) el.setAttribute(key, val);
    parent.append(el);
    return el;
  }
  add(
    root,
    "style",
    `
:host{display:block;min-width:0;container-type:inline-size}
*{box-sizing:border-box}
section{background:var(--color-main);color:var(--color-11);padding:var(--panel-inset);font:400 14px/1.45 Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums;overflow-wrap:anywhere}
header,.row,footer,.choices,.actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap}
header,.row{justify-content:space-between}
h2,h3{margin:0;font-size:14px;line-height:1.4;font-weight:600}
h2{flex:1;min-width:min(100%,110px)}
h3,footer{margin-top:20px;padding-top:16px;border-top:1px solid var(--color-03)}
.field,.choices{margin-top:14px}
.row label{flex:1;min-width:70px}
input,button,select{min-width:0;max-width:100%;margin:0;color:inherit;font:inherit;font-variant-numeric:tabular-nums;accent-color:var(--color-11)}
button,select,input{background:var(--color-main);border:1px solid var(--line);border-radius:var(--control-radius);min-height:var(--control-height);padding:0 12px}
input{background:var(--color-prompt)}
button{font-weight:500}
button,select,input:is([type=color],[type=range],[type=checkbox]){cursor:pointer}
button:hover:not(:disabled,.primary),select:hover{background:var(--color-03)}
button:disabled{opacity:.5;cursor:default}
.actions{gap:2px;margin-left:auto}
.actions button{border:0;padding:0 8px;min-width:var(--control-height)}
.actions svg{display:block;margin:auto}
button.primary{background:var(--color-orange);color:var(--color-on-orange);border:0;font-weight:600;flex:1;min-width:96px}
button.primary:hover:not(:disabled){filter:brightness(1.08)}
button[aria-pressed=true]{border-color:var(--color-07);font-weight:600}
button[aria-pressed=true]::before{content:"✓ ";font-weight:600}
:focus{outline:none}
section.keyboard :focus-visible{box-shadow:0 0 0 2px var(--color-main),0 0 0 4px var(--color-11)}
input[type=number]{width:88px;text-align:right;cursor:ew-resize;touch-action:pan-y;appearance:textfield}
input[type=number]::-webkit-inner-spin-button{appearance:none}
input[type=number][data-dragging]{border-color:var(--color-09);user-select:none}
.hint,output{color:var(--color-07);font-size:12px;margin:8px 0 0}
input[type=text],canvas{width:100%;margin-top:8px}
input[type=range]{appearance:none;border:0;width:100%;padding:0;background:linear-gradient(to right,var(--color-11) var(--progress),var(--color-06) var(--progress)) center/100% 4px no-repeat}
input[type=range]::-webkit-slider-thumb{appearance:none;background:var(--color-11);width:16px;height:16px;border-radius:50%}
input[type=range]::-moz-range-thumb{background:var(--color-11);width:16px;height:16px;border:0;border-radius:50%}
.field:has(input[type=range])+.field{margin-top:2px}
input[type=checkbox]{appearance:none;width:44px;padding:0;border:0;background:transparent;position:relative}
input[type=checkbox]::before,input[type=checkbox]::after{content:"";position:absolute;top:10px;left:0;width:44px;height:24px;border-radius:24px;background:var(--color-06)}
input[type=checkbox]::after{top:13px;left:3px;width:18px;height:18px;background:var(--color-main)}
input[type=checkbox]:checked::before{background:var(--color-11)}
input[type=checkbox]:checked::after{left:23px}
input[type=color]{width:64px;padding:4px}
input[type=color]::-webkit-color-swatch-wrapper{padding:0}
input[type=color]::-webkit-color-swatch{border-radius:7px;border:1px solid var(--color-06)}
canvas{background:var(--color-prompt);touch-action:none;cursor:crosshair;border:1px solid var(--line);border-radius:var(--control-radius);display:block}
.coords{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:8px 12px;margin-top:10px}
.coords label{display:flex;align-items:center;gap:8px;color:var(--color-09)}
.coords input{flex:1;color:var(--color-11)}
section.art header{border-bottom:1px solid var(--color-03);padding-bottom:8px}
section.art .actions{gap:0}
section.art .actions button{color:var(--color-09)}
section.art .choices{gap:6px}
section.art .choices button{font-size:13px;min-height:36px;border-radius:9px;background:var(--color-03);border-color:transparent}
section.art .choices button[aria-pressed=true]{border-color:var(--color-07)}
section.art .choices button:hover{background:var(--color-04)}
section.art .field{margin-top:12px}
section.art input[type=number]{width:72px}
section.art input[type=color]{width:72px}
section.art details{margin-top:16px;border-top:1px solid var(--color-03);color:var(--color-09)}
section.art summary{font-size:13px;cursor:pointer;padding:14px 0;color:var(--color-07)}
section.art details footer{margin:0;padding:0;border:none;font-size:13px}
@media(max-width:640px),(pointer:coarse){section.art .choices button{min-height:44px}}
footer:empty{display:none}
footer button{flex:auto;padding:0 8px}
output{display:block;scroll-margin-block-end:var(--panel-inset)}
output:empty{display:none}
@media(max-width:720px),(pointer:coarse){input,select{font-size:16px}}
@container(max-width:312px){h2{flex-basis:100%}.actions{margin:0}footer .primary{flex-basis:100%}}
`,
  );
  const panel = add(root, "section", null, { tabindex: "-1" });
  const artwork = spec.preview?.kind === "artwork";
  if (artwork) panel.classList.add("art");
  const header = add(panel, "header");
  add(header, "h2", spec.title);
  const refresh = [];
  const status = document.createElement("output");
  const snapshot = () => structuredClone(values);
  function notify() {
    status.textContent = "";
    onChange?.(snapshot());
    host.dispatchEvent(
      new CustomEvent("controls-change", { detail: snapshot(), bubbles: true }),
    );
  }
  const history = createHistory(values);
  const actions = add(header, "div", null, { class: "actions" });
  function historyButton(name, shortcut, mirror) {
    const button = add(actions, "button", null, {
      "aria-label": name,
      title: name + " (" + shortcut + ")",
    });
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    svg.setAttribute("width", "18");
    svg.setAttribute("height", "18");
    const path = document.createElementNS(svg.namespaceURI, "path");
    path.setAttribute("d", "M9 4 4 9l5 5M4 9h10a6 6 0 0 1 0 12h-3");
    path.setAttribute("stroke", "currentColor");
    path.setAttribute("stroke-width", "2");
    path.setAttribute("stroke-linecap", "round");
    path.setAttribute("stroke-linejoin", "round");
    path.setAttribute("fill", "none");
    if (mirror) path.setAttribute("transform", "translate(24 0) scale(-1 1)");
    svg.append(path);
    button.append(svg);
    return button;
  }
  const back = historyButton("Undo", "⌘/Ctrl Z", false);
  const forward = historyButton("Redo", "⌘/Ctrl Shift Z", true);
  function render(next, restore = false) {
    if (!next) return;
    values = next;
    back.disabled = !history.canUndo;
    forward.disabled = !history.canRedo;
    refresh.forEach((draw) => draw(restore));
    notify();
  }
  function update(patch, key) {
    const next = validatePanel(spec, { ...values, ...patch });
    history.record(next, key);
    render(next);
  }
  const undo = () => render(history.undo(), true);
  const redo = () => render(history.redo(), true);
  back.onclick = undo;
  forward.onclick = redo;
  add(actions, "button", "Reset").onclick = () => update(defaults);
  for (const event of [
    "pointerdown",
    "pointerup",
    "pointercancel",
    "focusout",
    "change",
  ]) {
    panel.addEventListener(event, history.endGroup, true);
  }
  const keys = standalone || inline ? document : panel;
  panel.addEventListener(
    "pointerdown",
    () => panel.classList.remove("keyboard"),
    true,
  );
  function shortcut(e) {
    if (e.key === "Tab") panel.classList.add("keyboard");
    if (
      e.defaultPrevented ||
      e.isComposing ||
      e.altKey ||
      !(e.ctrlKey || e.metaKey)
    )
      return;
    const key = e.key.toLowerCase();
    if (key !== "z" && key !== "y") return;
    if (
      !e.composedPath().includes(panel) &&
      e.target.closest?.("input,textarea,[contenteditable]")
    )
      return;
    e.preventDefault();
    if (key === "y" || e.shiftKey) redo();
    else undo();
  }
  keys.addEventListener("keydown", shortcut);

  if (!artwork && spec.controls.some((c) => ["slider", "xy", "curve"].includes(c.type)))
    add(panel, "p", "Drag numbers to adjust. Hold Shift to snap.", {
      class: "hint",
    });
  if (presets.length) {
    const choices = add(panel, "div", null, { class: "choices" });
    for (const p of presets) {
      const button = add(choices, "button", p.label);
      button.onclick = () => update(p.values);
      refresh.push(() =>
        button.setAttribute(
          "aria-pressed",
          String(
            Object.entries(p.values).every(
              ([k, v]) => JSON.stringify(values[k]) === JSON.stringify(v),
            ),
          ),
        ),
      );
    }
  }
  let group;
  for (const [i, c] of spec.controls.entries()) {
    const fieldId = "field-" + i;
    const { id, label, type } = c;
    if (c.group && c.group !== group) add(panel, "h3", c.group);
    group = c.group;
    const field = add(panel, "div", null, { class: "field" });
    const row = add(field, "div", null, { class: "row" });
    add(row, "label", label + (c.unit ? " (" + c.unit + ")" : ""), {
      for: fieldId,
    });
    const increment = snapIncrement(c);
    function number(parent, min, max, step, index) {
      const name =
        index == null
          ? ""
          : (index % 2 ? "Y" : "X") +
            (type === "curve" ? 1 + Math.floor(index / 2) : "");
      const wrap = name ? add(parent, "label", name) : parent;
      const n = add(wrap, "input", null, {
        type: "number",
        title: "Drag to adjust. Hold Shift to snap.",
        min,
        max,
        step,
        id: index == null || index === 0 ? fieldId : fieldId + "_" + index,
        "aria-label": name ? label + " " + name : label,
      });
      const read = () => (index == null ? values[id] : values[id][index]);
      const sync = () => {
        n.value = read();
      };
      const write = (value) => {
        if (index == null) update({ [id]: value }, n);
        else {
          const next = [...values[id]];
          next[index] = value;
          update({ [id]: next }, n);
        }
      };
      n.oninput = () => {
        if (n.value && n.validity.valid) write(n.valueAsNumber);
      };
      n.title =
        "Drag left or right. Shift snaps to " +
        increment +
        (c.unit ?? "") +
        ". Click to type.";
      let drag;
      n.onpointerdown = (e) => {
        if (e.button !== 0 || !e.isPrimary) return;
        e.preventDefault();
        n.setPointerCapture(e.pointerId);
        drag = { id: e.pointerId, x: e.clientX, start: read(), active: false };
      };
      n.onpointermove = (e) => {
        if (e.pointerId !== drag?.id) return;
        const dx = e.clientX - drag.x;
        if (!drag.active && Math.abs(dx) < 3) return;
        if (!drag.active) panel.focus({ preventScroll: true });
        drag.active = true;
        n.toggleAttribute("data-dragging", true);
        const delta = dx * (index == null ? (max - min) / 240 : 1 / 240);
        const value = dragValue(
          drag.start + delta,
          min,
          max,
          index == null ? step : 0.001,
          e.shiftKey ? increment : 0,
        );
        if (read() !== value) write(value);
        sync();
      };
      n.onpointerup = (e) => {
        if (drag?.id === e.pointerId && !drag.active) {
          n.focus();
          n.select();
        }
      };
      n.onlostpointercapture = () => {
        drag = null;
        n.removeAttribute("data-dragging");
      };

      n.onblur = sync;
      refresh.push((restore) => {
        if (restore || root.activeElement !== n) sync();
      });
    }
    if (type === "slider") {
      number(row, c.min, c.max, c.step ?? 1);
      const range = add(field, "input", null, {
        type: "range",
        min: c.min,
        max: c.max,
        step: c.step ?? 1,
        "aria-label": label,
      });
      let snap = false;
      range.onpointerdown = range.onpointermove = (e) => {
        snap = e.buttons === 1 && e.shiftKey;
      };
      range.onpointercancel =
        range.onpointerup =
        range.onlostpointercapture =
          () => {
            snap = false;
          };
      range.oninput = () =>
        update(
          {
            [id]: snap
              ? dragValue(
                  range.valueAsNumber,
                  c.min,
                  c.max,
                  c.step ?? 1,
                  increment,
                )
              : range.valueAsNumber,
          },
          range,
        );
      refresh.push(() => {
        range.value = values[id];
        range.style.setProperty(
          "--progress",
          (100 * (values[id] - c.min)) / (c.max - c.min) + "%",
        );
      });
    } else if (type === "curve" || type === "xy") {
      const curve = type === "curve";
      const canvas = add(field, "canvas", null, {
        width: 600,
        height: 340,
        "aria-label": label,
      });
      const coords = add(field, "div", null, { class: "coords" });
      const ctx = canvas.getContext("2d");
      let low, high;
      const x = (n) => 16 + 568 * n;
      const y = (n) => 16 + 308 * (curve ? (high - n) / (high - low) : n);
      values[id].forEach((_, i) =>
        number(
          coords,
          curve && i % 2 ? -2 : 0,
          curve && i % 2 ? 3 : 1,
          "any",
          i,
        ),
      );
      let dragging = null;
      refresh.push(() => {
        const v = values[id];
        if (dragging === null) {
          low = curve ? Math.min(-0.25, v[1], v[3]) : 0;
          high = curve ? Math.max(1.25, v[1], v[3]) : 1;
        }
        const style = getComputedStyle(canvas);
        const token = (key) => style.getPropertyValue("--color-" + key).trim();
        const grid = token("04"),
          muted = token("07"),
          ink = token("11");
        ctx.clearRect(0, 0, 600, 340);
        function line(a, b, c, d, color) {
          ctx.beginPath();
          ctx.moveTo(x(a), y(b));
          ctx.lineTo(x(c), y(d));
          ctx.strokeStyle = color;
          ctx.lineWidth = 2;
          ctx.stroke();
        }
        for (let i = 0; i <= 4; i++) {
          line(i / 4, 0, i / 4, 1, grid);
          line(0, i / 4, 1, i / 4, grid);
        }
        if (curve) {
          line(0, 0, v[0], v[1], muted);
          line(1, 1, v[2], v[3], muted);
          ctx.beginPath();
          ctx.moveTo(x(0), y(0));
          ctx.bezierCurveTo(x(v[0]), y(v[1]), x(v[2]), y(v[3]), x(1), y(1));
          ctx.strokeStyle = ink;
          ctx.lineWidth = 4;
          ctx.stroke();
        } else {
          line(v[0], 0, v[0], 1, muted);
          line(0, v[1], 1, v[1], muted);
        }
        for (let i = 0; i < v.length; i += 2) {
          ctx.beginPath();
          ctx.arc(x(v[i]), y(v[i + 1]), 13, 0, Math.PI * 2);
          ctx.fillStyle = ink;
          ctx.fill();
          ctx.strokeStyle = token("prompt");
          ctx.lineWidth = 3;
          ctx.stroke();
        }
      });
      function move(e) {
        if (!canvas.hasPointerCapture(e.pointerId)) return;
        const rect = canvas.getBoundingClientRect(),
          px = ((e.clientX - rect.left) * 600) / rect.width,
          py = ((e.clientY - rect.top) * 340) / rect.height;
        const v = [...values[id]];
        const distance = (i) => Math.hypot(x(v[i]) - px, y(v[i + 1]) - py);
        if (dragging === null)
          dragging = curve && distance(2) < distance(0) ? 2 : 0;
        const clamp = (n) => Math.max(0, Math.min(1, n));
        const snap = e.shiftKey ? increment : 0;
        v[dragging] = dragValue((px - 16) / 568, 0, 1, 0.001, snap);
        const t = clamp((py - 16) / 308);
        v[dragging + 1] = dragValue(
          curve ? high - t * (high - low) : t,
          curve ? -2 : 0,
          curve ? 3 : 1,
          0.001,
          snap,
        );
        update({ [id]: v }, canvas);
      }
      canvas.onpointerdown = (e) => {
        panel.focus({ preventScroll: true });
        canvas.setPointerCapture(e.pointerId);
        move(e);
      };
      canvas.onpointermove = move;
      canvas.onlostpointercapture = () => {
        dragging = null;
      };
    } else {
      const input =
        type === "select"
          ? add(row, "select", null, { id: fieldId })
          : add(type === "text" ? field : row, "input", null, {
              id: fieldId,
              type: type === "toggle" ? "checkbox" : type,
            });
      if (type === "select")
        for (const option of c.options)
          add(input, "option", option, { value: option });
      const key = type === "toggle" ? "checked" : "value";
      if (inline && type === "text") input.maxLength = 240;
      input.oninput = () => update({ [id]: input[key] }, input);
      refresh.push(() => {
        if (input[key] !== values[id]) input[key] = values[id];
      });
    }
  }
  const settings = artwork && !inline && !onApply ? add(panel, "details") : null;
  if (settings) add(settings, "summary", "Import or export settings");
  const footer = add(settings ?? panel, "footer");
  const json = () => JSON.stringify(values, null, 2);
  if (!inline) {
    const file = add(footer, "input", null, {
      type: "file",
      accept: ".json,application/json",
      hidden: "",
    });
    add(footer, "button", "Load JSON").onclick = () => file.click();
    file.onchange = async () => {
      const selected = file.files[0];
      if (!selected) return;
      file.value = "";
      try {
        const data = JSON.parse(await selected.text());
        const restored = validatePanel(spec, data);
        if (Object.keys(data).length !== spec.controls.length)
          throw new Error("Missing settings");
        update(restored);
      } catch {
        status.textContent = "Choose a complete settings file for this panel.";
      }
    };
    add(footer, "button", "Copy JSON").onclick = async () => {
      try {
        await navigator.clipboard.writeText(json());
        status.textContent = "Copied settings.";
      } catch {
        status.textContent =
          "Clipboard unavailable. Save the JSON file instead.";
      }
    };
    add(footer, "button", "Save JSON", {
      class: onApply || settings ? "" : "primary",
    }).onclick = () => {
      const url = URL.createObjectURL(
        new Blob([json()], { type: "application/json" }),
      );
      const a = add(panel, "a", null, { href: url, download: "settings.json" });
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 30000);
    };
  }
  if (onApply) {
    const apply = add(footer, "button", "Apply", { class: "primary" });
    apply.onclick = async () => {
      const chosen = snapshot();
      apply.disabled = true;
      apply.textContent = inline ? "Sending…" : "Applying…";
      apply.setAttribute("aria-busy", "true");
      try {
        await onApply(chosen);
        status.textContent =
          json() === JSON.stringify(chosen, null, 2)
            ? inline
              ? "Sent to the agent."
              : "Applied."
            : "Newer changes are pending.";
      } catch {
        status.textContent = inline
          ? "Could not confirm delivery. Check the chat before retrying."
          : "Could not apply settings. Try again or save JSON.";
      } finally {
        apply.disabled = false;
        apply.textContent = "Apply";
        apply.removeAttribute("aria-busy");
        if (inline) status.scrollIntoView({ block: "nearest" });
      }
    };
  }
  panel.append(status);
  const themeOwner = host.closest("[data-controls-theme]") ?? host;
  const observer = new MutationObserver(() =>
    refresh.forEach((draw) => draw()),
  );
  observer.observe(themeOwner, {
    attributes: true,
    attributeFilter: ["data-controls-theme"],
  });
  update({});
  return {
    getValues: snapshot,
    setValues: (patch) => update(patch),
    undo,
    redo,
    destroy: () => {
      observer.disconnect();
      keys.removeEventListener("keydown", shortcut);
      root.replaceChildren();
    },
  };
}

export function validatePresets(spec) {
  return (spec.presets ?? []).map((p) => {
    if (!p.label || !p.values) throw new Error("Invalid preset");
    validatePanel(spec, p.values);
    return { label: p.label, values: structuredClone(p.values) };
  });
}
