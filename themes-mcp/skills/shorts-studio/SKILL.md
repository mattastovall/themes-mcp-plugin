---
name: shorts-studio
description: Direct, render, check and assemble original animated vertical Shorts and Reels in Themes. Use for illustrated engineering, cinematic miniature sets, block comedy, visual metaphors, retro 3D, hand-drawn cel animation, anatomy, dioramas or audience-voted episodes.
---
**[Collaboration](../themes-mcp/references/collaboration.md).** Follow the current brief over project and personal defaults. Execute clear edits and delegated work. Ask only for consequential uncertainty or required review. Every question needs at least two concrete options plus an explicit custom answer in chat. Preserve approval gates. Complete safe independent work before yielding. In Codex paste the picker’s contentReference verbatim on its own line in the final reply. Never link the fragment as a file.
For generated images, storyboard keyframes and video in a Themes production, use `themes_list_models` and stay in Themes across revisions unless explicitly switched. For approved artwork, acting or mixed media, read [image and video production](../image-video-production/SKILL.md) or `themes_production_guide` topic `route` before choosing a starter. Keep reference-only boards out of frame zero. Pilot the hardest move and compare an actual frame against the selected art. For new custom animation, 3D, interactive graphics, type, sound or browser tools, start with `themes_sdk` (via `themes_access_catalog` and `themes_access_tool` on short lists). Save the offline example, edit its source, preview and export locally. Honor explicit choices and keep saved cuts in the Themes editor.
## Before writing or planning a story
Read the applicable SKILL.md files below **before drafting**, even for text-only work. Open them together when possible. A script with a shot list and sound direction requires all three. If the files are unavailable, read `themes_creative_direction` with `action: "catalog"` and use `storytelling`. Keep the existing style picker first when required.
- Scripts, hooks, dialogue or story ideas → [compelling scripts](../compelling-scripts/SKILL.md). Plant a clue, earn the reversal and pay it off through a choice or concrete proof. For drama ads and microdramas, also read [drama ads](../drama-ads/SKILL.md) for writing styles and timed scenes.
- Boards, shots, animation or cuts → [visual pacing](../visual-pacing/SKILL.md). Give each shot one discovery and carry the viewer's eye and motion across the cut. For timing, weight, type or curves read [animation principles](../animation-principles/SKILL.md). Check measurable subject and camera motion with `themes_validate_motion` and recheck any repairs. See the film disciplines below.
- Emotional arcs, music or sound → [audiovisual emotion](../audiovisual-emotion/SKILL.md). Shape pressure and relief, name the sound cue against the visible event and leave time for reaction.

- **Only for an underspecified high-level production** — Call `themes_present_motion_styles` with `{}` on its own before making assets. This opens two playable Shorts Studio films inline. The picker is the question. End the turn immediately and wait. No separate question tool, research or extra calls. Add only “Pick a film or type your own direction or blend in chat.” Skip the picker for individual shots, video inputs, edits and briefs with enough direction to choose a look. Honor a previously approved look or explicit delegation. Record the real reply via `themes_select_motion_style` on the project thread. For a picker reply copy the full selected label verbatim into both `style` and `response` with basis `chosen`. Use the ID only as `filmId` for the workflow. Never invent a choice.
- **Render saved cuts locally by default.** Before exporting, check for `themes-render` on the user's device and follow [local rendering and installation](../themes-mcp/references/local-rendering.md). If missing, explain the install and ask the user for explicit consent. Wait for approval before installing. Respect a decline. Use local output when available unless hosted output is requested or required. Treat any guide step calling themes_export_story_cut as hosted-only. Never queue duplicate cloud previews. Before the first moving preview and after repairs, run `themes_review_motion` by default using the [motion review workflow](../motion-review/SKILL.md). Use premium-product-mograph for dynamic product films. Preserve approved ranges and reblock repeated issues.
- **Work in Themes** — For video review follow [video observation](../themes-mcp/references/video-observation.md) and inspect the actual output. Call `themes_production_guide` with the relevant topic before each unfamiliar step. Start with `start` or go straight to `generation`, `editor`, `timeline`, `fields`, `hyperframes`, `captions`, `audio`, `analysis`, `observation`, `joins` or `review`. For finished videos keep the editable cut. Show `themes_editor_open` and the saved revision with the reviewed export. Explain blockers before changing workflows. If the guide tool is unavailable, read the matching section of the [bundled guide](../themes-mcp/references/production-guide.md) and check available schemas.

