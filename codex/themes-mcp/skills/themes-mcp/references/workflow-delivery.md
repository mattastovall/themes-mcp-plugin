# Delivery and voice library

## 6. Return the result

Keep the response short: identify the thread/batch, say whether media is ready
or still processing, and point to the grid only if already open. Name observed issues
and useful revisions when inspection supports them. Use
`themes_get_generation_details` for saved settings or measured metadata;
requested resolution is not measured resolution.

Normal results belong in the inline result card; do not repeat them as Markdown image embeds.
When the user explicitly requests inline images, call
`themes_get_generation_details` with `includeImage: true` and exactly one
`generationRef` per call, then surface the native image attachment. For several
requested images, use one read-only call per image. If attachments cannot be
shown, use the inline result card. If neither surface is available, provide
exact `media.imageUrl` links. URL previews must use the exact original
`media.imageUrl`, never `media.thumbnailUrl`; thumbnails may not be ready.
Never reconstruct, truncate, or abbreviate media URLs. A missing attachment or
failed preview does not authorize regeneration.


## Story productions

For character-driven narrative ads, animated explainers, staged still-to-motion review or resumable production handoff, read `../story-production/SKILL.md`. Its explicit still-review checkpoint applies to that workflow; ordinary generation retains the scope and approval rules above.

## Voice library

For Fish Audio use `fish_library` or `fish_owned` in `themes_voices_browse`.
Use `studio` for personal saved voices and keep Studio UUIDs unchanged.
For `themes_voice_speak` and `themes_voice_use`, use the full fish_ voiceId for Fish speech. For an older fish: selection replace only the colon with an underscore, keep all 32 hex digits and omit modelId and settings when the connector only exposes ElevenLabs models. Never send the bare Fish ID. For new voices select
`provider=fish`, audition a design before saving, or clone an owned
`referenceAssetId` with explicit rights. Wait for training before synthesis.

Call `themes_voices_browse` to open the inline voice picker. Search owned
account voices or the public library. Selection sends a `Use this voice`
message; it does not apply a voice, create speech, add a library voice, or
approve a paid operation. `themes_voice_preview` is widget-internal and returns
existing sample bytes as private widget metadata — never synthesize a missing
sample. An ElevenLabs `voiceId` is not a Theme ID, generationRef, or
`referenceId`.
