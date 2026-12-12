---
name: cinematic-choreography
description: Direct movement, staging, pacing and transitions within and between shots in any art direction. Use for editing existing videos, song and lyric cuts, interactive beat boards, character swaps, storyboards, animatics, camera and subject blocking, visual storytelling, reference motion transfer, or edits that feel repetitive or disconnected from sound.
---

# Cinematic choreography

Start from what the viewer should discover or feel. Keep the project's art direction independent of the movement plan. Apply this skill alongside the host production workflow or a selected style recipe. It supplies no default medium, subject, palette, lens, tempo, aspect ratio, caption treatment or renderer.

## Read the brief in two passes

- **Look.** Carry through the user's medium, references, brand rules, assets and constraints. If only motion is borrowed from a reference, extract the timing, spatial relationships and attention shifts. Leave its appearance and story behind. If the look is open, plan in neutral terms and derive any necessary creative choices from the brief. Flag consequential assumptions.
- **Story.** Identify the intended audience, starting belief, decisive change and payoff. Separate example material from required content. Surface conflicting subjects before production. Use the existing recording and its timings when available. For silent work, use visible cues and reading time.

## Direct the interval

For each meaningful beat, connect these decisions in one short line or storyboard row. Use only the fields that affect the shot.

> Time or cue · viewer knows → discovers · first focus → action or change → landing focus · camera or layout path · sound relationship · handoff to the next beat

Stage the middle of the move. Specify what enters, crosses, obscures, changes or settles, when it happens and where the eye should land. Give the audience time to register the result. A beat can span several cuts or happen entirely inside a locked frame. Use a hold when the viewer needs time to think, read or react.

Choose a technique for its purpose. Avoid cycling through techniques for variety alone.

- **Discovery.** Clear an occluder, turn a subject, shift focus, orbit or pull back to reveal a relationship. Establish what conceals the answer and the moment it becomes legible.
- **Reaction.** Show the stimulus, a delay and a consequence. Try a push-in, a change in posture or a quiet hold. In an abstract sequence, show which part of the system responds.
- **Time compression.** Keep an anchor recognizable while age, state, light, wear or accumulated progress changes. Check that the elapsed time reads without narration.
- **Continuity.** Carry a gesture, shape, screen position, gaze, motion direction or sound across the boundary. A foreground wipe needs a credible path through both shots. Preserve contact, scale and spatial orientation unless disorientation serves the story.
- **Contrast and payoff.** Reverse perspective, change scale or return to a familiar composition with a new meaning. If adjacent frames look alike, name the visible change. When it is too subtle, strengthen the change, combine the shots or hold through it.
- **Sound.** Place a reveal before, on or after a specific word, sound or pause and explain the effect. Let incoming sound anticipate a discovery or outgoing sound carry a reaction. Preserve intentional silence.

Translate the intent into the chosen medium. For example, to reveal that two paths converge, a tracking shot can clear a partition, a flat diagram can draw both paths to a shared node, and an existing interview can cut on a glance to the meeting point. Keep the same discovery even if the brief rules out moving the camera.

## Produce and review

For direction-only work, return the relevant plan or critique. For production, use the connected Themes or AdCut workflow for asset discovery, authorized generation, editable cuts and review. Inspect available tools first. Keep the original VO, timed text, source references and any local scene files recoverable. When spatial blocking helps, use the host's 3D shot kit and available Three.js or Blender tools. For other media use their native controls or existing footage. Attach local renders through the host's authorized import path.

Preview the most uncertain passage in motion at delivery size, including the lead-in and exit. Check the start, middle and end, then play at speed. Watch muted for comprehension, then with the rendered soundtrack for word/action timing, emphasis and emotional effect. Use exact outgoing and incoming frames for suspect cuts. Check longer runs for stalled pacing even when each cut adds information.

Record timestamped evidence, likely viewer interpretation, and a keep, intentional match or revise decision. Distinguish listening from transcript alignment and mark unverified motion or sound. In Themes use themes_review_cut_boundaries and themes_save_story_production. In AdCut use adcut_review_cut_boundaries and adcut_save_cut_review. Save only within the requested scope on the original review target, pinned to the inspected export. Recheck any revised passage in context.

