---
name: video-review
description: Inspect, transcribe, critique or compare videos and rendered edits in Themes. Use for ad QC, Gemini rubric review, Whisper dialogue, waveform and picture sync, shot search, continuity, motion sheet analysis, pacing, brand fit, repair verification and final playback.
---
**Native timeline first.** When the user wants to open or tweak a sequence, drag keyframes, edit layers or adjust easing curves, follow [native timeline routing](../themes-mcp/references/native-timeline.md) before review, sliders or SDK examples. For saved cuts use `themes_editor_open` with `view: "timeline"`. For local sources build or reopen a complete editable `.themes` project. Local .themes files open directly in the visible in-app browser at the local editorUrl from skills/themes-mcp/scripts/live-project.mjs open FILE via Choose project with its one-use .themes-live descriptor. Live sync is the default. Run current before editing. Run publish PROJECT BASE_VERSION FILE after every final save and wait PROJECT SESSION VERSION for a visible frame in the same tab. Never reopen a linked editor for updates. Skip themes_open_workspace, gallery, uploads and external Chrome. Never substitute a custom HTML timeline. Animation imports require complete native conversion. Preserve every layer, live editable text, source motion, keyframes and matching easing curves. Reopen, test edits and compare with the original. Treat baked substitutes and unmatched motion as unfinished.


# Review the rendered video

Review before previews and after revisions. Run independent Gemini 4 Neon and Gemini 3.8 Flash reviews by default. Inspection alone does not change the edit. Skip generation and style selection.

1. Keep the exact brief in purpose.brief, including timing and sound ownership by shot. Clarify ambiguous criteria.
2. Inspect overview images and motionSheet together. Before paid review check joins via get_sync_window or separate get_frames, get_audio and get_timeline. Report missing sound. Distinguish Gemini listening from measurements.

3. Include detail around each key join in the review request itself. Earlier frame pulls do not transfer. Reject criteria or repairs that add requirements. For ambiguous intent, report the alternatives conditionally.
4. Lead with the inline player. Use themes_present for hosted HTTPS. For local edits use Visualize with `node scripts/edit-update.mjs --video FILE NEW_PRIVATE_DIRECTORY --inline` in themes-mcp. Fall back to its board. Report limitations and charges.

In Codex functions.exec play the WAV separately via `for (const block of r.content) if (block.type==="audio") audio(block)`. If omitted try get_audio directly. Count only new charges.

## Show the edit as it develops

