# Show the difference

For a full offline comparison, offer the [motion gallery](../examples/index.html). Play a poster to inspect the full frame. Bookmarks build a local shortlist. The user can copy names and IDs into chat. Keep using the inline picker for a focused comparison.

Use `themes_present` whenever a decision depends on seeing an image or watching movement. Pass the returned presentation arguments directly for style suggestions. For custom comparisons reuse this shape with exact approved HTTPS playback URLs and stable version IDs.

```json
{"title":"Choose a finish","groups":[{"label":"Same shot, two treatments","selection":"one","items":[
  {"id":"miniature","label":"A · Soft twilight","media":[{"type":"video","url":"https://mcp.themegen.ai/style-samples/v1/miniature.mp4"}]},
  {"id":"print","label":"B · Screen print","media":[{"type":"video","url":"https://mcp.themegen.ai/style-samples/v1/print.mp4"}]}
]}]}
```

- Offer two or three distinct choices. For image use type `image` and the matching .jpg. For motion compare short playable clips at normal speed. For a transition include the outgoing anticipation, cut, follow-through and reading hold. Keep sound, framing and runtime consistent where possible. Name what to watch and why it matters.
- Group alternatives per shot or runtime. Use `one` for a winner, `many` for a shortlist and `none` for viewing. Never preselect. Preserve the chosen IDs across versions and clarify any missing decision. A click on play or a tool response is never a choice. Submission only expresses preference. Keep separate approval and budget gates.
- No widget or failed playback? Embed each accessible file inline with a short A/B label. Use a visible JPEG linked to the playable MP4 when video embedding fails. Then ask with native options matching the media plus Blend/custom, or accept a chat reply. Never show only prose, raw JSON or a file list.
- Offline, resolve these stems relative to this skill under `examples/` with .jpg or .mp4. The lighthouse pair miniature and print holds the shot fixed. Compare cel and block for acting, engineering and diorama for mechanisms, anatomy and vector for detail versus abstraction, retro and miniature for landscapes. The zachd study includes narration and sound for 13 seconds. The other studies are silent four-second visual references. Use collection to browse different worlds. Use actual approved footage for live action, transitions or specific cuts. If missing ask for references or permission to make only a matched sample. Never upload private media to make a link.

## Miniature sets

For clay or a model town, use creative_direction with action suggest, sampleSet clay and previewFormat video. Show both silent studies inline. For a bespoke version seed design.base with clay (character) or diorama (town). Keep the chosen material and camera rules. Build real depth and check contact shadows and tool marks in close-up. Use scripts/clay-studies.py for the editable Blender sets. Use flat diagrams only for blocking. The lighthouse named miniature is a twilight lighting study.
