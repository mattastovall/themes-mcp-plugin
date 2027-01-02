# Open the native timeline

For every animation import or reference revision, run the [full inspection suite](../../motion-graphics-direction/references/rig-review.md#full-inspection-suite) before delivery. Run compareRig with shot ranges, inspect native error crops and sound, test edits and verify two exports. Run independent Gemini 4 Neon and Gemini 3.8 Flash reviews by default within sharing and cost limits. Repair visible misses and repeat.

An edit request takes priority over an earlier review, even inside timecoded feedback. Keep the whole requested sequence. A playhead or selection only sets focus. Review-only requests keep the review player.

## Local project in Codex

Local files take priority over hosted searches. Never call themes_open_workspace, gallery tools, or external Chrome for this route, including for connection checks or a refresh. A refresh alone does not open the file. For a named animation resolve its latest matching local .themes archive first.

**Live sync is the default for local projects in Codex.** Keep the native editor mounted across revisions. The agent publishes locally. Never send file paths, pairing contents or media to the hosted MCP.

Set L to the absolute path of `skills/themes-mcp/scripts/live-project.mjs` in this plugin. Use Node 22 or later. Run commands in the original working directory with the same Codex thread. Output is JSON.

1. Run `node "$L" current`. If the project matches, use its current archive as the edit source. Keep project, session and head.version from before the edit. Confirm the tab using the project heading's data-live-tab and view.tab. A local revision of zero is normal. Check for local edits first. A conflict requires user review before replacing work.
2. For an unlinked project run `node "$L" open "$FILE"`. This initializes an immutable local version or resumes the registered project. If already paired, reuse its tab. Otherwise open the returned **editorUrl** (http://127.0.0.1 on the companion port, /edit/project) in iab with visible=true. This serves the production native editor and local archive on the same origin. Pass the returned **descriptor path** to Choose project in the visible in-app editor via the file chooser. The descriptor is single-use and expires after five minutes. Never read, print or share its contents. Reuse a clean tab safely, preserve dirty tabs, and keep the linked tab visible. Opening a registered path resumes the published head. Publish a changed file explicitly.
3. Save each completed edit to a new .themes file, reopen the archive locally and check changed properties. Run `node "$L" publish "$PROJECT" "$BASE_VERSION" "$FINAL"` once for each verified version, including renamed outputs. Use the version you actually edited. Never publish scratch files or overwrite an immutable snapshot. On a stale base, inspect current and reapply changes. Do not blindly retry against a newer head.
4. On initial connection and every update run `node "$L" wait "$PROJECT" "$SESSION" "$VERSION"` with the returned version. Only displayed=true on the intended tab verifies presentation. Check the changed frame, layer and timeline in that tab. Keep the playhead, selection, graph and zoom unless asked to change them. Mark the tab as a deliverable. Keep it open. Never reload, reselect the archive, or launch another editor for a live update. Report queued, offline or conflict states accurately.
5. `status PROJECT SESSION` checks a particular view. `history PROJECT` lists versions. `attach PROJECT` pairs a new tab after a lost connection or from another conversation. The in-app Live button pauses, resumes, downloads versions and disconnects. Browser edits stay local. Save a draft and switch only at the user's direction. Download browser drafts before closing because they belong to that local origin. The companion listens on loopback only, stops on disconnect or after 30 idle minutes, and can be stopped with `node "$L" stop "$PROJECT" "$SESSION"`. Version history remains under ~/.themes/live-v1.

### Manual copy fallback

Use only for an explicit static copy or when pairing is blocked. Report that live sync is unavailable first. Treat an unlinked editor as a snapshot. Every later save invalidates the earlier open, including saves under the same name. A failed overwrite leaves the previous archive intact. Save to a fresh versioned path, read back the changed property, and use that successful output for every remaining step. Never select a scratch export by modification time alone.

1. After the last write run `node scripts/editor-file.mjs "$FINAL"` from this skill. Keep the returned absolute path and SHA-256. Confirm the requested change in the archive before opening.
2. Use the current conversation’s visible in-app browser (iab). Reuse a matching editor tab when safe. Otherwise open https://www.themegen.ai/edit/project with visible set to true. Preserve unsaved edits in other tabs.
3. Return a clean previous tab to the chooser, even for a same-name update. If edits might be lost, preserve the tab and use a new visible one. Use Choose project with the absolute local file through the browser file chooser. Keep paths and media off the MCP server. Wait for the filename and timeline to load. Verify duration, layer count and any requested focus. Inspect the affected frame or layer in the editor. Clear temporary search filters.
4. Run `node scripts/editor-file.mjs "$FINAL" "$PRE_OPEN_SHA256" "$VISIBLE_FILENAME"` with the exact heading read from the editor. On mismatch repeat from step 1. The check compares disk bytes and the heading. It cannot see a stale in-memory copy, so always perform the fresh selection and visual check. Mark that tab as a deliverable and link only the same verified path.
5. If unavailable, report the specific blocker and link the local file and editor. Do not switch browsers, upload or show a gallery. A bare editor URL opens a chooser and is insufficient evidence.

## Resolve the source

1. Resolve the original project, version and source files. Check existing receipts and local .themes files, including hidden working directories beside the current render. For a local review trace the manifest to its source folder and search its parent for sibling projects. Verify the source revision and duration before reusing an archive. For hosted work use themes_search_threads, themes_list_story_cuts and themes_get_story_cut. A local render does not establish whether a cut exists. A failed lookup is not an empty list.
2. For a matching saved cut call themes_editor_open with `{cutId, view: "timeline"}`. For requested movement focus use themes_inspect_motion first, then include expectedRevision and `focus: {movementIds, preferredDisplay: "sidePanel"}` from that revision. Show the widget and returned editorUrl. Use Expand for the full timeline. Verify the revision, duration and intended layers. Avoid duplicate cuts. Preserve explicit requests for a hosted destination and report access or transfer blockers.
3. For local work open the original .themes project in [Themes on this device](https://www.themegen.ai/edit/project). For a new conversion use the source project, animation code, artwork, sound and original clock. See the writer below. Open the result using the local route above. Keep private media local.
4. Reopen the archive. Check the first and last frames, all joins, sound sync, independent layers, key times and Bézier handles. On a copy move a key and change a handle separately. Verify the evaluated result changes inside the span and adjacent material stays put. Continue converting any baked elements from source. A render alone cannot recover original layer structure. If source is missing explain what is needed before changing the requested workflow. Never replace the editor with a review widget, themes_ask_motion_editor, themes_sdk example or an HTML imitation.

## Organize the timeline for the next editor

First follow [project architecture](project-architecture.md). Plan native scene precomps, reusable instances and tested drivers before generating layers. Apply this by default to new animations, imports and requested cleanup. Preserve useful existing names, rigs and IDs on revisions. Opening, showing or inspecting is read-only. Keep small single moves simple.

1. Map the story beats first. Give each major section a numbered, descriptive name and a matching colored composition marker at its first frame. Use the same color for related beats. Keep the master easy to scan in playback order. Keep score, dialogue, sound effects and disabled comparison references distinct from picture.
2. Use a scene precomp for a self-contained beat. Use a named offset null for related artwork within a scene. Nest a short, searchable `CTRL` null for each independently adjustable shared move. Place its pivot where the action turns. Set its span to cover the children, including anticipation and tails. Parent only the relevant roots. Preserve existing chains and paint order. Use nested compositions for reusable or self-contained scenes when isolation preserves blending, masks, timing and sound.
3. Put common animation on the actual driver once. Leave individual offsets, overlap, overshoot, text, shape paths and secondary motion on their own layers. Use neutral nulls for grouping already animated art. Never copy keys onto a parent while leaving the same motion on its children. If no common transform exists, name the keyed children directly. Never advertise an empty null as the source of existing keys.
4. Lead with the words a person will search for. For example, inside `02 Impact`, use `Squash / Top lettering`, `CTRL Blue burst`, `Blue burst / Ray 01` and `Follow-through / Right`. Use a common ` / ` prefix for sibling runs. Name assets by role and distinguish variants. Avoid tool IDs, opaque counters and one precomp per layer.
5. Reopen and check section boundaries, parenting, world transforms, easing and rendered frames against the source. Test each driver on a disposable copy. Its intended children should move together while unrelated layers stay fixed. Undo or discard the test. Verify live text and individual keys remain reachable. Keep unrelated groups collapsed where supported. Preserve the user's focus on live updates. For a requested move, reveal the real keyed property and curve. Give a short map of section, controller or child, property and time range, including any keys distributed across children.

### Native writer example

`writeTimeline` accepts composition `markers` in absolute frames and layer `parentId` links in the same composition. Use `labelColor` to match the marker, `pivot: {x:0.5,y:0.5}` for a centered pivot and asset `name` for a readable media label. Layer keys use local frames. Add these entries to a full picture stack. Nulls contribute no picture coverage. The example rotates both rays around the composition center.

```js
const markers = [{id:"hit", frame:60, name:"02 Impact", color:"#4285ff"}]
const section = {id:"impact", name:"02 Impact", labelColor:"#4285ff", start:60, end:120, content:{kind:"null"}}
const spin = {...section, id:"spin", parentId:"impact", name:"CTRL Blue burst",
  transform:{rotation:[[0,0,[.2,0,.6,1]],[30,90]]}}
const layers = [background, {...leftRay,parentId:"spin"}, {...rightRay,parentId:"spin"}, spin, section]
```

## Completion criteria for animation imports

Opening an external animation in Themes defaults to rebuilding it natively unless the user requests footage or review only. Opening an existing native project remains read-only. Identify the approved source version and preserve it separately. Recover source curves, masks, path morphs, font metrics, shutter samples, compositing order, color and glow before fitting missing channels. Keep effects on editable layers or adjustment passes and shared motion on tested controls. Disable comparison media throughout export. Never use a residual image, video overlay or frame sequence to hide differences.

Render the saved project and run compareDelivery(referenceMovie, nativeExport) from [rig-review.mjs](../../motion-graphics-direction/scripts/rig-review.mjs). The review command includes this in review.json under fidelity. Check every scene and transition at source cadence, including local crops of thin lettering, moving edges and small details. Fix the worst frames, rerender and compare again. A high average score or successful reopen cannot establish a 1:1 match. Report differences in timing, decoded RGB, audio or editability separately. If a source or renderer limitation blocks parity, identify the affected frames and leave the import explicitly incomplete.

Animation imports require complete native conversion. Preserve every layer, live editable text, source motion, keyframes and matching easing curves. Reopen, test edits and compare with the original. Treat baked substitutes and unmatched motion as unfinished.

- Inventory every source scene, object, group, mask, effect, parent, font, soundtrack and animated channel. Map each to saved native IDs. Inspect existing projects for partial imports before reusing them. A flat movie sliced into clips, animated crops, image lettering or source-time remapping alone cannot complete an import.
- Use native text content for every editable word, including captions and lettering inside artwork. Preserve copy, fonts, tracking, line breaks and glyph animation. Embed authorized fonts. Keep each original photo or video as replaceable source media. Convert all authored movement and compositing separately.
- Copy original key times, values, holds and incoming and outgoing tangents. For procedural curves derive native Bézier segments, check the source and converted values at intermediate frames, extrema and both sides of joins, then refine until motion matches. Do not assume a linear default. Keep the full clock and audio sync.
- Compare the source and native render through the entire duration, including transitions, at speed and frame by frame. Test changing text, moving a key and adjusting a curve, save and reopen and verify the affected frames. Track unresolved differences explicitly. Continue repairs until the source inventory and comparison pass. If a missing asset or unsupported feature genuinely blocks fidelity, identify it and label the project incomplete. Never silently downgrade or declare completion on archive validity alone.

## Create a local project from source

Import writeTimeline from scripts/native-timeline.mjs under the themes-mcp skill using Node 22+. Supply integer frames, exclusive ends, local media paths and back-to-front layers. Use the actual source clock and sample the original drawing functions to recover transform extrema and intermediate motion. Preserve independently moving objects as separate layers. Use source photos and footage for their original content. Never use a rendered animation as a replacement for its parts. Keep the original soundtrack separate when retiming. Example:

```js
await writeTimeline("New.themes", {
  name:"Launch", width:1080, height:1920, fps:60, frames:120,
  assets:[], layers:[{
    id:"ball", name:"Launch", start:0, end:120,
    content:{kind:"shape",shape:"ellipse",fill:[1,0,0,1],stroke:[0,0,0,0],strokeWidth:0,radius:0},
    transform:{width:80,height:80,x:[[0,30,[.3,0,.7,1]],[90,900]]}
  }]
})
```

Transform entries are constants or [local frame, value, outgoing cubic curve] keys. Asset entries require id, file, mime, kind, width, height and frames. A media layer uses assetId and sourceFrame instead of content. Optional timing keys use local frames and absolute source frames. They mute clip audio. Use a separate audio asset. The writer embeds files, checks continuous picture coverage and reads back the project. It does not infer artwork or animation from a movie.

### Verify a conversion

Use the same module's `fitMotion(values, {tolerance, anchors, holds})` on consecutive local frame samples of a procedural channel. Supply error in property units. Anchors and holds are local frame numbers. Follow a hold with the next anchor. For authored keys pass the source handles directly, or use "hold" or "linear" as the third key entry. Pass embedded fonts as `fonts: [{id, file, mime, name}]` and reference the id in native text content. Keep masks and effects in the native document.

Call `checkImport(reopenedDocument, {frames, fps, elements})` for flat or nested projects. Supply path and drivers for nested tracks as described in project architecture. Build elements independently from source before conversion. Each entry needs id, start, end, kind and the names of moving transform channels. Text also needs text and font. Record scalar style fields as `typography:{size:110,tracking:-2}` and required effects in paint order on their actual owner as `effects:[{id:"directionalBlur",animated:["amount"]},{id:"glow"}]`. Include adjustment layers. Example element `{id:"title",start:12,end:60,kind:"text",text:"Start",font:"brand",channels:["y"]}`. Verify nested rendering separately. A passing structural check still needs original-to-render motion comparison and edit tests.

### Shutter and optical effects

For a sampled shutter, recover exposure centers, duration, weights and subframe poses from the source. Use a native scene composition with `motionBlur: {shutter: 280.8, samples: 5}` for a centered 0.78-frame, five-sample exposure. Set the values from the actual source. Keep each layer's source velocity, including rotating art and independently moving letters. A held center alone produces zero velocity. Preserve the hold between exposures and author the moving intervals in document ticks. Compare high-speed silhouettes, overlapping edges and the first and last exposures.

For bright contour diffusion use `opticalSpread(doc, {spread: 1.8, softness: 5, fringe: 0.65, exposure: 0.12, mix: 0.8})` from [native-optics.mjs](../scripts/native-optics.mjs). Append the returned effect to the layer or adjustment stack before saving. The five numeric controls accept native effect animation channels. This renderer uses a reviewed three-pass program. Verify a native export on the actual target runtime. Older exporters may reject programs. Keep any rejected pass unresolved until supported and verified. Never replace it with a baked layer.

## Project-defined effects

When a reference needs a capability outside the catalog, implement the missing operation on editable sources by default. For a layer or adjustment pass use [projectEffect](../scripts/project-effect.mjs). For geometry, procedural signals, simulations and live bindings use [programmable effects](../../motion-graphics-direction/references/programmable-effects.md). For a missing engine operation, extend and test the native host if the checkout is available and the change is in scope. Keep unsupported work explicit. A reference movie, residual frames or flattened copies cannot stand in for the editable result.

```js
import {projectEffect} from "./scripts/project-effect.mjs";
const definition = {
  id: "themes.project.warm-light", label: "Warm light",
  controls: {amount: {initial: 0.2, min: 0, max: 1, name: "Warmth"}},
  body: "result = vec4(mix(result.rgb, result.rgb * vec3(1.0,0.82,0.72),p_amount),result.a);"
};
layer.effects.push(projectEffect(doc, definition, {amount: 0.35}));
```

For writeTimeline pass definitions in projectEffects and place enabled instances with id and parameters in the layer effects array. Reuse the definition across layers with independent values. Use native effect.animation channels for numeric controls. Keep at most eight controls and three passes per program. Use the native bounded shader language with premultiplied color, result, uv, resolution, time, pass, sampleAt and p_ controls. No loops, external scripts, plugins or network calls. The engine validates grammar, sample budget and digest. Preserve program definitions and control metadata on edits. Use a new ID for changed source.

On delivery, reopen and vary a control, verify affected and unaffected frames, then undo. Export the unchanged archive twice independently without reuse. Check compareDelivery(first, second) and compareDelivery(reference, first) separately. Keep the reference disabled and report any mismatch. Record the renderer version, media digests, source clock and worst frame. Compare audio separately for a silent picture reference.

Default to named createControlRig inputs for custom animation parameters. Promote their curves from child scenes. Never encode unrelated values in Position X/Y or a layer name.
