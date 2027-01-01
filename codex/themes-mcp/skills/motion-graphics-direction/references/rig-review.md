# Match a moving reference in an editable .themes file

## Full inspection suite

Use this loop by default for imports and reference matching. Simply opening a project does not start a render or a provider job.

1. Identify the exact reference, saved revision, disabled guide, source timebase, edits, soundtrack and delivery size. Watch the full sequence with sound at speed. For hosted sources start with `themes_inspect_media` overview and its motionSheet. Use get_timeline, get_frames and get_audio or get_sync_window at joins and anomalies. Check capabilities and use the analysis bundle for measurements. Retain sourceSha256, coverage and job IDs. Follow the production guide inspection, analysis and review topics. Keep local originals local.
2. Run the review command below or call `compareRig(source, render, newFolder, [], {project: archive, ranges: [[0,48],[48,96]]})` with actual zero-based, end-exclusive shot ranges. Group more than 24 ranges into separate reviews. The whole export is scanned even when ranges focus the detail sheets. Check motion, holds, timing, stroke tracks, moving regions, peaks, closeups, fidelity and native in review.json. Resolve unaligned inputs on the source clock before comparing. No resizing or time stretching to claim equality.
3. Inspect both the peak block and worst mean error per shot. Each native detail PNG shows original, candidate and 3× absolute difference with the surrounding frames. Trace missing highlights, shadow detail, dim halos, color bias and contours back to the native layer. Check blur direction, exposure spacing, clipped letter outlines and secondary particles even in low-error regions. Check pathRisks for keyed vector upscaling. Isolate the layer and inspect at peak scale. Raise drawing resolution behind explicit size keys only after checking stroke widths, bindings and design coordinates. The estimates omit parent transforms, expressions and overshoot.
4. Include an independent vision pass when authorized. Check existing receipts first. For hosted media use `themes_cinematic_scene` plan_verification and `themes_analyze_reference_video` with mode full, visualReviewer, an owned synchronized left/right comparison, a unique idempotencyKey and maxChargeUsd. Omit notes and questions. Use `themes_review_video` for an approved brief or synchronization rubric. For local movies prepare only approved excerpts via prepareReviewPair below. Use the authorized video inspector or provider with the exact model ID. Prefer independent reads by `google/gemini-4-neon` and `google/gemini-3.8-flash` when both are authorized. No provider transfer or charge without consent for the material and total budget. Keep a shared spend ledger including retries. Stop on uncertain charges, missing credentials or unsupported models. Never substitute a reviewer. Record skipped or partial coverage and continue local checks.
5. Verify reviewer claims on the full-resolution originals and neighboring frames. Repair the editable source, render again and check the same locations and the whole sequence. Reopen, change representative text, handles, rig and effect controls, check dependent and independent layers, then undo. Run compareDelivery on two independent exports and separately against the source. Report sound, decoded frame differences, incomplete checks and remaining visible gaps. A model verdict or a clean tile report cannot establish identity.

`prepareReviewPair(source, render, newFolder, [[12,36],[90,114]])` from scripts/rig-review.mjs creates a silent, local-only comparison and a frame map. Use the returned SHA-256 and exact intervals to bind a receipt. The reference is on the left. The output plays at 8 fps so fast transitions survive sampling. Never send a whole movie on approval for excerpts.

