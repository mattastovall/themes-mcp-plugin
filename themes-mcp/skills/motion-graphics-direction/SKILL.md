---
name: motion-graphics-direction
description: Direct kinetic type, titles, supers, diagrams, editable reveals and product lockups over moving footage.
---
For new custom animation, 3D, interactive graphics, type, sound or browser tools, start with `themes_sdk` (via `themes_access_catalog` and `themes_access_tool` on short lists). Save the offline example, edit its source, preview and export locally. Honor explicit choices and keep saved cuts in the Themes editor.
# Choreograph graphic layers

Choose the first readable frame and the last frame that must remain still. Work backward to the entrance. Give each graphic a reason to move, an anchor and an exit relationship to the next shot.

## Block three layers

Place hero, explanation and atmosphere on separate editable layers. Attach annotation to the measured surface or feature and track a consistent offset. Use a fixed screen anchor for reading. Choose a reveal that expresses the idea. A wipe along a seam can explain assembly. A growing diagram can show quantity. A stationary title can frame a moving subject.

## Build the clock

At 30 fps, three groups with eight frames of travel and a three-frame stagger settle after fourteen frames. If the read must begin on frame 40, start at 26. Test one group with a quick pickup and quiet landing. For a ten-frame reveal try position progress 0%, 56%, 84%, 97%, 100% at frames 0, 2, 5, 8 and 10. Adjust by perceived distance and mass. Respect grapheme clusters and reading order. Preserve brand proportions and required copy.

Use themes_animation_discover for current editable presets and fields. Keep text live, retain source handles and use the same rig identifiers for revisions. For subjective refinements use themes_ask_motion_editor on saved cuts and themes_ask_controls for local projects. Preserve a continuous move across a cut when the title is part of the world. Screen titles may remain locked.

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