## Editable scene production

Discover `themes_cinematic_scene` or `adcut_cinematic_scene` on the connected host. Use `action: catalog` for controls and `action: benchmark` for an editable example. The orchard cast, location and render treatments belong only to that example. For a new brief, author the film around its own assets, audience, look, constraints and cue timings. Use a single stable actor ID across shots. Preserve approved designs, provenance and VO digests. Pick the route per shot.

- Use staged scenes for camera moves, continuous transformations, choreography and contact. Position actors in meters with Z up. A performer faces negative Y at zero yaw. Give every track a frame-zero key. For a physical arc include intermediate positions around the target. Set a gaze change before turning the body. Keep the feet grounded. Inspect for sliding and self-intersection.
- The supplied performer is a blocking puppet. For a custom cast use a licensed GLB with embedded textures and authored motion, or revise the saved Blender file and render the performance as footage. Keep the rig source. Discover owned assets through the host 3D shot kit. Confirm rights and version before acquiring other models or motion clips.
- For a subtle acted close-up, use reference-conditioned generation via Themes or AdCut when authorized. For exact type or shape transitions, use a native composition or local graphics. Bind the approved result as generated, graphic or footage media. Use a pretrimmed video starting at frame zero, long enough for the shot. Each clip contributes picture only. Put the complete intended mix on the film soundtrack.
- Use only local sibling filenames in bindings. Provide SHA-256, license and origin for each GLB, video and mix. Keep text layers and the original VO separately editable in the host cut. Store the exact film, models, media and reviewed revision together.

Send `{action:"compile",film}` and save the returned normalized film object as film.json. Use Python 3.11+, FFmpeg/ffprobe and Blender 5 for local staged shots. Run from this skill directory with absolute paths. Select the treatment for this brief. The ink preset adds contours, studio is smooth, natural adds texture and depth of field. These are preview choices. Finish to the requested medium with the appropriate assets.

```sh
python3 scripts/produce.py /path/film.json /path/r1 --look studio --shot years --blender /path/to/blender
python3 scripts/produce.py /path/film.json /path/r1 --look studio --blender /path/to/blender
```

Replace years with the riskiest shot ID. Check the proof in motion before committing to the full sequence. For a silent benchmark only, append `--cue-tones` to audition timing. Check the consistency sheet, establishing view, blocking, performance and finished example as applicable. Preserve the proof and the full review board. Each staged shot has a source.blend. Edit JSON to rerender or preserve manual Blender changes in a separate file. The renderer rebuilds from JSON, verifies media digests, and reuses matching clips. Use a separate output directory for each revision. Copy a prior render directory first to reuse its cached shots. Avoid simultaneous writers to one directory.

For a portable editable archive run `bun /path/to/scripts/archive.ts /path/r1 @adcut/composition` from the AdCut media-analysis-mcp package, or use `@adcut/editor-runtime/document` from the Themes checkout. This packs the rendered shot layers, separate soundtrack and choreography manifest. Keep the Blender and GLB sources alongside the archive. With a connected host and requested publication, use its cut/import workflow and pin the new verified export on the existing card. Preserve the current card, approvals and other revisions. Use a Themes presentation for approved preview sharing. A local HTML path is only accessible locally.

## Review and repair

Run `python3 scripts/evidence.py /path/r1` to verify the reviewed MP4 digest and extract exact frame sheets and audiovisual windows around each shot. Read evidence.json for the source frame numbers, cue times and context offsets. The catalog also exposes copyable pose tracks and camera paths. Retarget their positions and retime frame numbers for the active film.

Compare the whole export against the brief. Record comprehension, emotion, space, motion, camera, sound, fidelity and attention. For each issue, include a shot-relative frame, evidence, interpretation, decision and a concrete repair. Use `action: review` with the film and review containing its revision, the actual exportSha256 from review.json and findings. Inspect missing dimensions and uninspected shots. The tool validates timing and proposes repair ranges. Actual evidence comes from watching the result. When an independent model review is authorized, ask for a blind account first, then compare it with the planned discoveries. Mark inferred emotion, sampling limits and unheard audio. Rebuild changed shots and inspect the returned neighboring seams plus the complete film before saving the host assessment.

