const generateUrl = "https://www.themegen.ai/generate";
const validId = /^[a-zA-Z0-9_-]{1,128}$/;

function validThreadId(id) {
  return typeof id === "string" && validId.test(id);
}

function linkedThread(text) {
  if (typeof text !== "string") return;
  const links = text.matchAll(/https:\/\/(?:(?:www|mcp)\.)?themegen\.ai\/generate\/?\?thread=([a-zA-Z0-9_-]+)(?=$|[\s&#)>"'\x60\],.])/g);
  let last;
  for (const [, id] of links) {
    if (validThreadId(id)) last = id;
  }
  return last;
}

function latestThread(messages) {
  for (let m = messages.length - 1; m >= 0; m--) {
    const message = messages[m];
    if (message.type !== "assistant" || !Array.isArray(message.content)) continue;
    for (let p = message.content.length - 1; p >= 0; p--) {
      const part = message.content[p];
      if (part.type === "text") {
        const id = linkedThread(part.text);
        if (id) return id;
      }
      if (part.type !== "tool") continue;
      if (part.state?.status !== "completed") continue;
      const themesTool = /(?:^|[._:/-])themes_/.test(part.name);
      const wrappedThemesTool = part.name === "execute" && part.state.metadata?.toolCalls?.some(
        (call) => /(?:^|[._:/-])themes_/.test(call.tool),
      );
      if (!themesTool && !wrappedThemesTool) continue;
      const input = part.state.input;
      const args = /(?:^|[._:/-])themes_(?:access_tool|execute)$/.test(part.name)
        ? input?.arguments : input;
      if (validThreadId(args?.threadId)) return args.threadId;
      for (const item of part.state.content ?? []) {
        if (item.type !== "text") continue;
        const linked = linkedThread(item.text);
        if (linked) return linked;
        let result;
        try {
          result = JSON.parse(item.text);
        } catch {
          continue;
        }
        const id = result?.threadId ?? result?.thread?.id;
        if (validThreadId(id)) return id;
      }
    }
  }
}

module.exports = { generateUrl, latestThread };
