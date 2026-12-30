// Shared by the portable review and the hosted inspection panel. All track
// boundaries are absolute, half-open source milliseconds.
/** @typedef {{text:string, startMs:number, endMs:number, uncertain?:boolean}} TimedWord */
/** @param {TimedWord[]} words */
export function speechRows(words, { minWords = 1, detail = false, limit = Infinity } = {}) {
  /** @type {(TimedWord & {words?: TimedWord[]})[]} */
  const rows = [];
  let count = 0;
  for (const word of words) {
    let row = rows.at(-1);
    if (!row || word.startMs - row.endMs > 650 || word.endMs - row.startMs > 4200 ||
        row.text.length >= 112 || (count >= minWords && /[.!?。！？]$/u.test(row.text))) {
      if (rows.length === limit) break;
      row = { ...word };
      if (detail) row.words = [word];
      rows.push(row);
      count = 1;
    } else {
      row.words?.push(word);
      row.endMs = Math.max(row.endMs, word.endMs);
      row.text += " " + word.text;
      if (word.uncertain) row.uncertain = true;
      count++;
    }
  }
  return rows;
}

// The host owns seeking, range selection and the media clock. Keep this
// function self contained so it can run in a standalone HTML fragment.
export function speechView(box, rows, { stamp, seek, select }) {
  const nodes = [], units = [];
  let anchor, active = -1, dragged = false;
  function choose(first, last) {
    if (!select) return;
    const a = Math.min(first, last), b = Math.max(first, last);
    select(units[a].startMs, units[b].endMs);
  }
  for (const row of rows) {
    const line = document.createElement("div");
    line.className = "speech-line";
    box.append(line);
    if (!Number.isFinite(row.startMs)) {
      line.textContent = row.text;
      continue;
    }
    if (stamp) {
      const time = document.createElement("button");
      time.type = "button";
      time.textContent = stamp(row.startMs);
      time.onclick = () => seek(row.startMs);
      line.append(time);
    }
    const text = document.createElement("div");
    line.append(text);
    for (const token of row.words?.length ? row.words : [row]) {
      const i = units.length;
      const word = document.createElement("span");
      word.className = "speech-word";
      word.textContent = token.text;
      word.tabIndex = 0;
      word.setAttribute("role", "button");
      word.onclick = event => {
        if (dragged || !window.getSelection()?.isCollapsed) return;
        if (select && event.shiftKey && anchor != null) choose(anchor, i);
        else { anchor = i; seek(token.startMs, token.endMs); }
      };
      word.onkeydown = event => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          if (select && event.shiftKey) choose(anchor ?? i, i);
          else { anchor = i; seek(token.startMs, token.endMs); }
        } else if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
          event.preventDefault();
          const next = i + (event.key === "ArrowRight" ? 1 : -1);
          if (!nodes[next]) return;
          nodes[next].focus();
          if (select && event.shiftKey) { anchor ??= i; choose(anchor, next); }
          else anchor = next;
        }
      };
      if (text.childNodes.length) text.append(" ");
      text.append(word);
      units.push(token);
      nodes.push(word);
    }
    if (row.uncertain) {
      const flag = document.createElement("em");
      flag.textContent = " · Check by ear";
      text.append(flag);
    }
  }
  if (select) {
    // Native selection works across line breaks, backwards and with touch handles.
    const read = () => {
      const s = window.getSelection();
      if (!s?.rangeCount || s.isCollapsed || !box.contains(s.anchorNode) || !box.contains(s.focusNode)) return;
      const range = s.getRangeAt(0);
      const hits = node => range.intersectsNode(node.firstChild);
      const first = nodes.findIndex(hits);
      if (first < 0) return;
      const last = nodes.findLastIndex(hits);
      dragged = true;
      anchor = first;
      choose(first, last);
      s.removeAllRanges();
    };
    box.addEventListener("pointerdown", event => {
      dragged = false;
      if (event.shiftKey && event.target.closest(".speech-word")) event.preventDefault();
    });
    box.addEventListener("pointerup", read);
    box.addEventListener("keyup", read);
  }
  return {
    highlight(ms) {
      let low = 0, high = units.length;
      while (low < high) {
        const mid = (low + high) >>> 1;
        if (units[mid].startMs <= ms) low = mid + 1;
        else high = mid;
      }
      const next = low && ms < units[low - 1].endMs ? low - 1 : -1;
      if (next === active) return;
      nodes[active]?.removeAttribute("aria-current");
      const word = nodes[next];
      word?.setAttribute("aria-current", "true");
      if (word && window.getSelection()?.isCollapsed) {
        const pane = box.closest(".track-body") || box;
        const r = word.getBoundingClientRect(), bounds = pane.getBoundingClientRect();
        if (r.top < bounds.top || r.bottom > bounds.bottom) {
          pane.scrollTop += r.top - bounds.top - bounds.height / 3;
        }
      }
      active = next;
    },
    mark(from, to) {
      nodes.forEach((node, i) => node.classList.toggle("in-range", units[i].startMs < to && units[i].endMs > from));
    }
  };
}

export const speechCss = `
.speech-line { display:flex; gap:12px; align-items:baseline; padding:9px 0; line-height:1.85; white-space:pre-wrap; }
.speech-line > div { min-width:0; overflow-wrap:anywhere; user-select:text; -webkit-user-select:text; }
.speech-line > button { flex:none; font-variant-numeric:tabular-nums; user-select:none; }
.speech-word { cursor:text; border-radius:4px; padding:2px 0; }
.speech-word:hover { background:var(--speech-hover); }
.speech-word.in-range { background:var(--speech-range); box-shadow:0 0 0 2px var(--speech-range); }
.speech-word[aria-current=true] { background:var(--speech-active); color:#161616; box-shadow:0 0 0 2px var(--speech-active); }
.speech-word:focus-visible { outline:2px solid currentColor; }
`;

// timeupdate alone can skip short words. Only animate the text while playing.
export function speechClock(video, paint) {
  let frame;
  function tick() {
    paint();
    if (!video.paused && !video.ended) frame = requestAnimationFrame(tick);
  }
  function stop() {
    if (frame != null) cancelAnimationFrame(frame);
    frame = undefined;
  }
  video.addEventListener("playing", () => { stop(); tick(); });
  video.addEventListener("pause", () => { stop(); paint(); });
  video.addEventListener("emptied", stop);
  video.addEventListener("seeked", paint);
  video.addEventListener("timeupdate", paint);
  return stop;
}