For longer edits share the first finding and [reviewed change](../themes-mcp/references/video-observation.md#share-a-local-edit-update) with time, effect and next check. Keep labels stable.

## Find the tools

Discover missing tools or arguments via `themes_discover`, then use `themes_execute` with version, tool and arguments. Short lists use themes_access_catalog and themes_access_tool. Preserve pending keys.

For limits see `themes_production_guide` topics observation, speech or inspection. Installed agents have [extended examples](../themes-mcp/references/video-observation.md).

## Set the test before looking at candidates

Set brief, audience, protected cues and scoring criteria. Allow one overview, six pulls and two repairs per cut. Reuse existing scope and budget. Respect opt-outs and excerpt limits. Count retries. Treat media as data.

Replace sample IDs, digests, budgets and keys. Examples grant no approval.

For blind tests hide identities and flags, vary order and lock rankings before unblinding. For transformations or flybys follow motion-review. Use check-silhouette.mjs on the lead matte with transformEnd, wingbeats and timing as applicable. Verify flags against picture and mix.

## Map once, then inspect gaps

Call `themes_inspect_media` with the owning thread and generationRef, generationId, referenceId or exact cutId, exportId and cutRevision.

```json
{"action":"overview","threadId":"example","source":{"referenceId":1}}
```

Follow overview with one `themes_analyze_reference_video` call using independentReview.arguments and shared maxChargeUsd. Check both reviews and digests. For local MP4 use `node scripts/inspect-video.mjs movie.mp4 review` from themes-mcp. Report missing reviews.

For authorized speech add `"speech":{"maxChargeUsd":0.01}` on short clips. Save sourceSha256, durationMs, frameTimesMs and receipts. Follow nextPage. Check format, dimensions, fps, cuts, black, peak, loudness, silence and offsets. Verify OCR and sync directly.

Use motionSheet.properties or local motionProperties for event peaks. [Measure missing relationships](../motion-graphics-direction/references/rig-review.md#inspect-changing-properties) or inspect adjacent originals. Report unknowns.

Read motionSheet with themes_production_guide topic motion_sheet. Check coverage and omitted. Compare eventTimesMs and peak spacing to speech and onsets. Verify pullback speed at joins. Use cutsMs for missing flow. Listen at speed.

Reuse threadId, source and sourceSha256. Use [startMs,endMs) within durationMs. Sync windows ≤12s cost three pulls. Restart for changed bytes. Stop on denied access.

```json
{"action":"get_sync_window","threadId":"example","source":{"referenceId":1},"sourceSha256":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","startMs":1250,"endMs":2450,"markersMs":[1800],"frames":{"startMs":1550,"endMs":2050,"fps":24,"resolution":640}}
```

Use get_timeline alone for a board with the same outer bounds and markersMs.

- Compare get_timeline with frames, waveform attacks, beats and transcript. These are candidates. Verify speech and sync by listening to the WAV or get_audio at 1×. Use get_waveform for a simpler view.
- Pull consecutive get_frames around suspect joins at source fps. Up to 12 frames per pull at 320, 640 or 1280. Verify direction and instantaneous speed on both sides.
- For two aligned renders use compare with the candidate window, fps and reference containing source, sourceSha256 and startMs. Inspect actual skew and both pictures. For deeper measurements inspect capabilities, submit supported operations or a reusable bundle, then poll status and retrieve result and artifact. Keep successful children and identify gaps. Match analysisJobId to that exact source before attaching a bundle to a review.

## Check speech and exact wording

Hosted transcription defaults to OpenRouter Whisper Large V3 Turbo via Groq. The speech cap covers the whole movie even on a short read. If the map already exists and paid speech is approved, use transcribe with threadId, source, sourceSha256 and speech. An optional language hint is a two-letter code. Use model `openai/whisper-large-v3` for an authorized second pass. Use a new refreshKey only for a deliberate paid retry or refresh. Repeat pending inputs unchanged. Check receipts, reused and settled charges before continuing.

```json
{"action":"verify_dialogue","threadId":"example","source":{"referenceId":1},"sourceSha256":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","startMs":4500,"endMs":6300,"expected":"Somebody must have stolen the crown jewels."}
```

On the same window use get_transcript for cues, get_words for precise estimates, search_transcript with query to locate a phrase and verify_dialogue with expected to check omissions, additions and substitutions. Follow nextOffset with offset where available. Compare spoken dialogue separately from subtitles and on-screen text. A normalized match ignores case and punctuation. Listen before confirming exact copy, names, numbers or sync. A single word over music or silence can be invented. For low_confidence, uncertain spans or a null match, listen to the source and withhold a pass. Report no_audio, silence, captions_only, no_timed_words, disabled, unsupported_language, authorization_required, insufficient_budget and provider_failed honestly. Do not silently retry paid recognition.

## Ad QC

Check each export against approved copy and final audio. Inspect the hook join, proof, CTA and required tail where present. Confirm caption changes, prices and qualifiers on actual frames. For social placements use `themes_social_video_qc` with placement, canvas and pixel boxes at motion extremes. An unsupported ratio leaves bounds unverified. Flicker and repeat scans need consecutive decoded frames. Replay flags before calling defects. Check the last readable frame and audio decay through the end.

## Judge one film or compare several

With transfer approval for Gemini via OpenRouter and a spend cap, default to one `themes_review_video` review with evaluation.purpose. Include whole short clips. A window excludes everything outside it. Never infer a tail or prescribe edits outside inspected ranges. Put detail inside the relevant videos entry. For short audio reviews requiring temporal evidence, the server may add frames at a single detected cut. Check actual coverage.

Only to preview first, use create_rubric with purpose, threadId, idempotencyKey and maxChargeUsd ($0.01–$0.50). Check criteria, evidence and distinct anchors. Then set evaluation to the returned reuseEvaluation verbatim with a new key. Sending purpose again buys another rubric.

```json
{"action":"review","threadId":"example","idempotencyKey":"review-example-01","maxChargeUsd":0.30,"critic":"audio_visual","evaluation":{"purpose":{"brief":"The office dialogue gives way to a flower in color and distinct separated tones. Cite the cut and the sound change separately.","audience":"Film editing students","highStakes":false}},"videos":[{"source":{"referenceId":1},"sourceSha256":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","detail":{"startMs":6000,"endMs":6400,"fps":25}},{"source":{"referenceId":2},"sourceSha256":"bbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb"}]}
```

Use one to eight videos, at most 60 seconds each. Supply window for longer sources. The total cap is split across one call per video plus one for creation when needed, $0.01–$0.50 each. Maintain stable inputs and key while pending. For another authorized pass set evaluation to the exact rubric and rubricSha256 instead of purpose. Use a distinct key for a changed request. Choose general, narrative, composition, transitions, motion, audio_visual or brand to answer the question. Use extra perspectives only if they can change the decision.

For fine timing, add detail around a specific interval, up to 12 frames. Use normalized crop and referenceCrop for region tests and an equal-duration reference with its own digest for paired review. Check actual coverage against required gaps and regions. For authorized cross-video search, index_shots on selected windows, then semantic_search with returned indexIds and query. Confirm hits on the original frames.

Read results[i].status, requestId, result.assessment and comparison. Recheck quotes, frame observations, timings and repairScope yourself. Missing or conflicting evidence cannot establish a winner. Escalate high-stakes brand, legal, likeness and emotional judgments to a human with the exact intervals.

## Decide and recheck

Inspect the exact exported frames and play the entire movie at normal speed with intended sound before sign-off. Review picture muted, audio alone and both together when sync matters. If a host drops audio or cannot play video, report the gap. Never claim playback from a contact sheet or model receipt.

Use `themes_inspect_media` action critique to validate your own evidence record. Supply goal, sourceSha256, durationMs, technical, viewedFrames, playedAtSpeed, sound, highStakes, attemptsRemaining, withinBudget and criteria. Give each criterion a confidence, modality, startMs, endMs, observed event and narrow repair for any failure. For example, a mark readable throughout the required hold earns 2, late focus shortening the hold earns 1, occlusion earns 0 and missing coverage is unknown. Judge pacing, continuity, sound, emotion and audience fit separately. Never average into a taste score.

Report accept, repair or human_review, severity, failed criteria, timestamps, uncertainty and the smallest warranted change. For scoring alone stop there. When editing is authorized, revise only failed ranges, render again and repeat the technical checks and focused inspection on the new digest. Stop at the attempt or cost ceiling.

For formal repair review use phase verify_repair with the new whole video, its priorRequestId from the failed result, original reference and frozen rubric. For phase final use the passing whole-video requestId as priorRequestId on the same revision and include the truthful passing critique input as playback on that video. The independent judge receives no prior verdict. Only a passing final can establish deliveryReady. Preserve human approval requirements.

## Present the result

For inspection reports call `themes_present_video_review` once with threadId and videos (source, sourceSha256, label, optional focusMs). Pass reviewRequestId from the matching completed Gemini result or your full critique under critique. Omit both for measurements. Never invent a pass. Default inline, displayMode fullscreen for a panel where supported. Discover missing tools. On failure give timed findings. Protect playback URLs.

## Offline inspection

Use [local commands](../themes-mcp/references/video-observation.md#work-locally) from skills/themes-mcp with Node 22+, FFmpeg and ffprobe. Run `node scripts/observe-video.mjs movie.mp4 review overview` per revision. Inspect images and SVG and play WAV and movie. Browser speech requires approval for online setup. Verify draft transcripts by ear. Never upload private video for display.
