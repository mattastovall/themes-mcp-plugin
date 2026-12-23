---
name: continuity-and-compositing
description: Review hard cuts, composite integration, match moves, occlusion, lighting, shadows, grain and spatial continuity.
---
For new custom animation, 3D, interactive graphics, type, sound or browser tools, start with `themes_sdk` (via `themes_access_catalog` and `themes_access_tool` on short lists). Save the offline example, edit its source, preview and export locally. Honor explicit choices and keep saved cuts in the Themes editor.
# Match the physical handoff

State what persists across the join and what may change. Lock the matched feature, motion axis and timebase. Match apparent velocity, action phase, gaze, depth and light wherever continuity is intended.

## Separate three problems

1. Geography. Preserve screen direction or show the axis crossing. Match support, hand, phase, eyeline and the object count. Record any intentional time jump.
2. Camera. Match the apparent rate of shrinkage for a pullback using logSize. Use position per moving axis in normalized frame units. Carry the curve through a hard cut without a pause. A subject or world can change. A stable axis does not need a carry test. Use themes_validate_motion with allowStop for an intended rest.
3. Composite. Reconstruct lens and crop before tracking. Use the same scene clock for camera, surface, depth and shadow passes. Keep occluders in front. Match key angle, contact shadow, softness, reflection direction, grain, exposure, shutter blur and focus. Inspect premultiplied edges over both black and white. Restore foreground grain after compositing.

## Check the boundary

Use themes_review_cut_boundaries on the exact export revision and inspect the underlying layers for suspected defects. Track a consistent feature on each side. Frame indices are zero based. Supply the last three outgoing and first three incoming samples in chronological order. A continuous carry uses nonzero, same-sign velocity. Tolerance is per second. Phase is elapsed action fraction. Shadow angles are circular degrees. Only compare exposure or shadow across a designed lighting change when they should match.

If the outgoing camera brakes, extend its source curve beyond the edit. If the destination restarts, remove the duplicated start pose and fit the incoming tangent. Avoid crossfading a bad trajectory. For a halo, inspect the matte edge and contamination before replacing footage. For attached surfaces see [engine motion](../cinematic-choreography/references/engine-motion.md).

## Check the result

Run themes_validate_continuity with three real consecutive samples on each side of a carry. Inspect the matte and underlying plate separately. Play the join at 1× and examine both five-frame strips before and after repair.

Example for `themes_validate_continuity` with illustrative data

```json
{"fps":30,"cutFrame":60,"before":{"focus":{"x":0.5,"y":0.5}},"after":{"focus":{"x":0.5,"y":0.5}},"carries":[{"label":"apparent width","metric":"logSize","before":[400,380,361],"after":[200,190,180.5],"tolerance":0.03}]}
```

Use measured tracks or clearly identified planning estimates. Only the supplied intervals and properties are checked. Report missing evidence. Keep approved material and scope intact. For revisions inspect the affected frames and adjacent action, make the smallest authorized repair and replay at speed. Review alone does not authorize production or publication.

## Inspect the rendered relationship

Take a separate visual anchor in each shot using themes_track_subject. Use themes_decompose_camera to distinguish a moving foreground from background travel. Compare visible shrinkage and screen direction independently of any world-space match. Check the contact shadow, light direction, occlusion order and highlight progression. Mark the join unknown when one side lacks evidence.
