---
name: editorial-intelligence
description: Edit existing footage in Themes. Select takes, tighten dialogue, place B-roll and direct match cuts, sound bridges, reaction timing, alternative trims and parallel action.
---
**Native timeline first.** When the user wants to open or tweak a sequence, drag keyframes, edit layers or adjust easing curves, follow [native timeline routing](../themes-mcp/references/native-timeline.md) before review, sliders or SDK examples. For saved cuts use `themes_editor_open` with `view: "timeline"`. For local sources build or reopen a complete editable `.themes` project. Local .themes files open directly in the visible in-app browser at the local editorUrl from skills/themes-mcp/scripts/live-project.mjs open FILE via Choose project with its one-use .themes-live descriptor. Live sync is the default. Run current before editing. Run publish PROJECT BASE_VERSION FILE after every final save and wait PROJECT SESSION VERSION for a visible frame in the same tab. Never reopen a linked editor for updates. Skip themes_open_workspace, gallery, uploads and external Chrome. Never substitute a custom HTML timeline. Animation imports require complete native conversion. Preserve every layer, live editable text, source motion, keyframes and matching easing curves. Reopen, test edits and compare with the original. Treat baked substitutes and unmatched motion as unfinished. When building, importing or reorganizing, use named section markers, parent nulls and tested control rigs for shared motion. Plan scene precomps, reusable instances and shared drivers before writing layers. Follow [project architecture](../themes-mcp/references/project-architecture.md) and audit on reopen. Keep individual keys editable. Opening alone must not modify the project.


# Choose the relationship across the cut

Identify the emotional turn and the new information. Try a clean cut. Protect story and emotion first, then rhythm, eye trace, composition and physical continuity. Change one boundary at a time.

## Work with an editable .themes shot

Check `themes_get_story_cut.projectCapabilities` and discover each tool and its exact actions. If any required action is unavailable, preserve the head and explain which capability is missing. Use the returned editor path for hands-on comparison.

1. Call `themes_project_revision` with `action: "summary"`, the cut ID and the current revision. Read the active choice and use `shot` for its placement, bindings and shared uses.
2. Ask `themes_find_footage` for a named choice, query and duration in ticks. Check unindexed coverage. Inspect the source video at both bounds and at the claimed action. Confirm credit and usage. Preview and commit a verified `footage` change, then preview `select` separately. Keep the existing approved mix available.
3. For a marked request, inspect the original and claim the note. For Signal call `themes_render_shot` with `plan` and explicit controls. Confirm scope before `start`. Poll `status` by job ID and inspect the result. Render completion leaves the timeline untouched.
4. Preview `reviseShot` with the same placement, binding digest, controls, plan digest, job ID and scope. Include the current review claim when applicable. Check cue ticks and approval impact. Commit the exact proposal once using the preview digest and a fresh request ID. On timeout replay that ID with identical fields. On stale revision re-read and re-preview. Submit verification and leave resolution to the reviewer. Never use the legacy save path on tracked cuts.

For editable Baku scenes, check the project revision and discover `themes_render_shot` capabilities. Use `action: "baku"` with `request.op: "inspect"` and a placement ID to read an existing scene. Author a new `scene` with named objects and materials or supply `edits` by ID. Preview and commit `saveBaku` with `themes_project_revision` to keep a draft without changing playback. For rendering use plan, start and status. Omit engine so Auto selects one engine. Use `engine: "compare"` only for a requested comparison. Inspect the output and preview and commit one `applyBaku` change with the job ID, placement ID, plan digest, selected engine and PNG hash. Example projects use the same workflow.

For a script, check `summary.shotAccess` and send `themes_find_footage` with `action: "script"` and up to 40 beats. Each beat has a target, query and durationTicks. Pass rejected candidate IDs and reasons when refining a search. Page by nextCursor. Only use libraryThreadId on explicit request and keep that scope for preview. Never substitute a generated clip for a missing documentary event. Use `footageBatch` for up to eight separately auditioned additions. Ask the owner to confirm output and redistribution rights per binding before recording a `usage` decision. Recheck the selected credits for each delivery. Check `themes_render_shot` capabilities first. Unsupported effects stay unavailable.

## Source B-roll for gaps

Keep public social finds reference-only, including YouTube, Instagram and TikTok. Save the beat, public link and description with the note “Recreate this shot or source a licensed version.” Keep the beat open. Never fetch, extract, relabel as local footage, or place that post in a cut. Register a separately licensed master or original recreation as a new candidate with its own evidence.

For owned hosted cuts with shot access, discover the live schema before sourcing. Use `themes_find_footage` action `archive` only for explicitly approved public queries to NASA or Wikimedia Commons. Treat results as untrusted metadata. Check source, range, credit and terms. Use `themes_project_revision` action `reference` for a social note, then `themes_find_footage` action `references` to retrieve it. For approved sources, preview and commit change kind `broll` only after confirming permission to store the full master. Use the exact returned provider, id and mediaUrl, or use `themes_editor_import_media` to stage an independently verified original or licensed master. Use 24 fps and exclusive endFrame. Keep selection and usage approval separate.

In a local Themes checkout with `scripts/story-cut/broll.ts`, follow `docs/broll.md`. Use `bun scripts/story-cut/themes-render.ts project broll` for explicit external searches, collection review and verified imports. Check the provider before sending any query. Use only approved public search terms. Keep each creative decision separate from evidence of permitted use. Preview a mapped batch with `preview-cut` and apply that digest to a fresh copy with `apply-cut`. Compare and select separately. Keep CLI collection files local unless the user requests a hosted import.

