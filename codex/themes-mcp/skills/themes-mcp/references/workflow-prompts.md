# Prompting and generation

## 3. Compose the prompt and references

- Describe concrete subject, action, setting, composition, lighting, and style
  where relevant. For video, describe how action and camera movement unfold.
  Include sound only when requested and supported by the inspected route.
- Preserve exact requested text and explicit exclusions. Guidance helps express
  the request; it does not override the user's creative choices.
- Explain what each reference controls: identity, layout, appearance, or a
  starting/ending frame. Use supported reference fields rather than inventing
  image-index tokens or unsupported syntax.
- Keep settings in the inspected settings bucket. Put visual content in the
  prompt, ordering in `items[]`, and human labels in supported metadata fields.
- Keep shot/frame numbering and overall-count labels out of ordinary prompts.
  Contact-sheet generation, multi-cam mode, and automatic tile splitting are
  disabled for MCP. Use ordinary single-image generation or separate batch items.

Upload or ingest a reference once and reuse its owned `referenceId`.
Use `items[].referenceId` for per-slot inputs. Never send image bytes, base64,
data URLs, or large serialized responses as MCP arguments.

For a requested effect such as POV, stabilization, secondary motion or texture,
check saved LoRAs before spending on variants or repeating a creative miss.
Use the model’s savedThemeSearch arguments when provided, adding the actual
reference context. Search individual effect terms and browse the family without
keywords. Follow nextCursor as cursor with unchanged filters; deduplicate UUIDs.
Let the server apply catalog visibility for the verified member. Use includeNsfw=false to exclude mature results. Report partial
coverage when stopping early. Catalog descriptions are claims to verify on output.

For interactive selection open `themes_browse_themes` once and wait. Use
`tab: "loras"` for adapters or `tab: "styles"` for private video styles.
Inspect the selected ID and confirm its revision or snapshot before use.
For an explicitly requested LoRA, keep the creative task and attach the
inspected Theme. The verified adapter chooses its route. Omit modelId unless
named, quote just the family words when supplied and check preview.selection.
A pin needs no written constraint or repeated model confirmation. For recipe
reuse pass the owned generation handle as `modelSelection.recipeRef` (a
generation reference object) and include its matching inspected Theme.
Ask only if the named model or variant conflicts with the adapter.

For saved Themes or LoRAs, search with `themes_search_themes`, then inspect the
selected UUID with `themes_inspect_theme` for the actual model and inputs.
Attach only when requested, using `themeSelection` with `themeId` and the
inspected `snapshot.hash`. Apply relevant trigger words and inspected scale
notes; never construct provider LoRA URLs. “Use Themes” names the product and
does not itself request a saved Theme attachment.

For H3 LoRAs, search with `loraOnly: true`, `loraFamily: minimax-h3`,
`output: video`, `loraModality: video`, and the intended `videoInputMode`.
Inspect video/audio reference compatibility. Reinspect if the snapshot drifts.

## 4. Generate and wait

Use one `themes_generate_batch` plan for 2–32 distinct prompts. Keep the actual reference order and roles. Check each prompt against the brief. For editorial plans use the compiled prompts from `themes_prepare_generation_batch`. Never split a bulk request into single calls. `numImages` repeats a single prompt.

For direct or prepared plans and multi-item revisions, `batch_review_required` means zero jobs have started. Call `themes_present_batch_review` with the returned reviewId by itself, then end the turn. The card shows one example prompt, the selected shots’ shared reference gallery and an estimate. Users can switch examples or expand shot details. Never ask them to review every prompt. Never recreate or answer the card. If the host cannot display it, leave generation paused.

After a saved decision resume `themes_generate_batch` with only reviewId and revision. Wait for saved media from a sample, then reopen that review to show the sample alongside the remaining shots. Stop again. Never buy the sample twice. A request for changes means revise the inputs and prepare a new review with a fresh key and `previousReviewId` for change labels. Prompt edits and preferences alone grant no spend.

Give each independent request a distinct idempotency key. Preserve the key and
unchanged payload for exact retries. Poll `themes_get_generation` using the
returned request ID; never submit another generation merely to poll. A queued
receipt is not ready media. Reconcile uncertain outcomes before another spend.
For stalled or long-pending work, read [Stalled generation and recovery](recovery.md).
