# Themes production guide

<!-- Generated with bun scripts/story-cut/production-guide.ts from the MCP guide. -->

Use the section that matches the task. Check the connected tool schemas before calling them. Availability depends on the installed server and editor host.

## Start

1. For editable cut changes (delay, stagger, zoom, easing, holds), call themes_ask_motion_editor FIRST (themes_access_motion on a short list) with cutId and target on every refinement, even in review. Preview only. For ambiguity use themes_animation_discover with name movements. For static ads use themes_production_guide topic static_ads and skip motion selection. Only for a high-level brief without enough visual direction (e.g. “make a video ad”), call themes_present_motion_styles with {} on its own before making assets. The inline films are the question. End the turn immediately and wait. No separate question form or further tools. For specific shots, source-driven videos, edits or well-directed ads, proceed without a theme or picker. Honor approved looks and explicit delegation. Record an actual picker decision through themes_select_motion_style on the thread. Start custom animation and interactive visuals with themes_sdk. Keep saved video cuts in themes_editor_open. Run themes_review_motion by default before film previews and after edits. Use premium-product-mograph for dynamic product films. For original 3D commercials open themes_sdk example product-film and follow productDirection in the creative direction catalog. See themes_production_guide.
2. For a new video style, derive reusable rules for appearance, camera, timing and gestures from the brief or reference. Save approved styles privately with themes_style_save when requested. Style design alone never starts production. When animating held poses with moving parts, try the Themes editor first. Call themes_animation_discover with category "preset" and name "scrapbook" for cutout tracks. Preview one gesture. Honor model choices and spending limits.
3. Use themes_creative_direction catalog → storytelling. Align writing, staging and sound. For writing alone return text.
4. Restore looks with themes_styles_list and themes_style_get. For more options use sampleSet drawn, cinema or clay. Stay on the same Themes connection.
5. After a successful picker call, end the turn. You may offer more looks or a blend in one line. Never duplicate the picker with a separate question tool or start research while waiting. If the picker fails, retry it alone with {}. On older clients use themes_creative_direction suggest with storyGoal moving-symbol, styleChoice open and previewFormat video, then send artStyleReview.presentation.arguments to themes_present. If widgets are unavailable, link the returned MP4s. Never replace the samples with previous cuts.
6. Use themes_resolve_thread_request to establish the project thread. Call themes_select_motion_style only after a decision. For a picker reply set basis to chosen and copy the full label verbatim into both style and response. Use id only as filmId in the workflow. For a typed choice use the selected name and exact user phrase. For delegated supply an explicit instruction to choose the style and the chosen name. Keep that threadId for all shots. Never supply your own response.
7. For saved videos restore the revision or use themes_creative_direction workflow for the chosen filmId. Plan the hook, change and payoff. Report the editor link, saved revision and review status.

### Example

```json
{
  "tool": "themes_present_motion_styles",
  "arguments": {}
}
```

## Static_ads

