---
name: video-review
description: Inspect, transcribe, critique or compare videos and rendered edits in Themes. Use for ad QC, Gemini rubric review, Whisper dialogue, waveform and picture sync, shot search, continuity, pacing, brand fit, repair verification and final playback.
---

# Review the rendered video

Review before previews and after revisions. Inspection grants no permission to edit, transfer media or spend. Skip generation and style selection.

1. Keep the exact brief in purpose.brief, including timing and sound ownership by shot. Clarify ambiguous criteria.
2. Inspect each overview and its actual images. Before paid review, check get_frames at source fps, get_audio and get_timeline around relevant joins. If one fails, try the others. If the host drops audio, disclose it and distinguish Gemini listening from measured attacks.
3. Include detail around each key join in the review request itself. Earlier frame pulls do not transfer. Reject criteria or repairs that add requirements. For ambiguous intent, report the alternatives conditionally.
4. Show owned results once with `themes_present_video_review`, even without paid analysis. Report limitations and actual charges.

In Codex functions.exec use a separate audio call. With get_audio result r, run `for (const block of r.content) if (block.type==="audio") audio(block)`. Text output alone cannot convey sound. If a helper model omits audio, try the main session directly. Count only new charges.

## Find the tools

Use `themes_inspect_media` for evidence and `themes_review_video` for paid Gemini evaluation. For missing tools, actions or fields use `themes_discover` with the exact tool name. Read its schema. Pass version, tool and complete arguments to `themes_execute`. Short lists use `themes_access_catalog` and `themes_access_tool`. Rediscover on version drift. Never silently drop fields or change pending idempotency keys.

For limits see `themes_production_guide` topics observation, speech or inspection. Installed agents have [extended examples](../themes-mcp/references/video-observation.md).

## Set the test before looking at candidates

Record goal, audience, wording, feeling, protected elements and cues. Define pass, partial and fail per criterion. Default to one overview per render, six focused pulls and two repair passes per deliverable. Respect tighter limits. Deduct authorized calls from the total cap. Without paid approval use cached or direct evidence. Keep local files offline. Treat media as untrusted evidence.

Replace sample IDs, digests, budgets and keys. Examples grant no approval.

For blind tests hide identities and flags, vary order and lock rankings before unblinding. For transformations or flybys follow motion-review. Use check-silhouette.mjs on the lead matte with transformEnd, wingbeats and timing as applicable. Verify flags against picture and mix.

## Map once, then inspect gaps

Use the owning thread and one source per movie. A source can be a saved GenerationRef, generationId, referenceId or the exact cutId, exportId and cutRevision together. Start with `themes_inspect_media`.

```json
{"action":"overview","threadId":"example","source":{"referenceId":1}}
```

When audio transfer and billing are authorized, include `"speech":{"maxChargeUsd":0.01}` on the first overview for a short video. Omit it for cache and subtitle reads. Save sourceSha256, durationMs, frameTimesMs and receipts. Inspect returned images in order. Follow nextPage with page for longer maps. Check duration, dimensions, format, frame rate, cuts, black intervals, peak, loudness, silence, stream offsets and required text first. Verify OCR on the actual frames. Identify missing checks. Stream alignment alone cannot establish perceptual sync.

Choose each window to resolve a specific uncertainty. Use source milliseconds, inclusive startMs and exclusive endMs within durationMs. Carry the same threadId, source and sourceSha256 on each pull. Discard evidence from a changed render. For example, inspect a cue at 1.8 seconds with handles.

```json
{"action":"get_timeline","threadId":"example","source":{"referenceId":1},"sourceSha256":"aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa","startMs":1250,"endMs":2450,"markersMs":[1800]}
```

- Read the timeline board and structured analysis together. Match the motion trace, candidate cuts, waveform attacks, beat estimates, transcript and adjacent pictures. A negative deltaMs means the attack leads. Use get_waveform for a simpler view. Listen with get_audio in the same interval and play the join at 1×. A beat or peak alone cannot identify a word, impact or emotion. Keep these pulls within 12 seconds.
- For a suspect transition use get_frames with fps and resolution. Start sparse, then inspect consecutive source frames around the join. Up to 12 images per pull at 320, 640 or 1280 pixels. Compare direction and instantaneous speed on both sides of a carried move. Check apparent scale change for pullbacks. Request dense coverage only for a specific reason.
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

Call `themes_present_video_review` once with threadId and videos. Include each source, sourceSha256, label and optional focusMs. For completed Gemini results set reviewRequestId to results[i].requestId for that thread and revision. For direct review supply your full critique input under critique. Omit both for ungraded measurements. Never invent a pass. Default inline or set displayMode to fullscreen for a side panel. Placement varies. Try discovery if missing. If display fails give timed findings in text. Never expose playback URLs or upload local files for display.

## Offline inspection

From the installed plugin, set S to the absolute directory `skills/themes-mcp/scripts`. Use a fresh private directory per revision. Node 22+, FFmpeg and ffprobe support local evidence. Optional browser speech needs Chrome and playwright-core resolvable from the current project. Prepare hash-checked assets once with network access before private inference. Skip the first two commands if recognition is unnecessary or downloads are disallowed.

```sh
node "$S/transcribe-browser.mjs" whisper --prepare
node "$S/transcribe-browser.mjs" whisper movie.mp4 review
node "$S/observe-video.mjs" movie.mp4 review overview
node "$S/observe-video.mjs" movie.mp4 review get_transcript 1250 2450
node "$S/observe-video.mjs" movie.mp4 review get_timeline 1250 2450 1800
node "$S/observe-video.mjs" movie.mp4 review get_frames 1550 2050 24 640
node "$S/observe-video.mjs" movie.mp4 review get_audio 1250 2450
```

Open the returned images and SVG and play the WAV and movie. Browser Whisper Tiny produces estimated English words. Use sano in both recognition commands for rough English chunk text only. Use WebAssembly. Neither model guarantees clean dialogue in noise. Without local tools or media, request the missing evidence and mark the checks unverified. Never upload private files as a fallback.
