---
name: visual-attention
description: Map primary and secondary subjects, visual competition, gaze handoffs and protected regions for films and motion graphics.
---

# Plan the next fixation

For each beat identify one primary read, supporting action, incoming direction and the next target. Lead the eye with gaze, movement, light or sound. Give a new object a quiet interval to be recognized.

## Draw a viewing path

Start from the last image the viewer should remember. Work backward to the cue that would make them look there. Write frame, primary read, secondary gesture, expected eye position, next position and handoff. Normalize x and y by frame width and height. Recalculate after each crop.

A presenter can look at a hand, the hand can expose a product, a glint can lead to its name, and a stationary product can give the headline room. Pause supporting motion while the viewer reads. Use contrast or a sound cue before adding an arrow. If the subject is revealed through a mask, measure the first recognizable contour.

## Compare attention

Watch a thumbnail at speed before reading the plan. Freeze the first impression at each turn. Mask the loudest secondary element and replay. If the action becomes clearer, reduce that element or delay its peak. Include subtitles as a competing region when present. Protect the face, demonstration and label against moving overlays.

For a tracked shot, sample consecutive instants at comparable intervals. For a cut, supply the frames on each side. Strength from 0 to 1 is a shared editorial estimate of current contrast, novelty and motion. A jump can be intentional. Verify the arrival before changing the edit.

## Check the result

Use themes_film_analyze_attention on annotated target and competitor boxes with consistent strength estimates. Check the projected path at delivery size. Record viewer observations separately from estimated salience.

Example for `themes_film_analyze_attention` with illustrative data

```json
{"samples":[{"at":14,"primary":"label","target":{"x":0.4,"y":0.35,"w":0.2,"h":0.3},"strength":0.8,"competitors":[{"label":"headline","strength":0.9,"box":{"x":0.3,"y":0.55,"w":0.4,"h":0.15}}]}]}
```

Use measured tracks or clearly identified planning estimates. Only the supplied intervals and properties are checked. Report missing evidence. Keep approved material and scope intact. For revisions inspect the affected frames and adjacent action, make the smallest authorized repair and replay at speed. Review alone does not authorize production or publication.

## Inspect the rendered relationship

For each beat mark the primary target, supporting action, incoming motion, expected gaze and handoff. On a product demonstration follow the face, then hand, package, benefit and settled CTA. Use themes_track_subject to anchor those targets separately. Compare their projected boxes and movement with the intended handoff in themes_film_analyze_attention. An edge center can move because of typography. It cannot establish human gaze.