1. Confirm thread, format, references and exact copy with line breaks. Assign stable IDs per headline, offer, CTA and disclosure. Skip motion selection.
2. Follow themes_production_guide topic generation per pass. Inspect the text-to-image or edit route and prompt guidance. Quote all passes within budget. Use themes_generate with modelSelection, same thread and distinct stable keys. Poll themes_wait_for_jobs.
3. Without text (default), request space and contrast for each block without sending copy. For art alone use layers []. Skip removal if clean.
4. With text, generate a proof with exact copy or use an existing ad. Keep the original. Inspect lettering at 100%. Match each line’s face, weight, size, tracking, fill, effects and alignment. Use approved copy. For pixel matching align one box per line and use Quick → Match styles from image with the original proof.
5. Edit the proof to remove only overlay lettering, outlines and shadows. Restore texture. Preserve shapes, framing, packaging, logos and scene lettering. For painted regions use themes_inpaint_generation and poll themes_get_generation. Inspect at 100% for ghosts, drift and damaged print. Resolve defects before adding type.
6. Call themes_create_still_layers with the verified plate and native layers back to front. Scale example boxes to source pixels. Return editorUrl and revision. For revisions read themes_get_still_layers then use themes_save_still_layers with expectedRevision and the full array.
7. Preview with themes_ask_controls, controls: [], preview.kind=scene, subject=frame. Lock the clean image. Use native dimensions, center boxes and stable text IDs. Pin copy in Quick. On Apply convert boxes back to top-left pixels and save confirmed edits against the reviewed revision. Preserve other styles.
8. Use canvasUrl and Add to Canvas on a blank canvas. For a three-second cut call themes_open_thread_cut with stillProjectId and expectedStillRevision. Bundled fonts travel with editable copy. Check other fonts for Inter substitution. Show themes_editor_open in canvas or timeline and reuse cutId.
9. For Figma use themes_export_still_layers. Verify revision. Run figma/code.js in a local development plugin. Edit and restore native text. Check fonts, wrapping, contrast and effects against preview.png from Export ZIP. Hide copy to verify the clean plate. Report unverified destinations.

### Example

```json
{
  "tool": "themes_create_still_layers",
  "arguments": {
    "threadId": "replace-thread",
    "name": "Launch 4x5",
    "idempotencyKey": "launch-4x5-v1",
    "source": {
      "kind": "generation",
      "handle": "gref_00000000000000000000000000000000"
    },
    "layers": [
      {
        "id": "headline",
        "text": "Doors open Friday",
        "x": 64,
        "y": 84,
        "width": 952,
        "style": {
          "family": "Inter",
          "weight": 700,
          "size": 80,
          "fill": "#ffffff"
        }
      },
      {
        "id": "cta",
        "text": "Get tickets",
        "x": 64,
        "y": 1180,
        "style": {
          "family": "Inter",
          "size": 44,
          "fill": "#ffffff"
        }
      }
    ]
  }
}
```

## Generation

1. For a new video style, derive reusable rules for appearance, camera, timing and gestures from the brief or reference. Save approved styles privately with themes_style_save when requested. Style design alone never starts production. When animating held poses with moving parts, try the Themes editor first. Call themes_animation_discover with category "preset" and name "scrapbook" for cutout tracks. Preview one gesture. Honor model choices and spending limits.
2. For video, use referenceImagesUrl for visual guidance even with one image. Choose a compatible reference-to-video mode. Use firstFrameUrl for an opening frame. Never pad the input with duplicate images.
3. Start from the agreed treatment. Separate source footage from editable titles, captions, voice and music. Search for usable owned assets before spending. Keep the same threadId and exact generationRef objects.
4. Call themes_list_models for the actual kind and inputMode without query or favoritesOnly. Inspect the recommended model with themes_inspect_model, then read themes_get_prompt_guidance for its route. Confirm required inputs with themes_find_compatible.
5. Use modelSelection with task and policyId from discovery. Honor explicit model choices and record real constraints. Use themes_quote_generations and stay within the approved cost. Stop on a provider or account block.
6. For a dynamic product film, review themes_review_direction before preparing the full batch. Branch concepts via themes_campaign_context. Pilot a representative short move with themes_prepare_experiment, confirm costs and scope before themes_run_experiment, then compare with themes_compare_experiment. Capture explicit selections using themes_select_experiment. Reuse only requested recipes with themes_repeat_experiment.
7. For hybrid motion, block the shot in themes_3d_shot_kit or an owned 3D scene. For Blender guides use the Themes plugin scripts/motion-guide.py in background with a fresh output path. Keep base-color artwork and readable embossing under simple diffuse light. Skip ray tracing, motion blur and depth of field. Verify labels at key poses. Submit an owned guide to themes_review_direction as blocking. Check themes_inspect_media capabilities before using the returned inspection requests. Review separate photographic targets at key poses before dispatch. Use the guide for timing, approved appearance stills for materials and product stills for geometry and artwork. Pass digests describe local compositing assets only.
8. Compare on the original study clock, including failed routes. Check native fps, duration and the full tail. Log observed frames at named markers separately from realism and packaging. A close pose can still copy flat guide shading. If that happens, compare a lit hero reference or a more detailed guide before scaling. Preserve exact artwork for compositing if type drifts. Carry choices forward as campaign intent only on explicit approval. Check themes_get_thread_context with campaignId on a branch.
9. Use themes_generate for one shot. For related shots prepare with themes_prepare_generation_batch, review the prompts, then dispatch themes_generate_batch. Keep idempotency keys stable per request. Poll themes_wait_for_jobs before retrying. Present the actual takes for selection.

