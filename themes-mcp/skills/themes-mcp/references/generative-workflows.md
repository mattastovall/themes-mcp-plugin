# Reusable media and generation workflows

| User request | Agent workflow |
| --- | --- |
| “Make a static ad” or “Make this ad editable in Figma” | Follow [static ads](production-guide.md#static_ads) for clean art or generated copy, text removal, editable Themes layers and Figma import. |
| “Use our presenter with this product in three scenes” | Save the owned stills with `themes_save_reference_element`, using one named element per character, product or environment. Use `themes_find_reference_elements` to get versions. Pin them in `themes_use_reference_elements` and preview each scene. Reuse those exact versions when generating the scenes. |
| “Swap the actor” or “change their jacket” | Use `themes_transform_shot` with `character_swap` or `wardrobe_swap`, an owned source and an owned reference. Describe the garment for wardrobe replacement. Review the original and the rendered take together. |
| “Restore this generation” or “Fix the skin, lettering or rim” | Follow [image restoration](image-restoration.json) for written, blurred or depth-guided regeneration and optional product artwork, depth or normal references. Preserve the master and inspect native crops. |
| “Widen the frame” | Use `themes_expand_media` with a source, aspect ratio and a description of the new surroundings. For a longer shot, use the temporal extension operation in `themes_edit_shot`. |
| “Make Foley for this action” | Use `themes_generate_video_sfx` with the owned video, duration and optional sound direction. Quote first. Execute with the accepted ceiling and the same key. Poll `themes_get_audio_studio_job` and use the owned audio reference in the cut. |
| “Give me a vector and a looping preview” | Generate an original drawing with `themes_generate_svg`, or trace an owned still with `themes_trace_svg`. Quote first, then use the approved ceiling. Use `themes_export_gif` on the saved video for a silent animation. |
| “How much for these takes?” | Use `themes_quote_generations` for a list of models, counts and video durations. Unknown prices leave the total open. For a tool with its own quote action, use its operation-specific quote before executing. |
| “Check all my runs” | Use `themes_wait_for_jobs` with existing job IDs. Pass up to 25 jobs together. For generation-only waits, pass the returned `nextPollAfterMs` as `waitForChangeMs` with the pending IDs. A committed completion wakes that request. For mixed jobs, wait the interval before checking again. Surface individual failures and unavailable results. Reuse the original idempotency key after an interrupted response. |

Keep generated plates free of headlines, captions and calls to action. Add editable text after generation in the Themes editor.

For 3D review, save a scene with `themes_elements_create`, then call `themes_elements_render` for a GLB, angle previews or a turntable. For generated geometry, quote and run `themes_elements_generate` and poll its job ID. For a native Blender project on the user's machine, download the GLB and use [the Blender converter](../scripts/glb_to_blend.py) in a background Blender process or an environment with Blender's `bpy` module. Save the resulting file back to the Element with the prepare-upload and commit tools.

For background removal, spatial expansion or AI upscaling, start with the matching tool's `quote` action. Pass the same source, settings and returned quote ID with `execute`, an idempotency key and an approved maximum charge. Poll the returned job. Distinguish an alpha-bearing foreground export from a monochrome mask.

Use `themes_convert_owned_voice` to preserve a performance while changing its voice. Use `themes_dub_story_cut` for a new script with a voice per timed line. Use `themes_produce_finished_short` to assemble existing clip IDs in order, add narration or a saved music reference, and queue an export. Retain the editor and export IDs so the user can revise or download the result.
