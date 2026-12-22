---
name: subtitle-direction
description: Choose subtitle mode, segment verbatim speech, place readable captions around moving subjects and check synchronization in Themes.
---

# Time language to the picture

Choose the text mode before styling. Bind verbatim dialogue to the selected source and group complete thoughts around breath and stress. Plan a stable reading area across the entire shot and protect the visual payoff.

## Pick the text contract

- Cinematic dialogue. Hold a stable baseline, minimal entrance and speaker-aware phrases.
- Editorial interview. Preserve the speaker’s words and pauses. Keep lower thirds clear.
- Social sound-off. Make complete short phrases readable before the next visual event.
- Kinetic captions. Animate a phrase once on a stress and leave stationary reading time.
- Emphasis. Extract only explicitly requested highlights. Label omissions.
- Karaoke. Use word or syllable timing and a legible inactive state.
- Graphic supers. Keep authored copy separate from the speech transcript.
- Accessibility. Include speaker identification and meaningful sounds when needed. Avoid color-only meaning. Retain the original track separately when adding descriptions.

## Segment and place

Read themes_get_story_cut and the recording's aligned words. Check themes_transcribe_story_cut_audio status before considering paid transcription. Keep cue text verbatim unless rewriting was requested. Split at clause boundaries and breaths. Keep negations with verbs, articles with nouns, names and measurements together. Avoid a short orphan on its own line. Respect language-specific segmentation, speaker changes and right-to-left ordering. For example, break “When the lid clicks / the light turns green” at the clause boundary. Keep “turns green” together.

Map faces, mouths, hands, label, existing graphics, disclosures and platform exclusions at each important frame. Find a shared clear strip across the shot. Prefer moving a whole group once over chasing a face frame by frame. If no clear strip exists, preview a reframe or reserve space before shrinking. Measure glyph bounds including strokes at final resolution. Check the least contrasting frame, with and without a backing strip.

## Apply and verify

Use themes_production_guide topic captions for current style selection and timing. Preview themes_author_cut_cues with previewOnly true, the exact revision and source word identifiers. Repeated phrases need both word anchors. Preserve editable tracks. Use subtitles for dialogue and lyrics tools for songs.

Use one ordered track per call with exclusive end frames. Split obstacle ranges as objects move. Include safe rectangle, original transcript, speech range, actual text box, contrast samples and shaped widths when available. Read budget excludes entrance and exit. Set limits for the language and placement. Defaults are review heuristics. A pause in dialogue can explain a gap. Never shorten a disclosure or change approved speech to silence a warning.

## Check the result

Run themes_validate_subtitles with measured cue ranges, shaped line widths, protected boxes and contrast across the shot. Review at phone size with sound off and then with speech. Recheck after trim, crop, font or language changes.

Example for `themes_validate_subtitles` with illustrative data

```json
{"fps":30,"cues":[{"start":10,"end":64,"text":"The light turns green.","source":"The light turns green.","speech":{"start":10,"end":64},"box":{"x":0.1,"y":0.8,"w":0.8,"h":0.08},"contrast":[6,5.1],"lineWidths":[0.61],"keepTogether":["turns green"]}],"obstacles":[{"start":30,"end":48,"label":"label","box":{"x":0.3,"y":0.42,"w":0.4,"h":0.2}}]}
```

Use measured tracks or clearly identified planning estimates. Only the supplied intervals and properties are checked. Report missing evidence. Keep approved material and scope intact. For revisions inspect the affected frames and adjacent action, make the smallest authorized repair and replay at speed. Review alone does not authorize production or publication.

## Inspect the rendered relationship

Use themes_track_subject on a clean view of each face, mouth, package, label or working hand. Transfer confirmed boxes as timed obstacles to themes_validate_subtitles. Caption intersection counts use detected strokes and tracked rectangles. Inspect the full backing, legal copy and moving background before moving a caption. Keep one stable position across the phrase and preserve verbatim wording.
