// Scene data stays immutable. History and host drafts contain edits, never media.
export function sceneModel(scene) {
  const { layers, formats, duration = 3 } = scene;
  const byId = new Map(layers.map((l) => [l.id, l]));
  const edits = formats.map(() => ({}));
  const initial = {
    edits,
    keys: [],
    order: formats.map(() => layers.map((l) => l.id)),
    pins: scene.quick ?? [],
  };
  const trackId = (i, l, p) => [i, l.id, p].join("/");
  const bounds = (l, i) =>
    l.boxes?.[i] ?? [
      formats[i].width / 2,
      formats[i].height / 2,
      formats[i].width,
      formats[i].height,
    ];
  const defaults = {
    scale: 100,
    rotation: 0,
    opacity: 100,
    visible: true,
    locked: false,
    color: "#ffffff",
    blur: 0,
    shadow: 0,
    light: 0,
    align: "center",
    font: "Inter",
  };
  const limits = {
    width: [0.1, 16384],
    height: [0.1, 16384],
    scale: [1, 800],
    rotation: [-3600, 3600],
    opacity: [0, 100],
    size: [1, 2048],
    blur: [0, 100],
    shadow: [0, 300],
    light: [0, 255],
    radius: [1, 8192],
    x: [-32768, 32768],
    y: [-32768, 32768],
  };
  const props = (l) =>
    l.kind === "background"
      ? ["color", "light", "radius", "x", "y"]
      : [
          ...(l.kind === "text" ? ["text", "font", "size", "align"] : []),
          ...(l.kind === "image" ? [] : ["color"]),
          "x",
          "y",
          "width",
          "height",
          "scale",
          "rotation",
          "opacity",
          "blur",
          "shadow",
          "visible",
        ];
  function base(l, i, p) {
    const [x, y, w, h] = bounds(l, i);
    if (p === "x") return x;
    if (p === "y") return y;
    if (p === "width") return w;
    if (p === "height") return h;
    if (p === "size") return l.sizes?.[i] ?? l.size ?? Math.round(h * 0.82);
    if (p === "radius") return l.radius ?? w / 2;
    return l[p] ?? defaults[p];
  }
  for (const key of scene.keys ?? []) {
    for (const i of formats.keys())
      if (key.format == null || key.format === i) {
        const id = trackId(i, byId.get(key.layer), key.property);
        initial.keys = initial.keys.filter(
          (k) => k.id !== id || k.time !== key.time,
        );
        initial.keys.push({ id, time: key.time, value: key.value });
      }
  }
  function value(state, l, i, p, time) {
    const id = trackId(i, l, p);
    const fallback = state.edits[i][l.id]?.[p] ?? base(l, i, p);
    let before, after;
    for (const k of state.keys)
      if (k.id === id) {
        if (k.time <= time && (!before || before.time < k.time)) before = k;
        if (k.time > time && (!after || after.time > k.time)) after = k;
      }
    if (!after) return before?.value ?? fallback;
    const a = before ?? { time: 0, value: fallback };
    return (
      a.value +
      ((after.value - a.value) * (time - a.time)) / (after.time - a.time)
    );
  }
  function set(state, l, i, p, next, time, linked, forceKey = false) {
    const current = value(state, l, i, p, time);
    for (const j of linked ? formats.keys() : [i]) {
      if (p !== "locked" && value(state, l, j, "locked", time)) continue;
      const id = trackId(j, l, p);
      const limit = limits[p];
      let v = next;
      if (
        j !== i &&
        ["x", "y", "width", "height", "size", "radius"].includes(p)
      ) {
        const axis = p === "y" || p === "height" ? "height" : "width";
        v =
          value(state, l, j, p, time) +
          ((next - current) * formats[j][axis]) / formats[i][axis];
      }
      if (limit)
        v = Math.max(limit[0], Math.min(limit[1], Math.round(v * 100) / 100));
      if (limit && (forceKey || state.keys.some((k) => k.id === id))) {
        state.keys = state.keys.filter((k) => k.id !== id || k.time !== time);
        state.keys.push({ id, time, value: v });
      } else (state.edits[j][l.id] ??= {})[p] = v;
    }
  }
  return {
    initial,
    byId,
    props,
    limits,
    bounds,
    value,
    set,
    trackId,
    duration,
  };
}

/**
 * @param {HTMLElement} root
 * @param {object} spec
 * @param {{viewport?: object, allowed?: string[], onChange?: Function, download?: Function, ask?: Function, modeButton?: HTMLElement, saved?: object}} [options]
 */