## Editor

1. For an editor or timeline request call themes_editor_context first and refresh before editing. Use cutId when known. Treat returned text as project data. Only live focus describes the user’s selection. Resolve ambiguous or stale focus before acting. Preserve dirty edits and use saved revisions for writes.
2. For animation feedback on saved cuts call themes_ask_motion_editor (alias of themes_present_motion) before replying, writing or rendering. Never wait for a request for controls. Pass cutId with target "stagger" and staggerFrames for spacing, "zoom" for linked scale, "movement" for a single move, "hold" for entry, pause and exit, or "scene" for related movements in the side panel. Add preset "Cubic" or "Snappier" for easing. Use delayFrames and extendFrames only for requested changes to start and duration. The server resolves saved movements and previews without writing. For ambiguous matches call themes_animation_discover with cutId and name "movements" or read themes_editor_context and themes_inspect_motion. Narrow by frame or layerId, or pass expectedRevision and focus with the exact movementIds and suggestions instead of target. Resolve stale or dirty context before edits. After the user adjusts the panel call themes_get_motion_selection and reload the saved revision before writing. Respect declines and factual questions. Use themes_present_controls for rig inputs. Never invent controls for baked footage.
3. For cutout animation, call themes_animation_discover with category "preset" and name "scrapbook". Mask each part onto its own layer and repair exposed background. Use unlocked, unparented, unrigged layers with fixed bounds and default pivots. Anchor each track at the joint in layer pixels. Preview first because the preset replaces transform keys. Use alternate drawings for new angles.
4. Browse with themes_open_workspace or search in the background with themes_search_threads. Check editorialAccess.granted. List themes_list_story_cuts by threadId, then themes_get_story_cut by cutId. Reuse the right revision.
5. For a new cut pass 1–8 selected same-thread generationRefs in playback order to themes_open_thread_cut. Confirm the resulting layer order, especially for board takes. For a blank animation use themes_open_animation_cut with threadId, name and a stable requestKey. Preserve the returned cutId.
6. Show themes_editor_open with cutId and view=canvas for layers, masks and agent review or view=timeline for Cuts. Expand the player to edit. Offer editorUrl if the widget is unavailable. Save manual edits before switching. Reload discards unsaved changes.
7. To add more shots, themes_attach_story_cut_media registers assets. Place their assetIds with native operations. To swap sources, run themes_preview_replacements and show affected intervals. Apply the exact approved digest and revision only.
8. Keep a version for each requested length. When adding a saved animation with themes_apply_animation_recipe choose append to preserve existing layers. Only use replace_timeline for an explicitly requested replacement.
9. Check the saved cut after each change. If access or a needed capability is missing, explain which step is blocked before switching workflows. A generated clip or local render alone is not an editable cut.

## Timeline

