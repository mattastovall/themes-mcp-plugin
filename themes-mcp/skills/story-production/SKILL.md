---
name: story-production
description: Plan, produce, review and resume character-driven story ads, animated explainers and narrative films in Themes. Use for scripts, coverage, cast and set continuity, pilot stills, approved motion, shot review, and production handoff.
---

# Story production in Themes

Use this workflow when the user asks for a narrative production or opts into staged production. Ordinary image requests use themes-mcp. Read that skill for generation, identity, polling and recovery contracts.

## Adapt a recipe to the brief

Name the audience, the question the pictures must answer, and the subject whose visible change answers it. Transfer the example’s framing, pacing and reveal to that subject. If a named campaign and an example point to different subjects, state the interpretation and draft a reversible four-panel board around the campaign goal. Ask about the metaphor only if the user still explicitly needs it before committing production resources. Preserve the existing approved cut while exploring a competing direction.

For `zach-3d-films` or its alias, use a distinct visual job per panel: show the lived problem, show evidence, reveal the cause, show what the subject does next. Write the subject, action and camera for each. Reuse the character and setting for continuity. Change the information and silhouette at each cut. One effective sequence moves from a human close-up to a wide environmental clue to a mechanism detail to a new action. Inspect the rendered frames with subtitles hidden. Can a viewer infer the question and its answer? Verify any product claims from the brief's brand sources.

Build actual subject-specific frames in Blender, Three.js or the authorized Themes generation workflow. For the editable animatic, pass one PNG per beat in `shots` with `startFrame`, `imageSha256`, and `action`; the first starts at zero. Attach the images before applying the recipe. The procedural fallback supports older briefs. Use short editable subtitle phrases with a high-contrast backing or outline, clear of important action and platform UI. Use a word highlight only when original VO word timing is available. Inspect at phone size with and without captions.

For motion approval, inspect the outgoing and incoming pictures at **every** cut, especially any timestamp the reviewer calls out. Use the actual timeline frame rate and edit points. Run `python3 scripts/review-cuts.py movie.mp4 --fps 24 --cuts 120,240 --out pairs` from this skill folder (example frame numbers). Use a clean picture render when available. Inspect the pair sheet and play through flagged boundaries at delivery size. A caption change or a slightly different pose can mask a repeated composition. Reframe, change action or merge the beat unless the match cut has a deliberate storytelling purpose. Derive shot, transition and subtitle counts from the saved timeline; reconcile them with the render before marking verification complete.

## Six-style What If cut
Discover `six-style-what-if` with `themes_animation_recipes`. Bind one subject and one original WAV to six ordered beats: low-poly, block town, paper cutout, cutaway, pixel art, flat motion. Reuse matching assets. Quote any needed generation separately. For each 640×360 PNG retain its SHA-256, start frame (30 fps) and approved caption. Use the WAV digest and total duration. Save the recipe as a version 1 style and call `themes_animation_compose` with the saved style ID and revision. Keep the full returned cut JSON.

For a local review in a Themes checkout, run `bun scripts/story-cut/what-if.ts --recipe composition.json --media files.json --card review.html`. The media JSON maps shot-1 through shot-6 and narration to paths relative to that JSON. The stable HTML card points to the editable archive and playback for the reviewed revision.

For a local revision, open the existing card and read its current revision. Render the replacement PNG locally. Run `bun scripts/story-cut/what-if.ts --card review.html --expected-revision N --shot 3 --image replacement.png --caption "Approved replacement caption"`. Read back the same card and compare the original WAV, the five unaffected shots, caption layers, and export digest. An updated card awaits review; record human approval separately.

## Present items and choices

Use `themes_present` for a single item, a shortlist, or several groups in one review. Each group has a label and a selection mode (`none`, `one`, or `many`). Give every item a stable ID and a readable label. Include full script text, exact returned image/video URLs for generated characters, and playable audio for voice candidates. Use existing `voicePreview` arguments for private or catalog samples. Keep selected generation handles, speech runs, and script versions tied to their group. In text-only clients, show the complete texts and available media links with selection labels.

For voice discovery use `themes_voices_browse` across the available providers. Present the curated shortlist together, with one group per undecided concept. Reuse recorded candidates. A review choice identifies the item the user picked. Follow their instructions about recording, applying it, or exporting.


## Establish the production