export function mountScene(root, spec, options = {}) {
  const { onChange, download, ask, modeButton, allowed = [], saved, viewport } = options;
  const scene = spec.preview;
  const { layers, formats } = scene;
  const model = sceneModel(scene);
  const { byId, props, limits, duration } = model;
  let state = structuredClone(model.initial),
    fi = 0,
    selected = null,
    tab = "Quick",
    time = 0,
    playing = false;
  let linked = true,
    ready = false,
    destroyed = false,
    raf,
    drag,
    busy = false,
    toast;
  const fonts = new Map(),
    images = new Map();
  const shadow = root.shadowRoot ?? root.attachShadow({ mode: "open" });
  shadow.replaceChildren();
  function add(parent, tag, text, cls) {
    const node = document.createElement(tag);
    if (text != null) node.textContent = text;
    if (cls) node.className = cls;
    parent.append(node);
    return node;
  }
  function button(parent, text, action, cls) {
    const b = add(parent, "button", text, cls);
    b.type = "button";
    b.onclick = action;
    return b;
  }
  function icon(parent, name, symbol, action) {
    const b = button(parent, symbol, action, "icon");
    b.title = name;
    b.setAttribute("aria-label", name);
    return b;
  }
  const style = add(shadow, "style");
  style.textContent = viewport?.css ?? SCENE_CSS;
  const layout = add(shadow, "div", null, "layout");
  const viewer = add(layout, "section", null, "viewer");
  const surface = add(viewer, "div", null, "surface");
  const frame = add(surface, "div", null, "frame");
  const canvas = add(frame, "canvas");
  // The still editor supplies its own shaped SVG and inspector. Keep the same
  // coordinate space, gestures, snapping, selection and zoom as inline scenes.
  if (viewport) {
    layout.style.gridTemplate = "minmax(0,1fr) / minmax(0,1fr)";
    layout.style.height = "100%";
    const artwork = add(frame, "slot");
    artwork.style.cssText = "display:block;position:absolute;inset:0;pointer-events:none";
  }
  canvas.tabIndex = 0;
  canvas.setAttribute("aria-label", "Editable scene");
  let group = [];
  const outlines = add(frame, "div", null, "members");
  const marquee = add(frame, "div", null, "marquee");
  marquee.hidden = true;
  canvas.title =
    "Shift-click to toggle layers. Drag on empty space or hold and drag to select an area.";
  const box = add(frame, "div", null, "outline");
  box.hidden = true;
  for (const name of ["Rotate", "Resize"]) {
    const handle = icon(box, name, "", () => {});
    if (name === "Rotate") {
      const ns = "http://www.w3.org/2000/svg";
      const arrow = document.createElementNS(ns, "svg");
      arrow.setAttribute("viewBox", "0 0 24 24");
      arrow.setAttribute("aria-hidden", "true");
      const path = document.createElementNS(ns, "path");
      path.setAttribute("d", "M20 10a8 8 0 1 0 0 5M20 4v6h-6");
      arrow.append(path);
      handle.append(arrow);
    }
    handle.dataset.handle = name;
    handle.title = name + " · arrow keys for fine adjustments";
    handle.onkeydown = (e) => {
      if (!["ArrowUp", "ArrowRight", "ArrowDown", "ArrowLeft"].includes(e.key))
        return;
      e.preventDefault();
      const p = name === "Resize" ? "scale" : "rotation";
      if (group.length) {
        const delta = ["ArrowUp", "ArrowRight"].includes(e.key) ? 1 : -1;
        transform(
          groupTransform(),
          p === "scale" ? 1 + delta / 100 : 1,
          p === "rotation" ? delta : 0,
        );
        commit();
        render();
        return;
      }
      edit(
        selected,
        p,
        get(selected, p) + (["ArrowUp", "ArrowRight"].includes(e.key) ? 1 : -1),
      );
      render();
    };
  }
  const transport = add(viewer, "div", null, "transport");
  const play = icon(transport, "Play animation", "▶", () =>
    playing ? pause() : start(),
  );
  const scrub = add(transport, "input");
  scrub.type = "range";
  scrub.min = 0;
  scrub.max = duration;
  scrub.step = 0.01;
  scrub.setAttribute("aria-label", "Playhead");
  const clock = add(transport, "span");
  scrub.oninput = () => {
    pause();
    time = Number(scrub.value);
    render();
  };
  const toolbar = add(viewer, "div", null, "toolbar");
  const ratios = add(toolbar, "nav");
  for (const [i, f] of formats.entries())
    button(ratios, f.label, () => {
      pause();
      fi = i;
      changeView(1);
      render();
    });
  // Keep the viewport separate from the artwork, history and export canvas.
  let zoom = 1,
    offsetX = 0,
    offsetY = 0,
    space = false,
    pan,
    gestureScale;
  const touches = new Map();
  const zoomBar = add(toolbar, "div", null, "zoom");
  const minus = icon(zoomBar, "Zoom out", "−", () => changeView(zoom / 1.25));
  const fit = button(zoomBar, "Fit", () => changeView(1));
  fit.setAttribute("aria-label", "Fit canvas");
  fit.title =
    "Fit canvas · Pinch or ⌘/Ctrl + wheel to zoom · Space-drag to pan";
  const plus = icon(zoomBar, "Zoom in", "+", () => changeView(zoom * 1.25));
  zoomBar.addEventListener("click", (e) => {
    if (e.detail > 0) canvas.focus({ preventScroll: true });
  });
  function changeView(next, anchor, dx = 0, dy = 0) {
    const r = surface.getBoundingClientRect();
    const ratio = formats[fi].width / formats[fi].height;
    const base = Math.min(r.width - 22, (r.height - 26) * ratio);
    const scale = Math.max(1, Math.min(8, next));
    const factor = scale / zoom;
    const x = Number.isFinite(anchor?.clientX)
      ? anchor.clientX - r.left - r.width / 2
      : 0;
    const y = Number.isFinite(anchor?.clientY)
      ? anchor.clientY - r.top - r.height / 2
      : 0;
    // The same point in the artwork stays under the cursor as the view scales.
    const limit = (value, span) => Math.max(-span, Math.min(span, value));
    offsetX = limit(
      x + (offsetX - x) * factor + dx,
      Math.max(0, (base * (scale - 1)) / 2),
    );
    offsetY = limit(
      y + (offsetY - y) * factor + dy,
      Math.max(0, (base * (scale - 1)) / (2 * ratio)),
    );
    zoom = scale;
    frame.style.setProperty("--zoom", zoom);
    frame.style.translate = offsetX + "px " + offsetY + "px";
    fit.textContent = zoom === 1 ? "Fit" : Math.round(zoom * 100) + "%";
    minus.disabled = zoom === 1;
    plus.disabled = zoom === 8;
  }
  const resizeView = new ResizeObserver(() => changeView(zoom));
  resizeView.observe(surface);
  surface.addEventListener(
    "wheel",
    (e) => {
      const magnify = e.ctrlKey || e.metaKey;
      if (!ready || busy || (!magnify && zoom === 1)) return;
      e.preventDefault();
      if (drag || pan || touches.size || gestureScale) return;
      const unit =
        e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? surface.clientHeight : 1;
      const dy = e.deltaY * unit;
      if (magnify) {
        const speed = e.ctrlKey
          ? Math.max(0.0025, Math.min(0.01, 0.25 / Math.abs(dy)))
          : 0.0025;
        changeView(zoom * Math.exp(-dy * speed), e);
      } else changeView(zoom, null, -e.deltaX * unit, -dy);
    },
    { passive: false },
  );
  // WebKit emits gesture events instead of Chromium's Ctrl-wheel pinch.
  for (const event of ["gesturestart", "gesturechange", "gestureend"]) {
    surface.addEventListener(
      event,
      (e) => {
        if (!ready || busy || drag || touches.size) return;
        e.preventDefault();
        if (event === "gesturestart") gestureScale = zoom;
        else if (event === "gestureend") gestureScale = null;
        else if (gestureScale && Number.isFinite(e.scale))
          changeView(gestureScale * e.scale, e);
      },
      { passive: false },
    );
  }
  function setSpace(e) {
    if (e.type === "keydown") {
      if (
        e.code !== "Space" ||
        (!surface.matches(":hover") && shadow.activeElement !== canvas) ||
        shadow.activeElement?.matches("input,textarea,select,button")
      )
        return;
      e.preventDefault();
      space = true;
    } else if (e.type === "blur" || e.code === "Space") space = false;
    surface.classList.toggle("grab", space);
  }
  window.addEventListener("keydown", setSpace);
  window.addEventListener("keyup", setSpace);
  window.addEventListener("blur", setSpace);
  function pinch() {
    const [a, b] = touches.values();
    return {
      clientX: (a.clientX + b.clientX) / 2,
      clientY: (a.clientY + b.clientY) / 2,
      distance: Math.max(
        1,
        Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY),
      ),
    };
  }
  surface.addEventListener("pointerdown", (e) => {
    if (!ready || busy) return;
    if (e.pointerType === "touch") {
      touches.set(e.pointerId, e);
      if (touches.size < 2) return;
      if (drag) {
        clearTimeout(drag.timer);
        drag = null;
        marquee.hidden = true;
        guides.replaceChildren();
        history.endGroup();
      }
    } else if (!drag && !pan && (e.button === 1 || (space && e.button === 0))) {
      pan = e;
      surface.classList.add("panning");
    } else return;
    e.preventDefault();
    e.stopPropagation();
    surface.setPointerCapture(e.pointerId);
  });
  surface.addEventListener("pointermove", (e) => {
    if (pan?.pointerId === e.pointerId) {
      changeView(zoom, null, e.clientX - pan.clientX, e.clientY - pan.clientY);
      pan = e;
    } else if (touches.has(e.pointerId)) {
      const before = touches.size === 2 ? pinch() : null;
      touches.set(e.pointerId, e);
      if (!before) return;
      const after = pinch();
      changeView(
        (zoom * after.distance) / before.distance,
        before,
        after.clientX - before.clientX,
        after.clientY - before.clientY,
      );
    }
  });
  for (const event of ["pointercancel", "pointerup", "lostpointercapture"]) {
    surface.addEventListener(event, (e) => {
      touches.delete(e.pointerId);
      if (pan?.pointerId === e.pointerId) {
        pan = null;
        surface.classList.remove("panning");
      }
    });
  }
  const exports = add(toolbar, "div", null, "exports");
  const copy = icon(exports, "Copy frame", "", () => output("copy"));
  copy.innerHTML =
    '<svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><path d="M9 9h12v12H9z M5 15H3V3h12v2"/></svg>';
  const save = button(
    exports,
    "Save frame",
    () => output(animated() ? "movie" : "png"),
    "primary",
  );
  const still = icon(exports, "Save frame as PNG", "↓", () => output("png"));
  const status = add(viewer, "output");
  function report(message) {
    clearTimeout(toast);
    status.textContent = message;
    toast = setTimeout(() => (status.textContent = ""), 4200);
  }
  const sidebar = add(layout, "div", null, "sidebar");
  const panel = add(sidebar, "section", null, "panel");
  panel.tabIndex = 0;
  panel.setAttribute("aria-label", "Scene controls");
  const content = add(panel, "div", null, "panel-content");
  // Leave wheel, touch and keyboard scrolling on the native scroll container.
  const rail = add(sidebar, "div", null, "rail");
  rail.setAttribute("aria-hidden", "true");
  const thumb = add(rail, "div", null, "thumb");
  let grab;
  function syncScroll() {
    const max = panel.scrollHeight - panel.clientHeight;
    rail.hidden = max <= 0;
    if (rail.hidden) return;
    const length = rail.clientHeight;
    const size = Math.min(
      length,
      Math.max(32, (length * panel.clientHeight) / panel.scrollHeight),
    );
    thumb.style.height = size + "px";
    thumb.style.transform =
      "translateY(" +
      (length - size) * Math.max(0, Math.min(1, panel.scrollTop / max)) +
      "px)";
  }
  const resizePanel = new ResizeObserver(syncScroll);
  resizePanel.observe(panel);
  resizePanel.observe(content);
  panel.onscroll = syncScroll;
  function scrollToPointer(e) {
    if (grab?.id !== e.pointerId) return;
    const travel = rail.clientHeight - thumb.getBoundingClientRect().height;
    if (travel > 0)
      panel.scrollTop =
        ((e.clientY - rail.getBoundingClientRect().top - grab.offset) /
          travel) *
        (panel.scrollHeight - panel.clientHeight);
  }
  rail.onpointerdown = (e) => {
    if (e.button !== 0 || !e.isPrimary) return;
    e.preventDefault();
    const rect = thumb.getBoundingClientRect();
    grab = {
      id: e.pointerId,
      offset:
        e.clientY >= rect.top && e.clientY <= rect.bottom
          ? e.clientY - rect.top
          : rect.height / 2,
    };
    rail.setPointerCapture(e.pointerId);
    scrollToPointer(e);
  };
  rail.onpointermove = scrollToPointer;
  rail.onlostpointercapture = () => {
    grab = null;
  };
  rail.onwheel = (e) => {
    if (e.ctrlKey || e.metaKey) return;
    const before = panel.scrollTop;
    panel.scrollTop +=
      e.deltaY *
      (e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? panel.clientHeight : 1);
    if (before !== panel.scrollTop) e.preventDefault();
  };
  const header = add(content, "header");
  add(header, "h2", spec.title);
  const undo = icon(header, "Undo", "↶", () => move("undo"));
  const redo = icon(header, "Redo", "↷", () => move("redo"));
  button(header, "Reset", () => {
    pause();
    time = 0;
    state = structuredClone(model.initial);
    commit();
    render();
  });
  if (modeButton) header.append(modeButton);
  const tabs = add(content, "nav", null, "tabs");
  for (const name of ["Quick", "Inspector", "Layers"])
    button(tabs, name, () => {
      tab = name;
      if (name === "Inspector") selected ??= layers[0];
      render();
    });
  const scope = add(content, "div", null, "scope");
  let snapping = true;
  const snapButton = button(scope, "Snap", () => {
    snapping = !snapping;
    snapButton.setAttribute("aria-pressed", String(snapping));
  });
  snapButton.setAttribute("aria-pressed", "true");
  snapButton.setAttribute("aria-label", "Snap");
  snapButton.title =
    "Snap to edges, centers and angles. Hold Option or Alt to move freely.";
  const scopeButton = button(scope, "All formats", () => {
    linked = !linked;
    updateScope();
  });
  function updateScope() {
    scopeButton.textContent = linked ? "All formats" : "This format";
    scopeButton.setAttribute("aria-label", scopeButton.textContent);
    scopeButton.title = linked
      ? "Edits apply across formats. Click to edit only " + formats[fi].label
      : "Edits apply only to " + formats[fi].label;
    scopeButton.setAttribute("aria-pressed", String(linked));
  }
  const selection = add(scope, "strong");
  if (viewport) {
    sidebar.hidden = true;
    exports.hidden = true;
    toolbar.append(snapButton);
  }
  const fields = add(content, "div", null, "fields");
  const askButton = button(content, "Ask Themes…", () => openAsk(), "ask");
  const question = add(content, "form", null, "question");
  question.hidden = true;
  const prompt = add(question, "textarea");
  prompt.maxLength = 500;
  prompt.required = true;
  const send = button(
    question,
    ask ? "Send request" : "Copy request",
    null,
    "primary",
  );
  send.type = "submit";
  button(question, "Cancel", () => {
    question.hidden = true;
    askButton.hidden = false;
  });
  function openAsk() {
    question.hidden = false;
    askButton.hidden = true;
    prompt.placeholder =
      "What should change on " +
      (group.length
        ? group.length + " layers"
        : (selected?.name ?? "this scene")) +
      "?";
    prompt.setAttribute("aria-label", prompt.placeholder);
    prompt.focus();
  }
  question.onsubmit = async (e) => {
    e.preventDefault();
    if (!prompt.value.trim()) return;
    const message =
      "Edit " +
      spec.title +
      " · " +
      (group.length
        ? group.map((l) => l.name + " (" + l.id + ")").join(", ")
        : selected
          ? selected.name + " (" + selected.id + ")"
          : "whole scene") +
      " · " +
      (linked ? "all formats" : formats[fi].label) +
      " at " +
      time.toFixed(2) +
      "s. " +
      prompt.value.trim() +
      "\nExpose the adjustment in this scene if possible.";
    send.disabled = true;
    try {
      if (ask) await ask(message);
      else await navigator.clipboard.writeText(message);
      report(ask ? "Request sent" : "Request copied");
      prompt.value = "";
      question.hidden = true;
      askButton.hidden = false;
    } catch {
      report("Could not send. Select and copy your request.");
      prompt.select();
    } finally {
      send.disabled = false;
    }
  };
  const get = (l, p) => model.value(state, l, fi, p, time);
  const animated = () => state.keys.some((k) => k.id.startsWith(fi + "/"));
  const history = viewport?.history ?? createHistory(state);
  const draft = () => ({
    scene: state,
    format: formats[fi].label,
    selection: selected?.id ?? null,
    ...(group.length ? { selectionIds: group.map((l) => l.id) } : {}),
    time,
  });
  function commit(key) {
    if (viewport) {
      viewport.transform(members().map(l => geometry(l)), key);
      return;
    }
    history.record(state, key);
    undo.disabled = !history.canUndo;
    redo.disabled = !history.canRedo;
    onChange?.(structuredClone(draft()));
  }
  function move(direction) {
    pause();
    const next = history[direction]();
    if (next) {
      state = next;
      commit();
      render();
    }
  }
  function edit(l, p, v, key) {
    if (!ready || busy || (get(l, "locked") && p !== "locked")) return;
    pause();
    model.set(state, l, fi, p, v, time, linked);
    commit(key);
    draw();
  }
  function deselect() {
    group = [];
    selected = null;
    tab = "Quick";
    viewport?.select([]);
    question.hidden = true;
    askButton.hidden = false;
    render();
    panel.scrollTop = 0;
  }
  function selectable(l) {
    return (
      l && l.kind !== "background" && get(l, "visible") && !get(l, "locked")
    );
  }
  function members() {
    return group.length ? group : [selected].filter(selectable);
  }
  function selectMany(items, keepLayers = false) {
    const list = [...new Set(items.filter(selectable))];
    group = list.length > 1 ? list : [];
    selected = list.at(-1) ?? null;
    viewport?.select(list.map(l => l.id));
    question.hidden = true;
    askButton.hidden = false;
    tab = keepLayers ? "Layers" : selected ? "Inspector" : "Quick";
    render();
    if (!keepLayers) panel.scrollTop = 0;
  }
  function toggle(l, keepLayers = false) {
    if (!selectable(l)) return;
    const items = members();
    selectMany(
      items.includes(l) ? items.filter((item) => item !== l) : [...items, l],
      keepLayers,
    );
  }
  // Project the rotated box onto the canvas axes for handles and marquee tests.
  function geometry(l, i = fi) {
    const read = (p) => model.value(state, l, i, p, time);
    const x = read("x"),
      y = read("y"),
      scale = read("scale"),
      rotation = read("rotation");
    const a = (rotation * Math.PI) / 180,
      c = Math.cos(a),
      s = Math.sin(a);
    const w = (read("width") * scale) / 200,
      h = (read("height") * scale) / 200;
    const dx = w * Math.abs(c) + h * Math.abs(s),
      dy = w * Math.abs(s) + h * Math.abs(c);
    return { l, x, y, rotation, scale, w, h, c, s, dx, dy };
  }
  function extent(items) {
    const left = Math.min(...items.map((g) => g.x - g.dx)),
      right = Math.max(...items.map((g) => g.x + g.dx));
    const top = Math.min(...items.map((g) => g.y - g.dy)),
      bottom = Math.max(...items.map((g) => g.y + g.dy));
    return {
      x: (left + right) / 2,
      y: (top + bottom) / 2,
      w: (right - left) / 2,
      h: (bottom - top) / 2,
      rotation: 0,
    };
  }
  function place(node, { x, y, w, h, rotation }) {
    Object.assign(node.style, {
      width: (w * 200) / canvas.width + "%",
      height: (h * 200) / canvas.height + "%",
      left: (x * 100) / canvas.width + "%",
      top: (y * 100) / canvas.height + "%",
      transform: "translate(-50%,-50%) rotate(" + rotation + "deg)",
    });
  }
  function groupTransform() {
    return [...(linked ? formats.keys() : [fi])].map((i) => {
      const items = group
        .filter((l) => !model.value(state, l, i, "locked", time))
        .map((l) => geometry(l, i));
      return { i, items, ...extent(items) };
    });
  }
  function transform(snapshots, factor, degrees) {
    const a = (degrees * Math.PI) / 180,
      c = Math.cos(a) * factor,
      s = Math.sin(a) * factor;
    for (const { i, items, x, y } of snapshots)
      for (const g of items) {
        const write = (p, v) => model.set(state, g.l, i, p, v, time, false);
        write("x", x + (g.x - x) * c - (g.y - y) * s);
        write("y", y + (g.x - x) * s + (g.y - y) * c);
        if (factor !== 1 || !degrees) write("scale", g.scale * factor);
        if (degrees || factor === 1) write("rotation", g.rotation + degrees);
      }
  }
  function choose(l, focus = false) {
    if (viewport && !selectable(l)) return deselect();
    if (selected !== l) {
      question.hidden = true;
      askButton.hidden = false;
    }
    group = [];
    selected = l;
    viewport?.select([l.id], focus);
    tab = "Inspector";
    render();
    panel.scrollTop = 0;
    if (focus) fields.querySelector("textarea")?.select();
  }
  function pause() {
    playing = false;
    cancelAnimationFrame(raf);
    play.textContent = "▶";
    play.setAttribute("aria-label", "Play animation");
  }
  function start() {
    if (time >= duration) time = 0;
    const start = performance.now() - time * 1000;
    playing = true;
    play.textContent = "Ⅱ";
    play.setAttribute("aria-label", "Pause animation");
    function tick(now) {
      if (!playing || destroyed) return;
      time = Math.max(0, Math.min(duration, (now - start) / 1000));
      draw();
      if (time >= duration) {
        pause();
        render();
      } else raf = requestAnimationFrame(tick);
    }
    raf = requestAnimationFrame(tick);
  }
  const background = document.createElement("canvas");
  let backgroundKey;
  function paint(out, at = time) {
    const ctx = out.getContext("2d");
    const { width: w, height: h } = formats[fi];
    ctx.save();
    ctx.scale(out.width / w, out.height / h);
    for (const id of state.order[fi]) {
      const l = byId.get(id),
        v = (p) => model.value(state, l, fi, p, at);
      if (!v("visible")) continue;
      const width = v("width"),
        height = v("height");
      if (l.kind === "background") {
        const color = v("color"),
          cx = v("x"),
          cy = v("y"),
          radius = v("radius"),
          light = v("light");
        const key = [w, h, color, cx, cy, radius, light].join("/");
        if (key !== backgroundKey) {
          background.width = w;
          background.height = h;
          const bg = background.getContext("2d"),
            gradient = bg.createRadialGradient(cx, cy, 0, cx, cy, 3 * radius);
          const rgb = parseInt(color.slice(1), 16);
          for (let n = 0; n <= 90; n++) {
            const gain = Math.round(light * Math.exp(-((n / 30) ** 2)));
            gradient.addColorStop(
              n / 90,
              "rgb(" +
                [rgb >> 16, (rgb >> 8) & 255, rgb & 255]
                  .map((c) => Math.min(c + gain, 255))
                  .join(",") +
                ")",
            );
          }
          bg.fillStyle = gradient;
          bg.fillRect(0, 0, w, h);
          backgroundKey = key;
        }
        ctx.drawImage(background, 0, 0);
        continue;
      }
      ctx.save();
      ctx.translate(v("x"), v("y"));
      ctx.rotate((v("rotation") * Math.PI) / 180);
      ctx.scale(v("scale") / 100, v("scale") / 100);
      ctx.globalAlpha = v("opacity") / 100;
      if (v("blur")) ctx.filter = "blur(" + v("blur") + "px)";
      if (v("shadow")) {
        ctx.shadowColor = "#000a";
        ctx.shadowBlur = v("shadow");
        ctx.shadowOffsetY = v("shadow") / 3;
      }
      ctx.fillStyle = v("color");
      const left = -width / 2,
        top = -height / 2;
      if (l.kind === "image")
        ctx.drawImage(images.get(id).image, left, top, width, height);
      if (l.kind === "rect") ctx.fillRect(left, top, width, height);
      if (l.kind === "cross") {
        ctx.fillRect(left, -height * 0.05, width, height * 0.1);
        ctx.fillRect(-width * 0.05, top, width * 0.1, height);
      }
      if (l.kind === "text") {
        const size = v("size"),
          align = v("align");
        ctx.font =
          size +
          "px " +
          (fonts.get(v("font")) ?? "Inter") +
          ",system-ui,sans-serif";
        ctx.fontKerning = "none";
        ctx.textAlign = align;
        const x = align === "center" ? 0 : align === "left" ? left : -left;
        let y = top + size;
        for (const paragraph of v("text").split("\n")) {
          let line = "";
          for (const word of paragraph.split(" ")) {
            const next = line ? line + " " + word : word;
            if (line && ctx.measureText(next).width > width + 0.1) {
              ctx.fillText(line, x, y);
              line = word;
              y += size * 1.22;
            } else line = next;
          }
          ctx.fillText(line, x, y);
          y += size * 1.65;
        }
      }
      ctx.restore();
    }
    ctx.restore();
  }
  function draw() {
    if (!ready) return;
    const { width, height } = formats[fi];
    if (canvas.width !== width || canvas.height !== height) {
      canvas.width = width;
      canvas.height = height;
    }
    frame.style.setProperty("--ratio", width / height);
    if (!viewport) paint(canvas);
    const active =
      playing || tab === "Quick" ? [] : members().map((l) => geometry(l));
    box.hidden = !active.length;
    outlines.replaceChildren();
    if (active.length > 1) {
      for (const item of active)
        place(add(outlines, "div", null, "outline"), item);
      place(box, extent(active));
    } else if (active.length) place(box, active[0]);
    scrub.value = time;
    clock.textContent = time.toFixed(2) + " s";
    undo.disabled = !history.canUndo;
    redo.disabled = !history.canRedo;
  }
  function point(e) {
    const r = canvas.getBoundingClientRect();
    return [
      ((e.clientX - r.left) * canvas.width) / r.width,
      ((e.clientY - r.top) * canvas.height) / r.height,
    ];
  }
  function hit(e) {
    const [x, y] = point(e);
    for (const id of [...state.order[fi]].reverse()) {
      const l = byId.get(id);
      if (l.kind === "background" || !get(l, "visible") || get(l, "locked"))
        continue;
      const dx = x - get(l, "x"),
        dy = y - get(l, "y"),
        a = (get(l, "rotation") * Math.PI) / 180;
      const w = get(l, "width"),
        h = get(l, "height"),
        s = get(l, "scale") / 100;
      const u = 0.5 + (dx * Math.cos(a) + dy * Math.sin(a)) / (w * s);
      const v = 0.5 + (dy * Math.cos(a) - dx * Math.sin(a)) / (h * s);
      if (u < 0 || v < 0 || u >= 1 || v >= 1) continue;
      const mask = images.get(id)?.mask;
      if (
        mask &&
        mask[(Math.floor(v * 128) * 128 + Math.floor(u * 128)) * 4 + 3] < 20
      )
        continue;
      return l;
    }
    return layers[0];
  }
  const guides = add(frame, "div", null, "guides");
  function snapTargets(items) {
    const peers = layers
      .filter((l) => selectable(l) && !items.some((g) => g.l === l))
      .map((l) => geometry(l));
    const { width, height } = formats[fi];
    const bounds = extent(items);
    return ["x", "y"].map((axis) => {
      const size = axis === "x" ? width : height;
      const radius = axis === "x" ? bounds.w : bounds.h;
      const edges = new Set([0, size]),
        centers = new Set([size / 2]);
      for (const g of peers) {
        const r = axis === "x" ? g.dx : g.dy;
        centers.add(g[axis]);
        edges.add(g[axis] - r);
        edges.add(g[axis] + r);
      }
      const candidates = [];
      function target(line, offset) {
        if (line >= 0 && line <= size)
          candidates.push({ line, delta: line - bounds[axis] - offset });
      }
      for (const line of centers) target(line, 0);
      for (const line of edges) {
        target(line, -radius);
        target(line, radius);
      }
      return { axis, size, candidates };
    });
  }
  function align({ axis, size, candidates }, delta, tolerance) {
    let nearest;
    for (const candidate of candidates) {
      const distance = Math.abs(candidate.delta - delta);
      // Favor the canvas center and outer boundaries over nearby artwork.
      if (
        distance <= tolerance * 0.6 &&
        [0, size / 2, size].includes(candidate.line)
      ) {
        nearest = candidate;
        break;
      }
      if (distance <= tolerance && (!nearest || distance < nearest.distance))
        nearest = { ...candidate, distance };
    }
    if (!nearest) return delta;
    const line = add(guides, "div", null, "guide " + axis);
    line.style[axis === "x" ? "left" : "top"] =
      (nearest.line / size) * 100 + "%";
    return nearest.delta;
  }
  function sweep(d, px, py) {
    const x = (px + d.px) / 2,
      y = (py + d.py) / 2,
      w = Math.abs(px - d.px) / 2,
      h = Math.abs(py - d.py) / 2;
    marquee.hidden = false;
    place(marquee, { x, y, w, h, rotation: 0 });
    const hits = layers.filter(selectable).filter((l) => {
      const g = geometry(l),
        dx = x - g.x,
        dy = y - g.y;
      return (
        Math.abs(dx) <= w + g.dx &&
        Math.abs(dy) <= h + g.dy &&
        Math.abs(dx * g.c + dy * g.s) <=
          g.w + w * Math.abs(g.c) + h * Math.abs(g.s) &&
        Math.abs(dy * g.c - dx * g.s) <=
          g.h + w * Math.abs(g.s) + h * Math.abs(g.c)
      );
    });
    const next = [...new Set([...(d.shift ? d.previous : []), ...hits])];
    if (
      next.length !== members().length ||
      next.some((l, i) => members()[i] !== l)
    )
      selectMany(next);
  }
  viewer.onpointerdown = (e) => {
    if (!ready || busy || drag || e.button !== 0 || !e.isPrimary) return;
    const handle = e.target.closest("[data-handle]")?.dataset.handle;
    if (!handle && e.target.closest("button,input,select,textarea")) return;
    const inside = frame.contains(e.target),
      target = inside ? hit(e) : null;
    if (!inside && !surface.contains(e.target)) {
      deselect();
      return;
    }
    pause();
    const [px, py] = point(e);
    const d = (drag = {
      id: e.pointerId,
      handle,
      target,
      px,
      py,
      left: e.clientX,
      top: e.clientY,
      shift: e.shiftKey,
      previous: members(),
      sweep: !handle && (!selectable(target) || e.shiftKey),
    });
    if (!inside && !e.shiftKey) deselect();
    if (!handle) {
      canvas.focus({ preventScroll: true });
      d.timer = setTimeout(() => {
        if (drag !== d || d.moved) return;
        d.sweep = true;
        marquee.hidden = false;
        place(marquee, { x: px, y: py, w: 2, h: 2, rotation: 0 });
      }, 320);
    }
    (inside ? frame : surface).setPointerCapture(d.id);
  };
  viewer.onpointermove = (e) => {
    const d = drag;
    if (!d || d.id !== e.pointerId) return;
    if (!d.moved) {
      if (Math.hypot(e.clientX - d.left, e.clientY - d.top) < 4) return;
      d.moved = true;
      clearTimeout(d.timer);
      if (!d.sweep) {
        if (!d.handle && !group.includes(d.target)) choose(d.target);
        d.items = members().map((l) => geometry(l));
        if (!d.items.length) return;
        d.center = group.length ? extent(d.items) : d.items[0];
        if (!d.handle) d.targets = snapTargets(d.items);
        if (group.length && d.handle) d.snapshots = groupTransform();
      }
    }
    const [px, py] = point(e);
    if (d.sweep) {
      sweep(d, px, py);
      return;
    }
    if (!d.center) return;
    const { x, y, rotation, scale } = d.center;
    guides.replaceChildren();
    const snap = snapping && !e.altKey;
    if (d.handle === "Rotate") {
      const a = Math.atan2(py - y, px - x) - Math.atan2(d.py - y, d.px - x);
      let angle =
        rotation + (Math.atan2(Math.sin(a), Math.cos(a)) * 180) / Math.PI;
      const step = e.shiftKey ? 15 : 45;
      const nearest = Math.round(angle / step) * step;
      if (
        !e.altKey &&
        (e.shiftKey || (snap && Math.abs(nearest - angle) <= 3))
      ) {
        angle = nearest;
        add(guides, "span", angle + "°", "snap-label");
      }
      if (d.snapshots) transform(d.snapshots, 1, angle);
      else model.set(state, selected, fi, "rotation", angle, time, linked);
    } else if (d.handle === "Resize") {
      let ratio =
        Math.hypot(px - x, py - y) /
        Math.max(1, Math.hypot(d.px - x, d.py - y));
      const pct = scale ?? 100;
      if (snap && Math.abs(pct * ratio - 100) <= 2) {
        ratio = 100 / pct;
        add(guides, "span", "100%", "snap-label");
      }
      if (d.snapshots) transform(d.snapshots, ratio, 0);
      else model.set(state, selected, fi, "scale", scale * ratio, time, linked);
    } else {
      let dx = px - d.px,
        dy = py - d.py;
      if (snap) {
        const tolerance =
          (5 * canvas.width) / canvas.getBoundingClientRect().width;
        dx = align(d.targets[0], dx, tolerance);
        dy = align(d.targets[1], dy, tolerance);
      }
      for (const g of d.items) {
        model.set(state, g.l, fi, "x", g.x + dx, time, linked);
        model.set(state, g.l, fi, "y", g.y + dy, time, linked);
      }
    }
    commit("drag");
    draw();
    refreshInputs();
  };
  viewer.onpointerup =
    viewer.onpointercancel =
    viewer.onlostpointercapture =
      (e) => {
        const d = drag;
        if (!d || d.id !== e.pointerId) return;
        clearTimeout(d.timer);
        drag = null;
        marquee.hidden = true;
        guides.replaceChildren();
        history.endGroup();
        if (e.type === "pointerup" && !d.moved && !d.handle && d.target) {
          if (d.shift) toggle(d.target);
          else choose(d.target);
        }
      };
  frame.ondblclick = (e) => {
    if (ready && !busy && !e.shiftKey) choose(hit(e), true);
  };
  frame.oncontextmenu = (e) => {
    if (viewport) return;
    e.preventDefault();
    if (ready && !busy && !drag) {
      if (!group.includes(hit(e))) choose(hit(e));
      openAsk();
    }
  };
  canvas.onkeydown = (e) => {
    if (!ready || busy) return;
    if (!selected) return;
    if (e.key === "Enter") {
      choose(selected, true);
      return;
    }
    if (!e.key.startsWith("Arrow")) return;
    e.preventDefault();
    const p = ["ArrowUp", "ArrowDown"].includes(e.key) ? "y" : "x";
    pause();
    const delta =
      (e.shiftKey ? 10 : 1) *
      (["ArrowLeft", "ArrowUp"].includes(e.key) ? -1 : 1);
    for (const l of group.length ? group : [selected])
      model.set(state, l, fi, p, get(l, p) + delta, time, linked);
    commit();
    draw();
    refreshInputs();
  };
  const labels = {
    width: "Width",
    height: "Height",
    x: "X",
    y: "Y",
    size: "Font size",
    rotation: "Rotation",
    scale: "Scale",
    opacity: "Opacity",
    shadow: "Shadow",
    blur: "Blur",
    text: "Text",
    font: "Font",
    align: "Alignment",
    color: "Color",
    light: "Light",
    radius: "Light radius",
    visible: "Visible",
  };
  const pinned = (l, p) =>
    state.pins.some((pin) => pin.layer === l.id && pin.property === p);
  let refresh = [];
  const refreshInputs = () => refresh.forEach((fn) => fn());
  function field(l, p, quick = false) {
    const row = add(fields, "div", null, "field");
    const label =
      l.kind === "background" && p === "color" ? "Background" : labels[p];
    const name =
      quick && l.kind !== "background" ? l.name + " · " + label : label;
    const line = add(row, "div", null, "line");
    const caption = add(line, "label", name);
    const numeric = limits[p],
      locked = get(l, "locked");
    const input = add(
      p === "text" ? row : line,
      p === "text"
        ? "textarea"
        : p === "font" || p === "align"
          ? "select"
          : "input",
    );
    input.id = l.id + "-" + p;
    caption.htmlFor = input.id;
    if (input.tagName === "SELECT") {
      for (const value of p === "align"
        ? ["left", "center", "right"]
        : ["Inter", ...fonts.keys()])
        add(input, "option", value);
    } else if (p !== "text")
      input.type = numeric ? "number" : p === "visible" ? "checkbox" : "color";
    if (p === "text") input.maxLength = 4000;
    let range;
    if (numeric) {
      input.min = numeric[0];
      input.max = numeric[1];
      input.step = "any";
      if (
        [
          "light",
          "opacity",
          "scale",
          "rotation",
          "blur",
          "shadow",
          "radius",
          "size",
        ].includes(p)
      ) {
        range = add(row, "input");
        range.type = "range";
        range.min = p === "rotation" ? -180 : numeric[0];
        range.max =
          {
            rotation: 180,
            scale: 300,
            size: Math.max(250, get(l, p) * 1.5),
            radius: Math.max(formats[fi].width, get(l, p)),
          }[p] ?? numeric[1];
        range.setAttribute("aria-label", name);
        range.disabled = locked;
      }
      if (tab === "Inspector") {
        const track = model.trackId(fi, l, p);
        const atKey = () =>
          state.keys.some((k) => k.id === track && k.time === time);
        const key = icon(
          line,
          (atKey() ? "Remove" : "Add") + " keyframe for " + label,
          atKey() ? "◆" : "◇",
          () => {
            pause();
            if (atKey())
              state.keys = state.keys.filter(
                (k) =>
                  k.time !== time ||
                  !(
                    linked
                      ? formats.map((_, i) => model.trackId(i, l, p))
                      : [track]
                  ).includes(k.id),
              );
            else model.set(state, l, fi, p, get(l, p), time, linked, true);
            commit();
            render();
          },
        );
        key.disabled = locked;
        refresh.push(() => {
          key.title = (atKey() ? "Remove" : "Add") + " keyframe for " + label;
          key.setAttribute("aria-label", key.title);
          key.textContent = atKey() ? "◆" : "◇";
          key.classList.toggle(
            "tracked",
            state.keys.some((k) => k.id === track),
          );
        });
      }
    }
    input.disabled = locked;
    const isPin = pinned(l, p);
    const pin = icon(
      line,
      (isPin ? "Unpin " : "Pin ") + name,
      isPin ? "★" : "☆",
      () => {
        if (isPin)
          state.pins = state.pins.filter(
            (k) => k.layer !== l.id || k.property !== p,
          );
        else state.pins.push({ layer: l.id, property: p });
        commit();
        render();
      },
    );
    pin.setAttribute("aria-pressed", String(isPin));
    function sync() {
      const v = get(l, p);
      if (p === "visible") input.checked = v;
      else if (shadow.activeElement !== input)
        input.value = numeric ? Math.round(v * 100) / 100 : v;
      if (range) range.value = v;
    }
    for (const control of [input, range].filter(Boolean)) {
      control.oninput = () => {
        if (numeric && !Number.isFinite(control.valueAsNumber)) return;
        edit(
          l,
          p,
          numeric
            ? control.valueAsNumber
            : p === "visible"
              ? input.checked
              : input.value,
          control.id || input.id,
        );
        refreshInputs();
      };
      control.onchange = () => {
        history.endGroup();
        if (numeric) input.value = +get(l, p).toFixed(2);
      };
    }
    refresh.push(sync);
    sync();
  }
  function render() {
    if (!ready) return;
    if (viewport) {
      transport.hidden = true;
      return draw();
    }
    for (const [i, b] of [...ratios.children].entries())
      b.setAttribute("aria-pressed", String(fi === i));
    if (group.length) {
      const remaining = group.filter(selectable);
      group = remaining.length > 1 ? remaining : [];
      selected = remaining.at(-1) ?? null;
      if (!selected && tab === "Inspector") tab = "Quick";
    }
    for (const b of tabs.children)
      b.setAttribute("aria-pressed", String(tab === b.textContent));
    fields.replaceChildren();
    refresh = [];
    updateScope();
    const isMovie = animated();
    transport.hidden = !isMovie;
    still.hidden = !isMovie;
    save.textContent =
      scene.subject === "endcard"
        ? "Save endcard"
        : isMovie
          ? "Save animation"
          : "Save frame";
    save.title = isMovie ? "Export animation as WebM" : "Download PNG";
    selection.textContent =
      tab === "Quick"
        ? "Adjustments"
        : tab === "Layers"
          ? state.order[fi].length + " layers"
          : group.length
            ? group.length + " selected"
            : selected.name;
    if (tab === "Quick") {
      for (const k of state.pins) field(byId.get(k.layer), k.property, true);
      if (!state.pins.length)
        add(fields, "p", "Select a layer and star a property to keep it here.");
    } else if (tab === "Layers") {
      for (const id of [...state.order[fi]].reverse()) {
        const l = byId.get(id),
          i = state.order[fi].indexOf(id);
        const row = add(fields, "div", null, "layer");
        row.classList.toggle("active", group.includes(l) || l === selected);
        const pick = button(row, l.name, (e) =>
          e.shiftKey ? toggle(l, true) : choose(l),
        );
        pick.title = l.kind;
        if (!i) continue;
        for (const direction of [1, -1]) {
          const b = icon(
            row,
            (direction === 1 ? "Raise " : "Lower ") + l.name,
            direction === 1 ? "↑" : "↓",
            () => {
              for (const j of linked ? formats.keys() : [fi]) {
                const ids = state.order[j],
                  index = ids.indexOf(id),
                  dest = index + direction;
                if (
                  dest <= 0 ||
                  dest >= ids.length ||
                  model.value(state, l, j, "locked", time)
                )
                  continue;
                ids.splice(index, 1);
                ids.splice(dest, 0, id);
              }
              commit();
              render();
            },
          );
          b.disabled =
            get(l, "locked") ||
            i + direction <= 0 ||
            i + direction >= layers.length;
        }
        const locked = get(l, "locked"),
          visible = get(l, "visible");
        icon(
          row,
          (locked ? "Unlock " : "Lock ") + l.name,
          locked ? "●" : "○",
          () => {
            edit(l, "locked", !locked);
            render();
          },
        );
        icon(
          row,
          (visible ? "Hide " : "Show ") + l.name,
          visible ? "◉" : "–",
          () => {
            edit(l, "visible", !visible);
            render();
          },
        ).disabled = locked;
      }
    } else if (group.length) {
      add(fields, "p", "Drag to move together. Shift-click to toggle layers.");
      for (const l of group) {
        const row = add(fields, "div", null, "layer");
        button(row, l.name, () => choose(l));
        icon(row, "Deselect " + l.name, "×", () => toggle(l));
      }
    } else {
      if (get(selected, "locked"))
        button(fields, "Unlock layer", () => {
          edit(selected, "locked", false);
          render();
        });
      for (const p of props(selected)) field(selected, p);
      const keys = state.keys
        .filter((k) => k.id.startsWith(fi + "/" + selected.id + "/"))
        .sort((a, b) => a.time - b.time);
      if (keys.length) {
        const list = add(fields, "div", null, "keylist");
        for (const k of keys)
          button(
            list,
            labels[k.id.split("/")[2]] + " · " + k.time + "s",
            () => {
              pause();
              time = k.time;
              render();
            },
          );
      }
    }
    askButton.textContent =
      "Ask Themes about " +
      (group.length
        ? group.length + " layers"
        : (selected?.name ?? "this scene")) +
      "…";
    draw();
  }
  async function movie(out) {
    if (
      !window.MediaRecorder ||
      !out.captureStream ||
      !MediaRecorder.isTypeSupported("video/webm")
    )
      throw Error("This browser cannot record WebM. Save a frame instead.");
    paint(out, 0);
    const stream = out.captureStream(30);
    try {
      const recorder = new MediaRecorder(stream, {
        mimeType: "video/webm",
        videoBitsPerSecond: 12000000,
      });
      const chunks = [];
      return await new Promise((resolve, reject) => {
        let animation;
        recorder.ondataavailable = (e) => chunks.push(e.data);
        recorder.onerror = () => {
          cancelAnimationFrame(animation);
          reject(Error("Animation export failed"));
        };
        recorder.onstop = () =>
          resolve(new Blob(chunks, { type: "video/webm" }));
        recorder.start();
        const begin = performance.now();
        function tick(now) {
          if (destroyed || document.hidden) {
            recorder.stop();
            reject(Error("Keep the tab open while exporting."));
            return;
          }
          const t = Math.min(duration, (now - begin) / 1000);
          paint(out, t);
          if (t === duration) setTimeout(() => recorder.stop(), 45);
          else animation = requestAnimationFrame(tick);
        }
        animation = requestAnimationFrame(tick);
      });
    } finally {
      stream.getTracks().forEach((t) => t.stop());
    }
  }
  async function output(kind) {
    if (busy || !ready) return;
    pause();
    busy = true;
    layout.inert = true;
    try {
      const name = spec.title + "-" + formats[fi].label.replace(":", "x");
      const render = async () => {
        const out = document.createElement("canvas");
        out.width = canvas.width;
        out.height = canvas.height;
        if (kind === "movie") {
          report("Recording animation…");
          return movie(out);
        }
        paint(out);
        return new Promise((resolve, reject) =>
          out.toBlob((blob) =>
            blob ? resolve(blob) : reject(Error("PNG export failed")),
          ),
        );
      };
      report(await exportFrame(render, name, kind === "copy", download?.()));
    } catch (e) {
      report(e.message);
    } finally {
      busy = false;
      layout.inert = false;
    }
  }
  function keyboard(e) {
    if (e.key === "Escape" && ready && !busy && (!drag || drag.sweep)) {
      if (drag) {
        const d = drag;
        clearTimeout(d.timer);
        drag = null;
        marquee.hidden = true;
        selectMany(d.previous);
        return;
      }
      deselect();
      return;
    }
    if (
      busy ||
      !ready ||
      !(e.metaKey || e.ctrlKey) ||
      e.key.toLowerCase() !== "z" ||
      shadow.activeElement?.matches("textarea,input:not([type=range])")
    )
      return;
    e.preventDefault();
    if (viewport) viewport.move(e.shiftKey ? "redo" : "undo");
    else move(e.shiftKey ? "redo" : "undo");
  }
  root.addEventListener("keydown", keyboard);
  function restore(data) {
    if (!data?.scene) return;
    const { order, edits, pins, keys } = data.scene;
    if (
      !Array.isArray(order) ||
      order.length !== formats.length ||
      !order.every(
        (ids) =>
          ids[0] === layers[0].id &&
          ids.length === layers.length &&
          new Set(ids).size === layers.length &&
          ids.every((id) => byId.has(id)),
      ) ||
      !Array.isArray(edits) ||
      edits.length !== formats.length ||
      !Array.isArray(pins) ||
      !pins.every(
        (pin) =>
          byId.has(pin.layer) &&
          props(byId.get(pin.layer)).includes(pin.property),
      ) ||
      !Array.isArray(keys) ||
      keys.length > 2048
    )
      return;
    for (const k of keys) {
      const [i, id, p] = k.id.split("/");
      if (
        !formats[i] ||
        !byId.has(id) ||
        !Object.hasOwn(limits, p) ||
        !Number.isFinite(k.time) ||
        k.time < 0 ||
        k.time > duration ||
        !Number.isFinite(k.value) ||
        k.value < limits[p][0] ||
        k.value > limits[p][1]
      )
        return;
    }
    for (const patch of edits)
      for (const [id, changes] of Object.entries(patch)) {
        const l = byId.get(id);
        if (!l) return;
        for (const [p, v] of Object.entries(changes)) {
          if (![...props(l), "locked"].includes(p)) return;
          if (
            limits[p]
              ? !Number.isFinite(v) || v < limits[p][0] || v > limits[p][1]
              : typeof v !== typeof model.value(model.initial, l, 0, p, 0) ||
                String(v).length > 4000
          )
            return;
        }
      }
    state = structuredClone(data.scene);
    fi = Math.max(
      0,
      formats.findIndex((f) => f.label === data.format),
    );
    selected = byId.get(data.selection) ?? null;
    if (Array.isArray(data.selectionIds)) {
      const items = [
        ...new Set(
          data.selectionIds.map((id) => byId.get(id)).filter(selectable),
        ),
      ];
      if (items.length > 1) group = items;
    }
    time = Math.min(duration, Math.max(0, Number(data.time) || 0));
    history.record(state);
  }
  if (saved)
    try {
      restore(saved);
    } catch {
      report("Previous edits could not be restored.");
    }
  layout.inert = true;
  status.textContent = "Loading scene…";
  const faces = [];
  const assets = [
    ...(scene.fonts ?? []).map(async (f, i) => {
      const name = "Scene" + i + "_" + Math.random().toString(36).slice(2);
      const bytes = Uint8Array.from(atob(f.src.split(",")[1]), (c) =>
        c.charCodeAt(0),
      );
      const font = await new FontFace(name, bytes).load();
      if (destroyed) return;
      document.fonts.add(font);
      faces.push(font);
      fonts.set(f.name, name);
    }),
    ...layers
      .filter((l) => l.kind === "image")
      .map(async (l) => {
        if (!/^data:image\/(png|jpeg|webp);base64,/.test(l.src)) {
          const url = new URL(l.src);
          if (
            url.protocol !== "https:" ||
            url.username ||
            url.password ||
            !allowed.includes(url.origin)
          )
            throw Error("Image origin unavailable");
        }
        const image = new Image();
        image.crossOrigin = "anonymous";
        image.referrerPolicy = "no-referrer";
        image.src = l.src;
        await image.decode();
        const mask = document.createElement("canvas");
        mask.width = mask.height = 128;
        const ctx = mask.getContext("2d");
        ctx.drawImage(image, 0, 0, 128, 128);
        images.set(l.id, {
          image,
          mask: ctx.getImageData(0, 0, 128, 128).data,
        });
      }),
  ];
  Promise.all(assets)
    .then(() => {
      if (destroyed) return;
      status.textContent = "";
      layout.inert = false;
      ready = true;
      render();
    })
    .catch(() => {
      status.textContent =
        "Could not load scene artwork or fonts. Check the source assets.";
    });
  return {
    sync(items, ids) {
      if (!viewport) return;
      const next = [layers[0], ...items];
      // Keep references used by an active group drag stable.
      layers.splice(0, layers.length, ...next.map(l => Object.assign(byId.get(l.id) ?? {}, l)));
      byId.clear();
      for (const l of layers) byId.set(l.id, l);
      state.order[0] = layers.map(l => l.id);
      state.edits[0] = {};
      const list = ids.map(id => byId.get(id)).filter(selectable);
      selected = list.at(-1) ?? null;
      group = list.length > 1 ? list : [];
      tab = selected ? "Inspector" : "Quick";
      draw();
    },
    destroy() {
      destroyed = true;
      resizeView.disconnect();
      resizePanel.disconnect();
      window.removeEventListener("keydown", setSpace);
      window.removeEventListener("keyup", setSpace);
      window.removeEventListener("blur", setSpace);
      pause();
      clearTimeout(drag?.timer);
      clearTimeout(toast);
      root.removeEventListener("keydown", keyboard);
      faces.forEach((face) => document.fonts.delete(face));
      root.remove();
    },
  };
}
