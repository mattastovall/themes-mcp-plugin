const plugin = require("@opencode/plugin");
const ui = require("@opencode/ui");
const { generateUrl, latestThread } = require("./thread.js");

module.exports = plugin.defineWindow((ctx) => {
  const Embeds = ctx.GetService("Embeds");
  const Layout = ctx.GetService("Layout");
  const Sessions = ctx.GetService("Sessions");
  const Server = ctx.GetService("Server");
  const Toast = ctx.GetService("Toast");
  const panels = {};
  const pending = {};

  async function target(session) {
    try {
      // OpenCode returns the latest session messages first.
      const response = await Server.RequestAsync("GET",
        "/api/session/" + session.id + "/message?limit=40", null,
        { server: session.serverId, directory: session.directory });
      const rows = Array.isArray(response.json) ? response.json : response.json?.data;
      if (response.ok && Array.isArray(rows)) {
        const thread = latestThread(rows.slice().reverse());
        if (thread) return generateUrl + "?thread=" + thread;
      }
    } catch {
      // An empty or unreadable history still has a workspace.
    }
    return generateUrl;
  }

  function open(session) {
    if (!session || !Embeds.Available()) return false;
    const id = session.id;
    if (pending[id]) return null;
    pending[id] = true;
    task.spawn(async () => {
      try {
        const url = await target(session);
        if (Sessions.Routed()?.id !== id) return;
        const panel = panels[id];
        if (!panel) {
          const embed = await Embeds.CreateAsync({ url, title: "Themes" });
          if (Sessions.Routed()?.id !== id) {
            Embeds.Close(embed);
            return;
          }
          panels[id] = { embed, url };
        } else if (panel.url !== url && url !== generateUrl) {
          Embeds.Navigate(panel.embed, url);
          panel.url = url;
        }
        Layout.OpenPanel("workspace", { sessionId: id });
      } catch {
        Toast.Error("Couldn’t open Themes", "Open the workspace at www.themegen.ai/generate.");
      } finally {
        delete pending[id];
      }
    });
    return null;
  }

  ctx.AddPanel({
    id: "workspace",
    title: "Themes",
    icon: "globe",
    launcher: false,
    render: (_view, props) => {
      const panel = panels[props.sessionId];
      if (!panel) return ui.text("Run /themes to open your workspace.");
      return ui.embed({ embed: panel.embed, key: panel.embed, w: "full", h: "full" });
    },
    onClose: ({ sessionId }) => {
      const panel = panels[sessionId];
      if (panel) Embeds.Close(panel.embed);
      delete panels[sessionId];
    },
  });
  ctx.AddCommand({
    id: "open",
    title: "Open Themes in side panel",
    slash: { name: "themes" },
    requiresSession: true,
    enabled: () => Embeds.Available() && Sessions.Routed() != null,
    run: () => open(Sessions.Routed()),
  });
  ctx.AddMenuItem({
    menu: "session.panel",
    id: "themes",
    title: "Themes",
    order: 100,
    when: (id) => Embeds.Available() && Sessions.Get(id) != null,
    run: (id) => open(Sessions.Get(id)),
  });
});