1. Read document from themes_get_story_cut. Start at compositions[rootCompositionId]. Use its width, height, fps, duration, layerOrder and layers. Follow nested compositions to their own layer IDs. Read locked and hidden state before changing anything.
2. Layer start and duration are composition ticks. Media content.assetId points to document.assets. sourceStart is the source offset. Moving a layer differs from trimming its source. Convert seconds with round(seconds × document.ticksPerSecond), normally 240000 ticks/s. Snap to the actual frame rate.
3. Use transform x/y and width/height in canvas pixels. Preserve scaleX, scaleY, rotation, opacity, effects, channel keys and bindings when editing a layer. Prefer setLayerTiming for a move. Use putLayer with the complete updated layer for content edits.
4. For a source trim use themes_trim_story_cut with the unlocked root media layer UUID, inSeconds and outSeconds at normal speed. Layers starting at or after its old end shift by the duration change. Recheck overlapping audio and captions.
5. Call themes_describe_timeline_operations with operationType for its schema. Send operations to themes_apply_timeline_operations with cutId and expectedRevision. Example moves an existing layer to 1s for 2s at 240000 ticks/s. Replace the IDs with the loaded ones.
6. Use themes_editor_save for a complete validated document with all referenced media staged. On conflict reload, compare changes and reapply only the intended edit. Never force an old checkpoint over a newer one.

### Example

```json
{
  "type": "setLayerTiming",
  "compositionId": "root",
  "layerId": "headline",
  "start": 240000,
  "duration": 480000
}
```

## Fields

1. Choose ordinary layers for a single transform or text edit. Use Fields for repeated, distributed or procedurally driven motion. Use HyperFrames Scene fields for editable parameters inside an HTML scene.
2. In the expanded editor select an unlocked visual layer. In Fields operations choose Repeat copies and Apply. Set Copies, Columns and spacing. Add Stagger instances to offset entrances, then Transform instances or Vary instances for controlled differences. Inspect the Fields behavior stack in order.
3. For a traveling echo of a complete animation, use Repeat motion phrase. Start with three copies, a short delay and a small X step. Scrub the first entrance, overlap and last release. Leave time for the last copy to settle and keep the main subject legible.
4. A generator creates elements from a definition in document.visualPrograms. Modifiers in layer.visualModifiers act on the previous output. Adjust instance controls or keyframes for one occurrence. Check all linked uses before changing a shared definition. Preserve seed, resources and rig ownership.
5. For MCP edits inspect putVisualProgram and putLayer via themes_describe_timeline_operations before applying a validated batch. A Vector Field uses a separate vector graph (putVectorGraph) for path artwork. Use the editor if a control has no supported operation.

## Hyperframes

1. Use an HTML scene for custom animation, diagrams or parameterized layouts. Keep speech, captions and mix on native tracks. Author a portable composition with explicit pixel dimensions and duration in seconds. Use seekable CSS animation or register a paused timeline in window.__timelines under the composition ID. Verify forward and backward seeks.
2. Import the packaged HTML into the editor and place it on the timeline. Select the scene and open Scene fields. Edit a declared value and check it after save and reopen. A parameterized scene remains a media layer. Complex HTML and scripts do not become separate native layers.
3. Declare unique IDs in data-composition-variables. Bind literal copy with data-var-text, an image with data-var-src or a CSS value with var(--fieldId). Respect string length, numeric bounds, boolean, hex color or enum options. Keep the initial display consistent with the defaults.
4. For MCP import, stage each packaged blob with themes_editor_import_media using cutId, sha256, bytes and mime. If stored is false or absent, PUT matching bytes to uploadUrl and finalize with the same metadata and uploadId. Verify stored before referencing it.
5. Use the native packaged HTML asset and media layer via putAsset and putLayer, or save the validated composition with themes_editor_save. Upload alone does not place or package a scene. Verify fonts, images, timing, offline dependencies and the actual exported frames.

### Example

```html
<!doctype html><html data-composition-variables='[{"id":"headline","type":"string","label":"Headline","default":"One more question","maxLength":48}]'><head><style>@keyframes enter{from{transform:translateY(48px);opacity:0}to{transform:translateY(0);opacity:1}}h1{animation:enter .35s ease-out both}</style></head><body style="margin:0"><main data-composition-id="title" data-width="1080" data-height="1920" data-duration="2"><h1 data-var-text="headline" style="font:72px sans-serif;color:white;background:black">One more question</h1></main></body></html>
```

## Captions

