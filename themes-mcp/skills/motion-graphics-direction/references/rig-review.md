# Match a moving reference in an editable .themes file

For distressed film, smears, kinetic typography, wavy lettering or warped vector artwork, use [distort type and vectors](rig-sdk.md#distort-type-and-vectors). Fit live text before warping, keep fractional fps and render the saved graph without an external finish.

For THEMES01 projects containing an adcut-composition/v1 document, use readRig and saveRig below. They preserve the original media and project history.

Use [the builder](../scripts/rig-sdk.mjs) and [the review tool](../scripts/rig-review.mjs). The plugin bundles the editor’s project reader, Fields evaluator, Inter fonts and Skia software rasterizer. Use Node 20+ with FFmpeg and ffprobe on PATH. Run the review command below directly. No separate renderer install, checkout, browser, local server or environment settings are needed for ordinary 2D rigs. Ignore legacy themes-render commands on PATH. For a standalone silent render run `node "$S/scripts/rig-render.mjs" Copy.themes Preview.mp4`. Use fresh file names.

The bundled path supports visible 2D shapes, embedded still images, simple text, Fields and [3D sweep scenes with shared depth, cameras and cast shadows](rig-sdk.md#share-depth-cast-shadows-and-animate-a-camera). Editable hidden path and mask guides still drive the graph. Audio, footage, imported model scenes, effect stacks, compositing masks and project choices require the full renderer. An explicit THEMES_RENDER_BIN selects that renderer for both I/O and playback. If unavailable, identify the unsupported layer and report the gap. Do not install anything without permission or describe geometry checks as a render.

1. Inspect the actual reference. For pixel tracking use [videoFrames and regions](../scripts/rig-measure.mjs) below. Find the composition bounds, fps, extrema, holds, reversals and disappearing contacts. Use the matching excerpt at source speed. Record several frames including an extreme and a return. Decide what should still work after a guide edit.
2. Make an editable first pass. **Track the driver. Compute the followers.** For a moving group, extract one translation or guide motion. Apply that before sampling its effect. A stack of per-frame follower keys may look perfect and fail the first unseen guide edit. Verify one by moving the original guide on a copy, at the same frame. If the response stays behind, repair the dependency before polishing the look.

   Copy the whole result including the saved panel and keys. Leave original files intact. Keep each iteration reproducible.

```js
// Save as build.mjs beside the input. Pass this skill's absolute directory as argv[2].
import {pathToFileURL} from "node:url";
import {resolve} from "node:path";
const script = name => pathToFileURL(resolve(process.argv[2], "scripts", name+".mjs")).href;
const {rig} = await import(script("rig-sdk"));
const {readRig, saveRig} = await import(script("rig-review"));
const input = "Sketch.themes";
const doc = readRig(input);
const layers = doc.compositions[doc.rootCompositionId].layers;
const r = rig(doc, {id:"study"});
const guide = layers.guide; // substitute a real source ID
guide.hidden = true;
const ink = r.path(guide.id).stroke(6); // build the requested effect here
saveRig(input, doc, r.build(ink, {animatePanel:true}), "Pass1.themes", [guide]);
```

The final array contains every source layer you changed, including any transform or morph keys. Omit it for unchanged sources. For each attempt rebuild from the original sketch or patch an existing saved control via keyRig. Use a fresh output name. A successful save keeps its .themes.json patch. If validation fails before saving, correct the graph and reuse that failed output name. Reopening the project for the render checks the saved file.

For an early look at expensive scenes, run `node "$S/scripts/rig-render.mjs" Pass1.themes Probe.mp4 --frames 0,30,60,30,0`. Choose zero-based indices within the composition. The short movie contains exactly those frames in order. The JSON lists raw RGBA hashes before compression. Repeated frames should match on a reverse seek. Inspect a changed guide and a slider edit on reopened copies. Use the complete source-rate render for timing and final comparisons.

3. **Render and look before finishing.** Run the following with S set to this skill's folder. The tool reopens the project, renders the full motion, aligns by time, and writes a paired movie, a labeled frame index in review.json and a sheet with reference left and render right, in reading order.

```sh
node "$S/scripts/rig-review.mjs" Reference.mp4 Pass1.themes Review1
```

Check `review.json` under `timing`. The paired movie is measured on the render clock. `motion.csv` lists mean absolute luma change from the previous frame on each side. `referenceOnly` and `renderOnly` count changes above only one side’s threshold. Where flagged, view `timing.jpg` for the largest change in each direction and its immediate neighbors. Inspect holds and frame offsets even if spatial error is low. A cursor, film grain, guide or flashing selection can move while the artwork stays still. Verify with an artwork crop. Equal brightness, steady motion or a blank render can hide errors from this check. Use [frame keys and holds](rig-sdk.md#frame-keys-and-holds) when the source steps.

Open both Review1/frames.jpg and Review1/detail.jpg with the image viewer. The second sheet shows frames near large image differences, listed under neighbors in review.json. Check whether the cause is real motion or just editor overlays. Inspect the actual pixels. Compare silhouette, center, edge clearance, counts, gradients and timing. A successful export, numerical score or graph evaluation alone cannot confirm a match. Check playback at 1× when available. For a close look, extract adjacent frames from the paired movie around the worst miss. For example use `ffmpeg -v error -i Review1/comparison.mp4 -vf "select='between(n,47,49)',tile=1x3" -frames:v 1 Close.jpg` and view Close.jpg.

4. **Fix and rerender.** Name a visible error with its time and direction. Correct the shared cause in the rig, keeping controls live. Render a fresh Pass2 and inspect its sheet at the same times. Repeat while a material mismatch is improving. If a change makes the rest worse, keep the stronger pass. Stop when the requested behavior and visible motion agree across the shot, or report the specific persistent gap after testing alternatives. Preserve first and best files. Check an unseen guide edit and a backward seek. Never use the reference frames as the finished render.

To compare an existing movie without rendering again, import compareRig from the same module and call `compareRig("Reference.mp4", "Review1.mp4", "Detail", [47,48,49])`. Use matching duration and composition crops. The optional frames are zero-based render indices. Do not stretch the time axis.

In the handoff distinguish actual viewed frames, full-speed playback and editor interaction. Identify which correction worked, the remaining discrepancy and the best editable file. Keep the comparison available for review.

## Verify a saved control in the editor

When the editor is available, open a disposable copy, select the rig layer and open Motion rigs. Pause at a frame with a visible response. Drag the numeric value horizontally and hold it. Compare the canvas before, during and after release. Alt gives finer movement. Check the numeric value and the picture independently. A label can move while the canvas stays frozen.

Undo once, then repeat the drag and press Escape before releasing. Both should restore the starting image. Make a fresh edit, save and reopen, and check the same frame and nearby keys. Report which controls you actually dragged. If only the offline renderer is available, verify changed project copies through it and identify editor interaction as untested.

For dense geometry compare separate crops of a crossing, the outer silhouette and a stationary patch. Background changes can dominate a whole-frame difference. Check adjacent frames on both sides of the largest discrepancy, including reverse playback. Preserve the first render and the revision even if the new shading gets worse.

## When the render disagrees with the geometry

- Missing handles or labels can be a paint order issue. For a ring behind its controls use `r.build(ink, {index: 0, animatePanel: true})`. Confirm that each dot stays visible on the painted stroke.
- If `visual_raster_budget_exceeded` appears near a straight pose, inspect the offscreen bounds. A circle through three nearly collinear points can have an arbitrarily large radius. Build a bounded arc around the visible anchors from signed curvature and arc distance. At zero curvature use the straight tangent. Rerender on both sides of the transition.
- For a flickering dot grid, measure the visible edges on small and large dots. Preserve a single live grid of centered sprites where possible. A hand-built geometry preview can miss a texture stretched from a tiny source.
- Check depth ordering at the instant a loop turns edge-on. A matching outline can still put the wrong color or segment in front. Compare neighboring frames and the opposite turn.

## Measure the moving guide without extra packages

Use [rig-measure.mjs](../scripts/rig-measure.mjs) for footage in composition coordinates. It decodes one RGB24 frame at a time. No Python or separate vision library is required. Pass an optional fps to match the project and use the same crop throughout. Rotation metadata is ignored. Measure only the driver. Keep the response live in Fields.

```js
const {videoFrames, regions} = await import(script("rig-measure"));
for await (const frame of videoFrames("Reference.mp4", {fps:30})) {
  const blue = regions(frame,(r,g,b) => b > 120 && b-r > 80, {minArea:12});
  console.log(frame.index, blue[0]);
}
```

Each region has a pixel count, centroid and exclusive right and bottom edges. Color thresholds depend on the clip. A hole, asymmetric arrow or cursor biases a centroid. For a complete circle, use the midpoint of the outer edges. When clipped, fit the visible arc. Regions sort by area and can merge when marks touch. Track identity by proximity to the previous center across frames and check switch frames visually. For a color ramp, access frame.rgb directly at offset 3*(y*frame.width+x).

For an elongated mark pass `{minArea:12,axis:true}`. The region's `axis` is the major axis in canvas degrees from +X, modulo 180°. A symmetric region returns null. `confidence` measures elongation from 0 to 1. Check the arrow tip or another asymmetric landmark to resolve direction. A jump from +89° to −89° can mean a 2° turn. Compare the same color mask on both renders across a target switch. Use the measurement to tune the live turn response. Avoid baking the measured rotation into a follower.

For evenly ordered strokes, sample a strip away from the cursor. Compare each center and consecutive gap at rest and at maximum compression. Merged strokes lower the visible count. Keep the independently measured pointer position and verify its error separately if fitting a response from the gaps. For repeated intersections, check the projected dots against both painted wires through the back-to-front transition.

For a color mismatch, measure decoded RGB at the background and the quarter, half and three-quarter positions of a wide shape. Avoid the outline, editor handles and center guide. Check the actual export before changing the ramp. A near-black background error affects almost the entire frame. Compare object positions separately. Report a failed render as an attempt even if no comparison exists, then compare the first playable pass and the revision.

For projected patterns compare the silhouette, each color and the highlight separately. Register the face corners before fitting dot size. Compare the angular motion of two adjacent rings, including which way they turn. For tangent circles, check the gaps and overlaps when the size ratio reverses. Use a single driver for the family, derive the child centers and radii, and scale line weight with the parent diameter if the fine rings look too bright. Match the source's repeated frames before changing speed.
