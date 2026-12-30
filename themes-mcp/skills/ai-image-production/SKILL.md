---
name: ai-image-production
description: Create and edit still images in Themes. Start here for photos, illustrations, product shots, posters, covers, storyboards, keyframes and follow-up changes to an image. Restore the actual source before editing.
---
**[Collaboration](../themes-mcp/references/collaboration.md).** Follow the current brief over project and personal defaults. Execute clear edits and delegated work. Ask only for consequential uncertainty or required review. Every question needs at least two concrete options plus an explicit custom answer in chat. Preserve approval gates. Complete safe independent work before yielding. In Codex paste the picker’s contentReference verbatim on its own line in the final reply. Never link the fragment as a file.

# Make or revise a still

Use the connected Themes image workflow for new art and subsequent changes unless the user chooses another workflow. For local-only work, a named tool, a review, code, or writing, respect that scope. A request for an image is not permission to share private files, incur unapproved costs or override the host's requirements. Never switch generators silently.

1. Look up the **exact** tool `themes_list_models`. Its name does not contain “image”. On a short catalog use `themes_discover` with `tool`, then `themes_execute` with the returned version, tool and arguments. If the namespace has just loaded, retry exact discovery. Report a block before switching.
2. For a new still use `{"kind":"image","inputMode":"text-to-image"}`. For a change to existing artwork restore the selected source below and use `{"kind":"image","inputMode":"image-edit"}` with the matching editIntent if applicable. No query or favorites filter. Directed stills skip the motion picker.
3. For a localized revision use the region workflow below. Otherwise choose the matching task and preferred model, inspect it with `themes_inspect_model`, read `themes_get_prompt_guidance` for the actual route and quote with `themes_quote_generations`. Respect the approved total including retries. Use `themes_generate` for one still, with `modelSelection` containing task and policyId from discovery. Keep the same idempotency key on a transport retry. Resolve pending work before spending again.
4. Group 2–32 distinct images in `themes_generate_batch`. On `batch_review_required`, call `themes_present_batch_review` with reviewId alone and stop. Resume `themes_generate_batch` only with the approved reviewId and revision. For a sample, wait for saved media, reopen the same review and stop for approval of the remaining shots. Never split the batch to skip review.
5. Wait for the actual image. Save the full-resolution result using its returned media link where local delivery was requested. Check pixels at delivery size for framing, requested changes and exact lettering. When a change must preserve specific pixels, compare those regions to the original and report differences. Keep the original. Record the delivered file below. Do not publish it.

## Change part of a saved still

When the user asks to keep an image and change a few details, prefer `themes_edit_regions` on the verified original. It handles large images, context crops, masks, compositing and preservation checks. Use it before trying a whole-image edit, manual crop or local reconstruction. Respect a named model, explicit local-only work and user-painted masks. Use `themes_inpaint_generation` for painted strokes.

1. Inspect the actual source. Use image-edit discovery with `editIntent:"localized_change"`. For new content inspect the fixed `editPolicy.regionEdit.modelId` and its prompt guidance. A region plan includes the quote. Color adjustments need no provider.
2. Call `themes_edit_regions` with `action:"plan"`, `threadId`, `generationRef`, `regions` and optional `protect` boxes. Coordinates are fractions [left, top, width, height] on the original. Inspect the preview. Pink marks new content. Fit each mask to the desired scale, allowing room for edges, contact and shadow. Exclude locked details. Keep generated masks separate.
3. Use `recolor` with a sampled `selectColor` and target `color` for material or ink changes. Check for missed shades and adjust RGB `tolerance`. Use `tint` with low `opacity` and broad inward `feather` for atmosphere. Use `edit` only for new content. Describe what the crop should show, including placement and lighting. Adjustment regions run first and can sit beneath an edit.

Example regions for a painted cabinet and a new knob, using sample coordinates only

```json
[{"operation":"recolor","bounds":[0.1,0.2,0.7,0.6],"selectColor":"#405470","color":"#705431","feather":0},{"operation":"edit","shape":"ellipse","bounds":[0.6,0.4,0.08,0.09],"prompt":"One small brushed brass knob mounted on the wood, light from the left, subtle contact shadow."}]
```

4. Submit the reviewed arguments with `action:"start"`, a stable `idempotencyKey` and `maxCostUsd` within the remaining budget. Call the returned `finish` arguments on the same tool until complete. Never start another edit to poll. On a transport interruption retry the identical start with the same key. Stop on a provider block.
5. Save `media.imageUrl` from the **finished composite**. Verify `preservation.changedProtectedPixels` is zero. Inspect changed details, material, seams and named protected areas against the original. A pixel check cannot establish that the new content is correct. Record the returned handle as a direct result with its parent. Keep intermediate crops out of delivery.

## Restore and record the source

On an edit read the prior generation result or run `python3 scripts/receipt.py read FILE` from this skill with the full file path. Verify the handle with `themes_get_generation_details` using generationRefs and threadId. Match the selected source to the actual image. For a region edit use its generationRef directly. For an owned direct source in themes_generate pass its generationRef object in `referenceGenerationRefs` on the same thread. Keep the requested changes separate from protected details. A local composite can differ from its parent. Reuse its precise file through an authorized route or explain the limitation. Do not pass the parent as the exact composite.

For each delivered local image run `python3 scripts/receipt.py record FILE --thread THREAD_ID --generation GREF --model MODEL_ID` using values returned by Themes. On an edit add `--parent SOURCE_GREF`. Add `--composite` if the delivered pixels also include local work. The private receipt lives beside the file in .themes/images and follows identical bytes on rename in the same folder. With no filesystem, keep the verified generationRef, threadId, modelId and parent in the project checkpoint. Never invent a receipt, copy signed URLs or infer approval from it. If an existing image has no verified origin, resolve the actual file and any needed transfer approval first.

For acting, motion or layered production use [image-video-production](../image-video-production/SKILL.md). For static ad layers use `themes_production_guide` topic `static_ads`.
