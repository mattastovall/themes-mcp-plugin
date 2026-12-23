# Editable compositing

Open an existing cut with `themes_editor_open` using its `cutId` and `view: "canvas"`. Expand the player to edit layers. Switch to Timeline for Cuts. In the workspace, select a thread and use Saved cuts → Open Canvas. New composite creates a blank document.

Use distinct request keys for preview and apply, even when they refer to the same proposal. Retry a step with its original key and identical inputs. With a shared session, wait for review and save before reporting a durable change. Read the saved revision and affected mask properties back.

Inspect the rendered matte against a contrasting background. High segmentation scores can coexist with holes in low-contrast fabric or missing hair. Report tracking stops in seconds and review the remaining frames manually. A tracked boundary around glass does not reconstruct transparency.

Use the same cut for Canvas and Cuts. A Photoshop-style layer mask reveals white, hides black and keeps fractional coverage. Layer opacity, mask density, feather radius, brush hardness and image blur are different controls. Keep source pixels and named masks intact. Save edits through the cut operations API.

## Open or create

1. For an existing cut, call `themes_inspect_composite` with `cutId`. Include the user's `sessionId` in every inspection, preview, job request and edit envelope when working on an open editor. If the session expires, ask the user to reconnect the editor. Never fall back to writing the saved cut.
2. For a new composite, use `themes_create_composite` with an owned `threadId`, name, width, height and a stable requestKey. Optional generationIds are ordered back to front. Use transparent for a still with alpha. Use an opaque background to export video.
3. Read the returned revision and inspect the intended layer by layerId. Check the source, time, locks, mask target and existing filter settings. A saved document has no user focus. An attached document includes its local context. Confirm the target if ambiguous.
4. Call `themes_describe_timeline_operations` with operationType `editComposite` to list the available commands. Use `editComposite.mask.refineEdge` or the corresponding operation name for the field schema. Bounds are in composition pixels. Brush, gradient, path and edge coordinates use the layer's recipe dimensions. A temporal stroke uses source ticks with an exclusive end. Use actual ticksPerSecond and the clip's rate and sourceStart.

## Select and refine

For a clean alpha source, use its alpha. For a product or person, estimate and submit a `themes_mask_job` with layerId, positive and negative seed points, expectedRevision, requestKey and tick. Use method `hq-sam` for a still with points or a box. The result is pinned by SHA-256. Use `color` for color selection. The default chooses HQ-SAM on stills. Use alternates for additional color tolerances. Inspect the mask PNG and the actual composite of each candidate. Check lettering, contact shadows, edge crops, clipping at frame borders and unintended holes. Local color segmentation can miss fine detail. A model selection in the browser creates a separate selection. Use the selection as a mask after review.

For a moving insert, use a linked mask, then submit a mask job with `track: {maskId, before, after}`. The units are frames on each side of the cue. The default uses source-resolution motion samples and a local deformation mesh. Set track.quality to `proxy` for 640 px translation. Check the endpoints, reported stops and fast motion. A new interval replaces only its own samples. Use a fresh preview of corrected frames. Do not claim source-resolution rotoscoping or reliable occlusion recovery.

For local edge guidance supply `mask.refineEdge` with an area and trimap set to foreground, background or unknown. Keep RGB cleanup separate using `mask.set` with decontaminate from 0 to 1. For a stack mask, use target `filters`. For one filter only, create a `selection` and use its ID as that filter's maskId. Use a top adjustment for final grain. A layer filter affects that layer alone. Filter opacity is 0 to 100, brush flow, mask density and layer opacity are 0 to 1. Example command list for a selected insert with an existing mask follows.

```json
[
  {
    "op": "mask.refineEdge",
    "layerId": "insert",
    "maskId": "subject",
    "area": {"kind":"rectangle","x":420,"y":60,"width":55,"height":170},
    "shiftPx": -1,
    "edgeAware": 0.8,
    "featherPx": 0.75
  },
  {
    "op": "filter.add",
    "layerId": "insert",
    "filterId": "film",
    "filter": "noise",
    "settings": {"type":"film-grain","amount":9,"seed":421},
    "timeMode":"fixed"
  }
]
```

## Review, apply and recover

Send `themes_preview_composite` with cutId, expectedRevision, a fresh requestKey, commands, compositionId and tick. Optionally name a mask using `{layerId,maskId}` or specify a frame-space crop. Call `themes_mask_job` with action `status`, cutId and jobId. Check before, after, difference and grayscale images. Use full frame to check for unexpectedly changed regions. URLs are temporary. Never treat preview URLs as durable source IDs.

Pass the reviewed job to `themes_apply_timeline_operations` with the same cutId and expectedRevision and exactly one operation. Set type to `editComposite`, proposalId to the reviewed jobId, digest to its digest and requestKey to a new stable edit key. For attached work include sessionId inside the operation. Repeat a key only to retry identical input. On conflict inspect and preview again.

For attached edits a proposed receipt requests local review. Wait for acceptance and read back the new state. Local acceptance and saving the server revision are separate. For independent edits read back the committed revision, then return the Canvas link. To undo the latest independent edit use one editComposite with a fresh requestKey and undoRequestKey equal to the prior edit key. For local changes use editor Undo. Keep PNG previews separate from the final video export.

## Analyze and reuse footage

Use `themes_inspect_composite` for the revision, video asset, layer IDs, dimensions, masks and tracks. Call `themes_footage_analysis` with action submit, cutId, expectedRevision, requestKey, layerId and analysis. Keep compositionId and sessionId when applicable. The source unit is milliseconds. For example, to follow one point on a two-second shot, use

```json
{"kind":"track","assetId":"source","startMs":0,"endMs":2000,"referenceMs":500,"mode":"point","points":[{"x":210,"y":320}]}
```

Use decoded source pixels. Track modes point, transform, planar and surface take one, two, four ordered convex corners or at least three points respectively. For shots, omit mode and points. For matte, supply a first-frame box with x, y, width and height. For camera, supply focalLengthPixels and optional excludeRegions. For depth, use the saved cameraId and threshold as the near fraction. Track and matte windows allow 8 seconds, other passes 60 seconds. Split shots first. Keep raw tracks for repair.

Poll the same tool with action status, cutId and jobId. Inspect summary, lost samples, camera quality and any stopped or uncovered spans. Use detail only for full commands or native samples. Request depthFrameIndex for one base64 relative depth plane. Discard stale results. To apply an accepted analysis with commands, use a single editComposite with proposalId equal to jobId, digest, fresh requestKey and expectedRevision on the enclosing call. A cut job with no boundaries makes no split. Read back the revision and track or mask IDs after each edit.

Use themes_describe_timeline_operations with editComposite.footage.smooth, editComposite.footage.attach, editComposite.footage.stabilize, editComposite.footage.behind or editComposite.footage.camera. Preview follow-up commands before committing. For type behind a person, keep the raw foreground mask, attach the text to a separate smoothed track at a visible tick, then place the text behind the subject with footage.behind. Check near and far edges during motion. For 3D placement, use a world-space scene layer and a solved landmark. Review the actual composite at multiple frames. A camera solve alone does not establish occlusion.
