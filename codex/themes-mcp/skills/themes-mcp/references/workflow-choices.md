# Choices and preview boards

## Present items and choices

Use `themes_present` for a single item, a shortlist, or several groups in one review. Each group has a label and a selection mode (`none`, `one`, or `many`). Give every item a stable ID and a readable label. Include full script text, exact returned image/video URLs for generated characters, and playable audio for voice candidates. Use existing `voicePreview` arguments for private or catalog samples. Keep selected generation handles, speech runs, and script versions tied to their group. In text-only clients, show the complete texts and available media links with selection labels.

If themes_present is missing, call themes_ask in this chat with the same arguments. It opens the same Themes presentation. Keep every requested option together. Never invoke a separate session to display a picker. When native presentation is required and neither tool is available, report that the host omitted both tools. Do not substitute a different picker.

Offer pronunciation memory by default. Call themes_pronunciation_context action capture without choice for explicit readings (source user_direction) or inferred suggestions (selected_take). Before saving, show the notice with the written and spoken term, brand or project, language and future use. Offer Save for this context or Use once and wait for the choice. Send choice=save only when requested. Use once, silence or a decline means no write. Skip a repeat prompt for a previously authorized unchanged reading. Preserve display copy and reuse pronunciationContext for later reads. Include written, spoken, intent and the owned exampleRunId when available. Resolve before synthesis and verify the spoken text. Pass pronunciationContext to themes_get_thread_context, themes_voice_speak, themes_voice_use and related productions.

For “let’s choose a voice”, voiceover casting or an uncast narration request, present a playable shortlist and ask “Which voice should we use for this concept?” Use the concept name, show about three distinct named matches when available and identify each provider. Call themes_present once in the current chat with selection=one and browse=voices per concept. A tool call in another session does not show a picker here. If the picker cannot render here, list the named samples inline and use the host choice control (request_user_input_async when available) with those same names, or ask directly by name if unavailable. Wait for the user’s selection before generating narration. A recommendation or default option is not consent. Honor a voice already specified or explicitly delegated. Keep requested sample reads separate from full narration and respect spending permissions.

When the user asks to open the voice library or pick a voice themselves, show themes_voices_browse once inline with the requested source or source=library. Let them switch sources, preview and choose in chat. Keep existing mixes unchanged. If disconnected, request connection first. Only open the web library on request or when the host cannot render the picker.
For open-ended requests to find voices, search in the background with themes_search_voices twice before presenting the shortlist, source=fish_library (Fish Audio) and source=library (ElevenLabs). Respect explicit source limits. If the connector rejects fish_library as an unknown source, use source=library with query prefixed by fish: for the same Fish public catalog. Use short title keywords and language for Fish, since gender, age and accent can exclude every result. Broaden empty searches and report unavailable sources while showing other matches. In themes_present label each playable option with provider and name, use distinct IDs and set voicePreview to {catalog, voiceId} from its exact page when previewAvailable is true. Present the curated shortlist together, with one group per undecided concept. Reuse recorded candidates. A review choice identifies the item the user picked. Follow their instructions about recording, applying it, or exporting.

## Preview pasted generations and Themes

When a user pastes generation handles (gref_…) or Theme UUIDs, call themes_show_references once with ids in paste order (up to 20 per call), before other work. Include both types together. Skip unrelated UUIDs and never infer a generation handle. Previewing does not authorize applying a theme or generating media.

A pasted `gref_` is enough to open an accessible saved generation. Keep the entire handle. For settings or metadata, call `themes_get_generation_details` with `{"generationRefs":["<full pasted gref_ handle>"]}`. Omit `threadId` to discover it. Use each result’s `threadId` for subsequent thread operations. The top-level thread ID is null for mixed-thread results or a generation saved without a thread. Supply a thread ID only when deliberately restricting the lookup to that thread.

For metadata, send up to 32 distinct handles per call. For visual inspection of stills, send one call per handle with `includeImage: true`. Pass the same typed handle onward wherever an edit tool accepts a generation reference. Reserve `themes_get_generation` for polling a generation request by its request UUID. If lookup fails, check the argument shape, thread and connected account before reporting an unavailable asset.

Use the authenticated Themes MCP server for model discovery, references,
generation, per-thread Markdown files, and saved work. Start from the user's creative intent and preserve
their constraints through each generation and revision.

Present finished images and videos together inline with themes_show_result unless the completion card is already visible. Use threadId, generationRef for the lead and additionalRefs for up to 19 more finished results in display order from that thread. Call once per set. Use as reference and Download follow the active preview. Report pending work in chat unless a live grid is requested.
For reusable UGC, faceless, short-form, ad-multiplier, or restyle workflows,
read [Creative recipes and reusable libraries](recipes.md) before
planning or executing a recipe.

## Deliver a review board

Deliver storyboards and keyframe review boards as a local HTML file by default. Update the same file in the project review folder for revisions. Show the version and, for each beat in order, its timecode, year or setting and any time shift, selected visual, and exact spoken line. Embed the media or use local relative assets. Verify the file and its visuals open locally, then link the HTML file in the handoff. Use a Space page or another hosted review destination only when the user explicitly requests it. In clients without workspace access, return downloadable HTML with embedded visuals when supported.
