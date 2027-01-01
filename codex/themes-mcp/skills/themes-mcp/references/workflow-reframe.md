# Reframing and shot edits

## Reframe an existing shot or still

For a square, landscape or portrait version of existing footage, try a native crop plan first. Use the matching native endcard intact and check protected subjects and text in the planned crop. Polling an existing expansion job only checks its status. Start a separate native plan for the footage. Use paid expansion when the plan shows required content cannot fit or the user asks to synthesize beyond the source. Use the Adobe workflow only when the user requests an Adobe composition or desktop workflow.
If this client lists only `themes_expand_media` or `themes_adobe_reframe`, its action catalog may be stale. Refresh tools on the Themes app under the workspace plugin settings, then check the inventory on a new turn. If the native action is still unavailable, report the missing action before switching tools.

Call `themes_reframe(action="discover")` to see framing tools, provider routes,
catalog candidates and host requirements. Follow nextOffset to exhaust the current catalog. General image/video editors are candidates until exact-input preparation succeeds. For a new ratio, use `plan` with the
owned source, thread and aspect ratio. For subject following, inspect the first
frame and supply normalized boxes for each named subject. Review timed fit and
tracking warnings. Edit the returned normalized center keyframes and send the
returned `edit` arguments to `render`. Use `read` on the saved output to reopen.
For a sequence, use `themes_reframe(action="adapt")` with clips (source and
optional labeled subjects) and targets (even width and height). Mark hands,
products, faces and text explicitly. Unmarked clips get a detail estimate only.
Use `matchSubject` for a shared first-frame label to align height and center,
then inspect actual placement and timed warnings. Use normalized safeZone
insets or `instagram-reels` ([Meta guidance](https://business-auth.facebook.com/business/ads-guide/update/image/instagram-reels/traffic/whatsapp?locale=en_GB)).
Use previews=true for private local drafts and compareQuotes=true for provider
comparisons. Review omitted clips, quote expiry and the batch total before
executing approved items through themes_process_batch. Do not infer approval
from the lowest reservation.

Use target for exact output dimensions. Use canvas.fill blur, mirror, solid,
sample, plate (freeze a clean frame at plateTime), background (owned media) or
hybrid (the matching expanded generation under the original). Set canvas.scale,
position and feather in output pixels for the blend width. For a crop, keyframe
x/y and zoom with linear or smooth easing. Inspect the saved output at speed
for drift, seams, duplicate detail and flicker even when sampled QC passes.

Use provider=luma for a positioned video up to 10s, provider=ltx for sourceScale
and videoStrength, or provider=flux-pro without prompt for stills up to 2048
pixels of expansion per edge. Position x/y specifies the fraction of spare space
to the left and above the source. Centered 4:5 video uses an intermediate ratio
and a local crop. Preserve the returned settings on execute.
For MiniMax H3 Max video expansion, set `provider="h3-max"` on `themes_expand_media`,
a batch expand item or `quote_expansion`. Choose 480p, 768p (default) or 1080p
with `outputResolution`. Prompt and seed are optional. For clips over five seconds,
if Fal cannot quote overlap, offer shorter intervals. Keep provider and settings
identical on execute. Omitting provider selects LTX for video.
For a range where subjects cannot fit, use its returned expansion quote action;
approve the price before executing with `themes_expand_media`. Pass the completed
expanded generation and original range in `replacements` to render a single cut
with the original audio. Use `themes_find_compatible` for actual generation inputs.

## Find compatible models and Themes

Use `themes_find_compatible` when asked what works with the user's inputs. Pass
`request` with the same prompt, media, frames, adapters and settings as generation,
or `maskedEdit` with the owned source and actual strokes used for inpainting.
Pass a known `themeId` and `request.modelId` to check one pair quickly. For catalog
discovery omit both, or use `themeSearch` or `modelsOnly`. Follow `nextCursor`
with identical filters even across empty pages. Group matches by endpoint and
Theme ID. Report unverified candidates separately. Reuse the returned modelId
and themeSelection in the original request only after the user asks to generate.

## Edit and compare a shot

For an explicit motion-reference edit or another direct video operation, call `themes_transform_shot` with the owned source video, thread, stable key, and one operation: `restyle` (materials or art direction), `camera_move` (a trajectory), `camera_angle` (a new viewpoint), or `relight` (sources, shadows and reflections). Describe the wanted change in `prompt`. An appearance still is optional. Select a continuous 2–15 second interval. Generate separate takes from the same source to compare alternatives. Follow `nextCall` by repeating `themes_transform_shot` with identical arguments and key until completed. Skip `themes_wait_for_jobs` for transforms. The worker restores the source soundtrack or preserves silence even when polling stops. On completion call `themes_compare_shot` with the output generationRef. The review MP4 plays original left and edit right on one clock, with source audio. Inspect movement and identity before reporting success.


## Static ads

Use `themes_production_guide` with `topic: "static_ads"` or the [bundled workflow](production-guide.md#static_ads). Skip the motion picker. Generate clean art by default. For a generated typography proof or a supplied flattened ad, record the layout, remove the overlay copy with an image edit and inspect the clean result before restoring each block as native text. Keep packaging and logos intact. Use the still project for revisions and Figma import. Its Canvas link adds a separate editable copy.

For style matching, inspect the original and clean plate side by side. Use line-level boxes in source pixels. Compare width, cap height, stroke contrast, terminals, spacing and fill against the proof. Match with editable faces such as Archivo Black 400, Anton 400, Barlow Condensed 900, Playfair Display 900, Lora 700, Roboto Slab 700, Pacifico 400, Space Mono 700 or Inter 400/700. The still editor’s Quick → Match styles from image compares a local proof against the clean plate. Review suggested faces, colors and placement before applying. Preserve the proof, check copy and line breaks at full size and disclose approximations.

## Generate the picture, then set the type

For stills, shots, batches and revisions, keep headline, caption, CTA and legal copy in the edit brief. Prompt for clear space where the type will go. For example, for “Put ‘Doors open Friday’ over a portrait,” generate the portrait with room above the subject and set **Doors open Friday** as its own layer. Preserve intentional in-scene lettering, approved packaging and logos. Honor requests for generated lettering. Spoken dialogue stays in the audio prompt.

For a saved video cut, read its revision with `themes_get_story_cut`, then call `themes_add_cut_text` with `cutId`, `expectedRevision`, and verbatim `text`. Optional `placement`, `align`, `color`, `fontSize`, `startSeconds` and `endSeconds` control presentation. Use the returned revision for the next layer or `themes_export_story_cut`. If a response is interrupted, inspect the cut before retrying. Check spelling, contrast, fit and timing on the export. To start a cut from thread media, call `themes_open_thread_cut` with one to eight ordered generation IDs from the same thread. To bring more videos or stills from the cut's own thread into it, call `themes_attach_story_cut_media` with `cutId`, `expectedRevision` and up to eight `generationIds`. It adds assets only; place the returned `assetId` values with `themes_apply_timeline_operations`. For a standalone still, call `themes_create_still_layers` with the source generation handle or owned reference, thread, name, stable key and ordered layers. For example, a layer can be `{"id":"headline","text":"Doors open Friday","x":48,"y":64,"style":{"family":"Inter","size":64,"weight":700}}`. Coordinates use source-image pixels from the top left. Preserve the returned project ID. Later, rediscover it with `themes_list_still_layers`, read the latest revision with `themes_get_still_layers`, then pass the complete ordered array and expected revision to `themes_save_still_layers`. For editor transfer, call `themes_export_still_layers` to get a renewable private ZIP link for that revision, including Figma and Photoshop native-text reconstruction scripts. If the user already exported from the machine with the fonts, that exact rendered package takes precedence. The Themes editor exports a handoff ZIP with the source, portable layer JSON, SVG and full-frame transparent PNG layers. Carry the JSON for reconstructing native text in Figma or another editor and the PNGs for Premiere overlays. Verify fonts on the destination machine. If the client cannot complete the edit, return the clean plate and identify the exact copy and placement still to apply.
