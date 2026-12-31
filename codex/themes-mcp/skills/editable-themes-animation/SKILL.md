---
name: editable-themes-animation
description: Distort text and vectors, smear ink and distress film. Build or revise an editable Themes animation from a .themes file, sketch or reference video. Use the native rig SDK, render locally, compare actual frames and correct the result. Covers dots, shape layers, guides, masks, 3D path extrusion, knots, cables and live Fields.
---
**Native timeline first.** When the user wants to open or tweak a sequence, drag keyframes, edit layers or adjust easing curves, follow [native timeline routing](../themes-mcp/references/native-timeline.md) before review, sliders or SDK examples. For saved cuts use `themes_editor_open` with `view: "timeline"`. For local sources build or reopen a complete editable `.themes` project. Local .themes files open directly in the visible in-app browser at https://www.themegen.ai/edit/project via Choose project. Verify filename and timeline. Skip themes_open_workspace, gallery, uploads and external Chrome. Never substitute a custom HTML timeline. Animation imports require complete native conversion. Preserve every layer, live editable text, source motion, keyframes and matching easing curves. Reopen, test edits and compare with the original. Treat baked substitutes and unmatched motion as unfinished.

**[Collaboration](../themes-mcp/references/collaboration.md).** Follow the current brief over project and personal defaults. Execute clear edits and delegated work. Ask only for consequential uncertainty or required review. Every question needs at least two concrete options plus an explicit custom answer in chat. Preserve approval gates. Complete safe independent work before yielding. In Codex paste the picker’s contentReference verbatim on its own line in the final reply. Never link the fragment as a file.
For any reference, [measure inside moving regions](../motion-graphics-direction/references/rig-review.md#measure-inside-moving-regions) and check the relation that makes the effect distinctive. Use [signalKeys](../motion-graphics-direction/references/rig-sdk.md#use-a-measured-signal) for observed drivers. Verify the followers with an independent measurement.

For distressed film, smears, kinetic typography, wavy lettering or warped vector artwork, use [distort type and vectors](../motion-graphics-direction/references/rig-sdk.md#distort-type-and-vectors). Fit live text before warping, keep fractional fps and render the saved graph without an external finish.
For source timing, repeated exposures and abrupt changes, use [frame keys and holds](../motion-graphics-direction/references/rig-sdk.md#frame-keys-and-holds). Inspect the timing comparison alongside the rendered poses.

# Editable Themes animation

For original pixel effects, new geometry or cached simulations, use [programmable effects](../motion-graphics-direction/references/programmable-effects.md). Try native primitives first, then compile, render, compare and revise the editable effect before saving.

Use this for an editable .themes file (THEMES01, adcut-composition/v1). Start with the [native build and review loop](../motion-graphics-direction/references/rig-review.md). Read the [rig SDK](../motion-graphics-direction/references/rig-sdk.md) before choosing the graph. Both work from the installed plugin. For any reference, [inspect changing properties](../motion-graphics-direction/references/rig-review.md#inspect-changing-properties) before building. Compare the main shape, smaller moving details and timing separately. Reopen, render and check the worst frames again after the edit.

Set S to the adjacent motion-graphics-direction folder. Import readRig and saveRig from [rig-review.mjs](../motion-graphics-direction/scripts/rig-review.mjs) and rig from [rig-sdk.mjs](../motion-graphics-direction/scripts/rig-sdk.mjs). Try readRig on the supplied sketch first. The plugin includes the offline renderer for 2D rigs and 3D sweeps. Use the linked scripts directly with Node 20+, ffmpeg and ffprobe. No separate themes-render command is needed.

- Use the editable source layer as the driver. Animate that layer and let the graph compute every affected object. Check a new guide position after reopening the copy. Avoid tracing every follower into its own keyframes.
- For rounded rims, contrasting edges and walls, softer contact shadows, spatial gradients or batched disks, read [surface materials](../motion-graphics-direction/references/rig-sdk.md#shade-a-solid-in-space). Inspect the brightest area and the darkest contact in adjacent frames.

- For independent layers that cross, orbit or cast shadows, use [shared depth and camera controls](../motion-graphics-direction/references/rig-sdk.md#share-depth-cast-shadows-and-animate-a-camera). Use one scene name, one camera and a receiver. Check the parallax and the shadow with a real render.

- For a solid tube, rope, ribbon or knot read [3D sweeps](../motion-graphics-direction/references/rig-sdk.md#sweep-a-real-3d-tube-rope-knot-or-ribbon). Keep the shared spine editable, test which strand is nearest at each fold, then adjust contact, rim and rib spacing.
- For point tracking, import videoFrames and regions from [rig-measure.mjs](../motion-graphics-direction/scripts/rig-measure.mjs). For directional constraints, sightline connects two live handles or picks the nearest target.
- For dot fields, measure the point centers with the live guide after applying group motion. Use dotGrid for centered sprites, inside for soft regions, and map for position and size.
- For a reference match render the saved project using `node "$S/scripts/rig-review.mjs" Reference.mp4 Pass1.themes Review1`. Look at the comparison images yourself, identify visible differences by time, adjust the rig and rerender. Preserve the first and best passes and verify that the original still opens.
- If a required renderer is absent, report the limit. Do not install without consent. Keep geometry-only checks distinct from native playback.
