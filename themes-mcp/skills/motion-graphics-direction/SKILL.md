---
name: motion-graphics-direction
description: Write SkSL shaders and procedural geometry. Distort text and vectors, smear ink and distress film. Choose and time motion graphics for product demos, kinetic type, elastic type, curve rigs, wireframes, projected dot grids, braided strands, 3D path extrusion, swept tubes, mask trim, path effector, path rigs, mask repeller, dynamic grid, sliding anchors, graph control, path springs, line-driven orientation, line orientation, titles, supers, diagrams, editable reveals, object transformations, morphs, wingbeats, flybys, musical accents and product lockups over moving footage.
---
**Native timeline first.** When the user wants to open or tweak a sequence, drag keyframes, edit layers or adjust easing curves, follow [native timeline routing](../themes-mcp/references/native-timeline.md) before review, sliders or SDK examples. For saved cuts use `themes_editor_open` with `view: "timeline"`. For local sources build or reopen a complete editable `.themes` project. Local .themes files open directly in the visible in-app browser at the local editorUrl from skills/themes-mcp/scripts/live-project.mjs open FILE via Choose project with its one-use .themes-live descriptor. Live sync is the default. Run current before editing. Run publish PROJECT BASE_VERSION FILE after every final save and wait PROJECT SESSION VERSION for a visible frame in the same tab. Never reopen a linked editor for updates. Skip themes_open_workspace, gallery, uploads and external Chrome. Never substitute a custom HTML timeline. Animation imports require complete native conversion. Preserve every layer, live editable text, source motion, keyframes and matching easing curves. Reopen, test edits and compare with the original. Treat baked substitutes and unmatched motion as unfinished. When building, importing or reorganizing, use named section markers, parent nulls and tested control rigs for shared motion. Plan scene precomps, reusable instances and shared drivers before writing layers. Follow [project architecture](../themes-mcp/references/project-architecture.md) and audit on reopen. Keep individual keys editable. Opening alone must not modify the project.