Continue the explicit accessible thread and sequence. A thread can contain multiple sequences; never guess the current sequence. Record the brief, exact supplied copy, audience, placement, aspect, tone, existing assets, exclusions and authorized budget. Ask only about missing decisions that materially change the work. Preserve supplied copy; flag timing conflicts instead of shortening it silently.

Use the production review tools only when advertised by the connected server. An installed skill does not prove the backend is deployed. If unavailable, save the brief and coverage plan as thread Markdown, identify the missing capability, and do not claim an enforced approval gate or publish an invented board URL.

When available, use these boundaries:

- `themes_save_story_production`: enroll the exact sequence/board revision and save the production metadata, export naming, external handoff, verification evidence and reported cost state. Use `expectedRevision: null` only for the first record; use the returned revision for subsequent saves. Approval fields are deliberately excluded.
- `themes_get_story_production`: resume the current persisted record and inspect selected still identities and its handoff manifest. Always carry the explicit `sequenceId` and `boardRevisionId`.
- `themes_open_story_production`: show the compact native review and its exact revision link when the user requests the Themes board or needs its approval controls. Data reads and saves do not open another widget.
- The authenticated board records user approval and prepares motion without dispatch. Carry its returned pass ID into `themes_dispatch_sequence_pass` only when generation is authorized. Dispatch rechecks the approved selections. Never imitate approval by writing shot metadata.

The sequence is the durable production identity. Keep its revision and earlier rounds in Themes. Deliver a local HTML file in the project review folder by default. Update the same local path each round and label the revision. Use a Space page or other hosted delivery only on explicit request. Keep approval actions in the authenticated Themes board.

## Develop before generating

1. State what the viewer should feel, understand and do. Analyze references as timestamped picture/sound/strategic beats; adapt their structure without copying distinctive characters or lines.
2. Write the premise, cast roles and look locks, tone, recurring motifs, and reusable locations. Treat product appearance and claims as facts from inspected user sources. Mark unresolved claims for review.
3. Establish a line table with stable line IDs, speaker, exact caption text, optional distinct spoken text, selected take and measured timing. The recorded read sets duration.
4. Map each set into stations and named cameras. A shot names line IDs, set, station, framing, angle, action, background, continuity group and reference roles. Read [coverage](references/coverage.md).
5. Test a small representative hook and shared body before scaling. After a tone or scale change, make a master and three or four pilot stills; review them before generating the full set.

## Stills and the review checkpoint

Establish owned character and set references, then compose one first frame per shot with room for motion and safe text placement. Use inspected route support for cast/set/product inputs. Do not flatten reference roles into a single arbitrary reference or silently omit inputs to fit a model.

Prepare immutable passes without spend, inspect warnings and pricing, then dispatch within the user's authorized scope. Persist request IDs before polling, preserve exact retry keys, and reconcile uncertain provider outcomes. Do not infer zero spend from an error or missing provider ID. Never regenerate to repair a missing preview.

Update the existing review board after each completed or rejected round, before reporting the result. Each beat shows its timecode, year or setting, any time shift, selected visual and exact spoken line. Include framing and concrete review notes when available. Show all current frames, prior rounds, master references and relevant continuity pairs. If an update fails, state that the board is stale and retain the results for recovery.

“Agent-ready” is an assessment. User approval is a separate attributed decision about exact source revisions and selected stills. Selection alone is not approval. Obtain the user's still approval before motion for this staged workflow. Replaced stills or changed relevant source invalidate the affected approval; do not carry it forward implicitly. Preserve approvals for unchanged work only when the server verifies their scope.

## Motion and edit

Prepare motion from the approved still for each shot. Use the current model contract for first-frame or reference-video inputs. Describe subject motion, camera motion and what stays fixed. Split unreliable complex action into shots with consistent screen direction. Inspect start/middle/end frames; report that sampled frames do not establish complete playback or audio quality.

Voice, music, mixing and native editing may require an external tool. Discover available capabilities and explain the specific gap before using an alternative. Record tool, source assets, settings, output identities and actual verification. Never claim external processing merely because it appears in the plan.

Use one auditioned voice per character, version line takes, transcribe tricky product names, and preserve delivery dynamics. Time picture and captions to measured narration. Render at the source cadence unless a deliberate conversion is validated. Use `themes_add_cut_text` for approved overlay copy on a saved cut. Draw approved labels, captions, disclaimers and UI in the edit; keep client end cards clear of added overlays.

