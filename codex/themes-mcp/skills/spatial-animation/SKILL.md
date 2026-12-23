---
name: spatial-animation
description: Direct 3D character and product animation, rigs, contacts, arcs, secondary motion, material response and collisions in Themes.
---
For new custom animation, 3D, interactive graphics, type, sound or browser tools, start with `themes_sdk` (via `themes_access_catalog` and `themes_access_tool` on short lists). Save the offline example, edit its source, preview and export locally. Honor explicit choices and keep saved cuts in the Themes editor.
# Block forces before curves

Work backward from contact. Set a world scale, support planes, object pivots, collision bounds, joint limits and surface materials. Draw the force path before placing keys. Track the camera separately from the subject.

## Build a scene ledger

Record units, up axis, scale reference, mass cues, parent, pivot, support point, depth order and light direction. For each beat write the driving force, contact pair, start and release frame, extreme pose and first stable pose. Convert all sampled positions to one Y-up world space. A planted ankle can move while the toe stays planted. Constrain the actual support landmark.

- Throw. Plant the feet, load the hips, turn the torso, lead with the elbow, release at the wrist and recover over a new support point. Offset cloth and fingers from the drive. Check silhouette in the delivery view and balance from the side.
- Rolling product. Relate travel to radius times angle in radians unless a slip is intentional. For a landing place the lowest point on the support surface, arrest vertical speed at contact and let angular momentum dissipate. Keep rigid packaging intact. Let a lid, surface, light or shadow react.
- Falling object. Under constant projected gravity, halfway through a drop from rest only one quarter of the travel is complete. Split the rebound at its apex. A soft object can redistribute volume. Keep a metal can rigid and reduce each rebound height.
- Vehicle. Time the suspension to wheel contact. Drag opposes travel and friction acts at contact. Animate attached parts from their parents before adding residual motion. Use a wide pass to verify scale, then inspect contacts close up.

Use [rig guidance](../cinematic-choreography/references/humanoid.md) for skeletons. Preserve camera and bone transforms using [engine motion](../cinematic-choreography/references/engine-motion.md). For generated footage identify a visible proxy and write a reference pose sequence. Do not claim measured world depth from one uncalibrated view.

## Sample the block

Sample each support phase independently. Pass degrees unwrapped across 360, angular acceleration in degrees/s², path turn per sample and jerk in world units/s³. Choose limits from the approved reference or rig. A bounds hit only warrants mesh inspection. Use the same frame clock for secondary reactions.

## Check the result

Use themes_validate_spatial_motion on consecutive world landmarks. Split at impacts. Check planted drift, joint and angular limits, path kinks, jerk and candidate intersections. For flight and deformation also run themes_validate_motion. Inspect meshes at the flagged frames.

Example for `themes_validate_spatial_motion` with illustrative data

```json
{"fps":30,"label":"shoe contact","firstFrame":14,"planted":true,"groundY":0,"tolerance":0.002,"samples":[{"position":{"x":1,"y":0,"z":2}},{"position":{"x":1.04,"y":0,"z":2}}]}
```

Use measured tracks or clearly identified planning estimates. Only the supplied intervals and properties are checked. Report missing evidence. Keep approved material and scope intact. For revisions inspect the affected frames and adjacent action, make the smallest authorized repair and replay at speed. Review alone does not authorize production or publication.

## Inspect the rendered relationship

Block the force chain from support through the hips and torso to the hand and prop. For each contact record the pivot, scale, plane, grip, load, release and recovery. Check a tracked prop against its support in screen space with themes_decompose_camera. A slipping residual suggests a contact check. Confirm in world coordinates with themes_validate_spatial_motion before changing a rig.