For every animation import or reference revision, run the [full inspection suite](references/rig-review.md#full-inspection-suite) before delivery. Run compareRig with shot ranges, inspect native error crops and sound, test edits and verify two exports. Run independent Gemini 4 Neon and Gemini 3.8 Flash reviews by default within sharing and cost limits. Repair visible misses and repeat.

**[2D Canvas export](../themes-mcp/references/canvas-render.md).** For silent SDK Canvas scenes use `node ../themes-mcp/scripts/canvas-render.mjs scene.html new.mp4` from this skill with Playwright and FFmpeg. This renders the editable scene offline. Do not assume a resolvable `canvas` has a working native binding. For Node-only drawing use the isolated, tested `--node` path in the guide.
**[Collaboration](../themes-mcp/references/collaboration.md).** Follow the current brief over project and personal defaults. Execute clear edits and delegated work. Ask only for consequential uncertainty or required review. Every question needs at least two concrete options plus an explicit custom answer in chat. Preserve approval gates. Complete safe independent work before yielding. In Codex paste the picker’s contentReference verbatim on its own line in the final reply. Never link the fragment as a file.
For matching any subject, [measure inside moving regions](references/rig-review.md#measure-inside-moving-regions). Separate carrier motion from internal motion, appearance and the timing of dependent parts. Compare directional texture and repeat timing across cycles. Check apparent jumps against adjacent frames. Turn reliable measurements into [editable controls](references/rig-sdk.md#use-a-measured-signal).

For every reference, [inspect changing properties](references/rig-review.md#inspect-changing-properties) before choosing a technique. Identify the driver, followers, invariants and order of events in the pictures. Check small marks separately from the surface carrying them. Compare both edges of each moving part before choosing translation, [shared boundary stretch](references/rig-sdk.md#stretch-adjacent-shapes) or optical drag. Test the specific relationship in the brief with a crop, color target or custom measurement when the automatic signals miss it. Verify flagged and unmeasurable frames by eye at source speed and on adjacent exposures.

For distressed film, smears, kinetic typography, wavy lettering or warped vector artwork, use [distort type and vectors](references/rig-sdk.md#distort-type-and-vectors). Fit live text before warping, keep fractional fps and render the saved graph without an external finish.
For kinetic type, [inspect individual strokes](references/rig-review.md#inspect-letter-motion) before matching the texture. Measure width, movement and edge softness independently. Test a [per-letter delay](references/rig-sdk.md#stagger-the-letterforms) in both directions and at zero when the letters change shape in sequence.
For a wet print, compare [ink coverage and edges](references/rig-review.md#compare-ink-and-smear) through both reversals. Use [directional impressions](references/rig-sdk.md#directional-ink-trails) for the drag behind a readable text or vector face.
For source timing, repeated exposures and abrupt changes, use [frame keys and holds](references/rig-sdk.md#frame-keys-and-holds). Inspect the timing comparison alongside the rendered poses.

For editable .themes rigs including 3D path extrusion use [rig SDK](references/rig-sdk.md). For reference matches [render, inspect and revise](references/rig-review.md). Checkout: `bun run themes-rig`. For new browser animations and 3D use `themes_sdk` (via `themes_access_catalog` and `themes_access_tool` on short lists). For generated assets use themes_list_models. For source-led movement read image-video-production.
# Choreograph graphic layers

When native effects fall short, identify the missing operation and follow [programmable effects](references/programmable-effects.md). Use procedural geometry for motion, SkSL for pixels or an explicitly regenerated Python source for simulation. Keep inputs editable, compare the rendered result with the reference, revise and reopen the selected project.

Choose the first readable frame and the last frame that must remain still. Work backward to the entrance. Give each graphic a reason to move, an anchor and an exit relationship to the next shot.

## Block three layers

Place hero, explanation and atmosphere on separate editable layers. Attach annotation to the measured surface or feature and track a consistent offset. Use a fixed screen anchor for reading. Choose a reveal that expresses the idea. A wipe along a seam can explain assembly. A growing diagram can show quantity. A stationary title can frame a moving subject.

## Choose a move by what the viewer should notice

For an original sequence, find a shape or behavior that belongs to the subject. Try two ways to carry it into the next beat. Test the hardest transition in motion with real copy and the intended sound before extending it across the film. Preserve an approved treatment.

| Job | Construction | What to tune and inspect |
| --- | --- | --- |
| Show what changed | Hold the common letters or UI features in place. Mask in only the changed span. | Lock baseline and optical center. Reserve the wider layout so unchanged words stay put. |
| Explain a mechanism | Let the moving part uncover a section view, then pin the callout at contact. | Bind mask travel to the part. Check for a premature reveal and drift on the return. |
| Connect two scenes | Match a real contour, such as the inside of a dial and the opening of a lens. | Align center, apparent radius, stroke weight and velocity through the join. Inspect the intervening silhouettes. |
| Show a quantity | Drive the mark and live label from one data value on a fixed scale. | Keep units visible. Avoid overshooting the measured value. Verify the final number and the time left to read it. |

Keep anchor, travel, stagger and settle editable. Compare a weak transition with a direct cut at the same timing and audio. Favor the faster read that preserves the next beat.

At 30 fps, reveal “LOCKED” as a bolt slides. Clear the last letter and click at contact on frame 90. Hold the mask through frame 121 even on rebound. Scrub back to verify.

For rounded rims, contrasting edges and walls, softer contact shadows, spatial gradients or batched disks, read [surface materials](references/rig-sdk.md#shade-a-solid-in-space). Inspect the brightest area and the darkest contact in adjacent frames.

For independent layers that cross, orbit or cast shadows, use [shared depth and camera controls](references/rig-sdk.md#share-depth-cast-shadows-and-animate-a-camera). Use one scene name, one camera and a receiver. Check the parallax and the shadow with a real render.

For projected circles (affineDisk), 3D cables, braids and knots (sweep), wire meshes (stroke), radial limits (clampRadius), fitted widths and gaps (fitIntervals), wave frequency, amplitude, intersections and soft masks see [rig SDK](references/rig-sdk.md). See [examples](examples/path-studies.mjs) and discover [path rigs](references/path-rigs.md) via `themes_animation_discover` category `preset`.

## Keep one object in view through a transformation

When the brief says one thing becomes another, prove the change on one prominent moving subject before adding the crowd. Find a distinctive corner, seam or reflection on the source. Mark its position, size and rotation in consecutive frames. Continue that path through the change. With baked footage, isolate the moving piece or replace it under a matched silhouette so the original cannot keep flying behind its double.

Draw three poses at the same moving pivot. Start with the source contour. In the middle, keep the recognizable edge while the new structure unfolds from it. Finish with a clear silhouette that moves under its own power. For example, a folded metallic strip can unwind into a wheel. Its polished edge becomes the rim, its crease turns into a spoke and its spin drives the roll. Deform the same surface or hinge connected parts. Crossfading two complete drawings loses the moment of change.

Carry the material through the bend. Sample the source's dark face, lit face and brightest glint. Let the glint travel across turning planes, with occlusion and foreshortening at the fold. Match the footage's edge softness and motion blur. Check against the destination art too. A flat fill with a uniform outline can look pasted onto a reflective scene.

For a close flyby, offset the path from the optical center. Project size and lateral displacement from the same decreasing camera distance. Let the near edge sweep beyond the frame while still accelerating. Keep a readable pose before the crop. Vary the depth, bank and arrival of followers so the lead stays easy to track. Check the lead alone, then restore the group.

## Animate and measure a pass

Open [the editable fold and flight example](examples/flyby.html) locally. It uses the installed plugin's [studio.js](../themes-mcp/scripts/studio.js). Inline that script for a standalone project. Sample from the absolute delivery frame so scrubbing and mask export reproduce the same pose.

- `ThemesStudio.hinge(from, to)` takes two matching arrays of local pixel vertices. The first two vertices define the same fixed crease in both poses. Call the returned function with `{angle, progress, distance}` for the fold in radians, interpolation from 0 to 1 and camera distance in local units. Draw its projected `points`, shade from `normal` and sort panels by increasing `depth`. Keep the geometry in front of the lens.
- `ThemesStudio.flyby({from:[245,314], to:[1750,264], endScale:7})` returns a sampler. Feed it linear time from 0 to 1. Translate by its x and y, then scale by its scale. Divide the starting hinge distance by that scale. Tune the endpoint until the last corner clears the crop. Avoid a second ease on the exit.

Render the same geometry as an isolated white lead on black at delivery size and cadence. Keep visibility, crop and timing identical. Remove followers, text, bloom and shadows. Check the matte against the composite. The example exposes `drawFlight(frame, true)` for the matte at frames 0–89. Append `#still` to stop its playback clock.

From the installed plugin root with Node 22+, FFmpeg and ffprobe, run the fold and approach separately. Arguments are the local matte movie, zero-based first frame, frame count and optional JSON.

```sh
S=skills/themes-mcp/scripts
node "$S/check-silhouette.mjs" lead.mp4 0 33
node "$S/check-silhouette.mjs" lead.mp4 32 58 '{"exitEdge":"right","minChange":0}'
```

Read `result` locally. The emitted `input` is also a complete read-only `themes_validate_motion` request. Exit codes 0, 1 and 2 mean clean measurements, flags for inspection and invalid or missing evidence. Use 3–300 consecutive frames. For a trimmed matte add `offset` equal to its first source frame. The default grayscale threshold is 128.

The silhouette check compares centered, uniformly scaled 16×16 masks. It flags adjacent differences above `tolerance` (default 0.45, one minus intersection over union), insufficient change from the start (`minChange` defaults to 0.10), disjoint bounds and size jumps above 1.75×. Set minChange to 0 for rigid travel. Rotation and wing beats can change the mask. Inspect flagged frames before deciding on a repair.

For a pass, set `exitEdge` to left, right, top or bottom. Include at least five uncropped approach frames and a clear frame after exit. Size is the square root of bounding box area. It must grow by `minGrowth` (default 1.2×) with a faster positive rate in the second half. At the last visible frame the lead must still touch the intended edge, with at most a quarter of its pre-crop extent remaining along that axis (two-pixel floor). A deliberate fade or occlusion needs separate judgment. For a fold without a pass, omit exitEdge and end before clipping.

### Check the change, wingbeat and music together

For a winged transformation, work backward from a specific sound. Choose when the near wing will hit the crop and when the lead must clear the next line of text. Leave time for a complete open–fold–open stroke between recognition and cropping. Start with one moving shard the viewer can already see. Let its facets divide around a shared crease. Carry a bright seam into the wing vein. Match the lead's material to the plate and let the other pieces arrive at different depths.

Have the hinges draw the outside edges. Moving highlights inside a rigid filled butterfly leaves the silhouette frozen. In the example, frame 32 is open, 42 is narrow and 52 is open again. The camera keeps closing throughout. Try a hinge swing from 0.14 to 1.16 radians. Inspect the full-size and phone-size picture. Give the near wing enough screen area and speed to feel close.

Run the first command on a local movie or M4A with the full delivery clock. Choose an audible attack before animating. Run the second on the example matte. The third illustrates a separate shot with a matte starting at delivery frame 300 and a preselected cue at 11.87 s. Substitute your actual frames, cue and intended edge.

```sh
node "$S/check-silhouette.mjs" --cues mix.m4a 9000 15000 30
node "$S/check-silhouette.mjs" lead.mp4 0 90 '{"exitEdge":"right","transformEnd":32,"wingbeats":1}'
node "$S/check-silhouette.mjs" shot.mp4 0 90 '{"offset":300,"exitEdge":"right","transformEnd":332,"wingbeats":1,"timing":{"event":"firstClip","cueMs":11870,"clearBy":374}}'
```

- **Transformation.** Start on the source. Set absolute `transformEnd` to the resolved pose before the first wingbeat. The endpoint masks must differ by at least 0.30. Among cells that differ, two consecutive intermediate frames must show 15–85% of the change. Advances above 60 percentage points per frame or retreats above 20 from the high point need inspection. Check the named source corner in the picture. An outline cannot establish identity or rule out a double underneath.
- **Articulation.** Set `wingbeats` to the required count. Starting at transformEnd (or the first sample for flight alone), the upright lead's width relative to height must contract at least 30% from both surrounding opens. Each pose needs two frames. The folded mask must differ by at least 0.20 from both opens. The checker ignores crops. Inspect very small subjects, large rolls and oblique views manually. Rigid rotation can mimic a flap.
- **Timing.** `--cues MIX START_MS END_MS FPS` scans up to 12 seconds for waveform attacks. Listen to distinguish music from speech or effects. Fix `cueMs` on the delivery timeline, never the nearest peak after rendering. Choose `firstClip` or `firstAbsent`. Positive `offsetFrames` deliberately delays the picture. Positive `deltaFrames` means late against that plan. Default `toleranceFrames` is 2. Optional `clearBy` is the first absolute frame that must be clear. Recheck against the final mix.

For [motion review](../motion-review/SKILL.md), attach `input` as `current.silhouettes` where supported. Keep the full-track findings. Compare `approach` after the transformation when unfolding affects size. Inspect `unconfirmedReopen` against adjacent frames. A single open frame before the crop cannot confirm a complete stroke.

No isolated matte means no verified silhouette result. Inspect the composite at speed and step through the last visible and first absent frames. Confirm the same material, feature and intended motion by eye even when measurements pass.

## Build the clock

At 30 fps, three groups with eight frames of travel and a three-frame stagger settle after fourteen frames. If the read must begin on frame 40, start at 26. Test one group with a quick pickup and quiet landing. For a ten-frame reveal try position progress 0%, 56%, 84%, 97%, 100% at frames 0, 2, 5, 8 and 10. Adjust by perceived distance and mass. Respect grapheme clusters and reading order. Preserve brand proportions and required copy.

Use themes_animation_discover for current editable presets and fields. Keep text live, retain source handles and use the same rig identifiers for revisions. Follow the connected Themes MCP instructions for control availability. Preserve a continuous move across a cut when the title is part of the world. Screen titles may remain locked.

## Repair

When the words arrive late, reduce stagger or group by sense before shortening the hold. When the scene feels noisy, remove a secondary entrance. Check bounding boxes at maximum scale, opacity during the whole read, edge ringing, baseline drift and playback at final size. Changes to timing require a new listening pass.

## Check the result

Sample the actual animated property through the hold with themes_validate_motion. Check the final glyph bounds, overshoot, first recognizable frame and contrast over moving picture. Confirm the competing accents with themes_film_analyze_attention.

Example for `themes_validate_motion` with illustrative data

```json
{"fps":30,"checks":[{"kind":"settling","label":"title opacity","firstFrame":38,"samples":[0.8,0.98,1,1,1],"target":1,"byFrame":40,"tolerance":0.01}]}
```

Use measured tracks or clearly identified planning estimates. Only the supplied intervals and properties are checked. Report missing evidence. Keep approved material and scope intact. For revisions inspect the affected frames and adjacent action, make the smallest authorized repair and replay at speed. Review alone does not authorize production or publication.

## Inspect the rendered relationship

Anchor the graphic and hero separately with themes_track_subject. A screen-fixed super can have a large residual against a moving world. Judge it in screen space. For a world-locked callout compare motion against its attachment plane instead. Remove secondary animation if it steals the reading window.