## Edit an existing film or song

Use the local beat board when the user brings an existing cut, wants to change a cast across scenes, cut from lyrics, remove dead air, or direct individual shots. Work from the actual movie. Read a screenshot as context. Keep one board folder per source, with the original and its SHA-256. The scripts use Python 3.11+, FFmpeg and ffprobe. Run from this skill's scripts folder, using absolute paths for working files.

1. Recover existing word timings first. Use the matching editor transcript (240000 ticks/second with assetSha256) or review-export-audio.py evidence (seconds with exportSha256). For a new offline transcript, run the sibling adcut or story-production skill's scripts/review-export-audio.py with MOVIE --sha256 DIGEST --model-file LOCAL_MODEL --output NEW_EVIDENCE_DIR. Check the model's words against approved lyrics. Instrumentals can skip transcription. Never infer silence from a missing transcript.
2. Run `python3 board.py inspect MOVIE BOARD --transcript EVIDENCE/evidence.json`. Omit --transcript when unavailable. Add --review REVIEW.json for a produce.py film to inherit exact shots, cast and intent. For flattened films the detector uses visual differences and long phrase pauses. Inspect the actual motion around proposed boundaries. Adjust --threshold or split at the playhead if necessary.
3. Open BOARD/index.html or make a self-contained preview with `python3 board.py standalone BOARD/board.json review.html`. Select a word and Shift-click another to skip that range. Double-click corrects a word. Preview silence, freezes and black separately. A rest, a reaction hold or a fade can be intentional. Skip silent black only where both signals overlap outside timed words. For music preserve the master by default and replace weak picture over the same duration. A skip removes both picture and sound.
4. Label beats, set character roles, fill cast directions and attach takes individually or in a batch named b001.mp4, b002.mp4, etc. Use Original picture to compare. Save edits downloads JSON. Keep it and the chosen takes beside board.json. Reopen with Open edits or `python3 board.py reopen BOARD/edit.json`. The standalone HTML embeds current preview media. A later download of JSON references newly chosen media by filename.
5. For agent edits, read the latest saved JSON. Call themes_beat_edit or adcut_beat_edit with sha256, expectedRevision and changes, cast, words, skip or captions. Supply seconds on the original clock and zero-based word indices. Save the returned patch and run `python3 board.py apply BOARD/edit.json PATCH.json BOARD/next.json`. Read back the pending jobs. Each save is a new file. Use its revision on the next edit.
6. For a staged film use `python3 recast.py BOARD/edit.json REVIEW.json ROLE MODEL.glb --origin SOURCE --license LICENSE --blender BINARY`. Supply a trusted local model with feet at the origin, facing negative Y after import. It inherits root position, scale and yaw. Facial animation and custom bones require corresponding animation on the model. Review contact and framing. Existing imported assets must be beside the manifest.
7. For flattened footage run `python3 board.py extract BOARD/edit.json NEW_JOBS`. This creates silent source clips and requests.json with timings, identities and directions. Use owned takes, local compositing or authorized Themes/AdCut reference-conditioned generation. Keep identity references consistent. Preserve the scene's camera, action and screen direction. Attach finished takes, verify seams with sound and resolve outstanding requests. Directions alone do not alter media.
8. Run `python3 board.py render BOARD/edit.json BOARD/review.mp4` for a 30 fps preview and review.timeline.json. Optional word captions use FFmpeg libass. Check for existing baked-in captions first. For native editing run `bun PATH/pack-beats.ts BOARD/review.timeline.json BOARD/review.adcut ./packages/composition/src/index.ts` from AdCut root, or use @adcut/editor-runtime/document from Themes. Keep takes in the timeline directory. The archive includes the board, media, original sound ranges and editable caption layers when enabled. Verify actual picture and audio at affected seams before presenting.
