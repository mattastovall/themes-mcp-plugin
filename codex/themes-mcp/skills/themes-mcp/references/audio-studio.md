# Audio studio

Themes audio studio can generate music, search the user's owned audio references, audition or download an owned recording, and extract stems from owned audio.

## Music generation

Use `themes_generate_music` for one track. The current integration uses Fal `sonilo/v1.1/text-to-music`, which accepts a prompt and duration and returns a queued job. Generation cost is estimated from Fal before submission, reserved from the user's wallet, and reconciled from Fal billing events after completion. Poll with `themes_get_audio_studio_job`; successful files are copied to the user's owned reference library.

Use `themes_generate_music_batch` for a small set of indexed variations. Each item is a separate billable request and returns a job ID while preserving the original index. Supply one `maxChargeUsd` cap for the total sequential batch. If an item fails, earlier submitted items remain available and later indexes are marked not started.

Prompts work best when they name genre, mood, instrumentation, tempo and intended use. The provider bills by duration with a 10-second minimum; supported duration input is 1–600 seconds. Paid tools require `maxChargeUsd`; the provider quote plus Themes markup must fit the cap before submission.

## Find and use existing audio

`themes_search_sfx` searches titles in the caller's ready audio references. It does not search an external catalog, transcribe files or infer content from audio. Search results include a playback URL and an explicit note that license metadata is unavailable. Do not describe uploaded assets as cleared for commercial use unless the user has supplied that evidence.

`themes_audition_sfx` and `themes_download_sfx` accept the owned reference ID, never an arbitrary URL. They return the audio URL from the caller's owned reference record. An ID belonging to another user is treated as unavailable.

## Stem extraction

`themes_extract_audio_stems` accepts an owned audio reference ID and optionally requests vocals, drums, bass, other, guitar or piano. It uses Fal `fal-ai/demucs` with `htdemucs_6s`. Provider pricing must be available before submission. The returned job ID is polled with `themes_get_audio_studio_job`; each returned file is copied into the owned reference library as an audio reference. Older references without duration metadata are fetched with a 40 MiB cap and measured with ffprobe before pricing. Report only the stems returned and saved; the provider call and storage copy are separate failure points.

## Boundaries

The audio reference library stores user media metadata and does not carry license evidence. Search also includes a small Themes-authored catalog of deterministic procedural samples: transition whoosh, soft impact, UI confirmation/error tones, and quiet room tone. These samples are synthesized locally on first audition/download and saved to the user's owned reference library; no third-party sample catalog is used. The provider describes the music output as commercially usable; that provider statement does not establish clearance for other audio inputs. The existing `/api/sfx` endpoint is video-to-SFX generation and is separate from this library search tool.

Batch generation runs sequentially and reports each original index with its own submitted, failed or not-started status. Poll submitted IDs with `themes_get_audio_studio_job`; a later item failure does not hide earlier receipts.

To hear the cue in context, call `themes_audition_audio_on_shot` with the saved shot's threadId and generationRef, the cue's audioReferenceId, and an optional offsetSeconds and gain. The review MP4 keeps the source video and mixes the cue with its existing sound.
