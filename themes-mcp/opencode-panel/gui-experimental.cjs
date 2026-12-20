const { Command, MenuItem, Plugin } = require("@opencode/plugin/gui");
const { Browser } = require("@opencode/plugin/gui/browser");

const { generateUrl, latestThread } = require("./thread.js");

module.exports = Plugin.define({
  setup(ctx) {
    const browser = ctx.use(Browser);
    function target() {
      const session = ctx.sessions.current();
      const host = browser();
      if (session && host.status === "active" && host.value.canOpen(session, generateUrl)) {
        return { session, pane: host.value };
      }
    }
    function open() {
      const active = target();
      if (!active) return;
      const { session, pane } = active;
      const url = new URL(generateUrl);
      const thread = latestThread(session.server.data.session.message.list(session.id));
      if (thread) url.searchParams.set("thread", thread);
      pane.open(session, url.href);
    }
    ctx.add(Command, () => ({
      id: "open",
      title: "Open Themes in side panel",
      section: "session",
      slash: { name: "themes" },
      enabled: Boolean(target()),
      run: open,
    }));
    ctx.add(MenuItem, () => target() && ({
      menu: "session.panel",
      id: "themes",
      title: "Themes",
      order: 100,
      run: open,
    }));
  },
});