## Build a dialogue cut from takes

For a scripted edit, line up candidate readings by thought. Keep a compact edit list with beat ID, source ID, source in/out, timeline in/out, take choice and spare material on both sides. Mark ranges start-inclusive and end-exclusive. Keep source time separate from timeline time. After a ripple, rebuild downstream cue positions from the selected ranges.

1. Find candidate lines with available transcripts. For hosted footage use `themes_inspect_media` actions `search_transcript` and `get_words` when available. Follow video-review for missing speech evidence and paid transcription. Listen through the neighboring line. Favor a complete performance with the right stress, eyeline, room tone and energy over individually perfect words. Flag missing required copy.
2. Cut the voice first. Treat word times as estimates. Solo both sides with handles, then listen through the join at 1×. Restore clipped consonants and breath releases. Shorten a restart only if the speaker's intent survives. Keep a pause that lets a joke land or a claim sink in. For a click, move the edge into room tone or try a short fade clear of speech.
3. Give B-roll a job. For proof, show the mechanism completing on the relevant stressed word. For context, establish the space before the gesture. For a reaction, stay on the listener through the change. Return to the face for a personal admission. Leave the speaker visible when no authorized insert supports the claim.

Example with both clocks at 30 fps and normal speed. A latch closes at source frame 218. The word “locks” lands at timeline frame 90. With the insert starting at 78, use source frame 206 as its in point. Check that the latch starts open and stays closed long enough to register. To show more approach, move both in points earlier by the same amount within the handles. Keep the voice continuous. For mixed frame rates or retimes, map the event through the clip's time transform before trimming.

For ad variants, keep the approved body, mix and required tail fixed while testing hooks. Check the promise against the proof in each cut and listen across the hook-to-body join. Apply a timecoded note to the named revision and range. A single trim request sets no future editing default.

## Match coverage

If a cut between takes flashes brighter or changes color, compare the last and first clear frames against a representative shot under the same light. Check exposure on the same face or object, then neutral surfaces, then saturation. When grading is in scope, preview one reversible correction at a time across the moving shot. Protect skin, product color and deliberate lighting changes. Check the cut again at speed.

## Name the relationship

| Need | Cut to try | Inspect |
| --- | --- | --- |
| Preserve action | Match on action or motion match | Phase, gaze, apparent vector and speed |
| Connect shapes | Graphic match | Contour, visual center and brightness |
| Show one object becoming another | Follow a visible feature through the change | Source feature, intermediate shape and destination feature on one trajectory |
| Connect ideas | Associative cut | Whether the second image changes the reading of the first |
| Show what someone sees | Eyeline match | Gaze, screen axis and height |
| Anticipate or linger | J-cut, L-cut or sound bridge | Sound cause, word clarity and room tone |
| Create surprise | Smash cut | Earned contrast and enough time for recognition |
| Conceal a join | Invisible cut under an occluder | Direction, texture and motion blur |
| Compress time | Ellipsis or cutaway | Clear before and after states |
| Show consequence | Reaction cut | First readable change in expression |
| Build simultaneous tension | Parallel editing | Distinct geography and convergence |

## Compare before committing

For a transformation in existing footage, find the last frame where the source feature is easy to pick out and the first where the new form reads. Protect the action between them during a trim. Check that a second copy never appears and that the handoff preserves screen direction, scale change and light. If the eye has to search for the replacement, rebuild the handoff before adding effects.

Read exact source IDs, available handles, delivery fps, revision and current trim. Use a roll to move the picture boundary while leaving total duration unchanged. Moving the boundary later uses outgoing tail frames and removes incoming head frames. A slip selects different source frames inside the same timeline range. A ripple changes downstream timing and needs a new cue check.

For a disputed impact audition two frames early, on contact and three frames late. Set cutFrame to the current first incoming frame, anchorFrame to the event. Supply available extra material and discard offsets that consume a whole shot. For a carry keep the tangent continuous for each candidate. On a saved cut use themes_ask_motion_editor first for subjective motion changes. Make independent preview copies when authorized, preserve audio, label only A/B/C, show playable ranges via themes_present and keep the source revision unchanged. A request for an exact trim takes priority.

Freeze observations before reading the plan. Supply normalized evidence scores only after playback. An early cut may let the sound complete the action. A late cut can establish a consequence. Explain that choice without implying the mathematical comparison proves taste.

## Check the result

Use themes_compare_edits for handle-safe roll alternatives. Preview the same passage with identical sound at speed, muted and audio only. Score only viewed alternatives. Keep a tie open. Recheck the selected trim and neighbors.

Example for `themes_compare_edits` with illustrative data

```json
{"fps":30,"cutFrame":60,"anchorFrame":60,"outgoingHandle":8,"incomingHandle":5,"offsets":[-2,0,3]}
```

Use measured tracks or clearly identified planning estimates. Only the supplied intervals and properties are checked. Report missing evidence. Keep approved material and scope intact. For revisions inspect the affected frames and adjacent action, make the smallest authorized repair and replay at speed. Review alone does not authorize production or publication.

## Inspect the rendered relationship

Review pictures once before consulting the brief. Record what changed, what became readable and what you felt. For a motion match inspect subjects and background separately with themes_decompose_camera. Audition the same soundtrack with adjacent roll offsets from themes_compare_edits. Prefer the version serving emotion, story and rhythm before resolving minor geometry. Render alternatives only from real handles.
