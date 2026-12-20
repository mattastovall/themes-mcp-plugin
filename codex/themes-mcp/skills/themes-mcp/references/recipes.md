# Creative recipes and reusable libraries

Themes recipes are stable, executable workflows exposed by the recipe MCP tools.
Start with `themes_recipes_discover`, then inspect the selected stable recipe ID
with `themes_recipes_inspect`. The supported IDs are `ugc-creator-ad.v1`,
`faceless-explainer.v1`, `short-form-story.v1`, `ad-multiplier.v1`, and
`video-restyle.v1`.

## Ground inputs

Search reusable owner-scoped brand, product, and creator records with
`themes_recipe_library_search`. Records carry supplied facts and owned
reference IDs; read the chosen entry before using it. Create and update records
with `themes_recipe_library_create` / `themes_recipe_library_update`; updates
must pass the current revision. These libraries are reusable across threads.

Bind owned reference IDs to explicit typed roles with `themes_recipes_bind`.
Use the product role for product references and creator role for a supplied
creator. UGC and stock footage are separate concepts: only describe a creator
as user-generated content when the source/reference actually establishes that;
do not label generic stock footage as UGC. A recipe's kind describes the
requested generation modality. It does not mean the result is already a
finished edit or assembled ad.

## Preview and execute

For a new campaign, the agent can pass only the brief, a saved `libraryIds`
selection, and `conceptCount` (defaults to six). The recipe expands those into
grounded concept frames with stable IDs, hooks, formats, and creator lineage.
The agent may instead supply authored `concepts` with explicit allocations.
Keep total outputs within the selected recipe's limit. If information is
missing, ask only for the reference or fact that changes the result; do not
invent product claims, testimonials, creator identity, or evidence.

Call `themes_recipes_run` with `action: "preview"`. This creates an immutable,
traceable prepared batch through `themes_prepare_generation_batch`; it does not
spend generation balance. Show the concept allocation, prepared prompt preview,
model and non-binding `estimatedCost` when available. Approval must refer to
the exact `previewDigest`. Then call `themes_recipes_run` with `action:
"execute"`, the saved `runId`, `previewDigest`, exact `preparedBatchId`, and
`approvedForGeneration: true`. If prepared dispatch is disabled, the runner
uses the equivalent direct `themes_generate_batch` contract with the same
approved preview. It saves the receipt and generation handles. Repeating
execution for the same dispatched run returns the saved receipt; it does not
dispatch again. `read` and `cancel` actions do not dispatch. A dispatch already
claimed cannot be cancelled; a dispatched provider job cannot be undone.

Video restyle previews exactly one output and requires an owned `source_video`
role. Its execute action uses `themes_transform_shot` after the same digest
approval.

Use `themes_get_thread` or `themes_get_generation_details` for actual saved
outputs and previews. Do not describe a prompt, prepared batch, or generated
clip as a finished edited advertisement. For video restyling, the existing
`themes_transform_shot` operation is the actual generation pathway; review the
candidate with `themes_compare_shot` before claiming the source details were
preserved.