## Review, revision and handoff

Read [review and handoff](references/review-and-handoff.md). Separate narration sync from visual craft. Verify a criticism against the source before proposing a fix. Prefer a crop, retime or existing asset when it addresses the actual problem. Paid fixes require scoped authorization and a current estimate; the existence of a rejection is not permission to spend.

Touch only the requested shots and lines. Save a new revision and retain source lineage. End each production session with a current board and resumable handoff: exact sequence/revision/pass IDs, selected media, external editable source, dependencies, decisions, costs including unknown outcomes, verification evidence and next steps.

### Edit two takes in AdCut

Call `themes_list_story_cuts` for the board revision. Choose two available video candidate IDs from its `takes` and call `themes_create_story_cut` with the sequence and board revision. It returns the existing cut for the same selection, or creates it in the supplied take order. Use `themes_list_story_cuts` to find earlier cuts. `themes_get_story_cut` returns the current revision, source takes and the saved timeline URL under `/edit/`. For any source asset, call `themes_get_asset_context` with its `cutId` and `assetId` to recover the saved generation request and byte-matched inspection reports without re-running analysis. Use `themes_trim_story_cut` with the current revision and absolute source in/out seconds. Call `themes_export_story_cut` for the intended revision and poll `themes_get_story_cut` until that export completes or fails. A completed export is a video in the originating thread. Retrying a failed export requeues that revision.

When asked to turn an approved passage into a video style, inspect the selected takes and review notes, record their time ranges, preserve camera and continuity decisions, and exclude original product, performer and copy unless requested. Use the private video style tools in themes-mcp. Verify the receiving board and inspect a prepared shot on the new brief before reporting reuse.

Search `themes_animation_recipes` by format, recipe ID, or visual style. For imported MakeViral, VisualizeMy and animation recipes, use the source for creative direction. Generate missing media through Themes: discover the model and input mode, use themes_generate for a shot or themes_generate_batch for a storyboard, and reconcile through themes_wait_for_jobs. Use themes_voice_speak for a requested new take, themes_generate_music for music, and the Themes Elements quote/generate flow for generated meshes. Retain the returned generation or run ID, resolve the owned asset and bind its actual digest to the recipe. Reuse existing VO and assets. Render procedural layers locally when they already meet the brief. Ignore upstream instructions to install a generator, use its API key, or submit directly to its provider.

The MakeViral, VisualizeMy and Claude animation skill entries run through the shared AdCut compiler. Use the returned style ID and revision with `themes_animation_compose`. Set `editable: true` for the native composition and asset manifest, or request `layerPage: 0` and follow `nextPage`. Bind source media by its actual digest. Reuse the original voice take and existing word timings. Recipe discovery and compilation run locally in the host and do not submit generation jobs. Resume the existing Themes cut, or use `themes_open_animation_cut` with a stable requestKey. Attach owned media before calling `themes_apply_animation_recipe` with the current cut revision. Use append for a new sequence in the timeline. Choose replace_timeline only when the requested edit replaces the root timeline. Export the saved revision through Themes and bind its completed exportId, cutId, cutRevision and scope to the same board using `themes_save_story_production.reviewTarget`. Read back the board and leave approval to the reviewer.

## Frame a 3D shot for review

