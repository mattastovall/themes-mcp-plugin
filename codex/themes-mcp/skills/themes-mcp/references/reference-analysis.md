# Analyze reference footage

Use `themes_analyze_reference_video` with a thread, question and stable idempotency key. Pass one `source` or up to 32 ordered `sources` for consecutive analyses with the same question. Use a saved `gref_` handle, a typed generation handle, `{"generationId":123}` for a saved video in the thread, an owned `{"referenceId":25}`, or a public `{"youtubeUrl":"…"}`. Themes resolves the media server-side.

Use `full` for motion review. For stored clips up to five seconds and 300 frames, Gemini 4 Neon receives the video plus each decoded source frame labeled with its number and presentation time. Check `sourceMedia.visualCoverage` and `suppliedFrameCount` before claiming coverage. Longer clips, higher frame counts, YouTube links and `glance` use provider video sampling. Quote scene boundaries as model estimates.

Set `maxChargeUsd` for the whole request. Each video receives an equal share. If a batch returns pending, resend the same arguments and key through completion. Report individual failures alongside successful reports. Use media inspection for deterministic frame images without a model report.