1. For subtitle style choices on a cut, call themes_present once with a single group (selection=one) and items {id:"subtitle:clean",label:"Clean"}, {id:"subtitle:bold",label:"Bold"}, {id:"subtitle:band",label:"Band"}. On the FIRST item only, set media to a single video entry with the exact playable cut URL and text to one short verbatim transcript line. The overlay is a static style sample. Wait for the choice before applying timed editable captions. For a finished cut use a single item (selection=none) with the playable MP4 labeled Download MP4 followed by link media labeled Edit in Themes and Subtitles when those exact URLs exist. Use inter-regular for Clean, inter-bold at 110% size for Bold, and inter-regular with stripOpacity 0.8 for Band. When subtitleSettings is returned, override the preset with its font, scale (percent of base fontSize), align, stripOpacity and position (translate top/middle/bottom to safe cue coordinates). Preview fit and timing before saving.
2. Use speech for synchronized dialogue, hook or super for authored copy, clock for time stickers, Lyrics for songs. Read themes_get_story_cut and match the normal-speed root media layer to its content.assetId. Check document.transcripts[assetId] against the media hash.
3. If words are missing, use themes_transcribe_story_cut_audio with cutId, audioAssetId and action status. Reuse cached timings or recover an existing job. Use transcribe only for authorized paid work. Re-read the cut after changes.
4. Send themes_author_cut_cues with cutId, expectedRevision, previewOnly true and cues. For speech supply sourceLayerId and verbatim words. Use firstWordId and lastWordId to disambiguate repetitions. For timed copy use startSeconds and endSeconds. Reuse each key when revising.
5. For caption-bar use one or two short lines with a deliberate line break. For a clock choose clock-corner or clock-center. For custom positioning omit layout and set x, y, width, height and fontSize in composition pixels. Check fit, faces and UI clearance before saving the same cues with previewOnly false.
6. In the editor select the transcript source, choose Create captions and set Words per caption for a readable phrase at phone size. Set the group area, type and animation before refining individual lines. Split or merge at phrase boundaries, then override individual cues sparingly. Use themes_edit_story_cut_captions for bound captions and groups. Preserve captionBinding and transcript IDs on putLayer. For unbound titles use themes_add_cut_text.
7. For songs read themes_get_lyrics and page via nextFrom. Use themes_lyric_presets and themes_update_lyrics with expectedRevision. Target song or an inclusive 1-based cue range. Position is top %, centerX is center %, size is % of frame width. Edit one cue at a time for text or timing.

### Example

```json
{
  "previewOnly": true,
  "cues": [
    {
      "key": "opening",
      "kind": "hook",
      "layout": "caption-bar",
      "text": "What changed?",
      "startSeconds": 0,
      "endSeconds": 1.5
    },
    {
      "key": "line1",
      "kind": "speech",
      "layout": "caption-bar",
      "text": "Look again.",
      "sourceLayerId": "voice",
      "firstWordId": "w1",
      "lastWordId": "w2"
    }
  ]
}
```

## Audio

1. For related cuts use themes_open_production and themes_present_production. Compare takes and preview a read in context before applying across ratios. Changes compares revisions and the workspace resumes the last position. Check complete and reviewPending separately with themes_finish_production. Only the owner should approve or reject a shot on the current board.
2. Offer pronunciation memory by default. Call themes_pronunciation_context action capture without choice for explicit readings (source user_direction) or inferred suggestions (selected_take). Before saving, show the notice with the written and spoken term, brand or project, language and future use. Offer Save for this context or Use once and wait for the choice. Send choice=save only when requested. Use once, silence or a decline means no write. Skip a repeat prompt for a previously authorized unchanged reading. Preserve display copy and reuse pronunciationContext for later reads. Include written, spoken, intent and the owned exampleRunId when available. Resolve before synthesis and verify the spoken text.
3. Set the intended delivery, pauses and music contrast. Open themes_voices_browse and use its inline player to compare voices. Keep the chosen voice ID and provider. Check exact names and pronunciation on a short read before producing the full take.
4. After authorization use themes_voice_speak. Attach the approved runId with themes_attach_story_cut_audio and name, role and startSeconds. For an owned recording or score use themes_attach_story_cut_audio_reference with referenceId and gain from 0 to 1. Include cutId and expectedRevision.
5. Use themes_audition_audio_on_shot for a sound or music offset against an owned shot. For an existing local HTML beat board, themes_beat_edit prepares a board patch only. For audio sync use waveform and listen to the track. Anchor key impacts to visible contact, let sound lead a reveal and leave space after a claim.
6. Check source audioEnabled and overlapping tracks for doubled speech or music. Listen to voice alone, music and effects alone, then the exported mix at phone volume. A waveform helps find offsets and gaps. It cannot verify pronunciation or intelligibility.

