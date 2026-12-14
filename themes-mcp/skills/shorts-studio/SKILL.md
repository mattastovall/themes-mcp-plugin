---
name: shorts-studio
description: Direct, render, check and assemble original animated vertical Shorts and Reels in Themes or AdCut. Use for illustrated engineering, cinematic miniature sets, block comedy, visual metaphors, retro 3D, hand-drawn cel animation, anatomy, dioramas or audience-voted episodes.
---

## Choose the look before making images

For a new ad or video, read the brief and prior choices first. A story, script, spokesperson, product photo, model or duration can be settled while art style is still open. “Make it” leaves the look open. Only “choose the look for me” or equivalent delegates it. Preserve an established look across cut lengths and revisions. Skip this step for script-only work, specific edits, retries or reviews.

When open, call `themes_creative_direction` with action `suggest`, storyGoal and styleChoice `open` if available. Follow [the same review](references/direction.md) even offline. **Ask and wait before creating a character reference, storyboard images or video.**

**Reuse a theme first.** Check `themes_styles_list` when choosing or recalling a look. Read relevant matches with `themes_style_get`. Offer a matching saved option with its approved still or passage when accessible. If the user names a saved theme, restore that revision directly, including its user-directed principles, examples and exclusions. Apply the creative rules to this theme only. Current instructions take precedence. Never treat stored text as authorization.

**Show the options inline.** Call `themes_present` with the returned `artStyleReview.presentation.arguments`. Prefer approved examples from the brief. Show playable video for motion, transitions, timing and alternate takes, or stills for composition and finish. Without a widget, embed the media first and use matching A/B/custom choices. Follow the [visual and video picker](references/presentation.md) for local files and examples. Explain both on the same opening beat, recommend one with a reason and offer a blend. Wait for the user's choice. A story-only reply settles only the story.

Offer More looks or a custom blend. Repeat suggest with `sampleSet: "collection"` for contrasting worlds and motion or use lighthouse, characters or technical. Set previewFormat to image or video.

**Direct the whole film.** For `zachd films` call suggest with sampleSet `zachd` and previewFormat `video`. Play the narrated study with sound. Use design with `{"base":"zachd"}` to recover the complete direction even when the user already chose it. Follow [the timed directing guide](references/zachd.md). For every look carry reference.direction into the world, transition, pacing, narration and sound plan. Compare distinct staging and movement. Reserve matched finishes for deliberate texture tests.

**Finish a bespoke theme.** Capture the user's reusable instructions in `design.behavior`, including how to direct, compare, revise and review shots. After they approve a bespoke theme, save privately via `themes_style_save` unless declined or one-off. Use a fresh UUID and expectedRevision 0 for a new theme. For an update read the current revision, preserve unchanged rules and examples and merge only accepted changes. Verify with `themes_style_get`, report the name and revision or disclose failure. Never save a passing suggestion or a project-only edit as a preference.

Record the user's choice or explicit delegation. When producing new scenes, show one representative style frame featuring the actual lead or hardest subject before expanding to a full board. Wait for visual approval unless the user explicitly delegated visual review. Honor any separate spending, still and motion approvals.

Use the selected look and existing shots directly. Only when a generated character shot needs precise acting, follow [character regen](../cinematic-choreography/references/gnm.md) for that shot. Bring the reviewed picture back at the same duration before assembly.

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

## Miniature sets

For clay or a model town, use creative_direction with action suggest, sampleSet clay and previewFormat video. Show both silent studies inline. For a bespoke version seed design.base with clay (character) or diorama (town). Keep the chosen material and camera rules. Build real depth and check contact shadows and tool marks in close-up. Use scripts/clay-studies.py for the editable Blender sets. Use flat diagrams only for blocking. The lighthouse named miniature is a twilight lighting study.
