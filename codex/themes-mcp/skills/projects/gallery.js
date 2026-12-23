// Shared by the offline HTML export and Themes. Project strings are always text.
export function mountProjects(host, rows, local = false, initial = "", base = "/projects") {
  const root = host.shadowRoot || host.attachShadow({ mode: "open" });
  root.innerHTML = `<style>
 :host{display:block;background:#1b1b1b;color:#fafafa;min-height:100%;font:14px/1.5 Inter,-apple-system,BlinkMacSystemFont,Arial,sans-serif;color-scheme:dark}
 *{box-sizing:border-box}main{max-width:1160px;margin:auto;padding:clamp(20px,5vw,66px) 24px}
 header,.actions,.versions{display:flex;align-items:center;gap:10px;flex-wrap:wrap}header{justify-content:space-between;margin-bottom:28px}
 h1,h2,p{margin:0}h1{font-size:32px;letter-spacing:-1px}h2{font-size:21px;line-height:1.2;letter-spacing:-.55px;margin:8px 0 14px}small,p{color:#bbb}small{font-size:12px}
 input,button,a{font:inherit;color:inherit;border-radius:9px;border:1px solid #444;background:#292929;text-decoration:none;padding:8px 13px;cursor:pointer}
 input{width:min(100%,320px);cursor:text}button:hover,a:hover{background:#393939}
 .primary,.primary:hover{background:#ff7e1d;color:#191919;border-color:#ff7e1d;font-weight:600}
 #grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,485px),1fr));gap:18px}
 article{display:grid;grid-template-columns:40% minmax(0,1fr);border:1px solid #383838;border-radius:16px;background:#242424;overflow:hidden}
 section{padding:22px;display:flex;flex-direction:column;align-items:flex-start;gap:14px;overflow-wrap:anywhere}
 figure{margin:0;background:#101010;display:grid;align-items:center;justify-items:center;min-height:190px}
 video,img{width:100%;max-height:72vh;object-fit:contain;display:block}
 .versions{gap:5px}.versions button{font-size:12px;padding:4px 7px;border-radius:6px;font-variant-numeric:tabular-nums}
 [aria-pressed=true]{background:#fafafa;color:#181818}.actions{margin-top:auto;gap:8px}.actions>*{font-size:13px;padding:7px 10px}
 #grid.detail{grid-template-columns:1fr}.detail article{grid-template-columns: minmax(300px,45%) 1fr}.detail section{padding:32px;gap:22px}
 .detail h2{font-size:28px}details{width:100%}summary{cursor:pointer;color:#ccc}details p{margin-top:10px}
 @media(max-width:650px){main{padding:22px 16px}header{margin-bottom:16px}article,.detail article{grid-template-columns:1fr}section,.detail section{padding:18px}video,img{height:42vh}input{width:100%}}
 </style><main><header><h1>Projects</h1><div class="tools">
      <label class="size"><span>Thumbnails</span><input type="range" min="100" max="320" step="10" value="160" aria-label="Thumbnail size"></label>
      <select aria-label="Sort projects" class="narrowSort"></select>
      <input type="search" aria-label="Search projects" placeholder="Search projects or versions   ⌘ K">
    </div></header><p role="status"></p><div id="grid"></div></main>`;
  {
    const style = document.createElement("style");
    style.textContent = `
      :host{background:var(--color-main,#1b1b1b);color:var(--color-11,#fafafa);color-scheme:light dark;container-type:inline-size}
      main{padding:24px clamp(16px,3vw,48px);max-width:none}
      h1{font:600 24px/1.25 Inter,system-ui;letter-spacing:-.6px}
      header{margin-bottom:22px}
      :is(input,select,summary,.actions>a,nav){background:var(--color-02,#252525);border:1px solid var(--color-04,#404040);color:inherit}
      :is(button,a,summary):hover{background:var(--color-03,#333)}
      small,p,.columns,time{color:var(--color-07,#bbb);font-size:12px}
      #grid:not(.detail){display:block}
      main{--edge:var(--color-03,#333);--muted:var(--color-07,#bbb);--thumb:160px}
      table{border-collapse:collapse;width:100%;table-layout:fixed;text-align:left}
      th,td{padding:10px;border-bottom:1px solid var(--edge);vertical-align:middle}
      th{padding-block:0;background:var(--color-main,#1b1b1b);position:sticky;top:0;z-index:1;height:42px;font-size:12px;font-weight:500;color:var(--muted)}
      th button{background:none;font:inherit;border:0;padding:7px 0;text-align:left;white-space:nowrap;width:100%}
      th button:after{content:' ↕';opacity:.55}
      th[aria-sort=ascending] button:after{content:' ↑';opacity:1}
      th[aria-sort=descending] button:after{content:' ↓';opacity:1}
      th[aria-sort]:not([aria-sort=none]){color:var(--color-11,#fafafa)}
      :is(th,td):first-child{width:min(var(--thumb),24cqw);padding-left:0}
      :is(th,td):nth-child(3){width:112px}
      :is(th,td):nth-child(4),:is(th,td):nth-child(5){width:128px}
      :is(th,td):last-child{width:135px;padding-right:0}
      td time{font-size:13px;white-space:nowrap;font-variant-numeric:tabular-nums;color:var(--color-08,#ddd)}
      td time small{display:block}
      .actions>a{padding-inline:14px}
      td figure{min-height:0;aspect-ratio:1.55;width:100%;border-radius:8px;position:relative;overflow:hidden;display:grid;background:#111;outline-offset:3px}
      td h2,td p{overflow:hidden;white-space:nowrap;text-overflow:ellipsis}
      td .versions select{min-width:84px}
      [hidden]{display:none!important}
      .tools{display:flex;align-items:center;gap:16px}
      .size{display:flex;align-items:center;gap:9px;font-size:12px;color:var(--color-08,#ddd)}
      input[type=range]{width:112px;margin:0;padding:0;cursor:ew-resize;accent-color:var(--color-08,#ddd);border:0}
      .narrowSort{display:none}
      .skeleton td:not(:first-child):before,.skeleton td:nth-child(2):after{content:'';display:block;height:11px;border-radius:4px;width:76%;max-width:240px;background:var(--edge)}
      .skeleton td:nth-child(2):after{width:40%;margin-top:12px;max-width:130px}
      .skeleton figure,figure.pending{background:var(--edge)}
      @media(prefers-reduced-motion:no-preference){
        @keyframes pulse{50%{opacity:.55}}
        .skeleton,figure.pending{animation:pulse 1.6s ease-in-out infinite}
      }
      .unavailable{display:grid;place-items:center;height:100%;font-size:12px;color:#ddd}
      [role=status]:not(:empty){position:fixed;bottom:18px;left:50%;transform:translateX(-50%);background:var(--color-02,#222);padding:8px 14px;z-index:5;border-radius:8px}
      #grid>p{margin-top:28px;text-align:center}
      figure:has(:focus-visible){outline:2px solid #ff8a32}
      figure .cover,figure .cover :is(video,img){display:block;position:absolute;inset:0;width:100%;height:100%;object-fit:contain;padding:0;border:0;background:none;max-height:none;pointer-events:none}
      figure .cover{pointer-events:auto;overflow:hidden}
      figure .cover .wash{object-fit:cover;filter:blur(12px);opacity:.44;transform:scale(1.25)}
      figure output{position:absolute;bottom:8px;right:6px;color:white;background:#000c;padding:1px 5px;border-radius:4px;font:500 11px/1.6 Inter,system-ui;font-variant-numeric:tabular-nums;pointer-events:none}
      figure i{position:absolute;bottom:0;left:0;right:0;height:3px;background:#ff7e1d;transform-origin:left;pointer-events:none}
      td h2{font:600 16px/1.35 Inter,system-ui;letter-spacing:-.3px;margin:0 0 5px}
      h2 a{padding:0;border:0;background:none}h2 a:hover{background:none;text-decoration:underline}
      select,summary,.actions>a{font:500 13px Inter,system-ui;border-radius:8px;padding:0 12px;height:38px;cursor:pointer}
      select{max-width:100%;font-variant-numeric:tabular-nums}
      .actions{margin:0;flex-wrap:nowrap;justify-content:flex-end}.actions>a,summary{display:grid;place-items:center;white-space:nowrap}
      details{position:relative;width:auto}summary{list-style:none;font-weight:bold}summary::-webkit-details-marker{display:none}
      nav{position:absolute;right:0;top:calc(100% + 4px);z-index:2;display:grid;gap:2px;padding:4px;border-radius:10px;box-shadow:0 6px 20px #0006;min-width:184px}
      nav>*{text-align:left;border:0;font-size:13px;background:none;white-space:nowrap}
      :focus-visible{outline:2px solid #ff8a32;outline-offset:2px}
      @container(max-width:990px){
        :is(th,td):nth-child(4){display:none}
        .narrowSort{display:block}
        .tools{flex:1;justify-content:end;gap:10px}
        input[type=search]{width:min(28cqw,270px)}
        :is(th,td):last-child{width:54px}
        .actions>a{display:none}
        .actions{justify-content:end}
        .size span{display:none}
      }
      @container(max-width:730px){
        main{padding:16px}header{margin-bottom:6px}h1{font-size:22px}
        .tools{flex:1 0 100%;display:grid;grid-template-columns:1fr auto}
        input[type=search]{width:100%;grid-column:1/-1;grid-row:1;font-size:16px;height:44px}
        .size span{display:inline}
        .size input[type=range]{width:clamp(60px,22cqw,150px);height:44px}
        table,tbody,tr,td{display:block}
        thead{display:none}
        tr{display:grid;grid-template-columns:min(calc(var(--thumb) * .56),33cqw) minmax(0,1fr) 44px;align-items:center;column-gap:12px;row-gap:6px;border-bottom:1px solid var(--edge);padding:12px 0}
        tr td:nth-child(n){width:auto;border:0;padding:0;min-width:0}
        tr td:first-child{grid-row:1/3}
        td figure{aspect-ratio:.95}
        tr td:nth-child(4),tr td:nth-child(5){display:none}
        tr td:last-child{grid-column:3;grid-row:1/3}
        tr td:nth-child(2){height:46px;align-self:end}
        tr td:nth-child(3){height:44px;align-self:start}
        td h2{font-size:14px}
        td p{font-size:12px}
        summary,select,nav>*{min-height:44px;padding:0 9px}summary{min-width:44px}
      }
    `;
    root.append(style);
  }
  const grid = root.querySelector("#grid"),
    search = root.querySelector('[type="search"]'),
    status = root.querySelector("p");
  const slider = root.querySelector('[type="range"]');
  const sortSelect = root.querySelector(".narrowSort");
  const preferences = "themes.projects.view.v1";
  const choices = new Map();
  const columns = ["Preview", "Project", "Versions", "Created", "Modified", ""];
  const dates = (project) => {
    const times = project.versions.map(v => v.modified);
    return [Date.parse(project.createdAt) || Math.min(...times), Math.max(...times)];
  };
  let sort = 4, direction = -1;
  try {
    const saved = JSON.parse(localStorage.getItem(preferences));
    if (saved) {
      if ([1,2,3,4].includes(saved.sort)) sort = saved.sort;
      if (saved.direction === 1) direction = 1;
      if (Number.isFinite(saved.width)) slider.value = saved.width;
    }
  } catch { /* Storage may be disabled in an embedded browser. */ }
  function saveView() {
    try {
      localStorage.setItem(preferences, JSON.stringify({sort,direction,width:slider.valueAsNumber}));
    } catch { /* The controls still work for this session. */ }
  }
  slider.oninput = () => {
    grid.style.setProperty("--thumb", slider.value + "px");
    slider.setAttribute("aria-valuetext", slider.value + " pixels");
  };
  slider.onchange = saveView;
  slider.oninput();
  for (const i of [1,2,3,4]) for (const sign of [1,-1]) {
    const option = el(sortSelect, "option", columns[i] + (sign === 1 ? " ↑" : " ↓"));
    option.value = String(i * sign);
  }
  sortSelect.onchange = () => {
    sort = Math.abs(Number(sortSelect.value));
    direction = Math.sign(Number(sortSelect.value));
    saveView();
    render();
  };
  function compare(a,b) {
    const value = p => sort === 2 ? p.versions.length : dates(p)[sort - 3];
    const diff = sort === 1 ? a.title.localeCompare(b.title,undefined,{numeric:true}) : value(a)-value(b);
    return direction * diff || a.projectId.localeCompare(b.projectId);
  }
  function tableBody() {
    const table = el(grid,"table");
    table.setAttribute("aria-label","Projects");
    table.setAttribute("aria-busy",String(rows === null));
    const header = el(el(table,"thead"),"tr");
    columns.forEach((label,index) => {
      const cell = el(header,"th");
      cell.scope = "col";
      if (!index || !label) {
        cell.textContent = label;
        if (!label) cell.setAttribute("aria-label","Actions");
        return;
      }
      cell.setAttribute("aria-sort",sort !== index ? "none" : direction === 1 ? "ascending" : "descending");
      button(cell,label,() => {
        direction = sort === index ? -direction : index === 1 ? 1 : -1;
        sort = index;
        saveView();
        render();
        grid.querySelectorAll("th")[index].querySelector("button").focus({preventScroll:true});
      });
    });
    const body = el(table,"tbody");
    if (rows === null) {
      table.setAttribute("aria-label","Loading projects");
      for (let i = 0; i < 4; i++) {
        const row = el(body,"tr","","skeleton");
        row.setAttribute("aria-hidden","true");
        for (let j=0;j<columns.length;j++) {
          const cell = el(row,"td");
          if (j===0) el(cell,"figure");
        }
      }
    }
    return body;
  }
  const blobs = new Set(),
    directories = new Map();
  function el(parent, tag, text = "", cls = "") {
    const n = document.createElement(tag);
    n.className = cls;
    n.textContent = text;
    parent.append(n);
    return n;
  }
  function button(parent, label, fn, cls = "") {
    const b = el(parent, "button", label, cls);
    b.onclick = async () => {
      try {
        await fn();
      } catch (e) {
        status.textContent = e.message;
      }
    };
    return b;
  }
  function link(parent, label, url, cls = "") {
    el(parent, "a", label, cls).href = url;
  }
  async function fileUrl(dir, path) {
    const parts = path.split("/");
    if (parts.some((x) => !x || x === ".." || x === "." || x.includes("\\")))
      throw Error("Invalid relative path");
    const name = parts.pop();
    for (const part of parts) dir = await dir.getDirectoryHandle(part);
    const url = URL.createObjectURL(
      await (await dir.getFileHandle(name)).getFile(),
    );
    blobs.add(url);
    return url;
  }
  const uuid = /^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
  // Keep only one decoder active. Never fetch a movie just to list a project.
  let stopPreview;
  function scrub(cover, src) {
    let video, time, bar, fraction = 0;
    const stop = () => {
      if (!video) return;
      video.onloadedmetadata = video.onseeked = video.onerror = null;
      video.removeAttribute("src");
      video.load();
      video.remove();
      time.remove();
      bar.remove();
      video = stopPreview = undefined;
    };
    function seek() {
      if (!video || !Number.isFinite(video.duration) || video.duration <= 0) return;
      const seconds = fraction * Math.max(0, video.duration - 0.04);
      time.textContent = Math.floor(seconds / 60) + ":" + String(Math.floor(seconds % 60)).padStart(2, "0");
      bar.style.transform = "scaleX(" + fraction + ")";
      if (!video.seeking && Math.abs(video.currentTime - seconds) > 0.016)
        video.currentTime = seconds;
    }
    function start(position) {
      fraction = Math.max(0, Math.min(1, position));
      if (!video) {
        stopPreview?.();
        stopPreview = stop;
        video = el(cover, "video");
        video.muted = video.playsInline = true;
        video.setAttribute("aria-hidden", "true");
        time = el(cover, "output", "…");
        time.setAttribute("aria-hidden", "true");
        bar = el(cover, "i");
        bar.style.transform = "scaleX(0)";
        video.onloadedmetadata = video.onseeked = seek;
        video.onerror = () => {
          stop();
          cover.title = "Preview unavailable. Open the project to retry.";
        };
        video.src = src;
      }
      seek();
    }
    cover.onpointermove = cover.onpointerenter = (e) => {
      if (e.pointerType === "touch") return;
      const rect = cover.getBoundingClientRect();
      start((e.clientX - rect.left) / rect.width);
    };
    cover.onpointerleave = cover.onpointercancel = cover.onblur = stop;
    cover.onkeydown = (e) => {
      if (e.key === "Escape") return stop();
      if (!["ArrowLeft", "ArrowRight", "Home", "End"].includes(e.key)) return;
      e.preventDefault();
      start(e.key === "Home" ? 0 : e.key === "End" ? 1 :
        (video ? fraction : 0) + (e.key === "ArrowLeft" ? -0.05 : 0.05));
    };
  }
  function clear() {
    stopPreview?.();
    grid.replaceChildren();
    for (const url of blobs) URL.revokeObjectURL(url);
    blobs.clear();
  }
  function render() {
    clear();
    status.textContent = "";
    const [selected, requested] = local ? location.hash.slice(1).split("/") : [initial];
    grid.className = selected ? "detail" : "";
    search.hidden = !!selected;
    root.querySelector(".tools").hidden = !!selected;
    sortSelect.value = String(sort * direction);
    if (selected) link(grid, "‹ All projects", local ? "#" : base);
    const compact = !selected;
    const container = compact ? tableBody() : grid;
    if (rows === null) return;
    let count = 0;
    for (const p of compact ? [...rows].sort(compare) : rows) {
      const id = p.projectId;
      if (!uuid.test(id) || (selected && selected !== id)) continue;
      const words = [
        p.brand,
        p.title,
        id,
        ...p.tags,
        ...p.versions.flatMap((v) => [v.format, v.label]),
      ]
        .join(" ")
        .toLowerCase();
      if (
        !selected &&
        !search.value
          .toLowerCase()
          .split(/\s+/)
          .every((q) => words.includes(q))
      )
        continue;
      count++;
      const card = el(container, compact ? "tr" : "article"),
        figure = el(compact ? el(card,"td") : card, "figure"),
        body = compact ? card : el(card, "section");
      const dir = directories.get(id);
      const title = el(body, compact ? "td" : "div");
      if (!compact) el(
        title,
        "small",
        [
          p.brand.toUpperCase(),
          p.versions.length + " versions",
          local || dir ? "Local" : "Metadata",
        ]
          .filter(Boolean)
          .join("  ·  "),
      );
      const heading = el(title, "h2", p.title);
      const desc = el(title, "p"),
        versions = el(compact ? el(body,"td") : body, "div", "", "versions");
      if (compact) {
        for (const [index,stamp] of dates(p).entries()) {
          const date = new Date(stamp);
          const time = el(el(body,"td"), "time", date.toLocaleDateString(undefined,{month:"short",day:"numeric",year:"numeric"}));
          time.dateTime = date.toISOString();
          time.title = (!index && !p.createdAt ? "Earliest known version · " : "") + date.toLocaleString();
          el(time,"small",date.toLocaleTimeString(undefined,{hour:"numeric",minute:"2-digit"}));
        }
      }
      const toolbar = el(compact ? el(body,"td") : body, "div", "", "actions");
      const picker = compact ? el(versions, "select") : null;
      if (picker) {
        picker.setAttribute("aria-label","Version for " + p.title);
        for (const v of p.versions) el(picker,"option",v.label);
        picker.onchange = () => show(p.versions[picker.selectedIndex]);
      }
      let active;
      async function show(v) {
        stopPreview?.();
        active = v;
        if (picker) {
          picker.value = v.label;
          choices.set(id, v.label);
        }
        figure.classList.remove("pending");
        figure.replaceChildren();
        if (!compact) for (const [i, b] of Array.from(versions.children).entries())
          b.setAttribute("aria-pressed", String(p.versions[i] === v));
        desc.textContent = v.description
          ? selected
            ? v.description
            : v.description.split(". ")[0] + "."
          : new Date(v.modified).toLocaleDateString();
        toolbar.replaceChildren();
        let actions = toolbar;
        if (compact) {
          const href = local ? "#" + id + "/" + encodeURIComponent(v.label) : base + "/" + id + "?version=" + encodeURIComponent(v.label);
          heading.replaceChildren();
          link(heading, p.title, href);
          desc.textContent = p.versions.length + (p.versions.length===1?" version":" versions") + " · " +
            (v.review || local && v.previewUrl ? (local ? "Local preview" : "Private preview") : "Files on Mac");
          const open = el(toolbar,"a","Open");
          open.href = href;
          open.setAttribute("aria-label","Open workspace for " + p.title);
          const more = el(toolbar,"details");
          more.name = "project-actions";
          const toggle = el(more,"summary","•••");
          toggle.setAttribute("aria-label","More actions for " + p.title);
          actions = el(more,"nav");
          actions.onclick = () => { more.open = false; };
          more.onkeydown = (e) => { if(e.key==="Escape"){more.open=false;toggle.focus();} };
          more.onfocusout = (e) => { if(e.relatedTarget && !more.contains(e.relatedTarget)) more.open=false; };
          const source = v.review || (local && v.previewUrl && (
            /\.(mp4|webm|mov)$/i.test(v.preview) ? {video:v.previewUrl} : {poster:v.previewUrl}
          ));
          if (source) {
            const cover = el(figure,"a");
            cover.href = href;
            cover.className = "cover";
            cover.setAttribute("aria-label", "Preview " + p.title + " " + v.label);
            if (source.poster) {
              figure.classList.add("pending");
              for (const cls of ["wash", "poster"]) {
                const img = el(cover, "img", "", cls);
                img.alt = "";
                img.loading = "lazy";
                if (cls === "poster") {
                  img.onload = () => { if (cover.isConnected) figure.classList.remove("pending"); };
                  img.onerror = () => {
                    if (!cover.isConnected) return;
                    figure.classList.remove("pending");
                    cover.querySelectorAll("img").forEach(image => image.remove());
                    el(cover, "span", "No preview", "unavailable");
                  };
                }
                img.src = source.poster;
              }
            } else {
              const movie = el(cover, "video");
              movie.preload = "metadata";
              movie.muted = movie.playsInline = true;
              movie.src = source.video + "#t=1";
            }
            if (source.video) scrub(cover, source.video);
          } else {
            link(figure, "Open", href);
          }
        }
        const sessions = p.sessions || [];
        for (const [i, s] of sessions.entries()) {
          if (!uuid.test(s.id)) continue;
          if (s.client === "codex")
            link(
              actions,
              i ? "Chat " + (i + 1) : "Resume original chat",
              "codex://threads/" + s.id,
              i ? "" : "primary",
            );
          else el(actions, "small", s.client + " · " + s.id);
        }
        if (!local && !dir)
          button(
            actions,
            "Connect local folder",
            async () => {
              if (!window.showDirectoryPicker)
                throw Error(
                  "Use a browser with folder access or the offline gallery.",
                );
              const handle = await window.showDirectoryPicker();
              const file = await (
                await (
                  await handle.getDirectoryHandle(".themes")
                ).getFileHandle("project.json")
              ).getFile();
              const data = JSON.parse(await file.text());
              if (data.projectId !== id || !data.versions?.length)
                throw Error("Choose the matching project folder.");
              directories.set(id, handle);
              Object.assign(p, {
                versions: data.versions,
                sessions: data.sessions,
                notes: data.notes,
              });
              render();
            },
            "primary",
          );
        if (!selected && !compact)
          link(actions, local ? "History" : "Open workspace", local ? "#" + id : base + "/" + id);
        if (selected && local && p.folderUrl) link(actions, "Folder", p.folderUrl);
        if (selected && local && v.sourceUrl) link(actions, "Source", v.sourceUrl);
        if (dir && v.source)
          button(actions, "Save source", async () => {
            const a = document.createElement("a");
            a.href = await fileUrl(dir, v.source);
            a.download = v.source.split("/").pop();
            a.click();
          });
        if (uuid.test(p.threadId))
          link(
            actions,
            "Themes thread",
            (local ? "https://www.themegen.ai" : "") +
              "/generate?thread=" +
              p.threadId,
          );
        button(actions, "Copy handoff", async () => {
          await navigator.clipboard.writeText(
            "Continue Themes project " +
              id +
              " from " +
              v.label +
              ". Use the projects skill to open the local files and check the notes.",
          );
          status.textContent = "Handoff copied. Paste into any agent chat.";
        });
        if (compact) return;
        if (!v.preview) {
          el(figure, "small", v.format?.toUpperCase() || "Source only");
          return;
        }
        try {
          const url = local ? v.previewUrl : await fileUrl(dir, v.preview);
          if (active !== v || !url) return;
          const movie = /\.(mp4|mov|webm)$/i.test(v.preview);
          const media = el(figure, movie ? "video" : "img");
          if (movie) {
            media.controls = true;
            media.playsInline = true;
            media.preload = "metadata";
            media.muted = true;
          } else media.alt = p.title;
          media.onerror = () => {
            if (active === v) figure.textContent = "Preview unavailable";
          };
          media.src = url + (movie ? "#t=1" : "");
        } catch {
          figure.textContent = "Preview unavailable";
        }
      }
      if (!compact) for (const v of p.versions) button(versions, v.label, () => show(v));
      if (selected)
        for (const note of p.notes || [])
          el(body, "p", note.version + " · " + note.text);
      const chosen = choices.get(id);
      show(p.versions.find(v => requested ? encodeURIComponent(v.label) === requested : v.label === chosen) || p.versions[0]);
    }
    if (!count)
      el(grid, "p", rows.length ? "No matching projects." : "No registered projects yet.");
  }
  const closeMenus = (event) => {
    for (const menu of grid.querySelectorAll("details[open]"))
      if (!event.composedPath().includes(menu)) menu.open = false;
  };
  window.addEventListener("pointerdown", closeMenus);
  const shortcut = (e) => {
    if ((e.metaKey || e.ctrlKey) && e.key === "k" && !search.hidden) {
      e.preventDefault();
      search.focus();
    }
  };
  search.oninput = render;
  window.addEventListener("keydown", shortcut);
  if (local) window.addEventListener("hashchange", render);
  render();
  const dispose = () => {
    clear();
    window.removeEventListener("pointerdown", closeMenus);
    window.removeEventListener("keydown", shortcut);
    window.removeEventListener("hashchange", render);
  };
  dispose.update = projects => {
    rows = projects;
    render();
  };
  return dispose;
}