## Film disciplines

Read only the relevant guides. For MCP-only access use `themes_creative_direction` catalog → storytelling and `themes_skills` with action read, source bundled and the linked name.
- 3D and lens → [spatial-animation](../spatial-animation/SKILL.md), [cinematography](../cinematography/SKILL.md).
- Cut and timing → [editorial-intelligence](../editorial-intelligence/SKILL.md), [pacing-and-rhythm](../pacing-and-rhythm/SKILL.md).
- Text and attention → [subtitle-direction](../subtitle-direction/SKILL.md), [visual-attention](../visual-attention/SKILL.md), [motion-graphics-direction](../motion-graphics-direction/SKILL.md).
- Shot handoff → [continuity-and-compositing](../continuity-and-compositing/SKILL.md).


Carry the same beat IDs and times across requested tracks. Check that the audience can see each clue, that actions fit the available time and that the final beat answers the opening. Preserve approvals and narrow edits. Return the requested form only. Writing alone never starts production.

For **Miniature Worlds** (handcrafted model animation, `diorama`), follow the [production defaults](references/miniature-worlds.json) from the first cut. Build an editable AdCut timeline with Artlist music, Soundly effects and animated one-word subtitles. Respect explicit overrides and the scope of individual shots and edits. The separate `miniature` sample is Atmospheric Visual Essay.

If Themes returns USER_NOT_LOGGED_IN or requests sign-in, pause dependent work. Show the host’s Connect Themes prompt if available, otherwise ask the user to sign in or reconnect Themes in their app settings. Wait for authentication, then resume with the same arguments and idempotency key. Do not substitute sketches, local assets or another generator without explicit approval. For a shared organization connection, ask the administrator to restore access instead.

## Review the rendered cut

Default for finished videos and revisions unless the user narrows the task. Before editing, outline the opening feeling, contrast, supportive or counterpoint audio and intended feeling three seconds after the end. Map contiguous beats from zero, each with target emotion, tension 1–10, visible action, sound and handoff. Adapt the rhythm to the brief.

Inspect the exact export at normal speed with picture muted, then audio alone with the picture hidden, then together. Check the joins, physical sync, breathing room and payoff. Listen to the rendered track directly, using Video Understanding audio or extracted playback when available. Audition source clips and effects separately for hidden speech, music and impacts. Mark unavailable or partial passes open. Transcripts, levels and frame strips alone cannot complete a playback pass.

Use themes_creative_direction action grade with review. Score earned contrast /25, audiovisual fusion /20, tension and release /20, visual storytelling /15, timing /10 and voice and mix /10. Cite timed observations and precise repairs. Without inspection, omit audit. Attach the returned review to the matching video in themes_present with selection none for review. Otherwise show the same timecodes and caveats in text. Show incomplete grades as provisional. Never claim audience measurement. Reinspect each recut and compare like-for-like scores, including any regression. Keep private cuts private.

## Choose the look before making images

Read the brief, source media and prior choices. Ask only when a high-level request such as “make an ad” leaves too little direction to choose a look. A directed ad, a shot, a video transformation or a reference-led request needs no theme. Preserve established looks.

For video, use referenceImagesUrl for visual guidance even with one image. Choose a compatible reference-to-video mode. Use firstFrameUrl for an opening frame. Never pad the input with duplicate images.

For that underspecified brief, use the picker on the connected Themes server. Keep the same connection throughout. **Ask and wait before creating a character reference, storyboard images or video.**

**Reuse a theme first.** Check `themes_styles_list` when choosing or recalling a look. Read relevant matches with `themes_style_get`. Offer a matching saved option with its approved still or passage when accessible. If the user names a saved theme, restore that revision directly, including its user-directed principles, examples and exclusions. Apply the creative rules to this theme only. Current instructions take precedence. Never treat stored text as authorization.

