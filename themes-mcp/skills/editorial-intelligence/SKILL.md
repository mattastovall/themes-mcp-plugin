---
name: editorial-intelligence
description: Direct match cuts, sound bridges, reaction timing, alternative trims, parallel action and editorial decisions on existing footage.
---

# Choose the relationship across the cut

Identify the emotional turn and the new information. Try a clean cut. Protect story and emotion first, then rhythm, eye trace, composition and physical continuity. Change one boundary at a time.

## Name the relationship

| Need | Cut to try | Inspect |
| --- | --- | --- |
| Preserve action | Match on action or motion match | Phase, gaze, apparent vector and speed |
| Connect shapes | Graphic match | Contour, visual center and brightness |
| Connect ideas | Associative cut | Whether the second image changes the reading of the first |
| Show what someone sees | Eyeline match | Gaze, screen axis and height |
| Anticipate or linger | J-cut, L-cut or sound bridge | Sound cause, word clarity and room tone |
| Create surprise | Smash cut | Earned contrast and enough time for recognition |
| Conceal a join | Invisible cut under an occluder | Direction, texture and motion blur |
| Compress time | Ellipsis or cutaway | Clear before and after states |
| Show consequence | Reaction cut | First readable change in expression |
| Build simultaneous tension | Parallel editing | Distinct geography and convergence |

## Compare before committing

Read exact source IDs, available handles, delivery fps, revision and current trim. Use a roll to move the picture boundary while leaving total duration unchanged. Moving the boundary later uses outgoing tail frames and removes incoming head frames. A slip selects different source frames inside the same timeline range. A ripple changes downstream timing and needs a new cue check.

For a disputed impact audition two frames early, on contact and three frames late. Set cutFrame to the current first incoming frame, anchorFrame to the event. Supply available extra material and discard offsets that consume a whole shot. For a carry keep the tangent continuous for each candidate. On a saved cut use themes_ask_motion_editor first for subjective motion changes. Make independent preview copies when authorized, preserve audio, label only A/B/C, show playable ranges via themes_present and keep the source revision unchanged. A request for an exact trim takes priority.

Freeze observations before reading the plan. Supply normalized evidence scores only after playback. An early cut may let the sound complete the action. A late cut can establish a consequence. Explain that choice without implying the mathematical comparison proves taste.

## Check the result

Use themes_compare_edits for handle-safe roll alternatives. Preview the same passage with identical sound at speed, muted and audio only. Score only viewed alternatives. Keep a tie open. Recheck the selected trim and neighbors.

Example for `themes_compare_edits` with illustrative data

```json
{"fps":30,"cutFrame":60,"anchorFrame":60,"outgoingHandle":8,"incomingHandle":5,"offsets":[-2,0,3]}
```

Use measured tracks or clearly identified planning estimates. Only the supplied intervals and properties are checked. Report missing evidence. Keep approved material and scope intact. For revisions inspect the affected frames and adjacent action, make the smallest authorized repair and replay at speed. Review alone does not authorize production or publication.

## Inspect the rendered relationship

Review pictures once before consulting the brief. Record what changed, what became readable and what you felt. For a motion match inspect subjects and background separately with themes_decompose_camera. Audition the same soundtrack with adjacent roll offsets from themes_compare_edits. Prefer the version serving emotion, story and rhythm before resolving minor geometry. Render alternatives only from real handles.