For distressed film, smears, kinetic typography, wavy lettering or warped vector artwork, use [distort type and vectors](rig-sdk.md#distort-type-and-vectors). Fit live text before warping, keep fractional fps and render the saved graph without an external finish.

For THEMES01 projects containing an adcut-composition/v1 document, use readRig and saveRig below. They preserve the original media and project history.

Use [the builder](../scripts/rig-sdk.mjs) and [the review tool](../scripts/rig-review.mjs). The plugin bundles the editor’s project reader, Fields evaluator, Inter fonts and Skia software rasterizer. Use Node 20+ with FFmpeg and ffprobe on PATH. Run the review command below directly. No separate renderer install, checkout, browser, local server or environment settings are needed for ordinary 2D rigs. Ignore legacy themes-render commands on PATH. For a standalone silent render run `node "$S/scripts/rig-render.mjs" Copy.themes Preview.mp4`. Use fresh file names.

The bundled path supports visible 2D shapes, embedded still images, simple text, Fields and [3D sweep scenes with shared depth, cameras and cast shadows](rig-sdk.md#share-depth-cast-shadows-and-animate-a-camera). Editable hidden path and mask guides still drive the graph. Audio, footage, imported model scenes, effect stacks, compositing masks and project choices require the full renderer. An explicit THEMES_RENDER_BIN selects that renderer for both I/O and playback. If unavailable, identify the unsupported layer and report the gap. Do not install anything without permission or describe geometry checks as a render.

1. Inspect the actual reference and [measure what changes](#inspect-changing-properties). For pixel tracking use [videoFrames and regions](../scripts/rig-measure.mjs) below. Find the composition bounds, fps, extrema, holds, reversals and disappearing contacts. Use the matching excerpt at source speed. Record several frames including an extreme and a return. Decide what should still work after a guide edit.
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

When the editor is available, open a disposable copy, select the artwork or rig layer and open **Properties → Composite → Effects**. Pause at a frame with a visible response. Drag the numeric value horizontally and hold it. Compare the canvas before, during and after release. Alt gives finer movement. Check the numeric value and the picture independently. A label can move while the canvas stays frozen.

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

## Inspect changing properties

Start with the reference alone. Name a visible change and what should stay fixed. Watch for a return, a hold and a change of direction. Check the marked frames and their neighbors to decide what drives the effect. Run from this skill folder with a private output directory.

```sh
node ../themes-mcp/scripts/observe-video.mjs source.mp4 scan overview
node ../themes-mcp/scripts/observe-video.mjs source.mp4 scan properties '{"box":[0.1,0.1,0.8,0.8],"focus":["spacing","area","count"]}'
```

The overview proposes changing signals, peak times and active regions. In `properties`, check the full `motionProperties` and its trace. Choose the next measurement from what you see.

- For rigid movement compare `x`, `y`, `width`, `height`, `area`, `elongation` and `axis`. Inspect the silhouette before calling a width change a stretch. A principal axis repeats every 180°. A square's `squareAxis` repeats every 90°. A disk may have no measurable orientation.
- For arrays, contours and contacts check foreground `presence`, `count`, `sizeSpread`, nearest-center `spacing`, `gapSpread`, `holes`, `holeFill` and `holeWidthSpread`. Merging can change component counts. Enclosed spaces may remain visible. A component does not establish the identity of an object.
- For lighting, texture, reveal and color changes inspect `contrast`, `light`, `detailX`, `detailY` and the RGB means `red`, `green`, `blue`. Inspect `local` even when global values hold still. Its boxes and activity peaks track changed pixels, which may come from a camera, cut or overlay.
- Use `focus` to force a check even for an invariant or an invisible feature. Use a normalized `box` of [left, top, width, height] for clutter or small features. To isolate a color for geometry use `"target":{"color":[20,120,240],"radius":35}` in RGB units. Color and detail still cover the crop. When very thin outlines or guides cause apparent differences, repeat with an isolated color and check neighboring frames. The paired movie uses a 320 px long edge per side. Inspect the originals for finer detail. Repeat the measurement over each distinct shot.

**Separate small details from the surface carrying them.** The local RGB report lists `layers` for persistent color groups. Compare a plane and its arrows, an outline and its junctions, or a gradient and its tip independently. Start at each group's `worstVisible.index` and check adjacent exposures. For a single source use `peakFrame`. In `properties.json`, `rows[0][i].layers[name]` gives the reference and paired render area fractions, normalized centers of retained components (y down), raw counts and pixel overlap. Mean overlap averages intersection over union over qualifying samples. Missing groups are below the size or persistence threshold. A color group can include several objects, a selection handle or a compression fringe. Use `target` or crop before assigning it meaning.

If a thin guide splits a dot, repeat with `{"bridge":2}`. The additional `bridgedCount` joins same-color runs across gaps of up to two analysis pixels horizontally or vertically. Compare `countDisagreements` with `bridgedDisagreements`. Raw counts, overlap and centers stay unchanged. Inspect a close-up before attributing a difference to a guide. Bridging can join real neighbors. Use 0–4 pixels and check the analysis scale. For changing intersections, move a contour in the reopened project and verify the corresponding contacts actually appear or disappear.

### Check repetitions and jumps

In the local inspector, `recurrence.reference` and `recurrence.render` independently suggest a repeat interval from changing channels, using only requested channels if you specify probes, sequences or focus. Compare `ms`, `from`, `to`, `signals` and overlap `pairs`. A proposal requires two cycles of coverage, a departure, a return and consistent timestamps. `samples` counts measured steps, not source frames when striding. `normalizedError` measures average disagreement in standard deviations, capped per sample. Verify both seams, opposite directions, partial cycles, asymmetric details and held frames visually. Symmetry may halve the proposed interval. When `picture` evidence is present, compare the mean absolute RGB difference at each multiple over the same starting frames. If `picture.closer` gives a frame, compare it with `from` and `to` before looping. For example, bright area can repeat while the leading color is still on the opposite side. The crop may include unrelated motion. A longer candidate with partial coverage is a review cue only. A null result is inconclusive. Use a custom probe for a single repeating part under a drifting camera. For wrapped angles use sine and cosine probes. Channels with missing samples or cyclic units are skipped. Check continuous movement separately from a discrete change like a state switch. Mark the last exposure before each jump for [mixed interpolation](rig-sdk.md#use-a-measured-signal).

### Measure inside moving regions

Start with the question that distinguishes two plausible rigs. Does a pattern travel over a moving surface, does the surface carry the pattern, or does the pattern simply brighten? Look at source frames around a start, stop and reversal. Measure the driver and the visible response independently. A color class is a group of pixels and can mix several objects.

Compare `gradientX` and `gradientY` separately at matched times. Each measures mean absolute channel difference along one axis per registered grid step. Horizontal streaks can retain strong Y variation when X variation collapses. Compare like windows across panes, since the grid aspect, lighting and contours affect both measurements. Inspect a tight interior crop as well as the whole object. Keep guides, selection handles and unrelated color out of that crop. If an error vanishes with a cleaner crop, verify it before editing the artwork.

The default `inside` region fits the significant foreground bounds on each exposure. It registers them to a 48 × 32 grid, removing translation and changes of extent. Check `rows[0][i].regions.inside.box` in crop fractions. Unstable bounds can create spurious motion. Use a stable color target to define the carrier, or specify a frame-relative box when the silhouette is unreliable. Paired reviews fit each pane separately. Inspect the absolute placement too. Rotation, perspective, lighting and occlusion can all change the registered picture.

```js
const options = {
  regions: [
    {name:"core", follow:"largest", box:[.2,.2,.6,.6]},
    {name:"rim", follow:"largest", box:[.8,.2,.2,.6]},
    {name:"scene", follow:"frame"}
  ],
  focus:["core.change","rim.detail","scene.light"],
  sequences:[["rim.detail","core.detail"]]
};
const scan = inspectMotion("source.mp4",options);
console.log(scan.timing, scan.findings, scan.inspect);
```

Pass the same options to `compareRig`. Import these functions as below. Up to eight named regions replace the default. Include `{name:"inside"}` to retain it. Boxes are normalized within the selected bounds. Choose `foreground` for the whole arrangement, `largest` for a dominant component or `frame` for a stationary crop. The largest selector abstains on near ties. Verify identity through crossings. A local JS `locate({components,width,height,index,ms,pane,rgb})` can instead supply any normalized [left, top, width, height] or null. Example uses include a joint between parts, a specular highlight or a moving empty gap. Estimate the locator independently on each side. Local functions cannot be passed through CLI JSON.

- Read region `left`, `top`, `width` and `height` against `edgeX/Y` and `spreadX/Y` (center and spread of visible detail within the box). Compare edge pairs in the original to distinguish expansion from travel.
- Compare `light`, `contrast`, `chroma`, `detail` and frame-to-frame `change`. Interior color can move even with fixed geometry. Hosted `motionSheet.properties.interior` uses grayscale. Confirm color with the local RGB trace.
- `dx` and `dy` describe small matched movements in region fractions per sampled step. `drift` measures disagreement between those vectors. `residual` measures remaining grayscale error in matched patches. The matcher accepts mutual, distinctive matches up to two grid cells per axis. Fewer than three leaves movement unresolved. Check match counts. A blank trace is not zero movement. Use contiguous windows per shot, increase spatial detail with a tighter box and preserve source cadence.
- For another property, a probe receives `regions.core` with normalized `data`, `previous`, `width`, `height`, `channels`, and accepted `vectors` (x, y, dx, dy, error). Check for missing samples. The full input is still available for precise edges. Compare independent channels for cause and response before [building an editable signal](rig-sdk.md#use-a-measured-signal).

**When the effect depends on a different relationship**, write a local probe for it. For example, the empty space between two shapes may change even if their centers keep the same separation. Use the same measurement and units on both sides. In a local module beside this skill's SKILL.md, with your own input files and a new output directory, run

```js
import { inspectMotion } from "./scripts/rig-inspect.mjs";
import { compareRig } from "./scripts/rig-review.mjs";

const options = {
  focus: ["spacing"],
  probes: {
    gap: {
      unit: "crop width", tolerance: 0.01,
      measure({ components, width }) {
        const pair = components.filter(c => c.area > 10).sort((a,b) => a.x - b.x);
        return pair.length === 2 ? (pair[1].left - pair[0].right) / width : null;
      },
    },
  },
};
console.log(inspectMotion("source.mp4", options).properties);
const report = compareRig("source.mp4", "render.mp4", "Review2", [], options);
console.log(report.motion.findings);
```

Each probe receives the current crop's RGB bytes, previous sampled bytes, mask, components, holes, width, height, index, ms and pane (0 reference, 1 render). Return a finite number or null when ambiguous. Supply a positive tolerance in those units and an optional wrapping period for angles. Measure vectors as separate components. Only use trusted local functions. The JSON command accepts data alone.

For timing, define several probes in spatial or causal order. For example, with three brightness probes named left, middle and right, add `sequences: [["left","middle","right"]]`. Start at rest and isolate one event per window. Timing uses the first two consecutive samples at least halfway from the initial value to the largest departure. Read the signed intervals and check for simultaneous, forward, reverse, mixed or unresolved order. A positive comparison lag means the render trails the reference. A missing lag estimate is inconclusive.

**Read the evidence.** Paired review writes `review.json` under `motion`, the sample traces in `properties.json` and, when there are candidate frames, a paired `properties.jpg`. Review the worst difference, fastest change, extremes and nearby frames. `within-floor` refers only to the measured quantity and tolerance. Check sample counts and paired coverage. Treat partial or unresolved evidence as a reason to isolate the feature, increase `edge` up to 512, or inspect the originals. Report any remaining uncertainty. Never infer visual equivalence from an empty list.

Frame indices are zero-based. The local pass uses source presentation times, or the render clock on an aligned pair. Check `coverage.stride` and `truncated`. Long clips are sampled to bound memory. Repeat with `startFrame` and `frames` around short events until stride is one. A gap can hide an entire event. For repeated edges use `stroke_motion 0 60 0 480 y` with actual bounds to scan vertically, or use `x` for a horizontal scan.

### Inspect letter motion

Before drawing, run the bundled local inspector on the reference. Use a window containing one sweep and repeat on the return. This example measures frames 0–23 across a title from y=414 up to y=666, exclusive. Substitute the actual bounds. Use a separate directory for each movie.

```sh
node ../themes-mcp/scripts/observe-video.mjs reference.mp4 scan-ref letter_motion 0 24 414 666
```

From the motion graphics skill directory, the sibling script above returns a scan image and JSON tracks. `rig-review.mjs` also writes paired `strokes.png` and `strokes.json` automatically for up to 120 consecutive frames around a selected event. Read `strokes.startFrame` and `strokes.axis`. Override the scan direction with `axis` in the comparison options. For longer clips use additional windows of 1–240 frames. Count in decoded frames, including duplicates. Polarity is estimated per pane. To force dark ink on a light ground call `inspectStrokes(file,{dark:true})` in rig-measure.mjs.

- Read each strip from top to bottom in time. The strip runs left to right for x and top to bottom for y. Follow two edges of the **same** stroke. Parallel sloping edges indicate translation. Converging or diverging edges indicate width change. Fuzzier edges at fixed separation suggest blur. Check against the actual adjacent frames and counters. Merges, occlusion, rotation and moving baselines can mimic changes. These tracks follow visible segments, without assigning letters by OCR.
- The samples give half-contrast left and right positions, center, width and 20–80% edge softness. Scale x by sourceWidth / width for original pixels. Add startFrame to relative frame numbers. A missing track is unknown. Check first and last visible extents even if a trough is cut off.
- `phase` needs at least three ordered width minima. `detailTiming` independently estimates when horizontal detail recovers across eight equal bands. Its signed framesPerBand describes those bands, **never** a measured delay per glyph. Grain, color changes and a traveling blur can affect recovery. If the middle merges into the print, report the uncertainty and validate a trial delay visually.
- Check both the reference and render for the same order of narrowing, recovery and reversal. A correct exposure count or ink area cannot clear a static word. Use [stagger](rig-sdk.md#stagger-the-letterforms) and compare the same frames with delay zero. Inspect the saved output at speed too.

### Compare ink and smear

Use the same fixed crop and threshold in the reference and each revision. Keep the whole title band, including gaps and the ends. For bright ink on a dark background:

```js
const {videoFrames, inkProfile} = await import(script("rig-measure"));
for await (const frame of videoFrames("Reference.mp4")) {
  const {coverage,bands} = inkProfile(frame, {
    x:0,y:414,w:1080,h:252,threshold:68,bands:6,block:6
  });
  console.log(frame.index,coverage,bands.map(b=>b.contrastX));
}
```

Replace those bounds with your own composition pixels. Coverage is the fraction whose strongest RGB channel exceeds the threshold. Each vertical band reports coverage and mean absolute changes in brightness between neighboring block averages on each axis. A horizontal smear usually reduces contrastX more than contrastY. Compare when left and right detail trades places. A dense uniform rectangle can match coverage while losing the word. Inspect counters, ghost direction, edge breaks and spelling on adjacent frames. Compare the per-frame errors as well as averages. For dark ink, footage or large palette changes, use a custom foreground test instead.

For a color mismatch, measure decoded RGB at the background and the quarter, half and three-quarter positions of a wide shape. Avoid the outline, editor handles and center guide. Check the actual export before changing the ramp. A near-black background error affects almost the entire frame. Compare object positions separately. Report a failed render as an attempt even if no comparison exists, then compare the first playable pass and the revision.

For projected patterns compare the silhouette, each color and the highlight separately. Register the face corners before fitting dot size. Compare the angular motion of two adjacent rings, including which way they turn. For tangent circles, check the gaps and overlaps when the size ratio reverses. Use a single driver for the family, derive the child centers and radii, and scale line weight with the parent diameter if the fine rings look too bright. Match the source's repeated frames before changing speed.
