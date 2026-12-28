---
name: ai-image-production
description: Create and edit still images in Themes. Start here for photos, illustrations, product shots, posters, covers, storyboards, keyframes and follow-up changes to an image. Restore the actual source before editing.
---

# Make or revise a still

Use the connected Themes image workflow for new art and subsequent changes unless the user chooses another workflow. For local-only work, a named tool, a review, code, or writing, respect that scope. A request for an image is not permission to share private files, incur unapproved costs or override the host's requirements. Never switch generators silently.

1. Look up the **exact** tool `themes_list_models`. Its name does not contain “image”. On a short catalog use `themes_discover` with `tool`, then `themes_execute` with the returned version, tool and arguments. If the namespace has just loaded, retry exact discovery. Report a block before switching.
2. For a new still use `{"kind":"image","inputMode":"text-to-image"}`. For a change to existing artwork restore the selected source below and use `{"kind":"image","inputMode":"image-edit"}` with the matching editIntent if applicable. No query or favorites filter. Directed stills skip the motion picker.
3. Choose the matching task and preferred model, inspect it with `themes_inspect_model`, read `themes_get_prompt_guidance` for the actual route and quote with `themes_quote_generations`. Respect the approved total including retries. Use `themes_generate` for one still, with `modelSelection` containing task and policyId from discovery. Keep the same idempotency key on a transport retry. Resolve pending work before spending again.
4. Wait for the actual image. Save the full-resolution result using its returned media link where local delivery was requested. Check pixels at delivery size for framing, requested changes and exact lettering. When a change must preserve specific pixels, compare those regions to the original and report differences. Keep the original. Record the delivered file below. Do not publish it.

## Restore and record the source

On an edit read the prior generation result or run `python3 scripts/receipt.py read FILE` from this skill with the full file path. Verify the handle with `themes_get_generation_details` using generationRefs and threadId. Match the selected source to the actual image. For an owned direct source pass its generationRef object in `referenceGenerationRefs` on the same thread. Keep the requested changes separate from protected details. A local composite can differ from its parent. Reuse its precise file through an authorized route or explain the limitation. Do not pass the parent as the exact composite.

For each delivered local image run `python3 scripts/receipt.py record FILE --thread THREAD_ID --generation GREF --model MODEL_ID` using values returned by Themes. On an edit add `--parent SOURCE_GREF`. Add `--composite` if the delivered pixels also include local work. The private receipt lives beside the file in .themes/images and follows identical bytes on rename in the same folder. With no filesystem, keep the verified generationRef, threadId, modelId and parent in the project checkpoint. Never invent a receipt, copy signed URLs or infer approval from it. If an existing image has no verified origin, resolve the actual file and any needed transfer approval first.

For acting, motion or layered production use [image-video-production](../image-video-production/SKILL.md). For static ad layers use `themes_production_guide` topic `static_ads`.