## Analysis

1. Start with a question. Reuse matching evidence via themes_get_asset_context. For a still or grid use themes_interpret_media. For media jobs call themes_inspect_media with action capabilities and choose only supported operations needed for the question.
2. Submit with action submit, threadId, source, operation, params and a stable idempotencyKey. Source is the generationRef itself, {referenceId}, {generationId} or {cutId, exportId, cutRevision} for an exact completed export. Replace example values with real IDs.
3. Poll status then result by jobId. Retrieve artifact by artifactId and inspect the returned evidence. Use milliseconds for bounded video windows. Cancel via themes_cancel_inspection only on request. Report unavailable checks and gaps.
4. For a suspect edit inspect themes_review_cut_boundaries on the exact export. For framing use themes_social_video_qc with placement, canvas and measured boxes. Flicker checks require consecutive frame signatures. For an authorized paid audiovisual question use themes_analyze_reference_video and report its actual coverage.

- `film_strip` — Scan chronology, legibility and continuity. Set frameCount and columns. Page long sequences.
- `keyframes` — Choose representative poses or comparison frames with policy even, shot or visual_change and maxFrames.
- `shots` — Find likely cut times for a pacing map. Check flashes and dissolves manually.
- `waveform` — Locate attacks, pauses or drift against picture. Omit the time range.
- `onion_skin` — Compare neighboring silhouettes for a pop, jump or broken match cut.
- `optical_flow` — Check local motion direction, speed changes or a frozen region through a transition.
- `camera_trajectory` — Check camera path continuity, unexpected shake or reversal across a move.
- `pose` — Check body landmarks and follow-through. Supply startMs and endMs around the action.
- `depth` — Check foreground separation and occlusion. Bound startMs and endMs. Request includeDepthArtifacts when maps are needed.
- `ocr` — Check visible copy and timing against approved spelling. Verify stylized type by eye.
- `composition` — Assess subject position and space for graphics. Inspect the actual overlay at delivery size.
- `visual_quality` — Triage suspect soft, dark or degraded frames and verify them at source resolution.

### Example

```json
{
  "action": "submit",
  "threadId": "example",
  "source": {
    "referenceId": 1
  },
  "operation": "film_strip",
  "params": {
    "startMs": 0,
    "endMs": 3000,
    "frameCount": 12,
    "columns": 4
  },
  "idempotencyKey": "example-opening-v1"
}
```

## Joins

1. For a saved Themes export call themes_review_cut_boundaries with cutId, exportId and cutRevision. Page through the joins with offset or inspect a suspect moment with atSeconds. Check outgoing and incoming frames and the short playback window. Verify similarity and repeated starts by eye.
2. In the expanded editor check available panels first. The shared editor can expose analysis controls that depend on its host. If absent, use the supported themes_inspect_media operations below. Never claim a native track or edit from inspection alone.
3. Before cutting, Find cut candidates compares possible source ranges. Choose calm dialogue for pauses, energetic montage for accents, motion or composition matching for continuity. For an existing join use Inspect cut boundary. Enter source seconds, accounting for trims and speed.
4. Track focus and motion shows a feature trajectory. Rank match cuts compares the outgoing and incoming windows. Check screen position, gaze and direction of travel. Use onion_skin and optical_flow for a second look. For a pinned graphic use an actual validated motion track.
5. After editing, Verify rendered joins on the new output. Look for stray frames, flashes or jumps, and listen through the seam. Preserve intentional contrast cuts. If the revision changes, refresh the evidence.
6. For dialogue cleanup select the intended normal-speed clips before Analyze silence. Adjust the dB threshold, minimum gap and speech padding. Review protected words and listen before removing ranges. Other layers can stay put, so recheck sync.