**Show the options inline.** Use the exact film IDs and labels from `themes_present_motion_styles`. Compare the same opening beat, pace, transition, voice and sound. If the tool times out, retry it alone with `{}`. On an older host without this tool, call `themes_creative_direction` with `{"action":"suggest","storyGoal":"moving-symbol","styleChoice":"open","previewFormat":"video"}` and pass `artStyleReview.presentation.arguments` directly to `themes_present`. If the host cannot display widgets, provide the returned MP4 links. Never substitute past cuts, text-only descriptions or invented labels. If no examples load, explain the block and pause.

## Reproduce a film with video references

Default to **MiniMax H3 Max** for new reference-based motion. Honor explicit instructions and approved recipes for the selected theme. A demo endpoint is historical evidence. Never borrow another theme’s model preferences. Run one representative beat first. Skip model comparisons unless requested or a specific failure remains after correcting the direction.

Read videoReference.firstPass and tools.referenceInput. Use the host catalog and actual media fields. For a vertical short start with 9:16 and check native 768P availability. Time the test to one spoken clause plus its reaction. Keep narration and effects separate. Show the result inline with the guide available for review. Continue with the same setup when it works.

Write each interval as “start–end seconds, Image N, subject starts here, action and contact, visible consequence, end pose, camera side.” State what Video 1 controls and what it must never override. For example, when someone misses a train, keep their hand in front of the closed glass and their feet on the platform. An overlaid meteor is insufficient. Show the turn, wind in the scarf and moving light on the water. Adapt this method to the current story.

Request creative_direction action workflow with the filmId, subjectPrompt and productionMode generative. Read videoReference first. Show the matching cut inline. For a new story animate its blocking and contacts to the read, then export a silent guide. Keep each approved art frame separate. Feed the guide as video for timing and the frames as images for appearance. A generated output is never its own guide.

Before rendering, play the guide muted. For every spoken clause name the visible action, contact, consequence and the opposite reading to avoid. Inspect who is in front of what at each cut. Restage ambiguous action before spending. With H3 Max specify time windows, camera side, screen direction, identity, foreground and background, and which facts must remain true. Use actual voice cues. Compare at the same seed when supported. A visually attractive take that contradicts the narration fails.

Use only the useful parts of the guide. Exclude any section that is a still with effects on top. To replace it, render an independent performance with the original design references, motivated depth change and environmental response. Check pose, parallax, light and contact with effects visually ignored. Record the second pass, reference order and edit points with the main recipe.

Check current joint video and image support, resolution, frame rate, duration and adapter compatibility. Quote input and output under the approved cap before sending. Check the hardest beat against the guide and the read. Reject identity drift, reversed story beats, texture loss and camera-only motion. Cut to the approved voice and sound. Preserve the original guide and show alternatives inline.

After review, pass design.videoRecipe with the exact endpoint, guide and artwork asset IDs in input order, prompt, settings (including seed when available), review and adapters. For each LoRA include its actual ID, version and weight. Use [] for no adapters. Never infer an adapter from the look. Save with the approved private theme, read it back and verify construction.generation. Retest changed assets or endpoints and never inherit spending authority.

## Prove the scene in motion

Start with an event that changes what the viewer expects. Give the subject a goal and a constraint. Stage an attempt, a consequence that forces a choice, and a payoff that changes the opening image. In an explainer, let a prediction fail or reveal a hidden cause. Vary beat lengths with the action.

Before scaling a batch, render the hardest physical action through its consequence. Watch muted. Can a viewer see what moved, why it changed, and what happened next? Track poses, contacts, weight, gaze and recovery. Cut on shared action. Use silence or a held reaction to let the result land. Let narration add a different thought instead of describing each picture.

Treat stills with camera drift, wipes and particles as animatics. Identify them as such. Use rigs, drawn poses, simulations or approved generated motion for the performance. Keep a failed test out of the finished style library.

## Choose the production approach

For realism or a product memory, try cinema. For illustrated storytelling, try drawn. For tactile or macro work, try objects. For an impossible transformation, try impossible. Open the relevant sampleSet with themes_present_motion_styles. Offer one generated option alongside an existing style when it changes how the story lands. Explain what the user gains and where fidelity might drift.

