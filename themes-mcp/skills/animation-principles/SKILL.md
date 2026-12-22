---
name: animation-principles
description: Design or diagnose animation in Themes films, motion graphics, kinetic type, characters and 3D product shots. Choose timing, spacing, easing, weight, stagger and follow-through. Use for floaty, stiff, busy or mechanical movement.
---

# Direct one movement

Name what should catch the eye, the event it must hit and what should continue afterward. Preserve approved frames, style, sound cues and physical constraints. For a shot sequence use [visual pacing](../visual-pacing/SKILL.md) and [cinematic choreography](../cinematic-choreography/SKILL.md). For controls operated by a person use [interaction motion](../interaction-motion/SKILL.md).

For subjective refinements to a saved cut open `themes_ask_motion_editor` first with cutId and target. For local work use `themes_ask_controls` with a replay and relevant parameters. Respect precise one-off instructions and declined controls. Preview before applying. For implementation inspect `themes_animation_discover` for supported movements, units and properties. Examples below are starting points, not tool arguments. A critique alone authorizes no edits or renders.

## Twelve principles in practice

| Principle | Decision to make | Check |
| --- | --- | --- |
| Staging | Place the change against quiet contrast. | Can you find it on a phone with sound off? |
| Anticipation | Before a throw, coil the shoulder away from the target. | Does the viewer know where to look before release? |
| Straight ahead and pose to pose | Lock acting extremes and contact frames, then animate loose smoke forward. | Does the effect still belong to the actor's clock? |
| Timing | Give the decision a beat, then commit quickly. | Can you read both thought and action? |
| Slow in and slow out | Crowd positions near a rest. Keep speed through a passing pose. | Does the subject brake without a cause? |
| Arcs | Trace the wrist around the elbow or the camera around a pivot. | Does a straight path reflect a real constraint? |
| Squash and stretch | Compress yielding material on impact and compensate across the other axes. | Does volume survive? Keep rigid packaging rigid. |
| Follow-through and overlapping action | Stop the torso before the sleeve. | Does the sleeve continue along its incoming path? |
| Secondary action | Let a glance support the hand reaching. | Does hiding the glance improve clarity? If so, simplify it. |
| Exaggeration | Push one readable contrast such as a longer coil or wider stance. | Is the intent clearer without breaking likeness? |
| Solid drawing | Keep depth, foreshortening and balance consistent in passing poses. | Check silhouette and support from a second angle. |
| Appeal | Give the subject a recognizable rhythm, such as a hesitant double take. | Would a different character make the same choice? |

## Timing and spacing

Mark preparation, release, contact, recovery and readable hold in frames. Convert each absolute cue with round(seconds × fps) to prevent cumulative drift. For a drop ending at frame 18, try frames 6, 9, 12, 15, 18 at 0%, 6%, 25%, 56%, 100% of the fall. Growing gaps convey acceleration. A hard floor changes velocity immediately. An easing curve that slows before impact makes the object hover.

## Easing and curves

Use normalized cubic Bézier control points (x1,y1,x2,y2) when supported. Keep time handles in [0,1]. Preserve an approved curve over these trials.

| Intent | Trial duration | Trial curve | Look for |
| --- | --- | --- | --- |
| Title arriving at rest | 320 ms | (0.18,0.78,0.24,1) | Brisk pickup and a quiet landing |
| Exit past the edge | 200 ms | (0.55,0,0.85,0.4) | Speed maintained as it leaves |
| Reposition between rests | 420 ms | (0.42,0,0.58,1) | One speed peak |
| Constant conveyor travel | Match distance to speed | linear | Equal gaps per frame |

Compare the value graph's slope with the speed graph's peaks. A horizontal value tangent means a stop. For a continuous camera move across a hard cut, match apparent direction and instantaneous screen speed, accounting for distance and segment duration. For pullbacks compare fractional shrinkage per frame across both shots. Keep matching nonzero tangents through the join. Inspect both sides and play through at speed.

## Weight and physics

Show mass in the effort to start, transfer of support and time to arrest motion. Keep planted feet fixed through the weight shift. For a flexible badge try scale 94% → 103% → 99% → 100% at frames 0, 6, 9, 12 at 30 fps. Reduce the rebound for a damped material. For a rigid tin let the shadow, camera or surrounding fabric react. Avoid scaling the label independently.

## Motion graphics

Identify the hero, its supporting graphic and the background. Give one layer priority at each beat. For a 30 fps reveal, let the mask clear by frame 8, resolve the hero at 10 and settle the accent at 13. Keep the background quiet through the read. If the reveal feels late, align the first recognizable silhouette to the spoken word and back-time the mask. Keep effects editable and check clipping at maximum travel.

## Typography

Group by meaning and stagger in reading order. For four words at 30 fps try starts at 0, 2, 4, 6 and eight frames of travel each. The last word settles at 14. Measure reading time from there. If the next cut is at 18, group words or start earlier. Test the actual line aloud and on a phone. Keep required copy legible throughout its required display window. Avoid splitting graphemes or moving a line while the viewer must read it.

## Spatial animation

Set world units, pivot, support plane and camera target before keying. For a turntable, center the pivot on the product base, test a quarter turn and inspect the label edge-on. For an orbit, hold the product fixed and track near and far landmarks for parallax. Inspect a side view for sliding, intersections and broken joint arcs. Check the delivery camera for silhouette and focus. Bake dependent simulations only after timing is stable. For compositing retain the evaluated pose and camera per frame. See [engine motion](../cinematic-choreography/references/engine-motion.md).

## Diagnosis and repair

| Symptom | Inspect first | Single trial |
| --- | --- | --- |
| Floaty landing | Last three gaps before contact | Remove the pre-contact ease-out while preserving the impact frame. |
| Robotic gesture | Wrist path and simultaneous stops | Add one passing pose or delay the cuff by two frames. |
| Weak payoff | Whether the eye arrives in time | Hold the anticipation pose two frames longer within the existing beat. |
| Busy reveal | Competing speed peaks | Delay the supporting layer until the hero reads. |
| Visible restart at a cut | Signed displacement on either side | Restore through-speed and remove a duplicated boundary frame if present. |

Report the target, frame range, observed symptom, changed parameter and intended result. Compare the same interval before and after at 1× and in five-frame strips around contact or a cut. Check adjacent beats, audio sync and final-size readability. State which checks were actually performed. Without playback, label the diagnosis provisional.
