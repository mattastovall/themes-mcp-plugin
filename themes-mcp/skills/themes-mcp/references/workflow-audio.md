# Captions and voices

## Editable cuts, timed captions and existing VO

For an edit, reopen the review item's cutId, or find it with themes_list_story_cuts(threadId). For a new cut, pass the selected generation IDs in order to themes_open_thread_cut and retain the returned cutId. Opening the same media again can create another cut. Keep type and clocks off generated plates, and use the existing editor timeline for subsequent revisions.

Read themes_get_story_cut for the current revision, dimensions, assets and layers. Use themes_author_cut_cues in a single batch with stable keys, pixel bounds and font size. For Snapchat-style edits, omit pixel bounds and font size and use the named layouts. Use `layout: "caption-bar"` with one short line or two balanced lines separated by an explicit newline. Keep a phrase together when choosing the break. A 1080×1920 two-line bar has 64 px horizontal text insets and 54 px type. Use `layout: "clock-corner"` for ordinary time stickers. Pick an occasional meaningful beat such as a handoff for `layout: "clock-center"`, then return to the corner. The emphasis sticker is twice the corner size and centered in the entire picture. Read back the cue preview and inspect a rendered frame for every distinct caption and placement. If the copy wraps again or crowds the strip, revise its breaks or split it across timed cues. Use hook, clock or super with exact start/end seconds for editorial copy. For speech, identify the original VO layer and digest. The cue tool reuses matching saved or cached word timings. Supply approved phrases individually; for repeated phrases specify both bounding word IDs. Use previewOnly before committing. If timings are missing, inspect themes_transcribe_story_cut_audio with action=status. Recover an existing provider result with action=recover. Start transcription only when authorized. Unknown or stale pending submissions without a provider ID require reconciliation. For clock-only edits, reuse the original cut and change the clock keys alone; skip transcription and voice generation. Resolve copy discrepancies against the recording before exporting. Reuse the same keys when revising. After a conflict or interrupted save, reopen the cut.

For an approved Themes speech take attach its existing runId, role and startSeconds with themes_attach_story_cut_audio. For an imported take attach the owned audio reference at the intended gain and supply the documented role, transcript, and legacy voiceLabel when available. Read voiceOver in timeline order and match audioAssetId to the playable audioAssets entry. Preserve uncertain legacy voice identities. Verify the actual audio, clock transitions, hook placement and endcard on the exported revision. Store its cut ID, revision, aspect, editor and playback links on the requested review item. Record which casting, still, motion or delivery revision the user actually approved. Use themes_wait_for_jobs with existing IDs on batches and reconcile uncertain submissions before starting replacements.

## 5. Native studio voices

Use `themes_voices_browse` for built-in/owned and public library voices, and
`themes_voice_preview` only for an existing catalog sample. To create a voice,
call `themes_voice_design_audition` with a concise voice brief, then save the
approved private result with `themes_voice_save`. Private saved and cloned
voices are valid anywhere a built-in voice is accepted. `themes_voice_speak`
creates private speech; `themes_voice_use` creates the same speech and attaches
it to an explicit editable `timelineId` (and optional `clipId`). Both synthesis
tools require generate permission, credits, and a fresh idempotency key. Saving
requires preferences permission. Never infer a timeline or publish a voice.
Inspect `createdAt`, `dispatch.state`, `dispatch.stalled`, `recoveryAction`, and
correlated `providerRequests`. A durable queued slot resumes through the worker;
an unknown outcome requires reconciliation. Neither pending nor an empty
provider-job list proves that work was never submitted or billed.
Retry failed bulk slots on the original key; completed slots must not be spent
again. Preserve batch identity and `bulkRowIndex` ordering.

Use server-issued `generationRef` values for generations and `referenceId`
values for owned references. Request IDs are for polling. Row IDs, provider
IDs, `unique_id`, and batch IDs do not substitute for generation identity.
