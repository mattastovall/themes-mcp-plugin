// Shared by the MCP widget and the offline builder. Only raster artwork is input.
export function mountArtwork(stage, preview) {
  stage.hidden = false;
  const style = document.createElement("style");
  style.textContent = `
    main:has(.artwork){height:var(--panel-height,580px)}
    article.artwork:not([hidden]){display:flex;flex-direction:column;align-items:center;min-height:0;min-width:0;gap:12px;padding:12px;box-sizing:border-box;background:var(--color-01)}
    .artwork .surface{width:100%;flex:1;min-height:0;container-type:size;display:grid;place-items:center}
    .artwork .frame{position:relative;overflow:hidden;width:min(100cqw,calc(100cqh * var(--ratio)));aspect-ratio:var(--ratio)}
    .artwork canvas,.artwork img{position:absolute;inset:0;width:100%;height:100%}
    .artwork nav{display:flex;flex-wrap:wrap;justify-content:center;gap:4px}
    .artwork button{font:500 14px Inter,system-ui,sans-serif;color:var(--color-09);border:0;background:transparent;min-height:40px;border-radius:var(--control-radius);padding:0 12px;cursor:pointer}
    .artwork button:hover{background:var(--color-03)}
    .artwork button[aria-pressed=true]{background:var(--color-04);color:var(--color-11)}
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
  let values, pixels, weights, lastBackground;
  const { bindings, formats } = preview;
  function draw(next) {
    values = next;
    const color = values[bindings.background] ?? "#000000";
    const light = values[bindings.light] ?? 0;
    const key = color + "/" + light;
    if (lastBackground !== key) {
      const rgb = parseInt(color.slice(1), 16);
      const data = pixels.data;
      for (let i = 0, j = 0; i < weights.length; i++, j += 4) {
        const delta = Math.round(weights[i] * light);
        data[j] = (rgb >> 16) + delta;
        data[j + 1] = ((rgb >> 8) & 255) + delta;
        data[j + 2] = (rgb & 255) + delta;
        data[j + 3] = 255;
      }
      ctx.putImageData(pixels, 0, 0);
      lastBackground = key;
    }
    const [x, y] = values[bindings.position] ?? [.5, .5];
    image.style.transform = "translate(" + (x - .5) * 100 + "%," + (y - .5) * 100 + "%) scale(" + (values[bindings.scale] ?? 100) / 100 + ")";
    image.style.opacity = (values[bindings.opacity] ?? 100) / 100;
  }
  function select(format) {
    const { width, height, glow } = format;
    frame.style.setProperty("--ratio", width / height);
    const scale = Math.min(1, 960 / Math.max(width, height));
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    pixels = ctx.createImageData(canvas.width, canvas.height);
    weights = new Float32Array(canvas.width * canvas.height);
    if (glow) {
      const [cx, cy, radius] = glow;
      for (let y = 0; y < canvas.height; y++) {
        for (let x = 0; x < canvas.width; x++) {
          const d2 = (x / scale - cx) ** 2 + (y / scale - cy) ** 2;
          weights[y * canvas.width + x] = Math.exp(-d2 / (radius * radius));
        }
      }
    }
    lastBackground = null;
    image.alt = format.label;
    image.onload = () => { frame.hidden = false; surface.querySelector("output")?.remove(); };
    image.onerror = () => {
      frame.hidden = true;
      const error = surface.querySelector("output") ?? document.createElement("output");
      error.textContent = "Artwork unavailable. Check the preview image.";
      surface.append(error);
    };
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
