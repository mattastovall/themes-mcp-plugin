---
name: animation-principles
description: Design or diagnose animation in Themes films, motion graphics, kinetic type, characters and 3D product shots. Choose timing, spacing, easing, weight, stagger and follow-through. Use for floaty, stiff, busy or mechanical movement.
---
For generated images, storyboard keyframes and video in a Themes production, use `themes_list_models` and stay in Themes across revisions unless explicitly switched. For approved artwork, acting or mixed media, read [image and video production](../image-video-production/SKILL.md) or `themes_production_guide` topic `route` before choosing a starter. Keep reference-only boards out of frame zero. Pilot the hardest move and compare an actual frame against the selected art. For new custom animation, 3D, interactive graphics, type, sound or browser tools, start with `themes_sdk` (via `themes_access_catalog` and `themes_access_tool` on short lists). Save the offline example, edit its source, preview and export locally. Honor explicit choices and keep saved cuts in the Themes editor.
# Direct one movement

Name what should catch the eye, the event it must hit and what should continue afterward. Preserve approved frames, style, sound cues and physical constraints. For a shot sequence use [visual pacing](../visual-pacing/SKILL.md) and [cinematic choreography](../cinematic-choreography/SKILL.md). Keep the subject, camera and supporting layers on one frame clock.

Only when each slider updates the actual project preview live, open `themes_ask_motion_editor` first with cutId and target. For local work use `themes_ask_controls` only with the same live feedback. Respect precise one-off instructions and declined controls. Preview before applying. For implementation inspect `themes_animation_discover` for supported movements, units and properties. Examples below are starting points, not tool arguments. A critique alone authorizes no edits or renders.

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

## Validate a movement

When frame samples are available, call `themes_validate_motion` before rendering. Supply fps, firstFrame, step in frames and a tolerance for each physical assumption. Use actual output coordinates for a projected move. Keep units consistent. Never infer a measurement from a prompt.

```json
{"fps":30,"checks":[
  {"kind":"gravity","label":"ball rise","firstFrame":30,"step":5,"samples":[0,20,35,50,100],"rest":"end","tolerance":1},
  {"kind":"acceleration","label":"fall in px","firstFrame":0,"samples":[0,0.55,2.2,4.95],"target":990,"tolerance":0.01},
  {"kind":"continuity","label":"pullback width","firstFrame":47,"before":[400,380,361],"after":[200,190,180.5],"metric":"logSize","tolerance":0.03},
  {"kind":"volume","label":"contact","firstFrame":30,"scales":[{"x":1.1,"y":0.82,"z":1.1}],"tolerance":0.02},
  {"kind":"settling","label":"hero title opacity","firstFrame":48,"samples":[0.7,0.95,1,1,1],"target":1,"byFrame":50,"tolerance":0.01}
]}
```

- Split free flight at contacts and apexes. Use gravity only for constant projected acceleration. Its expected positions preserve timing and endpoints. For acceleration use signed units per second squared. Check the interpolated frames too.
- For a carry across a cut use three consecutive samples ending on the outgoing shot and three starting on the incoming shot. Compare each position axis in units per second or log size per second for a pullback. Allow an intentional rest only where motivated. A bounce reverses speed and is a separate event.
- Use actual 3D scale ratios for volume. A silhouette alone cannot establish depth. For settling include the deadline and the full intended hold so a late rebound is visible.
- Within approved scope, repair only the failing span, sample it again and rerun the same checks. Report residual failures. Keep intentionally stylized timing when requested. Mathematical checks cover supplied data only. Verify the rendered action and adjacent cuts at speed.

## Diagnosis and repair

| Symptom | Inspect first | Single trial |
| --- | --- | --- |
| Floaty landing | Last three gaps before contact | Remove the pre-contact ease-out while preserving the impact frame. |
| Robotic gesture | Wrist path and simultaneous stops | Add one passing pose or delay the cuff by two frames. |
| Weak payoff | Whether the eye arrives in time | Hold the anticipation pose two frames longer within the existing beat. |
| Busy reveal | Competing speed peaks | Delay the supporting layer until the hero reads. |
| Visible restart at a cut | Signed displacement on either side | Restore through-speed and remove a duplicated boundary frame if present. |

Report the target, frame range, observed symptom, changed parameter and intended result. Compare the same interval before and after at 1× and in five-frame strips around contact or a cut. Check adjacent beats, audio sync and final-size readability. State which checks were actually performed. Without playback, label the diagnosis provisional.
