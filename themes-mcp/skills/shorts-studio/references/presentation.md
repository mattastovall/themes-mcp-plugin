# Show the difference


Use `themes_present` whenever a decision depends on seeing an image or watching movement. Pass the returned presentation arguments directly for style suggestions. For custom comparisons reuse this shape with exact approved HTTPS playback URLs and stable version IDs.

```json
{"title":"Choose a finish","groups":[{"label":"Same shot, two treatments","selection":"one","items":[
  {"id":"miniature","label":"A · Atmospheric Visual Essay","media":[{"type":"video","url":"https://mcp.themegen.ai/style-samples/v5/miniature.mp4"}]},
  {"id":"print","label":"B · Screen Print Demonstration","media":[{"type":"video","url":"https://mcp.themegen.ai/style-samples/v5/print.mp4"}]}
]}]}
```

- Offer two or three distinct choices. For image use type `image` and the matching .jpg. For motion compare short playable clips at normal speed. For a transition include the outgoing anticipation, cut, follow-through and reading hold. Keep sound, framing and runtime consistent where possible. Name what to watch and why it matters.
- Group alternatives per shot or runtime. Use `one` for a winner, `many` for a shortlist and `none` for viewing. Never preselect. Preserve the chosen IDs across versions and clarify any missing decision. A click on play or a tool response is never a choice. Submission only expresses preference. Keep separate approval and budget gates.
- No widget or failed playback? Embed each accessible file inline with a short A/B label. Use a visible JPEG linked to the playable MP4 when video embedding fails. Then ask with native options matching the media plus Blend/custom, or accept a chat reply. Never show only prose, raw JSON or a file list.

## Direct by story

Fetch the current list from `themes_creative_direction` with `{"action":"catalog"}`. Use `workflows` for film IDs and titles. For previews call `{"action":"suggest","storyGoal":"style-comparison","previewFormat":"video"}` and read `artStyleReview.more.sampleSets`. Request only the desired group with `action: "suggest"` and `sampleSet`. Pass `artStyleReview.presentation.arguments` (or `presentation.arguments` in browse mode) to `themes_present`. Use returned HTTPS URLs, never localBase. If unavailable, explain that previews require Themes. Describe the story structure and how one transition, voice and sound cue work together. Translate the treatment to the new subject. Use the selected reference ID for design.base, retain the complete direction and add accepted changes. Keep the example plot and recording out of new work. For timing, begin from the spoken performance, then check the reveal muted and the narration audio-only.

## Miniature sets

For clay or a model town, use creative_direction with action suggest, sampleSet clay and previewFormat video. Show both narrated films inline. For a bespoke version seed design.base with clay (character) or diorama (town). Keep the chosen material and camera rules. Build real depth and check contact shadows and tool marks in close-up. Use scripts/clay-studies.py for the editable Blender sets. Use flat diagrams only for blocking. The miniature ID identifies the Atmospheric Visual Essay.

## Shot transitions in the review films

Use each handoff on a new subject by preserving what it reveals. Preview the actual reference with sound and verify the action without it. Use the pen study as the cutaway reference in [zachd films](zachd.md).

- **anatomy** — Match the opening to a light source, push into the responding tissue and rotate into a section along the path of the stimulus.
- **ink** — Hide the reverse angle behind passing foliage. Preserve opposite eyelines until the wide shot connects the two banks.
- **clay** — Follow the elusive object into a wide reveal. Cut low to each attempt, then hold a close view long enough to catch the landing.
- **diorama** — Iris from street level to an overhead route. Carry the turn through the map and settle on the people at the destination.
- **noir** — Use a silhouette to uncover a clue. Cut across the barrier on a sound and return outside to see the answer.
- **paper** — Match the cut edge to a fold, keep the crease aligned to the subject and time the reveal to the opening gesture.
- **wire** — Pass into a vibrating surface, travel down the resulting signal and orbit its crossings before returning to the source.
- **cel** — Match the prop into a command close-up, hold on the reaction, then cross into a new environment on impact.
- **print** — Track consecutive passes through one composition and cut from pressure to a macro view of the resulting texture.
- **pixel** — Push through the cabinet screen, follow the player’s prediction and use the last burst to return to the physical machine.
- **deco** — Begin on a corridor axis. Ride a cascade of light up a facade, arc around its crown and pull back to symmetry on the final chord.
- **retro** — Match an illustrated landmark to its modeled silhouette. Gain altitude, reveal a destination and change angle to show the route unfold.
- **vector** — Match the signal to a circular display, repeat at a changed interval and open out to the physical cause on the return tone.
- **miniature** — Bridge times and places with one recurring light. Follow a physical journey back to its source, then hold on a human gesture.
- **block** — Establish the two speakers, cut between matching eyelines and reveal the hidden object on the answer. Hold both reactions.
- **engineering** — Establish the whole machine. Travel between marked components, cut to the contact point and pull back on the same rotation for proof.