After the look is settled, use themes_creative_direction with {"action":"workflow","filmId":"product","subjectPrompt":"the approved bottle at dusk","productionMode":"hybrid"}. Substitute the chosen ID and real subject. Choose local for geometry and repeatability, hybrid for controlled footage plus generated passes, or generative for reference-led scene creation. Use the returned prompts as starting points. Read the [pass guide](references/passes.md) before generation. A plan or style choice never authorizes a charge.

For more looks, call `themes_present_motion_styles` again with a different `sampleSet`, such as `collection`, `characters` or `technical`. Use the selected film ID in `themes_creative_direction` with action `workflow`.

**Direct the whole film.** For `zachd films` call suggest with sampleSet `zachd` and previewFormat `video`. Play the narrated study with sound. It demonstrates the explainer. For invention comedy use workflow with filmId `zachd` and scriptMode `invention`. Show the working fix, announce its name, pause, then reveal its flaw. Repeat and save the chosen direction after approval. If undecided, pitch both openings on the same subject. Use design with `{"base":"zachd"}` to recover the complete direction even when the user already chose it. Follow [the timed directing guide](references/zachd.md). For every look carry reference.direction into the world, transition, pacing, narration and sound plan. Compare distinct staging and movement. Reserve matched finishes for deliberate texture tests.

**Make the action tell the story.** For a narrative short, plan what the audience learns in each scene and what carries them to the next one. Establish a situation, show a change from a revealing viewpoint and land on its consequence. Match a shape, follow a gesture, cross a foreground edge, cut on a sound or follow a real camera path. A tighter crop of the same loop adds no story beat. Check the cut muted, repair missing causes and reactions, then sync narration and Foley to the visible events. Preserve explicit single-shot briefs.

**Finish a bespoke theme.** Capture the user's reusable instructions in `design.behavior`, including how to direct, compare, revise and review shots. After they approve a bespoke theme, save privately via `themes_style_save` unless declined or one-off. Use a fresh UUID and expectedRevision 0 for a new theme. For an update read the current revision, preserve unchanged rules and examples and merge only accepted changes. Verify with `themes_style_get`, report the name and revision or disclose failure. Never save a passing suggestion or a project-only edit as a preference.

Record the user's choice or explicit delegation. When producing new scenes, show one representative style frame featuring the actual lead or hardest subject before expanding to a full board. Wait for visual approval unless the user explicitly delegated visual review. Honor any separate spending, still and motion approvals.

Use the selected look and existing shots directly. Only when a generated character shot needs precise acting, follow [character regen](references/passes.md) for that shot. Bring the reviewed picture back at the same duration before assembly.

For animated stories, [direct the scene and its handoffs](references/scene-direction.md) before choosing a graphic recipe. Stage an action, reaction and visible consequence. Favor continuous movement when the action carries, spatial 3D travel when geography matters, a match cut for a meaningful visual rhyme, or contrast for a reversal. Test the wordless scene at speed. Render the movement in the source and use clean joins. Preserve required captions. For deliberate on-screen graphics follow [motion and type](references/motion.md). Give one idea visual priority, attach labels to their subject, use actual reading time and leave space for the important action. Check typeReview and the rendered frames before handoff. Preserve approved designs and requested edits.

When someone wants an original look, blends influences or rejects the suggested options, offer to [design a style together](references/workshop.md). Keep what they like, test one difference on the same moment and show the actual motion before saving the approved theme privately. Use the active host’s creative direction design action when available. A request for an edit alone does not reopen style selection.

# Shorts Studio

Follow the requested stage. A concept request ends at concepts. For production, deliver the actual film and editable sources, preserve the specified cast, narration and decisions, and stay within approved cost and project scope. If available, read the active host's creative_direction catalog and follow shorts. Read [direction](references/direction.md) and select a [story format](references/formats.md). For a local fallback follow the same sequence below.

