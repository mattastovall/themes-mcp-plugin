# Recreate a film with sound

Private reviewer only. Require an explicit user request to match timing. For all other work use original-film.md. Keep the reference, shot timings and comparisons private. Use the actual supplied film. If the source is a breakdown, identify the film rectangle separately from annotations. Use a local file or an authorized reference download. Keep media local. Do not reuse the source mix or footage as output unless requested and authorized.

## Ingest and listen

Use Node 22+, FFmpeg and FFprobe. The runner is in this skill's scripts folder. Use a new output directory for every invocation. Optional CROP is width:height:x:y in source pixels. Use the same crop on each invocation.

    node scripts/reference-film.mjs private-prepare MOVIE INPUTS [CROP]

Inspect every sheet in order, then play every listen-*.wav in order using the model's audio input. Emit one audio item per call if needed. Describe the opening, changes, individual attacks, stereo movement when available and the final decay by ear. If audio is omitted stop and obtain an audio-capable listener. Never claim listening based on waveform analysis. A still sheet alone is insufficient to establish motion. Inspect fast movement and cut boundaries at source rate.

## Plan

Call themes_sdk with referenceFilm containing intent set to explicit-match, reference and duration from input.json, listened and contiguous shots covering the full duration. For each shot supply start, end, picture, heard, requires, uses, layers and optional cue in absolute seconds. Distinguish geometry, footage, photography, graphics and type. Set requires from the visible technique. Declare uses honestly. Preserve the plan. Only ready-to-render may proceed to a normal render. For diagnostic work with missing assets set study:true and preserve the mismatch. A study-only decision permits rendering but blocks approval. Missing audio always blocks. Save the referenceReview object as decision.json.

For actual 3D use the SDK's THREE and draw geometry on each relevant frame. A still image translated or scaled cannot provide changing silhouettes and reflections. Use real authorized photographs for photographic shots. If media is unavailable, report the missing coverage and keep the output a study. Separate typography from the background, check colliding counters and remove unused decorations.

## Direct sound

Follow audiovisual-emotion. Map a bed, transition, accent, voice, tail or intentional quiet to each shot. Name the visible frame for each accent. Create original sound, including the negative space between beats. Layer pitch movement, tactile transients, filtered sweeps and stereo ambience. Carry tails through cuts. Return to an audible motif where appropriate. For synthesis inline scripts/reference-sound.js as a classic script. Use ThemesSound({duration,seed}), cue(kind,at,{length,hz,to,gain,pan,attack,noise,decay}) and finish() for a stereo AudioBuffer. Kinds are bed, tone, hit, rise, air and tick. Combine with authorized recordings through Themes.mix. Listen again after mastering.

## Render, compare and repair

Use trusted offline Themes HTML, expose window.ThemesExample={settings,setup}, return {audio,draw} from setup({g}) and set ThemesExample.audio to that same buffer. Use settings.frames and fps. Expose window.player from ThemesStage.open. Inline SDK scripts. The local renderer needs Chrome and playwright-core available from the current folder or packages/three.

    node scripts/reference-film.mjs private-render MOVIE OUT decision.json film.html [CROP]
    node scripts/reference-film.mjs private-compare MOVIE OUT decision.json exported.mp4 [CROP]

Render checks actual WebGL draw calls on geometry shots, exports the SDK movie and decodes it. Compare accepts a previously exported movie without verifying the renderer. A conservative gain correction renders a second take when useful. Apply its mix.json gain to the editable source for parity before delivery. Preserve failures, first attempts and rechecks. Fix runtime errors before reviewing. Review at normal speed with sound and inspect the paired sheets for every shot. Examine both sides of each join. Measure offset from a local attack near each accent. Motion and image differences are rough luma checks. They cannot establish identity, framing or taste.

Submit the original referenceFilm with render from the chosen take's render.json. Set render.atSpeed to true only after actually reviewing the moving picture with sound at 1×. Inspect review/pair-*.jpg in order, with reference left and output right. Fill render.playback in shot order with {picture,sound,match} based on actual observation. Fix every reported defect in the source, re-export and repeat. Keep a failed review labeled provisional. Never overwrite an old review or waive a missing technique. Delivery requires human or agent editorial judgment.
