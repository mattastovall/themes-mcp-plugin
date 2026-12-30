// Keep the complete, normal-width content reference ready to paste.
export function inlineResult(inline) {
  return {
    inline,
    contentReference: "visualize" + JSON.stringify({path:inline}) + "",
    delivery: "In Codex paste contentReference verbatim on its own line in the final reply. A Markdown link to this fragment will not render it."
  };
}
