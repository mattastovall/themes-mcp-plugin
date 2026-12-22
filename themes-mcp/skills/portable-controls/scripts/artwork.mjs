// Shared by the MCP widget and the offline builder. Only raster artwork is input.
export function mountArtwork(stage, preview, title, hostDownload) {
  stage.hidden = false;
  const style = document.createElement("style");
  style.textContent = `
    main:has(.artwork){height:var(--panel-height,580px)}
    article.artwork:not([hidden]){display:flex;flex-direction:column;align-items:center;min-height:0;min-width:0;gap:12px;padding:12px;box-sizing:border-box;background:var(--color-01)}
    .artwork .surface{width:100%;flex:1;min-height:0;container-type:size;display:grid;place-items:center}
    .artwork .frame{position:relative;overflow:hidden;width:min(100cqw,calc(100cqh * var(--ratio)));aspect-ratio:var(--ratio)}
    .artwork canvas,.artwork img{position:absolute;inset:0;width:100%;height:100%}
    .artwork .toolbar{display:flex;align-items:center;justify-content:space-between;width:100%;max-width:680px;gap:6px;flex-wrap:wrap;position:relative}
    .artwork nav,.artwork .exports{display:flex;align-items:center;gap:4px}
    .artwork nav{background:var(--color-main);border-radius:var(--control-radius);gap:0}
    .artwork .exports{margin-left:auto}
    .artwork button{display:flex;align-items:center;justify-content:center;gap:6px;font:500 13px Inter,system-ui,sans-serif;font-variant-numeric:tabular-nums;color:var(--color-09);border:0;background:transparent;min-height:44px;min-width:44px;border-radius:var(--control-radius);padding:0 10px;cursor:pointer}
    .artwork button:hover{background:var(--color-03)}
    .artwork button:focus-visible{outline:2px solid var(--color-11);outline-offset:2px}
    .artwork button[aria-pressed=true]{background:var(--color-04);color:var(--color-11);font-weight:600}
    .artwork .exports button:last-of-type{background:var(--color-11);color:var(--color-main);font-weight:600;padding-inline:14px}
    .artwork .exports button:last-of-type:hover{background:var(--color-09)}
    .artwork .exports button:disabled{opacity:.55;cursor:default}
    .artwork output{font:12px Inter,system-ui,sans-serif;text-align:center}
    .artwork .toolbar output{position:absolute;bottom:calc(100% + 8px);right:0;padding:7px 10px;color:var(--color-11);background:var(--color-main);border:1px solid var(--color-04);border-radius:8px}
    .artwork output:empty{display:none}
    @media(max-width:460px){.artwork nav button{padding-inline:6px}.artwork .exports button:last-of-type{padding-inline:10px}}
    @media(max-width:360px){.artwork .exports button:last-of-type svg{display:none}}
    @media(max-width:640px){article.artwork:not([hidden]){gap:4px;padding:6px}}
    @media(max-width:640px){main:has(.artwork){grid-template-rows:54% minmax(0,1fr)!important}}
  `;
  stage.classList.add("artwork");
  const surface = document.createElement("div");
  surface.className = "surface";
  const nav = document.createElement("nav");
  nav.setAttribute("aria-label", "Preview format");
  stage.replaceChildren(style, surface, nav);
  const frame = document.createElement("div");
  frame.className = "frame";
  const canvas = document.createElement("canvas");
  const ctx = canvas.getContext("2d");
  const image = new Image();
  image.referrerPolicy = "no-referrer";
  frame.append(canvas, image);
  surface.append(frame);
  let values, pixels, weights, lastBackground, selected, exporting = false;
  const { bindings, formats } = preview;
  function paint(target, pixels, weights, color, light) {
    const rgb = parseInt(color.slice(1), 16);
    const data = pixels.data;
    for (let i = 0, j = 0; i < weights.length; i++, j += 4) {
      const delta = Math.round(weights[i] * light);
      data[j] = (rgb >> 16) + delta;
      data[j + 1] = ((rgb >> 8) & 255) + delta;
      data[j + 2] = (rgb & 255) + delta;
      data[j + 3] = 255;
    }
    target.putImageData(pixels, 0, 0);
  }
  function draw(next) {
    values = next;
    feedback.textContent = "";
    const color = values[bindings.background] ?? "#000000";
    const light = values[bindings.light] ?? 0;
    const key = color + "/" + light;
    if (lastBackground !== key) {
      paint(ctx, pixels, weights, color, light);
      lastBackground = key;
    }
    const [x, y] = values[bindings.position] ?? [.5, .5];
    image.style.transform = "translate(" + (x - .5) * 100 + "%," + (y - .5) * 100 + "%) scale(" + (values[bindings.scale] ?? 100) / 100 + ")";
    image.style.opacity = (values[bindings.opacity] ?? 100) / 100;
  }
  function lighting(canvas, scale, glow) {
    const weights = new Float32Array(canvas.width * canvas.height);
    if (glow) {
      const [cx, cy, radius] = glow;
      for (let y = 0; y < canvas.height; y++) {
        for (let x = 0; x < canvas.width; x++) {
          const d2 = (x / scale - cx) ** 2 + (y / scale - cy) ** 2;
          weights[y * canvas.width + x] = Math.exp(-d2 / (radius * radius));
        }
      }
    }
    return weights;
  }
  const actions = document.createElement("div");
  actions.className = "exports";
  const copy = document.createElement("button");
  copy.title = "Copy frame";
  copy.setAttribute("aria-label", copy.title);
  const icon = path => {
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("width", "17");
    svg.setAttribute("height", "17");
    svg.setAttribute("viewBox", "0 0 24 24");
    svg.setAttribute("aria-hidden", "true");
    const line = document.createElementNS(svg.namespaceURI, "path");
    line.setAttribute("d", path);
    line.setAttribute("stroke", "currentColor");
    line.setAttribute("stroke-width", "1.8");
    line.setAttribute("stroke-linejoin", "round");
    line.setAttribute("stroke-linecap", "round");
    line.setAttribute("fill", "none");
    svg.append(line);
    return svg;
  };
  copy.append(icon("M9 9h12v12H9z M5 15H3V3h12v2"));
  const save = document.createElement("button");
  const endcard = preview.subject ? preview.subject === "endcard" : /\bend[ -]?cards?\b/i.test(title);
  save.textContent = endcard ? "Save endcard" : "Save frame";
  save.prepend(icon("M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"));
  const toolbar = document.createElement("div");
  toolbar.className = "toolbar";
  const feedback = document.createElement("output");
  let dismiss;
  actions.append(copy, save);
  toolbar.append(nav, actions, feedback);
  stage.append(toolbar);
  async function render() {
    const { width, height, glow } = selected;
    if (width * height > 16777216) throw Error("Frame exceeds the 16 MP export limit.");
    const out = document.createElement("canvas");
    out.width = width;
    out.height = height;
    const target = out.getContext("2d");
    paint(target, target.createImageData(width, height), lighting(out, 1, glow),
      values[bindings.background] ?? "#000000", values[bindings.light] ?? 0);
    const [x, y] = values[bindings.position] ?? [.5, .5];
    const scale = (values[bindings.scale] ?? 100) / 100;
    target.globalAlpha = (values[bindings.opacity] ?? 100) / 100;
    target.drawImage(image, (x - scale / 2) * width, (y - scale / 2) * height, width * scale, height * scale);
    return new Promise((resolve, reject) => out.toBlob(blob => blob ? resolve(blob) : reject(Error("PNG export failed")), "image/png"));
  }
  async function output(toClipboard) {
    if (exporting) return;
    exporting = copy.disabled = save.disabled = true;
    const format = selected;
    const snapshot = values;
    clearTimeout(dismiss);
    feedback.textContent = "Preparing PNG…";
    try {
      const name = title + "-" + format.label.replace(":", "x");
      const message = await exportFrame(render, name, toClipboard, hostDownload?.());
      if (selected === format && values === snapshot) {
        feedback.textContent = message;
        dismiss = setTimeout(() => { feedback.textContent = ""; }, 2200);
      }
    } catch (error) {
      feedback.textContent = error.name === "SecurityError" ? "This image origin blocks PNG export." : error.message;
    } finally {
      exporting = false;
      copy.disabled = save.disabled = !image.complete || !image.naturalWidth;
    }
  }
  copy.onclick = () => output(true);
  save.onclick = () => output(false);
  function select(format) {
    const { width, height, glow } = format;
    frame.style.setProperty("--ratio", width / height);
    const scale = Math.min(1, 960 / Math.max(width, height));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    pixels = ctx.createImageData(canvas.width, canvas.height);
    weights = lighting(canvas, scale, glow);
    selected = format;
    copy.disabled = save.disabled = true;
    feedback.textContent = "";
    lastBackground = null;
    image.alt = format.label;
    let blocked = false;
    image.onload = () => {
      copy.disabled = save.disabled = exporting || blocked;
      if (blocked) feedback.textContent = "Preview only. Image origin blocks PNG export.";
      save.title = "PNG · " + width + " × " + height + (image.naturalWidth < width || image.naturalHeight < height ? " · preview resolution source" : "");
      frame.hidden = false;
      surface.querySelector("output")?.remove();
    };
    image.onerror = () => {
      if (image.crossOrigin === "anonymous" && !blocked) {
        blocked = true;
        image.removeAttribute("crossorigin");
        image.src = format.src;
        return;
      }
      frame.hidden = true;
      const error = surface.querySelector("output") ?? document.createElement("output");
      error.textContent = "Artwork unavailable. Check the preview image.";
      surface.append(error);
    };
    if (format.src.startsWith("https:")) image.crossOrigin = "anonymous";
    else image.removeAttribute("crossorigin");
    image.src = format.src;
    formats.forEach((item, i) => nav.children[i]?.setAttribute("aria-pressed", String(item === format)));
    if (values) draw(values);
  }
  if (formats.length > 1) {
    for (const format of formats) {
      const button = document.createElement("button");
      button.textContent = format.label;
      button.onclick = () => select(format);
      nav.append(button);
    }
  } else nav.remove();
  select(formats[0]);
  return draw;
}
