# Model and route selection

## 2. Choose the model and read its guidance

For a new take of a saved shot, read its generation details and preserve the prompt, ordered references, and start and end frames. Use the historical model only when the user requests the original. Otherwise list current MCP-enabled models for the input mode and check candidates with themes_find_compatible using the actual prompt, frames and requested settings. Select a confirmed match and show its exact endpoint. If none match, report that before generating.

Honor a named model. Otherwise use `themes_list_models` for the intended output
and input mode without query or favoritesOnly. Match the brief to the returned task recommendations.
On `themes_preview_generation`, `themes_generate` and `themes_generate_batch` (including prepared
dispatch), send `modelSelection: {task, policyId}` from that list. If the connector omits the top-level field, send the same object as `advancedSettings.themesModelSelection` instead. If Themes is blocked, report the error and stop generation. Never switch to another generator without explicit user approval. For an explicitly
named model, include the user's exact naming words as `modelSelection.userRequest`.
For “latest” or “newest” family requests, omit modelId and preview with all
media and settings. Keep the exact family wording and selection for submission.
Inspect the resolved endpoint before spending. An exact version stays pinned.
For a listed alternative, give the actual blocking requirement in
`modelSelection.constraint`. Never invent user wording or a constraint. If
policy changes, rediscover and inspect again. Keep original keys for reconciliation. Use the
preferred model when compatible, then its alternatives. Check the requested
references and settings with `themes_find_compatible`. Respect specific workflow
requirements including masked edits. Use compatible favorites for ties or
uncovered tasks. Never infer quality from list order or silently change a named model. `kind` means image or video;
`inputMode` describes text, image, or multimodal input topology.

Call `themes_inspect_model` for the exact model and input mode. Read the route,
reference requirements, controls, and `advancedSettingsBucket`. Final endpoint
selection belongs to the server and depends on the actual inputs.

Before writing model-specific prompts, call `themes_get_prompt_guidance` with
the model ID and route mode. Apply available reviewed structure, techniques,
pitfalls, examples, and dialect metadata. If guidance is unavailable, use the
inspected contract and ordinary visual description; do not invent provider
syntax. Catalog descriptions are discovery metadata, not approved guidance.

### Edit and continuity decisions

Infer the requested change and protected details from the brief. Pass the matching
`editIntent` to `themes_list_models` and follow the returned workspace policy.
Honor a named model when it supports the required operation. Ask a question
only if the answer changes the operation or the deliverable.

- **Localized change** (`localized_change`). Prefer `themes_edit_regions` for bounded
  changes to a saved still. Follow [the region workflow](../../ai-image-production/SKILL.md#change-part-of-a-saved-still)
  to plan, edit, composite and verify protected pixels before delivery.
  For user-painted strokes use `themes_inpaint_generation`
  with the approved generation or owned image reference and a region grounded
  in the source. For a background replacement you can mark the protected pack
  with `maskRole: "protect"`. Inspect the full-size source before supplying
  normalized strokes. If the boundary is unclear, obtain the mask first.
  Pass explicit protected details in `preserve`. Themes builds the provider
  mask and selects the workspace model. Never submit an unmasked substitute.
- **New view** (`new_view`). Assign geometry, pose and lighting to their
  respective references. Inspect silhouette, label and contact points.
- **Independent variants** (`independent_variants`). Branch from the approved
  master for every variant. **Cumulative revision** (`cumulative_revision`).
  Start from the chosen result; return to the last accepted source after drift.
- **Exact text** (`exact_text`). Prefer an available editable layer or supplied
  artwork. Inspect exact lettering at delivery size. Flag unreadable text.
- **Motion or recurring cast** (`animate_frame`, `consistent_cast`). Start
  motion from the approved still; specify action, camera, timing and ending.
  Carry confirmed cast references between shots. Pilot the hardest representative
  shot before scaling an untested workflow within the approved scope.

Inspect source and output and call `themes_record_edit_review` for each reviewed
output. Score requested change and preservation separately. Record the observed
defect or evidence, using `uncertain` where the result cannot be verified.
Read your saved assessment with `themes_get_generation_details` and
`includeEditReview: true`. A failed review alone does not authorize another paid attempt.
