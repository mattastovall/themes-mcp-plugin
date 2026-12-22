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

## Measure and repair

Time the selected recording. Place visible recognition against the actual word, not merely the beginning of the mask. For audio leads use a positive desired visual minus audio offset. Estimate energy from measured motion or annotate it as a judgment. Set readFrames from a timed read at delivery size. Group short contiguous spans for a within-shot study, or supply complete shots for editorial rhythm. Mark intention before interpreting low energy.

If the middle drags, remove a repeated explanation before accelerating every shot. If the reveal is hard to parse, move secondary changes away from the peak. If speech is dense, move the picture cut under the line before shortening the voice. Test the sequence without music and listen without picture.

## Check the result

Call themes_film_analyze_pacing with contiguous ranges, activity estimates and actual accents. Review repeated lengths, crowded events, speech and reading budgets. Mark intentional holds and keep purposeful silence.

Example for `themes_film_analyze_pacing` with illustrative data

```json
{"fps":30,"shots":[{"start":0,"end":48,"subject":"fall","energy":0.8},{"start":48,"end":105,"subject":"reveal","energy":0.3,"readFrames":32}],"accents":[{"label":"impact","audio":47,"visual":48,"offsetFrames":1}],"changes":[46,47,48]}
```

Use measured tracks or clearly identified planning estimates. Only the supplied intervals and properties are checked. Report missing evidence. Keep approved material and scope intact. For revisions inspect the affected frames and adjacent action, make the smallest authorized repair and replay at speed. Review alone does not authorize production or publication.

## Inspect the rendered relationship

Place themes_decompose_camera samples, subject travel, speech and music on one frame grid. Compare a contact to the actual transient and the first readable frame to the stressed syllable. Do not use mix volume as speech timing. Keep intentional reaction holds explicit. Shift only the competing beat and recheck.
