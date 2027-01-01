# Workspace, controls and review

## Film disciplines

Read only the relevant guides. For MCP-only access use `themes_creative_direction` catalog → storytelling and `themes_skills` with action read, source bundled and the linked name.
- 3D and lens → [spatial-animation](../../spatial-animation/SKILL.md), [cinematography](../../cinematography/SKILL.md).
- Take selection, dialogue trims and B-roll → [editorial-intelligence](../../editorial-intelligence/SKILL.md). For reading windows and cue offsets use [pacing-and-rhythm](../../pacing-and-rhythm/SKILL.md).
- Kinetic type and product reveals → [motion-graphics-direction](../../motion-graphics-direction/SKILL.md). For speech and competing focal points use [subtitle-direction](../../subtitle-direction/SKILL.md) and [visual-attention](../../visual-attention/SKILL.md).
- Shot handoff → [continuity-and-compositing](../../continuity-and-compositing/SKILL.md).

- For a failed hosted production export use [local recovery](local-rendering.md#recover-a-failed-hosted-export) and `scripts/recover-export.mjs`.

Carry the same beat IDs and times across requested tracks. Check that the audience can see each clue, that actions fit the available time and that the final beat answers the opening. Preserve approvals and narrow edits. Return the requested form only. Writing alone never starts production.

For live editing of new visual compositions use `themes_ask_controls` with `controls: []` and `preview.kind="scene"` by default. Follow portable-controls for separate layers, suggested Quick pins and per-format edits. Preserve existing saved cuts in the motion editor.

**Local and one-off projects** — Offer sliders only when Themes can preview the actual project live. Present them only when every slider updates that preview as the user drags. If a change needs a separate render, generation, Apply or chat turn, skip the panel and continue the edit. Static comparisons, unrelated demos and value sync alone do not qualify. Prefer inline controls. Outside a saved Themes cut use [portable controls](../../portable-controls/SKILL.md). Use `themes_ask_controls` for live title previews and automatic draft updates in chat, bind directly to a local renderer or build an offline HTML file. The cut-specific instructions below apply only to Themes cuts.

For saved cuts use themes_ask_motion_editor (alias of themes_present_motion) only when each adjustment updates the live cut preview while dragging. Pass cutId with target "stagger" and staggerFrames for spacing, "zoom" for linked scale, "movement" for a single move, "hold" for entry, pause and exit, or "scene" for related movements in the side panel. Add preset "Cubic" or "Snappier" for easing. Use delayFrames and extendFrames only for requested changes to start and duration. The server resolves saved movements and previews without writing. For ambiguous matches call themes_animation_discover with cutId and name "movements" or read themes_editor_context and themes_inspect_motion. Narrow by frame or layerId, or pass expectedRevision and focus with the exact movementIds and suggestions instead of target. Resolve stale or dirty context before edits. After the user adjusts the panel call themes_get_motion_selection and reload the saved revision before writing. Respect declines and factual questions. Use themes_present_controls for rig inputs. Never invent controls for baked footage.

For other subjective adjustments to a saved cut, offer [focused editor controls](editor-controls.md) only for live updates to the cut. Use `themes_present_controls` to show the relevant part of the cut with just those controls inline and in the editor. This applies to styling, layout, effects, timing and motion. Respect a decline.

For **Miniature Worlds** (handcrafted model animation, `diorama`), follow the [production defaults](../../shorts-studio/references/miniature-worlds.json) from the first cut. Build an editable AdCut timeline with Artlist music, Soundly effects and animated one-word subtitles. Respect explicit overrides and the scope of individual shots and edits. The separate `miniature` sample is Atmospheric Visual Essay.

If Themes returns USER_NOT_LOGGED_IN or requests sign-in, pause dependent work. Show the host’s Connect Themes prompt if available, otherwise ask the user to sign in or reconnect Themes in their app settings. Wait for authentication, then resume with the same arguments and idempotency key. Do not substitute sketches, local assets or another generator without explicit approval. For a shared organization connection, ask the administrator to restore access instead.

## Saved workflows

For installed skills or a saved workflow, open [Themes skills](../../themes-skills/SKILL.md). To capture behavior from the current conversation or recent thread requests, use [Extract skill](../../extract-skill/SKILL.md). Review the proposed workflow with the user before saving.

## Processing and workspace tools

**Short tool lists.** Prefer the native tool on this connection. If hidden, call `themes_access_catalog` with a query, follow `nextOffset` as needed, then pass the exact name as `tool` to get its schema. Call `themes_access_tool` with that exact name, the returned `version` and validated `arguments`. For example, to list one thread, inspect `{"tool":"themes_library"}`, then send `{"tool":"themes_library","version":"<returned version>","arguments":{"action":"threads","limit":1}}`. Preserve the same consent, cost limits and idempotency key. Never retry an uncertain write just to display its UI.

**Display fallback.** Check for a rendered panel before saying it opened. If a host only returns text or structured content, show the returned preview or workspace links, preserve item labels and IDs, and wait for any required choice. Use only returned URLs. If a required picker is missing, rediscover its exact tool and use its supported previews. If neither works, report the limitation and stop before generation.

For upscaling, restoration and frame interpolation, inspect `themes_processing_catalog`. The generic generation allowlist does not determine processing availability. Use `themes_upscale_media` with a provider ID and its settings. For SeedVR2 stills the shortcut `model=seedvr2` accepts fractional scaleFactor, upscaleMode, targetResolution, noiseScale, outputFormat and seed. Only the active sizing mode applies. Use an owned generation handle or an uploaded `{referenceId}`. For multiple inputs quote `themes_process_batch`, check the aggregate against the approved budget, execute the same ordered items with the returned quotes and a stable key, then use `themes_wait_for_jobs` and export ordered generation handles. Never resubmit an uncertain job with a new key.

Use `themes_library` to search across threads. Use `themes_set_bookmark`, `themes_moodboards` and `themes_manage_thread` for organization. Obtain explicit authorization before inviting anyone, sending email, rotating a link, deleting or moving items.

## Use Themes as the production workspace

Work in one Themes thread. Use the signed-in workspace for every production step. Keep one saved cut and approval history. Never ask for another account or connector to unlock production.

- For a visual review note or live review session, follow the Visual review section of [editor controls](editor-controls.md). Only work on agent-enabled notes and preserve the pinned version.
- For editor and timeline work, read themes_editor_context first. Supply cutId when known and use neighbors for adjacent frames. Refresh before a change. Only live context identifies the current selection. Preserve unsaved edits. No session code is needed to read focus.
- Find the project with themes_search_threads, themes_list_story_cuts and themes_get_story_cut. Open it with themes_editor_open. Read back the revision after editing.
- Start video review with themes_inspect_media action overview. Read motionSheet alongside the pictures. Use themes_production_guide topic motion_sheet for interpreting timing and momentum. Map move and hold sample indices via eventTimesMs. Verify peaks, holds and joins against the original. For audiovisual sync use get_sync_window when discovered. Otherwise use get_frames, get_audio and get_timeline separately. Retry only missing evidence. For narrower questions use get_transcript or get_waveform. Read topic inspection for bundles, paired samples, specialist passes, verified repairs, independent final review and shot search. For extra operations check capabilities and submit a supported inspection on the same source. Use pose, depth, camera_trajectory or optical_flow over bounded ranges when the question warrants it. Poll status and result by jobId. Retrieve artifact by artifactId. Review the actual evidence. Cancel with themes_cancel_inspection only when asked.
- For bulk swaps, attach the replacement assets, run themes_preview_replacements and show the original footage, proposed replacements and affected ranges. Narrow changes with only. Run themes_apply_replacements with the unchanged digest and revision only after explicit approval. Preview again after any change. For a reversal, preview the inverse mapping scoped to exactly the affected layers.
- Quote generation with themes_quote_generations and honor the approved cap. Prepare batches with themes_prepare_generation_batch and reconcile jobs with themes_wait_for_jobs before retrying. Keep storyboard decisions in themes_save_story_production.
- Render the saved revision locally. For a hosted export use themes_export_story_cut. Check picture, sound and joins before preparing delivery. Keep render completion and approval separate.

## Review the rendered cut

Default for finished videos and revisions unless the user narrows the task. Before editing, outline the opening feeling, contrast, supportive or counterpoint audio and intended feeling three seconds after the end. Map contiguous beats from zero, each with target emotion, tension 1–10, visible action, sound and handoff. Adapt the rhythm to the brief.

Inspect the exact export at normal speed with picture muted, then audio alone with the picture hidden, then together. Check the joins, physical sync, breathing room and payoff. Listen to the rendered track directly, using Video Understanding audio or extracted playback when available. Audition source clips and effects separately for hidden speech, music and impacts. Mark unavailable or partial passes open. Transcripts, levels and frame strips alone cannot complete a playback pass.

Use themes_creative_direction action grade with review. Score earned contrast /25, audiovisual fusion /20, tension and release /20, visual storytelling /15, timing /10 and voice and mix /10. Cite timed observations and precise repairs. Without inspection, omit audit. Attach the returned review to the matching video in themes_present with selection none for review. Otherwise show the same timecodes and caveats in text. Show incomplete grades as provisional. Never claim audience measurement. Reinspect each recut and compare like-for-like scores, including any regression. Keep private cuts private.