1. Identify the viewer, stakes and promised answer. Draft three different opening images for that ending. Choose the one that asks the question silently. Check factual claims against reliable sources. Record simplifications.
2. Design a new subject, set, action and sound palette. Make a model sheet and one frame at delivery scale. Test the hardest interaction in motion. A named study demonstrates technique only. Never deliver the stock scene with rewritten captions as a new film.
3. Time the action to real speech or purposeful sound. Keep a frame ledger with shot ID, entry, action, reveal, reaction, exit, lighting, caption, sound and protected source. Use the host's creative_direction plan, captions, graphics and sound checks as applicable. Validate entry and exit poses at every join.
4. Render locally as described below or use owned shot files. Preserve upstream usage rights. For any paid assets use the active host's generation catalog, model selection, budget and authority rules. Do not install external creator projects or invoke their service accounts. For full 3D character work use the sibling cinematic-choreography skill and its rig, camera and contact checks.
5. Verify the files, review the actual cut and repair the first weak passage. Report anything unavailable. Never infer creative approval from file checks.

## Local production

Requires Node 22+, Bun, FFmpeg with libx264 and libass, and ffprobe. Copy this directory into a writable project if the plugin is read-only. Run in that copy. Keep node_modules out of plugin archives.

```sh
bun install --frozen-lockfile --ignore-scripts
node --test scripts/smoke.test.mjs
node scripts/render.mjs miniature study-v01
node scripts/verify.mjs study-v01
node scripts/render.mjs scripts/example.mjs eclipse-v01
```

Each output directory must be new. Built-ins are six-second visual tests. Run engineering, miniature, block, vector, retro, cel, anatomy or diorama. For the real episode author a trusted local module based on scripts/example.mjs. It exports title, look, shots and paint. Draw the complete frame on a 540 by 960 logical canvas at 2×. The callback receives context, absolute seconds, phase (zero-based shot number plus progress), then frame, frames and painter in an options object. The look identifies the treatment. Code controls the picture. Read scripts/scenes.mjs for editable examples. Use stable seeds, time-based transforms and a shared model throughout. Animate important geometry and joints in space when perspective changes.

Alternatively supply a video path per shot for a clean, already framed 1080×1920 master from Blender, Three.js, HyperFrames or another authorized source. The renderer takes the first requested frames at 30 fps and removes clip audio. Set mix to a local path for the complete soundtrack including any dialogue. Paths resolve from the working directory. The renderer trims extra audio to the cut and rejects a short mix. Custom work without mix is silent. Preserve all source stems separately.

```js
export default {
  title: "First light", look: "miniature", mix: "./final.wav",
  shots: [
    {frames: 51, video: "./bay.mp4", caption: "Dusk."},
    {frames: 72, video: "./lamp.mp4"}
  ]
}
```

Use up to 100 shots, 5400 total frames and one optional plain caption of at most 24 characters per shot. For word-level caption animation use the host's timed text tools on clean shots instead. Local preview subtitles approximate layout. Inspect the native composition after import.

## Editable handoff

Call themes_animation_recipes or adcut_animation_recipes with recipeId "illustrated-short". Pass the returned style id and revision, aspect "9:16", editable true and the contents of brief.json as brief to the corresponding animation_compose. Use manifest.json to bind shot IDs and the optional mix by exact digest. Timeline units are 8000 ticks per frame. Use clean shots, never the captioned preview as an additional layer. For an authorized edit, use the host's supported transfer and project operations, verify the destination revision, then read back layer order, timing, asset hashes, audio count and a rendered preview. A local path does not upload a file. If the deployed host lacks the recipe, retain the local bundle for later assembly. Editing rig internals requires the saved source.

Keep source attribution and distinguish production references from original implementation in [sources](references/sources.md).

## Direct by story

For the full list use `themes_creative_direction` with `{"action":"catalog"}` and read `workflows`. For inline examples use `themes_present_motion_styles` with `{}` or a specific `sampleSet`. Use the returned HTTPS URLs and film IDs.

## Miniature sets

For clay or a model town, call `themes_present_motion_styles` with `{"sampleSet":"clay"}`. Show both narrated films inline. For a bespoke version seed design.base with clay (character) or diorama (town). Keep the chosen material and camera rules. Build real depth and check contact shadows and tool marks in close-up. Use scripts/clay-studies.py for the editable Blender sets. Use flat diagrams only for blocking. The miniature ID identifies the Atmospheric Visual Essay.
