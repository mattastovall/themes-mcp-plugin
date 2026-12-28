---
name: pacing-and-rhythm
description: Plan and diagnose shot lengths, musical accents, action spacing, voice timing, reading windows, tension and release.
---

# Conduct the different clocks

Place the payoff and the reaction first. Map editorial, physical, camera, musical, verbal, informational, emotional and typographic timing to the same frames. Reserve strong synchronization for the most important change.

## Design a phrase

| Shape | Construction | Failure to check |
| --- | --- | --- |
| Escalation | Shorten intervals as stakes rise | No room left for the last beat |
| Anticipation and impact | Build pressure, withdraw sound, then hit | A premature reveal |
| Wave | Alternate effort, relief and renewed pressure | Identical repeated cycles |
| Interruption | Establish a pattern and break it once | Arbitrary jump without consequence |
| Breathing room | Hold a readable reaction before moving again | A hold without new perception |

Build a row for each beat. Log frame range, event, focal point, subject speed, camera vector, transient, stressed syllable, new fact, intended feeling and stationary reading frames. Allow one track to carry while another rests. In a reveal, lead with an intake of breath, expose the label on the key word and let a small sound trail the contact. Keep the shot going long enough for the viewer to name what changed.

## Rehearse the read

For dense type or product demos, play a rough pass with the actual words and recorded voice if available. Mark when the viewer can first identify the result, when the whole phrase is legible and when the next movement draws attention away. Count only the uninterrupted reading window. A moving background can consume it even while the title stays still.

At 30 fps a title settled at frame 40 and obscured at frame 66 gets 26 frames. If a timed read needs 32, recover six frames by advancing the settle, delaying the interruption or simplifying editable copy. Preserve required words. In `themes_film_analyze_pacing` split the shot at 40 and 66 and put `readFrames: 32` on that interval. Checking the entire shot would hide the deficit.

## Measure and repair

For a music-led flyby, run `node skills/themes-mcp/scripts/check-silhouette.mjs --cues mix.m4a 0 8000 30` from the plugin root with your delivery-clock mix, window in milliseconds (up to 12 seconds) and fps. Audition the attacks. Commit to one cue and one visible event before drawing. Work back from the crop to the first readable pose and forward to a clean reading window. Follow [the measured pass](../motion-graphics-direction/SKILL.md#check-the-change-wingbeat-and-music-together) to check signed frame error and clearance on the actual render.

For a fast transformation, mark when the eye picks up the subject, when its new silhouette reads and when it leaves the frame. Give recognition room while the subject keeps traveling. On a close pass, compare center position and apparent width at equal frame intervals. A plateau before the edge makes a flyby feel like a graphic settling. Continue the path beyond the crop and delay competing entrances. To shorten the shot, trim repeated motion or empty travel first.

Time the selected recording. Place visible recognition against the actual word, not merely the beginning of the mask. For audio leads use a positive desired visual minus audio offset. Estimate energy from measured motion or annotate it as a judgment. Set readFrames from a timed read at delivery size. Group short contiguous spans for a within-shot study, or supply complete shots for editorial rhythm. Mark intention before interpreting low energy.

If the middle drags, remove a repeated explanation before accelerating every shot. If the reveal is hard to parse, move secondary changes away from the peak. If speech is dense, move the picture cut under the line before shortening the voice. Test the sequence without music and listen without picture.

## Check the result

Call themes_film_analyze_pacing with contiguous ranges, activity estimates and actual accents. Review repeated lengths, crowded events, speech and reading budgets. Mark intentional holds and keep purposeful silence.

Example for `themes_film_analyze_pacing` with illustrative data

```json
{"fps":30,"shots":[{"start":0,"end":40,"subject":"approach","energy":0.8},{"start":40,"end":66,"subject":"settled title","energy":0.2,"readFrames":32},{"start":66,"end":105,"subject":"next action","energy":0.7}],"accents":[{"label":"title cue","audio":38,"visual":40,"offsetFrames":2}],"changes":[40,66]}
```

Expect a six-frame short-read warning and zero sync error. Moving the interruption and the matching shot boundary to 72 gives the full read. Recheck the shortened next action.

Use measured tracks or clearly identified planning estimates. Only the supplied intervals and properties are checked. Report missing evidence. Keep approved material and scope intact. For revisions inspect the affected frames and adjacent action, make the smallest authorized repair and replay at speed. Review alone does not authorize production or publication.

## Inspect the rendered relationship

Start with `themes_inspect_media` overview and its `motionSheet`. Compare the spacing of peaks, holds and reversals to cut times, `onsetsMs` and speech intervals. Use `eventTimesMs` for sample indices. A fast patch and a full-frame sweep can share a mean speed. Check moving area, direction and scale. A low-flow hold may still carry speech or a reveal. Verify each claimed accent against pictures and listening audio. Treat missing data and unstable tempo as uncertain. For example, sound at 1720 ms leads a peak at 1800 ms by 80 ms. Check whether it cues the attack or is meant to land on the peak before suggesting a shift. See `themes_production_guide` topic `motion_sheet` for a synchronized pull.

Place themes_decompose_camera samples, subject travel, speech and music on one frame grid. Compare a contact to the actual transient and the first readable frame to the stressed syllable. Do not use mix volume as speech timing. Keep intentional reaction holds explicit. Shift only the competing beat and recheck.