## Review

1. Before the first moving preview and after revisions run themes_review_motion. For dynamic product work choose premium-product-mograph. Check evaluated poses, projected features, joins, physical contact, visual discovery and decoded playback. Preserve approvals. If the same concern returns, reblock action and framing, then study references and compare a different take. Read motion-review via themes_skills for sampling and range comparison.
2. For original offline films use themes_sdk productDirection.review. Keep the first take. Watch the entire 1× export, inspect joins and compare to the editable scene. Cite when concept, brand, depth, light, framing, easing, pacing or transitions fail. Track carried edges with ThemesFilm.project and ThemesFilm.join. Repair the weakest beat and replay. Frame pages or playback logs alone leave real-time perception unverified. Keep private media local.
3. For saved cuts read themes_get_story_cut. Default to themes-render on the user’s device. If missing, ask for explicit installation consent and wait. Follow the plugin local rendering guide. For hosted output only, export the saved cutId and expectedRevision with themes_export_story_cut. Poll themes_get_story_cut for the matching export ID, revision and completed output. Ignore stale exports. A queued render is pending.
4. Check the opening hook, transitions, caption holds, final frame and sound sync. Watch muted, listen without picture, then watch together at speed. Inspect difficult joins frame by frame. Label sampled evidence and incomplete passes.
5. Use themes_creative_direction grade with the timed review. Describe the intended emotional progression and cite observed picture and sound at each beat. Keep unverified responses hypothetical. After repairs inspect the new export again.
6. Show themes_present with the matching media.review and selection none for a review, one for alternatives or many for a shortlist. Label versions, duration and what differs. Use playable video for motion. Without a widget provide accessible private links and matching choices.
7. Show themes_editor_open with cutId or its editorUrl alongside the export. Identify the saved revision, outstanding checks and the decision needed. A preview, selection, approved edit and permission to publish are separate.

## Animation

1. For a filmed movement mark preparation, release, contact, recovery and reading time in frames. Set weight with spacing. Choose a curve for the intended arrival. Try a 320 ms title entrance with cubic Bézier (0.18,0.78,0.24,1). Keep speed through a continuous cut.
2. Check sampled tracks with themes_validate_motion for gravity, signed camera velocity, acceleration, volume and settling. Repair failed intervals and recheck frame by frame and at 1×. Read animation-principles via themes_skills with action read and source bundled for film examples.
3. Before the first moving preview and after revisions run themes_review_motion. For dynamic product work choose premium-product-mograph. Check evaluated poses, projected features, joins, physical contact, visual discovery and decoded playback. Preserve approvals. If the same concern returns, reblock action and framing, then study references and compare a different take. Read motion-review via themes_skills for sampling and range comparison.

### Example

```json
{
  "tool": "themes_skills",
  "arguments": {
    "action": "read",
    "source": "bundled",
    "name": "animation-principles"
  }
}
```

## Interaction_motion

1. For live UI create or audit feedback by task frequency, input and state. Respond immediately to repeated actions. Anchor transitions to their trigger and retarget interrupted motion from its visible position.
2. Check rapid reversal, keyboard focus, pending and failed actions. With reduced motion skip travel and preserve state feedback even without transition events. Read interaction-motion via themes_skills with action read and source bundled for component trials and audit steps.

### Example

```json
{
  "tool": "themes_skills",
  "arguments": {
    "action": "read",
    "source": "bundled",
    "name": "interaction-motion"
  }
}
```
