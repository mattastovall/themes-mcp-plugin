// Serialized into both the offline player and themes_present. Times in this
// control are clip seconds. Convert to the source clock only at the boundary.
export function reviewRange(video, seek, controls, offset = 0) {
  const rail = document.createElement("div");
  rail.className = "review-rail";
  seek.replaceWith(rail);
  const band = document.createElement("span");
  band.className = "review-band";
  band.hidden = true;
  rail.append(seek, band);
  const tools = document.createElement("div");
  tools.className = "review-tools";
  tools.innerHTML = '<button type="button" aria-pressed="false">Range</button><span></span>' +
    '<button type="button" hidden aria-pressed="false">Loop</button><button type="button" hidden>Clear</button>';
  controls.append(tools);
  const [mode, loop, clear] = tools.querySelectorAll("button");
  const hint = tools.querySelector("span");
  const stamp = seconds => {
    const t = Math.round((offset + seconds) * 1000);
    return Math.floor(t / 60000) + ":" + String(Math.floor(t / 1000) % 60).padStart(2, "0") +
      "." + String(t % 1000).padStart(3, "0");
  };
  let span = null, armed = false, drag, looping = false, raf, anchor;
  const valid = () => Number.isFinite(video.duration) && video.duration > 0 && !video.error;
  const clamp = t => Math.max(0, Math.min(video.duration, t));
  const percent = t => (100 * t / video.duration) + "%";
  function draw() {
    mode.disabled = !valid();
    mode.setAttribute("aria-pressed", String(armed));
    loop.setAttribute("aria-pressed", String(looping));
    loop.textContent = looping ? "Stop loop" : "Loop";
    loop.hidden = band.hidden = !span;
    clear.hidden = !span && !armed;
    hint.textContent = span ? stamp(span[0]) + " – " + stamp(span[1]) :
      armed ? "Drag on the timeline or use Shift + arrows" : "Select a section to review";
    if (span) {
      band.style.left = percent(span[0]);
      band.style.width = percent(span[1] - span[0]);
    }
    rail.classList.toggle("selecting", armed);
  }
  function change(next, select = false) {
    looping = false;
    if (raf !== undefined) cancelAnimationFrame(raf);
    armed = select;
    span = next && Math.round(next[1]*1000) > Math.round(next[0]*1000) ? next : null;
    if (!span) anchor = undefined;
    draw();
    tools.dispatchEvent(new Event("selectionchange"));
  }
  function jump(t) {
    video.pause();
    seek.value = clamp(t);
    seek.dispatchEvent(new Event("input"));
  }
  mode.onclick = () => {
    if (!armed) video.pause();
    change(null, !armed);
    if (armed) seek.focus({preventScroll: true});
  };
  clear.onclick = () => change(null);
  const at = e => {
    const box = rail.getBoundingClientRect();
    return clamp((e.clientX - box.left) * video.duration / box.width);
  };
  seek.addEventListener("pointerdown", e => {
    if (!valid() || e.button !== 0 || drag || (!armed && !e.shiftKey)) return;
    e.preventDefault();
    seek.setPointerCapture(e.pointerId);
    drag = {id: e.pointerId, start: at(e)};
    change(null, true);
    jump(drag.start);
  });
  function move(e, done) {
    if (drag?.id !== e.pointerId) return;
    const end = at(e);
    const from = Math.min(drag.start, end), to = Math.max(drag.start, end);
    change([from, to], !done || from === to);
    if (done) jump(from);
    if (done) drag = undefined;
  }
  seek.addEventListener("pointermove", e => move(e, false));
  seek.addEventListener("pointerup", e => move(e, true));
  seek.addEventListener("lostpointercapture", () => { if (drag) { drag = undefined; change(null); } });
  seek.addEventListener("keydown", e => {
    if (e.key === "Escape") { change(null); return; }
    if (!valid() || !(armed || span) || !e.shiftKey || !["ArrowLeft", "ArrowRight"].includes(e.key)) return;
    e.preventDefault();
    e.stopImmediatePropagation();
    const base = anchor ?? span?.[0] ?? video.currentTime;
    const tip = span ? (base === span[0] ? span[1] : span[0]) : base;
    const end = clamp(tip + (e.key === "ArrowLeft" ? -0.1 : 0.1));
    change([Math.min(base, end), Math.max(base, end)], true);
    anchor = base;
    jump(Math.min(base, end));
  }, true);
  function checkLoop() {
    if (!looping || video.paused || !span) return;
    if (video.currentTime >= span[1] || video.currentTime < span[0] - .001) video.currentTime = span[0];
    raf = requestAnimationFrame(checkLoop);
  }
  loop.onclick = async () => {
    if (!span) return;
    if (looping) { video.pause(); return; }
    video.currentTime = span[0];
    looping = true;
    draw();
    try { await video.play(); checkLoop(); }
    catch { change(span); hint.textContent = "Couldn’t play the selection."; }
  };
  video.addEventListener("pause", () => {
    if (!looping) return;
    if (video.ended && span && span[1] >= video.duration - .05) {
      looping = false;
      loop.click();
    } else change(span);
  });
  for (const event of ["durationchange", "error", "emptied"]) video.addEventListener(event, () => change(null));
  video.addEventListener("seeked", () => {
    if (!looping && !drag && span && (video.currentTime < span[0] - .001 || video.currentTime > span[1] + .001)) change(null);
  });
  draw();
  return { get span() { return span; }, get armed() { return armed; }, change, stamp, rail, tools };
}

export const reviewRangeLayoutCss = `
.review-rail { position:relative; display:flex; align-items:center; min-width:0; flex:1; }
.review-rail input[type=range] { width:100%; margin:0; touch-action:none; }
.review-rail.selecting input[type=range] { cursor:crosshair; }
.review-band { position:absolute; pointer-events:none; height:16px; top:calc(50% - 8px); border-inline:2px solid var(--color-orange); background:color-mix(in srgb,var(--color-orange) 38%,transparent); }
.review-tools { display:flex; flex-wrap:wrap; align-items:center; gap:4px; min-width:0; padding-block:4px; }
.review-tools span { flex:1 1 130px; text-align:center; font-size:12px; font-variant-numeric:tabular-nums; color:var(--review-hint,var(--muted,var(--soft))); }
`;
export const reviewRangeCss = reviewRangeLayoutCss + `
.review-tools button { min-height:36px; padding:4px 10px; font-size:13px; border:0; border-radius:8px; color:inherit; background:transparent; }
.review-tools button[aria-pressed=true] { outline:1px solid var(--color-orange); outline-offset:-1px; font-weight:600; }
@media (max-width:640px), (pointer:coarse) { .review-tools button { min-height:44px; min-width:44px; } }
`;
