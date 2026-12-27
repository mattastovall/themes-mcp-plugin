---
name: motion-review
description: Review filmed motion, choreography, camera, contact, type and pacing before previews and after repairs. Check transformation continuity, wing articulation, flybys and music sync. Compare anonymous edits.
---
# Review the move

Run `themes_review_motion` on the evaluated take before the first preview and after repairs. Keep the render, matte and soundtrack on the same clock. Check the actual movie at 1× with its intended sound. Report frame-only coverage or missing audio explicitly.

## Transformations and flybys

For an unfolding object or a flyby, follow [Animate and measure a pass](../motion-graphics-direction/SKILL.md#animate-and-measure-a-pass). Use `check-silhouette.mjs` on the isolated lead. Use the same frame zero and fps as the evaluated take. Inspect the named frames in the final composite. An edge touch alone cannot prove a complete exit.

When permitted to share measurements, attach the reader’s `input` (fps and checks) as `current.silhouettes` in `themes_review_motion`. Keep the evaluated `current.frames` too. For revisions remeasure each export and attach the baseline under `previous.silhouettes`. Keep lead labels, windows, thresholds and sound targets aligned. Read `silhouettes`, `findings`, `gaps` and protected ranges together. Never submit the verdict as evidence. For a standalone measurement send that input directly to `themes_validate_motion`. Check the connected schema first. On older servers or private jobs use the local result and report which checks ran. Without a matching matte, inspect the decoded picture and mark silhouette measurements unverified.

Without the installed plugin, read the bundled motion-graphics-direction skill via `themes_skills` for the commands. Where supported, request `{"action":"read","source":"bundled","name":"motion-review","script":"check-silhouette.mjs"}` via the same tool. Fetch each listed script into one fresh local directory. For each file concatenate `text` by following `nextOffset` as `offset` until null. Verify the UTF-8 file against `sha256` and inspect the scripts before use. Run locally with Node 22+, FFmpeg and ffprobe. If local execution is unavailable, report that gap.

For winged transformations, check `transformEnd` before counting `wingbeats`. Verify the narrow pose against the two open poses in the picture. For music-led passes, choose a cue before rendering and use `timing` to measure the signed crop or clearance error and the next reading deadline. A rigid outline can travel perfectly while the wings appear still.

If the full track flags `noAcceleration`, compare `approach` from the resolved pose to the last uncropped frame. Opening the wings can dominate apparent growth. Keep both readings. An `unconfirmedReopen` marks only one frame before clipping or the sample ends. Inspect that frame and its neighbors. Report a visible short flap separately from a measured cycle. Preserve the flag and avoid relaxing the limits after seeing a result.

## Compare edits blind

For a blind comparison, lock the rubric and decision rule first. Use the same brief, soundtrack, time windows and display size. Hide identities, versions and technical results. Vary the order across authorized independent reviews. Collect overall rankings and the strongest transformation and flyby separately before unblinding. Check disagreements at the cited frames. Report votes, coverage and limitations. Frame sheets cannot establish real-time playback or listening. A winning cut alone cannot establish that its workflow is generally better.

## Product films and playback

Where a local video reviewer is configured, check its source-clock receipt, all language cache offsets, resolution and movie identity. Independently review the ordered pictures before reading its verdict. Reconcile disagreements at the exact frames. A reviewer can be wrong about direction, lettering or a hold. Name the model that received the timed video. A separate client seeing images must report frame-only coverage. Never claim sound review for a silent pass.


For original product films, show a consequence beyond the product moving. Test the premise with branding covered. Is the subject doing something only its design makes possible? Block the point of contact and the changed world first. Stage an actual change of viewpoint when it reveals new information. In the 1.5 starter call ThemesFilm.directFilm with an authorized reviewer client, a save callback and a repair callback. Use Review film for a local screening. Save the exported film, evidence and timecoded notes. See product-film.md. Archive a first export, examine the whole timed movie where supported and inspect every numbered page. Record the weakest timestamp, what is visible, what should be understood and a specific change. Rebuild that cause or transition, then replay the complete revision and compare the same interval. Preserve protected ranges. State missing coverage. Frame pages, playback telemetry and sound-off reviews alone cannot establish full-speed audiovisual quality.

For new 3D commercials use `themes_sdk` example `product-film` or the packaged starters/product-film.html and product-film.md. Preserve explicit renderers, saved cut workflows and requested reference recreations. The creative direction catalog includes `productDirection`. Match geometry from reference drawings off camera. Use supplied marks on the actual part. Compare two premises grounded in function or material and reject interchangeable brand swaps. Give each shot a new discovery, eye target, cause and payoff. Implement real lens and subject changes. Keep intentional restraint.

Measure a carried edge with ThemesFilm.project and ThemesFilm.join across the last two and first two frames. Compare angle, direction, velocity and log scale rate. Inspect seven frames at joins, watch the complete film at speed with requested audio, and revisit the weakest beat. Separate playback, approved brand fidelity and creative verdict. Keep quality provisional without full motion evidence. For private offline work use local evidence only.
Check what the product does independently of the camera. Count reversals and measure periods for a repeating drive. For a single stroke check travel, stop and response. A smooth camera can hide a stalled mechanism. Compare the drive curve and decoded frames.

In the reviewer loop, freeze the draft before the first critique. Start with the overview. Show an authorized image reviewer only the relevant decoded frames and detail crops. Reserve complete delivery to a timed reviewer for required playback verification. Inspect digits and lettering. Require opening, middle and closing observations, each cut and a repair test per defect. Re-render the changed scene and recheck every previous ID on its original frame. Retain new failures and unresolved issues. A successful technical repair still requires a visual review. Preserve all failed drafts. Never mark an image-only review as full-speed signoff. Never start a separate agent or send media without authorization.

## Review a revision

For saved cut refinements open themes_ask_motion_editor first unless declined. Keep the revision, focus ranges, approved ranges, exceptions and consecutive same-issue correction count in the working notes. Never infer approval from delivery. Compare at one frame rate and aligned time origin. Split approval ranges around explicit exceptions. Leave approved source untouched, including dependent camera and rig keys. A changed or unverified protected range needs inspection before delivery.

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

Watch muted at 1× before reading author rationale. Record independent observations as at and label. Check where the eye lands, what changes, the middle of each move, visual motivation, legibility, contact, breakup and return. Inspect flagged neighborhoods frame by frame and at speed with sound when applicable. Supply playback only for actual coverage. Treat suggested findings as questions. Never equate numeric pass with artistic sign-off. Missing evidence remains unverified.

On first correction diagnose curves, target, subject and picture separately. On the second reblock action, shot scale, pacing and eye trace. On subsequent repeats study relevant references and compare a materially different short take. Pass repeatCount per issue. Preserve energy and avoid easing to rest at every pose. Try themes_repair_3d_motion on supported tracks or repair source keys in a local copy. Compare the same interval with handles, then the complete preview. Recheck protected ranges and explicitly identify incomplete checks. Offer focused controls on repeated subjective feedback. Return only the requested preview when review is complete.

For Three.js in Themes and HyperFrames use engine-motion.mjs motionRecorder on each evaluated frame. Pass its engine-motion/v1 file to measure-motion.py as --poses, --source themes or hyperframes, and --bounds bounds.json mapping selected ids to local [minXYZ,maxXYZ] corners. Non-rigid geometry needs fresh bounds or decoded tracking. The engine path requires ffprobe. For HTML transforms sample getBoundingClientRect at each deterministic timeline step relative to the output viewport. Calibrate upright in degrees for assets with a rotated local axis. contactReview defaults to unverified. Use sampled for partial mesh checks, verified only on independent confirmation, or not-applicable without contact.

## Compare locally

Reuse Speed, Record path and Original in the saved motion editor. For local takes request includeGraph, save each structured result, then run `python3 motion-board.py manifest.json review.html`. The manifest is an array of objects with title, video, take and report. Paths resolve relative to the manifest. The board references local videos and embeds measured graphs and projected paths. Keep it private. Check registration, use the same frame origin, scrub with the arrow keys on the slider and compare at speed. Missing paths indicate unavailable measurements. For short catalogs discover and call themes_review_motion via themes_discover and themes_execute.

In the Themes web checkout, `bun scripts/story-cut/review-motion.ts take.json settings.json previous.json > report.json` runs the same validator offline with graphs. The final two files are optional. Settings contain the same top-level review fields excluding current and previous. When using the connected server send compact numeric samples through the connector, never private media URLs. Treat the paired tangent check as a lead for visual inspection. A cut, impact or tracking reset can also spike translation and rotation together. Compare the underlying curves on both sides before smoothing.

## Verify the actual movie

Compare the decoded movie to the editable scene at the opening, contact, closing and either side of each edit. Duration and dimensions can match a completely different movie. Use the player export or a verified transcode of it. If capture is unavailable, provide the editable file with its working export control and identify the unverified step. Never hand off a replacement diagram.

For a browser with script access, pass the review callback each JPEG page in order. A managed local host may instead supply a .review directory with the full movie, frame pages, timing and a source digest. Use that evidence only when the digest matches the current file. Inspect pages through the host image viewer. Keep the timed film for native viewing where available. If the browser is blocked, avoid package installers and repeated launch attempts. Recheck the evidence after editing. State what you could see.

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
