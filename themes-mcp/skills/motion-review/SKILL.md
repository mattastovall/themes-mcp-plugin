---
name: motion-review
description: Review filmed motion, choreography, camera, contact, type and pacing before previews and after repairs. Check transformation continuity, wing articulation, flybys and music sync. Read a motion sheet or dope sheet for momentum and rhythm. Compare anonymous edits.
---
**Native timeline first.** When the user wants to open or tweak a sequence, drag keyframes, edit layers or adjust easing curves, follow [native timeline routing](../themes-mcp/references/native-timeline.md) before review, sliders or SDK examples. For saved cuts use `themes_editor_open` with `view: "timeline"`. For local sources build or reopen a complete editable `.themes` project. Local .themes files open directly in the visible in-app browser at the local editorUrl from skills/themes-mcp/scripts/live-project.mjs open FILE via Choose project with its one-use .themes-live descriptor. Live sync is the default. Run current before editing. Run publish PROJECT BASE_VERSION FILE after every final save and wait PROJECT SESSION VERSION for a visible frame in the same tab. Never reopen a linked editor for updates. Skip themes_open_workspace, gallery, uploads and external Chrome. Never substitute a custom HTML timeline. Animation imports require complete native conversion. Preserve every layer, live editable text, source motion, keyframes and matching easing curves. Reopen, test edits and compare with the original. Treat baked substitutes and unmatched motion as unfinished. When building, importing or reorganizing, use named section markers, parent nulls and tested control rigs for shared motion. Plan scene precomps, reusable instances and shared drivers before writing layers. Follow [project architecture](../themes-mcp/references/project-architecture.md) and audit on reopen. Keep individual keys editable. Opening alone must not modify the project.

# Review the move

