# Inspect the finished picture

Use this for original animation, live action, composites and generated footage in any style. The brief defines the intended physics and visual language. A held drawing or impossible transformation may be a deliberate choice. Do not import a style from the examples.

## First viewing

Watch the actual export at normal speed before reading previous opinions, the intended emotion or the answer key. Write down what happened, where your attention went, what you felt, what was confusing and the moment you wanted to skip. State how much you saw and heard. Never describe stills as playback. Save this first impression before reading the brief. Then get the existing history, compare the brief to the film, and mark conflicting objectives explicitly.

## Plan the checks

Use the host cinematic scene tool with action `compile`. Keep a stable film.id across revisions, agents and hosts. Advance revision when editing the film. Work on a candidate manifest before changing a selected take. Follow appearancePlan and every relationshipPlan check. For existing footage, identify people, props and landmarks from the actual image even if the scene lacks actor metadata. Add the important relationships to shots before rendering. Record the intended exception and the evidence for it. A hat can change color in sunset. Its shadow should change with the face. A tree may grow. Its roots should remain planted unless the camera or story explains the move.

Example of a shot relationship in the film JSON

```json
{"id":"brim","subject":"hat brim","target":"forehead","relation":"attached","expected":"Follows head angle and light without a gap","allowed":["wind flex"],"start":0,"end":167,"region":[0.04,0.05,0.43,0.33],"contactPoints":[0.25,0.16,0.25,0.19]}
```

Frames are zero-based within the shot. Regions use normalized left, top, width, height. Contact points are two normalized x,y locations on the first inspected frame. Use observed coordinates. Multiple points moving together can both drift off the subject. Look at the native crop when tracking is lost, the angle changes, an object becomes occluded, or the score jumps. Re-anchor after occlusion.

## Evidence before judgment

Run `produce.py` with `--inspect` for the full cut, or use these local commands from the skill folder. Use a new directory for changed media or a different inspection. No network analysis or generation is performed. uv installs the declared Python dependencies in an isolated environment.

```sh
uv run scripts/inspect-picture.py film.mp4 audit --film review.json
uv run scripts/inspect-picture.py shot.mp4 contact --operation inspect_contact --contact 32 .25 .16 .25 .19
uv run scripts/inspect-picture.py shot.mp4 details --region .1 .1 .4 .3 --original prior.mp4
uv run scripts/inspect-picture.py film.mp4 edits --operation inspect_seam --seam 144
```

Watch index.html. Open details after the blind pass. Play each changed shot at speed, then inspect all regions at quarter speed. Inspect the maximum motion, change and stability windows, adjacent cut frames and both handles. Watch low-motion sections too. Background alignment estimates, feature tracks and rectangular crops are aids. A low score never certifies quality. Inspect the full frame as well as details. Use inspection.json to locate source frames. The region and contact loops are silent. Cue buttons seek the full export with audio. `--guides camera.json` uses projected bones from Blender passes.py or equivalent Three.js normalized screen-space segments, in frame order at the exact same fps. Supply `--mask object.mp4` for an aligned black/white segmentation video. The tool follows the visible bounding box, records disappearance and emits a padded crop. Use the masks, depth and normals to locate edge and visibility problems, then confirm against the actual rendered pixels. A rig alone cannot prove the final output.

## Separate passes

1. **Audience.** Preserve the first impression. Can someone unfamiliar with the brief explain the cause, action and result?
2. **Direction.** Identify the job of each shot, its focal point, gaze, geography and contribution. Compare what appears on screen with what the brief requested. Point to the missing evidence.
3. **Edit.** Compare the outgoing and incoming frame, including the underlying picture without graphics. Identify new information, eye movement and emotional change. If two near-identical beats repeat, change distance, angle, subject or reaction, or remove one. Justify deliberate matches. Check narration against the image before, during and after each cue.
4. **Animation.** Trace anticipation, center of mass, planted feet, weight transfer, acceleration and follow-through. Inspect contact at the frame before touch, touch, hold and release. Check hands, face and silhouette in motion.
5. **Continuity.** Track identity, wardrobe, props, anatomy and landmarks. Check visibility through turns and occlusion, apparent size relative to stable features and return after a cut. Separate a motivated time jump from an unexplained reconstruction.
6. **Composite.** Inspect relative motion, sliding, matte edges, light direction, exposure, shadows, texture flicker, intersections and depth ordering. A present object can still be detached. Stop treating a repair as complete when it introduces a new defect.
7. **Finish.** Watch the actual file with its intended mix at playback size. Check captions, safe areas, export shape, original VO, impact timing and tail. For each cue state what you heard and what visibly changed at that moment. Cue tones or text alignment alone cannot establish audible sync. If intentional silence is unclear use unverified.

## Choose a repair

