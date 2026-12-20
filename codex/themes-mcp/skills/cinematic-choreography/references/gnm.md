# Character regen

Use the rig when a generated shot needs repeatable acting. Art direction supplies the approved look, camera treatment and hero. Shorts Studio supplies a recipe, shot order and editable composition when the project uses it. Both work without a rig. Keep good source performances, finished takes and simple illustrated scenes on their existing paths. Never infer permission to refit a person, replace footage, regenerate a whole film or spend.

1. Start from the editable staged film and the exact saved character. Use the active host's character tool with `action: "regen"`, `film`, `character` and one `shot` ID. For a new performance create and cast first. For a selected take the tool reopens a staged copy and retains the prior media in `regenSource`. If all you have is flattened footage, use the original media edit workflow. Keep the approved cut and mix.
2. Revise only the affected performance, using `perform` for acting or `lipsync` for the approved voice. Keep the latest returned film. Run the argument lists from the cinematic-choreography directory, adding `--blender /path/to/blender` when needed. Use a fresh output directory for each approved version. A single-shot render writes `regen/proof/proof.json` and keeps the original shot index. Check the motion clip, expression peaks, contacts and cut timing against the original audio. The local verifier checks file integrity. It cannot approve a performance.
3. Use the **film inside the proof**. Call the character tool again with regen to read the blocking hash and prior take. Bind the exact clip and the approved appearance hero on the same host. In `cinematic_scene` use `plan_render`, route `motion-reference`, mode `restyle`, and the approved look in `binding.direction`. Name what must stay fixed in `preserve`. The hero-pair path omits the performance video. Never treat a blocking proxy, a still pair or a GLB as the regenerated result.
4. Follow the [host motion-reference and approval steps](../SKILL.md#finish-a-blocked-shot-with-a-generation-model). On AdCut include the current cinematic `modelSelection` inside `binding.adcut` for video generation from references. Preserve the shot length and original voice. Record actual job and media digests.
5. Compare the candidate to the motion and approved appearance at playback speed and at every returned preview frame. Use the prior take as the independent comparison baseline when present, otherwise the blocking clip. Supply `take.continuity` and `take.verification` from the synchronized comparison and independent reviews. Resolve every failure before `select_take`. Save the returned previous shot, editable rig, source scene and evidence. Reinsert just the reviewed picture at the existing duration and check both seams with sound. A Studio composition can consume the reviewed clip like any other owned shot.

## Cast and direct a GNM face

Use themes_character or adcut_character. These actions prepare editable data and local commands. They do not spend, upload media or commit storage. Keep approved actors and original sound. Use the lighter adult-a or adult-b alone for distant movement. Add GNM for blink, gaze, fatigue, speech and reactions. Preserve deliberately stylized silhouettes. If a face occupies little of the phone frame, move the camera closer or stage a readable body gesture.

## Identity and persistence

1. Call create with id (the exact existing performer name), rig and shirt color. The default neutral face is shared. Specify 126 GNM v3 OpenXR identity coefficients in [-3,3] for a custom identity or use fit. Keep the returned character. This uses the OpenXR model with 68 expression components, reduced to 11 animated GLB morphs.
2. For fitting, use only authorized portraits of one person. Call fit for the local command. Use neutral front views with visible eyes, nose and jaw. Run from the skill directory with uv, Python 3.12 and FFmpeg. The first invocation caches checksum-verified model assets. No input media leaves the computer.

       uv run scripts/character.py fit fit.json front.jpg second.jpg

   Read fit.json and pass its contents as fit beside the current character to action fit. The solver uses 68 landmarks, shared shape and per-view pose. It estimates 32 shape coefficients. Inspect the reported RMS (normalized to outer eye separation), profile, eyelid closure and neck. This is approximate geometry. Hair, complexion, teeth and exact likeness need separate art direction. Never infer personal attributes from a fit.
3. Keep character.face.revision and the host storage version separately. In Themes use storage.scene with themes_elements_create, kind character, name and a fresh idempotencyKey. For edits call themes_elements_save_version with the same elementId, expectedVersion, scene and changeNote. Read themes_elements_get with the returned version and reuse scene.character. The primitive scene is a layout proxy. Attach the baked GLB through the existing asset workflow for 3D playback. In AdCut use storage.definition with adcut_style_save and a stable UUID, expectedRevision zero for creation or the current revision for edits. Read adcut_style_get and use definition.character. Preserve project permissions and approved reference provenance.
4. Preview with action preview and character only. Save film, then run the returned local render command. Check gaze, blink, chin, teeth, hairline, head turns, clothing and the neck join. Use cast with character and the staged film. Omit shot to apply across all matching appearances. A changed staged render needs a new review. Preserve the prior revision.

## Direction and speech

Call perform with film, character, shot and cues. Each cue has a frame, expression and optional strength. Start at frame zero, include a recovery or hold and key the thought before the gesture. Expressions are neutral, delighted, worried, surprised, exhausted and blink. For direct controls supply performance instead, using frame and 0–1 values for smile, frown, tired, surprise, blink, jaw, press, pucker, lookLeft, lookRight or age. Omitted controls on a key return to zero. The pose track still contributes gaze, blink, smile and stylized aging. Age is a subtle deformation. Use an approved older variant and visible wardrobe or hair changes when elapsed years must read.

Call lipsync with film, shot and character for a command, using the approved isolated English take. If the take spans cuts, slice the correct interval losslessly first and retain the original digest and trim as provenance.

    uv run scripts/character.py lipsync original.wav film.json 1 speech.json 3

Here 1 is the zero-based shot index and 3 the shot-local start frame. Use the returned audioSha256, voiceStartFrame and performance with lipsync. Local PocketSphinx phone alignment and energy drive mouth opening, rounding and closures. It does not generate speech or words. Preserve the original audio in the soundtrack or cut at the same offset. Inspect plosives, vowels, silences and drift with sound on. The operation only animates the face. Edit speech keys if needed. Keep approved expression and speech tracks separate.

## Export and verification

Save the normalized film from the latest edit. Follow [body rig setup](humanoid.md) for Three.js and Blender. Use action export for animated GLB commands. Bake with scripts/bake-rig.mjs or produce.py. The raw body controller alone has no face. For Three.js load the baked GLB, play the first animation with AnimationMixer and inspect GNMFace.morphTargetInfluences. Never run end-user script from scene metadata.

    python3 scripts/produce.py film.json RENDER --look studio --width 448 --blender /path/to/blender
    uv run scripts/character.py verify RENDER

Use action verify on the entire film with the pinned character. The local verifier checks digests, identity consistency, sample counts and morph ranges. Both checks complement visual review. Review the final cut with sound, exact endpoints and close crops. Require independent verification for a generated repair. Use [engine motion](engine-motion.md) for rigid attachments. Reproject deforming facial details from the animated face mesh. A generative restyle can change the registration.

For the orchard benchmark compare three render directories in order, puppet, body, body with GNM. Use the same camera, scene, body keys, audio and cue frames. Drop unsupported expression channels only on the body control. Disclose any additional acting keys. Keep blocking and paid restyling results separate.

    python3 scripts/compare-rigs.py PUPPET BODY GNM NEW_DIR --font /path/to/font.ttf