For longer work, [show the edit as it develops](../video-review/SKILL.md#show-the-edit-as-it-develops). Once a pass is ready to preview, link directly to the move being checked. For a local comparison use the same source window before and after the repair.

For a render, read `motionSheet` from `themes_inspect_media` overview alongside the pictures. For a blind comparison defer measurements until votes are in. Use `eventTimesMs` to locate a move’s attack, peak, braking and settle. Check `coverage.stride` and the fit count. Compare signed x, y, scale and roll before and after each candidate join. For a pullback check sustained negative log scale rate and matching endpoint speeds on the same subject. Inspect simultaneous inward and outward flow by radial band. Dominant image motion can mix camera, subject and layers. Missing channels are unknown. Verify the frames either side at native cadence and play through at speed. For a worked example read `themes_production_guide` topic `motion_sheet`. At 30 fps use a 400 ms frame window centered on the cut for six frames either side. Compare apparent shrinkage within each shot, excluding the cut pair. For local graphs and tracked boxes see [the motion sheet](../themes-mcp/references/video-observation.md#read-motion-across-a-film).

Use `markers` for neutral navigation cues. `observations` are unresolved caller concerns. Read `detectorFindings`, `detectorComparison`, `attributedWindows`, `coverage` and gaps. Never present caller labels as independent detections. On older servers omit neutral cues, exclude observed rows from detector claims and leave mixed deltas unverified. Technical pass, playback, visual review, audio and creative acceptance are separate. Restore the per-shot concern with `themes_production_guide` topic route and pass its review.repeatCount. Second correction reblocks, third tests another approach.

Use frame fractions for every track box [left, top, width, height]. Divide horizontal measurements by the frame width and vertical measurements by its height. Verify a sample against the frame.

Run `themes_review_motion` on the evaluated take before the first preview and after repairs. Keep the render, matte and soundtrack on the same clock. Check the actual movie at 1× with its intended sound. Report frame-only coverage or missing audio explicitly.

## Transformations and flybys

Freeze the full-speed judgment before inspecting frames. Score proximity, pace and exit continuity separately. Follow the last visible edge into the next action. Record uncertainty if the pass is too fast to judge. A strong approach can still end in a cutoff.

After the vote, reconcile each exit with the isolated matte through the first clear frame. Keep a `truncatedExit` open even if it moved in time, met the deadline or won on impact. Compare the duration from first crop to disappearance and the cue error against the previous take. If both grew, replay the handoff at speed. Inspect consecutive frames around a reported failure, repair and rerun the complete cut.

For an unfolding object or a flyby, follow [Animate and measure a pass](../motion-graphics-direction/SKILL.md#animate-and-measure-a-pass). Use `check-silhouette.mjs` on the isolated lead. Use the same frame zero and fps as the evaluated take. Inspect the named frames in the final composite. An edge touch alone cannot prove a complete exit.

When permitted to share measurements, attach the reader’s `input` (fps and checks) as `current.silhouettes` in `themes_review_motion`. Keep the evaluated `current.frames` too. For revisions remeasure each export and attach the baseline under `previous.silhouettes`. Keep lead labels, windows, thresholds and sound targets aligned. Read `silhouettes`, `findings`, `gaps` and protected ranges together. Never submit the verdict as evidence. For a standalone measurement send that input directly to `themes_validate_motion`. Check the connected schema first. On older servers or private jobs use the local result and report which checks ran. Without a matching matte, inspect the decoded picture and mark silhouette measurements unverified.

Without the installed plugin, read the bundled motion-graphics-direction skill via `themes_skills` for the commands. Where supported, request `{"action":"read","source":"bundled","name":"motion-review","script":"check-silhouette.mjs"}` via the same tool. Fetch each listed script into one fresh local directory. For each file concatenate `text` by following `nextOffset` as `offset` until null. Verify the UTF-8 file against `sha256` and inspect the scripts before use. Run locally with Node 22+, FFmpeg and ffprobe. If local execution is unavailable, report that gap.

For winged transformations, check `transformEnd` before counting `wingbeats`. Verify the narrow pose against the two open poses in the picture. For music-led passes, choose a cue before rendering and use `timing` to measure the signed crop or clearance error and the next reading deadline. A rigid outline can travel perfectly while the wings appear still.

If the full track flags `noAcceleration`, compare `approach` from the resolved pose to the last uncropped frame. Opening the wings can dominate apparent growth. Keep both readings. An `unconfirmedReopen` marks only one frame before clipping or the sample ends. Inspect that frame and its neighbors. Report a visible short flap separately from a measured cycle. Preserve the flag and avoid relaxing the limits after seeing a result.

## Compare edits blind

For a blind comparison, lock the rubric and decision rule first. Use the same brief, soundtrack, time windows and display size. Hide identities, versions and technical results. Vary the order across authorized independent reviews. Collect overall rankings and the strongest transformation and flyby separately before unblinding. Check disagreements at the cited frames. Report votes, coverage and limitations. Frame sheets cannot establish real-time playback or listening. A winning cut alone cannot establish that its workflow is generally better.

## Product films and lettering

**Lettering on products.** Preserve supplied wording and approved logos. Measure the usable face after bevels, fasteners and moving parts. Give each line an inset box on the part. Use ThemesFilm.lettering with readAt frames (face front or top on a flat mesh) or ThemesFilm.fitText for painted artwork. Preserve glyph proportions. If fitting makes a line too small, rebreak it, enlarge the panel or give it a readable insert. Check every character at delivery size through entry, the worst angle and exit. Review clipping, obstruction, glare and contrast, then read the exported copy at normal speed. See product-film.md for the working example.

**Titles and captions.** Design the settled frame first. Load the correct font, break lines by phrase, preserve names and units and fit the longest line inside the placement safe area. Let the whole message remain readable between entrance and exit. Check the brightest and darkest frames, the action behind the words and every export crop. Transcribe the actual picture at phone size and compare with the supplied text.

For original 3D product films, connect the first obstacle to a visible change only this product could make. Keep a landmark across the before and after. See productDirection.motion for ThemesFilm.dolly framing and ThemesFilm.impact on spring-mounted parts. Check receiver travel in the frozen impact lens, the fixed crop in the middle row of interactionProofs and the consequence in the last row. Confirm the product's role from the exported pictures before reading the shot list.


For physical contact, trace both touching edges at delivery size before reading the collision report. If the edges disappear into a bevel, shadow or highlight during the transfer, adjust the view or staging and inspect again. For ThemesFilm contacts, inspect the approach, impact and response in the decoded crop and wide frame. If the report finds a surface ahead of a seated point, inspect the tip orientation and socket geometry. A zero gap can hide a reversed tool. Follow the receiver through its reaction and check for sliding, rebound or a missing load. For matchShots with authored camera handles, watch both handles at speed for backtracking even when the two cut frames match.

Where a local video reviewer is configured, check its source-clock receipt, all language cache offsets, resolution and movie identity. Independently review the ordered pictures before reading its verdict. Reconcile disagreements at the exact frames. A reviewer can be wrong about direction, lettering or a hold. Name the model that received the timed video. A separate client seeing images must report frame-only coverage. Never claim sound review for a silent pass.


For original product films, show a consequence beyond the product moving. Test the premise with branding covered. Is the subject doing something only its design makes possible? Block the point of contact and the changed world first. Stage an actual change of viewpoint when it reveals new information. In the product-film starter call ThemesFilm.directFilm with an authorized reviewer client, a save callback and a repair callback. Use Review film for a local screening. Save the exported film, evidence and timecoded notes. See product-film.md. Archive the first export. Follow [video observation](../themes-mcp/references/video-observation.md) for technical checks and targeted evidence. Watch the full movie at speed where supported. Keep numbered pages local for detail checks. Record the weakest timestamp, what is visible, what should be understood and a specific change. Rebuild that cause or transition, then replay the complete revision and compare the same interval. Preserve protected ranges. State missing coverage. Frame pages, playback telemetry and sound-off reviews alone cannot establish full-speed audiovisual quality.

For new 3D commercials use `themes_sdk` example `product-film` or the packaged starters/product-film.html and product-film.md. Preserve explicit renderers, saved cut workflows and requested reference recreations. The creative direction catalog includes `productDirection`. Match geometry from reference drawings off camera. Use supplied marks on the actual part. Compare two premises grounded in function or material and reject interchangeable brand swaps. Give each shot a new discovery, eye target, cause and payoff. Implement real lens and subject changes. Keep intentional restraint.

Before a full export with the 1.8 SDK, inspect each image from `ThemesFilm.rushes(player,ThemesExample.settings)`. Read each row as opening, midpoint and exit. Check for cropped copy, intersecting geometry, empty worlds, repeated poses and missing consequences. Correct framing with `fitShot` on the assembled subject. Keep the receiver visible through contact. Use `matchShots` for two front-on inserts with one path. Check a shape change at an angle with `handoff` on two real caps or contours. Recheck the images, then review the encoded film.

For a physical interaction, measure both actual surfaces with ThemesFilm.anchor and add the contact to the sequence. Inspect all five samples in ThemesFilm.interactionProofs and then the corresponding decoded take.interactions. Compare the fixed detail crop and the full shot. Does the moving part stay attached? Is the force visible before the response? Check gaps, clipping and penetration. If the camera hides the event, reframe. Zero anchor distance alone cannot approve the shot.

In the 1.8 product-film SDK, use ThemesFilm.follow with one projected path across different lenses. For existing shots add match on the incoming shot in ThemesFilm.sequence. Inspect seq.inspect() before and after values and slopes through the recovery. Repair a stopped outgoing move in the source curve. Verify real contacts against the receiver using seat or press and inspect the decoded interaction. For older versions measure a carried edge with ThemesFilm.project and ThemesFilm.join across the last two and first two frames. Compare angle, direction, velocity and log scale rate. Inspect seven frames at joins, watch the complete film at speed with requested audio, and revisit the weakest beat. Separate playback, approved brand fidelity and creative verdict. Keep quality provisional without full motion evidence. For private offline work use local evidence only.
Check what the product does independently of the camera. Count reversals and measure periods for a repeating drive. For a single stroke check travel, stop and response. A smooth camera can hide a stalled mechanism. Compare the drive curve and decoded frames.

In the reviewer loop, freeze the draft before the first critique. Start with the overview. Show an authorized image reviewer only the relevant decoded frames and detail crops. Reserve complete delivery to a timed reviewer for required playback verification. Inspect digits and lettering. Require opening, middle and closing observations, each cut and a repair test per defect. Re-render the changed scene and recheck every previous ID on its original frame. Retain new failures and unresolved issues. A successful technical repair still requires a visual review. Preserve all failed drafts. Never mark an image-only review as full-speed signoff. Never start a separate agent or send media without authorization.

## Preview and revision checks

Open the exact offline handoff early, before building the whole scene. Test the embedded code, which may differ from an adjacent working script. Verify async setup for awaited textures and use supported surface names or explicit Three.js materials. Save the first product-specific render separately from any unchanged starter. Check each live control at its active moment by comparing the picture at both extremes, then restore it. If the host blocks rendering, preserve the source and use an authorized review host. Report which checks actually ran.

Only when independent full-film inspection is required and the user has authorized Video Inspector, the media scope and total spend, send the complete approved export at the highest available source resolution and original timing. Keep the receipt tied to the exact movie. Treat the result as an independent opinion with unknown sampling. Never infer continuous perception from duration or video tokens. Ask for a blind product identification and literal mark transcription before revealing the brief. Compare the reported mechanism, timing and legibility against actual images, projected motion and painted samples. For a wrap, check whether the supporting wall hides the center letters. If a product reads as something else, return to construction and staging. For a close decision reverse the viewing order within budget. Keep the earlier version on a regression or unresolved comparison. Replay the repair and check each original finding.

For saved cut refinements open themes_ask_motion_editor only if every slider updates the preview live and the user has not declined. Keep the revision, focus ranges, approved ranges, exceptions and consecutive same-issue correction count in the working notes. Never infer approval from delivery. Compare at one frame rate and aligned time origin. Split approval ranges around explicit exceptions. Leave approved source untouched, including dependent camera and rig keys. A changed or unverified protected range needs inspection before delivery.

## Before animating

Choose general or premium-product-mograph. For the latter follow the subject's physical action. Name the visual discovery, anticipation, release, weight, follow-through and payoff of each beat. Plan camera lead or lag and secondary action. Keep the hero readable through rotations. Stage essential type in depth with a physical entrance, readable hold and motivated exit when the brief supports it. Alternate scale and viewpoint when the audience needs new information. Preserve intentional stillness.

Declare each first incoming frame and intent. Carry projected velocity through continuous travel, match shapes for graphic cuts and movement phase for action cuts. Check occlusion for wipes, momentum and material continuity for transformations, attention and narrative cause for contrast, recovery for impacts. Mark deliberate holds and reversals separately.

## Evidence

For every video start with [video-review](../video-review/SKILL.md) for the rendered evidence, rubric and playback checks. Follow [video observation](../themes-mcp/references/video-observation.md) and `themes_production_guide` topic `observation`. Start with technical checks and a sparse shot map. Decide which windows need dense frame or sound evidence. For sync inspect get_waveform with markersMs at contact or reveal and listen across the same cut. Keep required full-speed playback. For authorized Gemini review use `themes_review_video` with the same rubric across takes. Recheck model findings on the actual output. Use the timed rubric and report gaps before sign-off.

Call themes_review_motion before first preview and after each repair. Small video-only example with intentionally incomplete coverage follows.

```json
{"current":{"source":"video","fps":24,"frames":[{"picture":{}},{"picture":{"area":0.2,"change":0.06,"flow":[0.02,0,0]}}]},"profile":"premium-product-mograph"}
```

Use the scripts in ../cinematic-choreography/scripts. Keep scene files and previews local. Run commands from that directory, replacing the names with actual objects and revision paths.

```sh
blender --background --factory-startup --disable-autoexec scene.blend --python-exit-code 1 --python export-motion.py -- poses.json --track Hero --track Background --contact Hero Case --curves handles.json
uv run measure-motion.py preview.mp4 take.json --poses poses.json
```

Check drivers and dependencies before trusting evaluated poses. Scope expensive mesh checks with --contact-range START END. For rigid meshes only, --rigid samples crossing edges against cached geometry. Misses, containment, intentional contact and occlusion need visual checks. A projected bounding box cannot establish visibility. Supply logo roll only with its local +X axis aligned to the lettering. Inspect authored handles separately. Rendered video alone uses the second command without --poses. Use CFR previews with matching origin, duration and rate. Flow estimates dominant picture travel, not identity.

For native Themes or HyperFrames sample the evaluated camera and world transforms on every frame, including parents and constraints. Supply position xyz, unit rotation wxyz, lens in mm, tracks with id, box [left,top,width,height] in frame fractions, roll in degrees. Use measured subject tracks from themes_track_subject for footage. Keep a persistent id per feature. Supply focus ranges with role subject, logo or type, optional anchor {x,y} and maxRoll. For joins supply cuts with at, intent, outgoing and incoming track ids. Use three frames on each side. Ranges are zero-based, end exclusive. Mark unknown measurements missing. Never bridge lost tracking. Use at most 3600 frames per take, split long work at natural boundaries with handles. Pass take.json as current, with optional previous and approvedRanges. Request includeGraph only for local visualization.

## Watch and repair

Watch muted at 1× before reading author rationale. Record unresolved concerns as observations with at and label. Put neutral cues in markers. Check where the eye lands, what changes, the middle of each move, visual motivation, legibility, contact, breakup and return. Inspect flagged neighborhoods frame by frame and at speed with sound when applicable. Supply playback only for actual coverage. Treat suggested findings as questions. Never equate numeric pass with artistic sign-off. Missing evidence remains unverified.

On first correction diagnose curves, target, subject and picture separately. On the second reblock action, shot scale, pacing and eye trace. On subsequent repeats study relevant references and compare a materially different short take. Pass repeatCount per issue. Preserve energy and avoid easing to rest at every pose. Try themes_repair_3d_motion on supported tracks or repair source keys in a local copy. Compare the same interval with handles, then the complete preview. Recheck protected ranges and explicitly identify incomplete checks. Offer focused controls on repeated subjective feedback. Return only the requested preview when review is complete.

For Three.js in Themes and HyperFrames use engine-motion.mjs motionRecorder on each evaluated frame. Pass its engine-motion/v1 file to measure-motion.py as --poses, --source themes or hyperframes, and --bounds bounds.json mapping selected ids to local [minXYZ,maxXYZ] corners. Non-rigid geometry needs fresh bounds or decoded tracking. The engine path requires ffprobe. For HTML transforms sample getBoundingClientRect at each deterministic timeline step relative to the output viewport. Calibrate upright in degrees for assets with a rotated local axis. contactReview defaults to unverified. Use sampled for partial mesh checks, verified only on independent confirmation, or not-applicable without contact.

## Compare locally

Reuse Speed, Record path and Original in the saved motion editor. For local takes request includeGraph, save each structured result, then run `python3 motion-board.py manifest.json review.html`. The manifest is an array of objects with title, video, take and report. Paths resolve relative to the manifest. The board references local videos and embeds measured graphs and projected paths. Keep it private. Check registration, use the same frame origin, scrub with the arrow keys on the slider and compare at speed. Missing paths indicate unavailable measurements. For short catalogs discover and call themes_review_motion via themes_discover and themes_execute.

In the Themes web checkout, `bun scripts/story-cut/review-motion.ts take.json settings.json previous.json > report.json` runs the same validator offline with graphs. The final two files are optional. Settings contain the same top-level review fields excluding current and previous. When using the connected server send compact numeric samples through the connector, never private media URLs. Treat the paired tangent check as a lead for visual inspection. A cut, impact or tracking reset can also spike translation and rotation together. Compare the underlying curves on both sides before smoothing.

## Verify the actual movie

Compare the decoded movie to the editable scene at the opening, contact, closing and either side of each edit. Duration and dimensions can match a completely different movie. Use the player export or a verified transcode of it. If capture is unavailable, provide the editable file with its working export control and identify the unverified step. Never hand off a replacement diagram.

For an explicit SDK pass requiring complete delivery, pass each JPEG page in order to the local callback. Select model inputs from the map. A managed local host may instead supply a .review directory with the full movie, frame pages, timing and a source digest. Use that evidence only when the digest matches the current file. Inspect selected pages through the host image viewer. Keep the timed film for native viewing where available. If the browser is blocked, avoid package installers and repeated launch attempts. Recheck the evidence after editing. State what you could see.

For a carried feature, measure the scene you will deliver. While paused in the starter, use the actual part and two stable local endpoints. Expose those references from setup to your own review code. This example uses a single physical part through a hard cut. For a match between different subjects, supply the corresponding feature for each shot.

```js
function inspectCarry(player, part, a, b, k, fps) {
  const saved = player.frame
  try {
    const samples = [k-2, k-1, k, k+1].map(i => {
      player.seek(i)
      return ThemesFilm.project(player.ctx.camera, part, a, b)
    })
    return ThemesFilm.join(samples, fps)
  } finally {
    player.seek(saved)
  }
}
```

Check the visible feature against the four measurements. A label may be occluded even when its projection is valid. A rapid pullback followed by almost zero change is a stop unless intentionally motivated. For a contrast cut, state what the new framing reveals and check the viewer can find it. Give timecoded notes on the concept, brand, depth, light, framing, ease, pace and transitions before and after the repair. A missed action calls for new staging before finer curves.