- Attachment or contact slips → fix the parent transform, constraint, track, occlusion and light together. For generated action, correct both hero frames or shorten the movement around a controlled contact pose.
- Environment or identity drifts → register the two endpoint frames, preserve the same background plate or character source and simplify simultaneous changes. Rebuild a moving camera using depth or 3D when a flat patch cannot hold.
- Staging or timing fails → return to blocking, choose exact motion-reference conditioning, author locally, or make a motivated cutaway. A transition cannot repair a persistent mismatch.
- Repeated failures → isolate the difficult component, change production technique, preserve usable originals and reconcile cost before retrying. Do not repeat a failed generation on autopilot.
- A dissenting report → inspect its exact timestamp and adjacent frames. State which claims the image supports. Uncertainty stays open. Preserve the failed proof. Never repeatedly submit identical media in search of a passing vote.

## Record and resume

Use the connected host prefix `adcut_` or `themes_` on the following tools. Read access cannot save a finding. Use a local sidecar when a host is unavailable. Obtain authorization for private transfers, writes and spending.

- `cinematic_review_get` with {film} returns sequence, open findings, missingShots, recheck, exportSha256 and deliveryReady. Read before modifying a previous cut and after saving. Do not reuse another project's film ID.
- `cinematic_scene` with action plan_verification and inspection.focus audience or technical builds two neutral requests. Run these separately on the whole cut and changed generated shots within the authorized cap. Use clean blocking or a previous take for the left side. Never manufacture a baseline. Preserve reports and IDs. For an identified defect use focus repair and supply inspection.target {seconds, observation, expected} from the prior evidence. Give neither reviewer the other's conclusions. The crop helps diagnose. Use exact shot or export bytes to certify.
- `cinematic_review_record` takes {film, expectedSequence, event}. Record failures immediately, including unresolved replacements, even with incomplete observations. For a shot event include shot, playback, observations, seams and verification. Each observation has id from relationshipPlan, frames covering every planned frame, evidence of the physical relationship and decision keep, revise or unverified. Supply repair when revising. For each adjacent cut include {neighbor, evidence, decision}. Use verification {proof,reports} for generated shots. Preserve independent negative reports. For a repair, add resolves with prior finding IDs. Compare the actual failed bytes against the new media. Each distinct failed baseline needs its own comparison. Inspect all changed neighbors. Never overwrite the canonical cut to test a candidate.
- After shots clear, append a separate event with the existing review object, verification for the full export, passes {audience,direction,edit,animation,continuity,composite,finish} as short evidence strings, and sound. For checked sound supply {mode:"checked",sourceSha256,evidence,cues:[{shot,frame,heard,visible,aligned}]}. Bind the original soundtrack hash when present or the reviewed export hash for embedded audio. Match every planned cue. Otherwise use silent with evidence for intentionally silent work or unverified for missing audio evidence.
- Read back `cinematic_review_get`. Require deliveryReady and an exact export hash match. A passing export cannot close a failed shot. A read-only cinematic_scene review is advisory. A server record preserves submitted evidence and does not authenticate provider claims. On a conflict re-read the sequence. Never discard another reviewer's work.

For portability export history with after:0, then follow next until null. Concatenate the returned history arrays as picture-history.json beside review.json. Transfer privately. Append unchanged rows on the destination using {film, expectedSequence, history} with matching prior digest and sequence. Compare heads on both hosts. Stop on divergent histories.

From a checkout containing @adcut/video-style-contract, run the following with absolute script paths. The record input contains expectedSequence and event. Import expects an array. Export prints one host request per offset. The archive includes the sidecar in Choreography.json. Extract checks the archive media, history and revision before restoring.

```sh
bun scripts/review-history.ts get film.json picture-history.json
bun scripts/review-history.ts record film.json picture-history.json event.json
bun scripts/review-history.ts export film.json picture-history.json 0
bun scripts/review-history.ts import film.json picture-history.json rows.json
bun scripts/review-history.ts extract film.json restored.json film.adcut @adcut/composition
```

## Practice and regression

Run `uv run scripts/picture-benchmark.py build PRIVATE_DIR`. Optionally add `--orchard PATH` for the local orchard experiment and `--mod PATH` for the six-second MOD evidence. Keep all client footage private. For training inspect library/index.html, annotated details and clean controls. For a blind evaluation give a fresh reviewer only the blind directory. Save the first pass before revealing the brief. Then use the inspection tool on the same bytes and save assisted observations. Never pass answers.json or the library to the reviewer.

Run `uv run scripts/picture-benchmark.py score PRIVATE_DIR --responses responses.json`. Key responses by opaque case ID with sha256, unaided and assisted arrays of {category,seconds,repair}, approve and costUsd. Use categories attachment, support, shadow, contact, scale, geography, texture, identity, expression, occlusion, style, duplicate, camera, sync, lighting, conflict, missing and wardrobe. Use an empty array for no defects. Use normalized point [x,y] on each finding to evaluate region localization. Have a separate evaluator label repair choices with appropriate true or false. Supply repairSha256 and repairProof {proof,reports} with both independent receipts to count a verified repair. The scorer checks consistency and cannot authenticate pasted reports. Compare like-for-like runs by detection, time localization, false positives on intentional changes, false approvals, repair evidence and cost. Record model and skill version alongside the score.
