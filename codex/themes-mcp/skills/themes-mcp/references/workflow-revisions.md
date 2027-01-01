# Inspection and revision

## 5. Inspect and revise

For “replace the product in this clip” or “make this character perform that
movement,” call `themes_transform_shot`. Supply the original video as
`source` and a clean packshot or target performer still as `appearance`.
Each accepts a saved generation handle or an owned upload as
`{"referenceId":123}`. For product_swap name the original object in `target`
(e.g. “red can held in the right hand”). For motion_transfer use a single
clearly visible performer, and match framing in the target still. Choose a
continuous 2–15 second shot. Use `startSeconds` and exclusive `endSeconds`
for part of a longer clip. Keep the same key and arguments when polling.

The tool returns a private candidate with the original soundtrack and timeline.
Inspect source, reference, and result at the beginning, middle, end and around
occlusions. For swaps, check label, silhouette, grip and reappearance. For
motion, compare pose order, direction, and gesture timing. Tell the user about
drift. Use a new key only for a deliberate new take.


For “change what they say” or “lip-sync this recording,” call
`themes_replace_dialogue`. Give the thread, source (a saved generation handle
or `{"referenceId":123}` for an uploaded video), start and exclusive end in
seconds, and a stable idempotency key. Choose a 2–15 second interval with one
visible speaker. For example, use `startSeconds: 1`, `endSeconds: 4.5`,
and `line: "The blue train arrives at noon."`. For an approved voice take,
supply its owned `audioReferenceId` instead of text. The recording starts at
the interval boundary and must fit. Repeat the same arguments after
`nextPollSeconds`. Review the resulting private clip for wording, identity
and mouth timing before presenting a final take. For text retakes, listen from
both edit boundaries. A generated speaker can add words in a long interval
or drop the opening words in a short one. For approved copy that must be
verbatim, use a recording of the complete line and align the start to the
first intended syllable. Include enough time for the final word to finish.

For a prequel, a seamless loop, or an exact running time, call
`themes_edit_shot` with the saved video's `threadId`, `generationRef`,
and a stable `idempotencyKey`. Translate the user's request directly:

| User request | operation | seconds |
| --- | --- | --- |
| “Give me two seconds before this shot.” | `extend_backward` | 2 seconds of lead-in |
| “Make this repeat with a three-second return.” | `seamless_loop` | 3 seconds of generated bridge |
| “Make this exactly 6.25 seconds.” | `exact_duration` | 6.25 seconds total |

Pass optional creative direction in `prompt`. If a loop length is unspecified,
use a three-second bridge. Each operation can generate up to 15 new seconds.
Exact duration trims from the end when shortening. New frames carry room tone synthesized from a quiet section of the source.
Pass `extensionAudio: "silence"` for a muted extension. Repeat the identical tool call after
`nextPollSeconds` while processing. On completion use its new
`generationRef` in the grid or as the source of the next edit. Report
`durationSeconds` from the finished file. This workflow requires a server
that advertises `themes_edit_shot`.

To extend a saved shot, read its generation details and use its original
`media.videoUrl`. List video models with `inputMode: "extend"`, inspect
the chosen route, and request its prompt guidance. Pass the inspected
extension endpoint as `modelId` and the source clip as `referenceVideoUrl`
to `themes_generate`. Use the inspected settings bucket for the added
duration and resolution. When the output control offers `extended`, select
it for a combined clip, or `continuation` for the new segment alone.
Poll the request and check the saved video's duration and the join before
reporting success. Forward extension, prequels, loops and edits within a
shot require separate capability checks.

Completed generations include an inline result card. If it is not visible,
call `themes_show_result` for each supplied `presentation.calls` argument set
before answering. Show each result once. Poll only pending IDs. Never substitute a local HTML page or open a side
panel for a preview. Only use `themes_render_generation_grid` for explicit
browsing, progress or feedback requests. Scope that view with the returned
thread ID and bulkRunId or generationRef. Let the mounted grid refresh.

For a storyboard batch, wait for HTTPS media in every slot, compose a labeled
vision grid with `themes_compose_vision_grid`, then use `themes_interpret_media`
before claiming visual completion. For existing stills, use that same inspection
path rather than sending the stills to a second vision model.

Revise failed cells with `themes_revise_batch_items` in the original batch.
State what should change and what should remain consistent. For character
continuity, establish a hero still and character sheet, then use the returned
`characterTokens`; arbitrary grid cells are not character identity.

**Minimize generative image edits.** Repeated passes can accumulate noise,
introduce artifacts and erode detail.

- For variations, prefer fresh text-to-image generations using the established
  recipe and revised prompt. Keep reference-free requests reference-free across revisions.
- Prefer deterministic tools for cropping, resizing, color correction and compositing.
- Use a generative edit when preserving a specific identity, composition or
  detail matters. Combine compatible corrections in one pass.
- For further revisions, apply the accumulated instructions to the cleanest
  suitable source. Chain edits only when an intermediate result contains an
  essential change that cannot otherwise be preserved.
- Compare the result with the original at full resolution. If quality degrades,
  return to the clean source.

When chaining is necessary, use the chosen successful result's exact
`media.imageUrl` as the next `referenceImagesUrl`. Do not substitute a thumbnail,
thread preview, failed result, or request ID. Use Show all generations when
comparing the newest unbatched chain with an older batch.

Treat vague video feedback like “something feels off” or “still happening” as
a request to inspect the current render. Use the last requested change and
approved version to locate the beat. If unclear, scan the whole cut at speed
with sound before asking for a timecode. For recreation, map the reference’s
pacing, typography, motion curves, transitions and sound cues before editing.

Step through the suspect interval from the last good frame through the entire
exit or wipe until the incoming shot settles. Compare visible elements, motion
and sound across both sides of each change. Cite the
first and last affected frames or estimated times. Separate what changed
from the suspected cause. Respect narrow questions and diagnosis-only requests.
For authorized fixes, preserve unrelated choices including entrances and
verify the same interval in the actual export and preview where available.

For saved footage inspect the overview, then target gaps. Use `themes_review_video` for rubric-based evaluation and comparison within the authorized media and spend limits. For a requested contact sheet use `themes_prepare_media_inspection` and poll `themes_get_media_inspection`. Reserve authorized [reference analysis](reference-analysis.md) for unresolved questions within budget. Samples cannot clear brief defects. Use decoded frames
from the exact render for gaps or state what remains unverified. Opening
an inspector does not start analysis.
