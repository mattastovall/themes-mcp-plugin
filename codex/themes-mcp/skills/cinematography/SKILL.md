---
name: cinematography
description: Plan lenses, product photography, depth of field, focus pulls, camera travel, parallax, framing and shot motivation for Themes films.
---
**Before animating a new mechanical product**, use the product-film construction link or starters/product-proof.html. Inspect the actual ready, mid-travel and payoff renders from five views. Verify silhouette, readable mark, joint, contact and visible result against references. Repair and re-render before timing. For face-mounted parts use ThemesFilm.workbench to derive seats and test travel. Use stack for upright boxes. A top face mount rotates the child to face upward. Check the product from the side and verify the effect reaches the intended surface. Reuse the inspected build. Trace the working tip through the shot. Check actual cycles, contact times, holds and responses against the function before and after repair. If unseen, report it unverified.

# Choose the view that tells the story

Name the discovery at the end of the shot. Test a locked view first. Set camera position for perspective, then focal length and sensor crop for framing. Track a stable hero feature and keep the product legible.

## Decide what the move reveals

| Intention | Try | Protect |
| --- | --- | --- |
| Concentrate pressure | Push toward a detail | Face proportions and focus distance |
| Reveal context | Pull back from a stable mark | Apparent shrinkage through each boundary |
| Explain form | Orbit a stationary object | Label angle, floor and moving highlight |
| Follow a subject | Truck alongside it | Look room and depth separation |
| Reorient geography | Crane above the obstruction | Direction of travel |
| Transfer attention | Rack focus across depth | The moment each plane becomes readable |
| Distort space | Dolly while counter-zooming | Constant subject size and deliberate background change |
| Let a gesture carry | Lock the camera | Silhouette and negative space |

## Lay out the lens

For a frontal feature of width W at optical depth Z, normalized width is focal length × W / (sensor width × Z). Use the active sensor dimension after cropping. A rotating cylinder needs a stable mark or evaluated silhouette. Do not feed its uncorrected printed label width into a frontal plane test. Move back and lengthen the lens for flatter product proportions. Move closer with a wider lens to emphasize depth. A turntable rotates the product relative to lights. An orbit changes viewpoint, occlusion and background parallax.

For a continuous pullback measure equal fractional shrinkage per frame. Work in log apparent size and keep its derivative nonzero at the cut. Carry the move beyond both trims. Describe screen travel separately from world coordinates. For a lens change match apparent velocity rather than copying key spacing.

## Inspect a take

Choose near and far landmarks visible throughout. Compare relative displacement. Use focusError in the same units as the accepted limit. Mark close crops as their own shot and validate the protected detail. Examine the first stable frame, fastest move and exit. Decide whether lost clarity comes from lens, blocking, motion blur or lighting before requesting another take.

## Check the result

Call themes_review_cinematography with normalized projected rectangles and matched landmarks. Confirm the intended parallax, focus and readability in the render. At continuous cuts check signed speed with themes_validate_continuity.

Example for `themes_review_cinematography` with illustrative data

```json
{"purpose":"mark stays legible","samples":[{"at":0,"subject":{"x":0.25,"y":0.1,"w":0.5,"h":0.8},"lens":{"focalMm":50,"sensorWidthMm":36,"subjectWidth":0.36,"depth":1}}]}
```

Use measured tracks or clearly identified planning estimates. Only the supplied intervals and properties are checked. Report missing evidence. Keep approved material and scope intact. For revisions inspect the affected frames and adjacent action, make the smallest authorized repair and replay at speed. Review alone does not authorize production or publication.

## Measure camera travel on rendered footage

1. Call `themes_track_subject` with a source and no subjects. Read the images in inspectFrames order. Choose a sharp, unobstructed frame per shot and describe a distinguishing mark for each instance. Request other inspectFrames if needed. Confirm the shot boundaries and override false cuts with shotStarts. Zero is implicit. All indices are relative to this resampled window.
2. Give each subject a role and a tight box from the top left, relative to the whole frame. For occlusions, turns and major pose changes add an anchor on either side. Check a few returned boxes against images before evaluating. Use the same identity across a cut only when the picture supports it. A label alone cannot locate an object.
3. Call `themes_decompose_camera` with the same groundings. Example for a product with two confirmed views, with the upper region excluded because it contains moving scenery.

```json
{"source":{"threadId":"THREAD","generationRef":{"kind":"generation","handle":"gref_0123456789abcdef0123456789abcdef"}},"fps":30,"durationSeconds":8,"interval":6,"detailEvery":1,"exclude":[{"x":0,"y":0,"w":1,"h":0.5}],"subjects":[{"role":"product","label":"Silver bottle with green cap","anchors":[{"frame":25,"box":{"x":0.3,"y":0.2,"w":0.4,"h":0.6}},{"frame":155,"box":{"x":0.35,"y":0.25,"w":0.3,"h":0.45}}]}]}
```

Read camera as image motion on the selected background. The fit uses translation about the frame center, uniform scale and roll. For a static scene a right pan usually moves the picture left. Compare displacements over equal intervals. Inspect inliers, residual error and spatial support. A null fit has insufficient evidence. Shorten interval for fast travel. Use longer intervals to resolve small moves. Avoid flashing transitions, reflections, other actors, title cards and independent effects. Specify exclude boxes to isolate a stable plane. Compare near and far passes for parallax. A single view cannot distinguish a dolly from a zoom reliably.

For a continuous pullback inspect the subject's local log-height rate on either side. The regression spans about 0.65 seconds and cannot certify a tangent. Inspect the last and first frame steps, playback and the original curves when available. Try the shot locked and with a longer lens before adding camera complexity. Adjust one cause, then repeat with the same windows and masks.
