// Shared by the offline HTML export and Themes. Project strings are always text.
export function mountProjects(host, rows, local = false, initial = "") {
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
 </style><main><header><h1>Projects</h1><input type="search" aria-label="Search projects" placeholder="Search projects or versions   ⌘ K"></header><p role="status"></p><div id="grid"></div></main>`;
  const compact = !local && !initial;
  if (compact) {
    const style = document.createElement("style");
    style.textContent = `
      main{padding:24px;max-width:1120px}h1{font-size:24px;letter-spacing:-.6px}
      header{margin-bottom:16px}#grid{display:block}
      article{grid-template-columns:48px minmax(0,1fr);align-items:center;gap:16px;background:none;border:none;border-bottom:1px solid #383838;border-radius:0;overflow:visible;padding:12px 0}
      article:first-child{border-top:1px solid #383838}
      figure{min-height:0;height:76px;border-radius:6px;overflow:hidden}
      figure a,figure img{display:block;width:100%;height:100%;object-fit:cover;padding:0;border:none}
      figure video{width:48px;height:76px}figure small{font-size:10px}
      section{display:grid;grid-template-columns:minmax(0,1fr) auto auto;align-items:center;gap:12px;padding:0}
      h2{font-size:16px;letter-spacing:-.2px;margin:0 0 4px}
      h2 a{padding:0;border:0;background:none}h2 a:hover{background:none;text-decoration:underline}
      section p{font-size:12px}select,summary,.actions>a{font:13px Inter,system-ui;color:inherit;background:#252525;border:1px solid #404040;border-radius:8px;padding:0 12px;height:36px;cursor:pointer}
      select{max-width:110px;font-variant-numeric:tabular-nums}
      .actions{margin:0;flex-wrap:nowrap}.actions>a,summary{display:grid;place-items:center}
      details{position:relative;width:auto}summary{list-style:none;font-weight:bold}summary::-webkit-details-marker{display:none}
      nav{position:absolute;right:0;top:calc(100% + 4px);z-index:2;display:grid;gap:2px;background:#262626;border:1px solid #444;padding:4px;border-radius:10px;box-shadow:0 6px 20px #0006;min-width:184px}
      nav>*{text-align:left;border:0;font-size:13px;background:none}
      :focus-visible{outline:2px solid #ff8a32;outline-offset:2px}
      @media(max-width:650px){main{padding:16px}article{gap:10px}section{gap:6px}summary,select,nav>*{height:44px;padding:0 9px}.actions>a{display:none}h2{font-size:14px}figure{height:70px}input{height:44px}}
    `;
    root.append(style);
  }
  const grid = root.querySelector("#grid"),
    search = root.querySelector("input"),
    status = root.querySelector("p");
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
  function clear() {
    grid.replaceChildren();
    for (const url of blobs) URL.revokeObjectURL(url);
    blobs.clear();
  }
  function render() {
    clear();
    status.textContent = "";
    const selected = local ? location.hash.slice(1) : initial;
    grid.className = selected ? "detail" : "";
    search.hidden = !!selected;
    if (selected) link(grid, "‹ All projects", local ? "#" : "/projects");
    let count = 0;
    for (const p of rows) {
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
      const card = el(grid, "article"),
        figure = el(card, "figure"),
        body = el(card, "section");
      const dir = directories.get(id);
      const title = el(body, "div");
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
        versions = el(body, "div", "", "versions"),
        toolbar = el(body, "div", "", "actions");
      const picker = compact ? el(versions, "select") : null;
      if (picker) {
        picker.setAttribute("aria-label","Version for " + p.title);
        for (const v of p.versions) el(picker,"option",v.label);
        picker.onchange = () => show(p.versions[picker.selectedIndex]);
      }
      let active;
      async function show(v) {
        active = v;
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
          const href = "/projects/" + id + "?version=" + encodeURIComponent(v.label);
          heading.replaceChildren();
          link(heading, p.title, href);
          desc.textContent = p.versions.length + (p.versions.length===1?" version":" versions") + " · " + new Date(v.modified).toLocaleDateString();
          link(toolbar,"Open workspace",href);
          const more = el(toolbar,"details");
          more.name = "project-actions";
          const toggle = el(more,"summary","•••");
          toggle.setAttribute("aria-label","More actions for " + p.title);
          actions = el(more,"nav");
          actions.onclick = () => { more.open = false; };
          more.onkeydown = (e) => { if(e.key==="Escape"){more.open=false;toggle.focus();} };
          more.onfocusout = (e) => { if(e.relatedTarget && !more.contains(e.relatedTarget)) more.open=false; };
          if (v.review) {
            const cover = el(figure,"a");
            cover.href = href;
            const img = el(cover,"img");
            img.alt = "Preview " + p.title + " " + v.label;
            img.loading = "lazy";
            img.src = v.review.poster;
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
          link(actions, local ? "History" : "Open workspace", local ? "#" + id : "/projects/" + id);
        if (local && p.folderUrl) link(actions, "Folder", p.folderUrl);
        if (local && v.sourceUrl) link(actions, "Source", v.sourceUrl);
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
        if (compact && v.review) return;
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
      show(p.versions[0]);
    }
    if (!count)
      status.textContent = rows.length
        ? "No matching projects."
        : "No registered projects yet.";
  }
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
  return () => {
    clear();
    window.removeEventListener("keydown", shortcut);
    window.removeEventListener("hashchange", render);
  };
}