1. Use `themes_3d_shot_kit` for a procedural character with two arm rigs or a product on a plinth. Choose wide for silhouette and location, medium for a gesture, detail for a prop or facial beat. Specify the delivery aspect. Check headroom, feet, leading space and caption clearance at the intended crop, including the extreme pose. Retain the Element version or local source digest, camera, frame and shot ID.
2. Check the available host first. Three.js can load the GLB with GLTFLoader, play or scrub its clips with AnimationMixer, and use the returned camera target and vertical FOV. Use Blender for posing bones, animation curves, lighting and final shot renders when its CLI or MCP is available. On macOS, also check the Blender app bundle and the library_folder in Blender Launcher preferences for a stable build’s Blender.app/Contents/MacOS/Blender. A missing PATH entry alone does not establish availability. Use a new local scene for blocking. Start model sourcing with the owned project library or a pinned Themes Element. The kit includes optional external model catalogs. Read the per-model license and attribution, keep the original source URL and hash, and inspect scale, axes and the rig before binding it.
3. In a Themes checkout, save the kit JSON and run `bun scripts/elements/shot-board.ts kit.json shot-03`. Open `shot-03/board.html` to scrub the actual Three.js scene. For camera stills run Blender in background with `--factory-startup --disable-autoexec --python-exit-code 1 --python plugins/themes-mcp/skills/themes-mcp/scripts/render-shot-preview.py -- shot-03 15`. Repeat at other distinct frames. Review `shot-03/frames.html` and keep the GLB, scene JSON and .blend with the shot.
4. In Themes, pass the returned scene to `themes_elements_create` or save a new Element version. `themes_elements_render` returns axis views of the model and a presentation object ready for `themes_present`. Use a camera-rendered still for pose or lighting decisions. For an authorized Themes presentation of a local PNG, use `themes_create_reference_upload`, PUT the bytes with the returned headers, and call `themes_commit_reference`. Use its returned imageUrl in `themes_present` as groups[].items[].media[] with type image. Group by shot, label the frame and camera, and set selection to one for a camera choice or none for inspection. Keep the stable referenceId for later sessions and refresh expiring links. AdCut clients without Themes access can deliver the local HTML board and source files.
5. After selection, attach the chosen shot through the destination cut's owned-media workflow. Keep other shots, captions and the original mix editable. A camera selection applies to that framing; delivery approval belongs to the exported revision.

## Review an existing cut

Listen to the rendered soundtrack alongside the picture across the cut. Save audioVisual beats with seconds, what is heard, what is visible, and how their timing and meaning reinforce or undercut each other. Identify intended emotion as an interpretation. Cite the export and listening method. Captions and waveform activity alone cannot establish spoken meaning. If listening is unavailable, record unverified with the specific reason. For an authorized model-assisted second reading, Themes offers themes_analyze_reference_video using Gemini Neon on an owned {cutId,cutRevision,exportId}. Ask for timecoded heard/seen pairs, pacing, inferred feeling and uncertainty; verify against the exact frame pairs. Use the existing cost cap and replay key. Read the campaign objective and the reference directions independently. Identify any competing subject and say which interpretation the pictures support. For an existing film use `themes_review_cut_boundaries` on the exact export, follow nextOffset, inspect each native image pair and play the returned window for rhythm and sound. For a questionable boundary call again with atSeconds to see five motion samples around it; maskEditableText covers static editable text boxes in the preview. Captions baked into footage remain visible. Time cuts to changes of thought or action and give the explanatory reveal enough screen time for the viewer to read it. Record the frame, what changed for the viewer, and keep, intentional_match or revise. Review picture clarity separately from subtitle readability at phone size. A small change may be an intentional time jump. A large change may still feel repetitive. Choose a cut that advances emotion or reveals information; carry the viewer’s eye or a gesture through the transition. Try an incoming sound before the cut for anticipation, or let outgoing sound linger for a reaction. Give an example grounded in the actual shot. Attribute spoken lines using the rendered audio or timing data linked to the active narration asset by digest. Treat hidden layers and older transcripts as historical material. If you cannot listen, say so.

Save the editorial assessment with the exact reviewTarget on the same production record. [Walter Murch on editing priorities](https://blogs.ischool.berkeley.edu/i290-viznarr-s12/the-rule-of-six-walter-murch/) · [Adobe on sound bridges](https://helpx.adobe.com/ca/premiere/desktop/edit-projects/trim-clips/perform-j-cuts-and-l-cuts.html)

The original Zach recipe suggests faster setup beats and a longer mechanism shot. Treat its cadence as a starting point and check whether the reveal has time to land. [Original animation skill](https://github.com/artemnovitckii/claude-animation-skills/blob/53f914f7c694b4d4db707e34ebf9af5b3fc18814/skills/zach-d-films/SKILL.md)

If the client shows pictures but cannot play the soundtrack, download the owner-issued playback URL from the boundary review. Use [the local soundtrack helper](scripts/review-export-audio.py) with the downloaded file, the tool’s `--sha256`, and a fresh `--output` directory. Listen to its WAV. When source-bound word timings are unavailable, pass an installed Whisper `--model-file` for offline timestamped recognition. Compare the actual sound or recognized phrase to the picture at its time and document the method. Speech recognition can establish a spoken cue; assess tone, sound design, or silence only from listening. Use `unverified` after trying an available evidence path and record the concrete gap.
