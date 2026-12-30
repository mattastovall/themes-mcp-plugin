# Local 2D rendering

Prefer the editable Themes Canvas player for SDK work. Its browser implements Canvas, fonts, Path2D, DOM and offscreen drawing. An optional Node package called canvas can resolve successfully even when its canvas.node binding is absent. Avoid rebuilding global modules, patching Fabric or writing into the plugin cache.

## Silent SDK movie

Use Node 22+, a local Playwright or playwright-core project, Chrome or the matching installed Chromium, FFmpeg with libx264 and ffprobe. Set S to this plugin's skills/themes-mcp/scripts directory. From the project with Playwright, run:

```sh
node "$S/canvas-render.mjs" /absolute/scene.html /absolute/new.mp4
```

Use only your own trusted, self-contained 2D SDK projects. Set even pixel dimensions and the intended frame count and fps in the editable project. The exporter launches an isolated offline browser, seeks every frame on the actual player, streams PNG frames to FFmpeg and checks the decoded output before publishing the file. Keep the existing sound workflow for audio. Use the appropriate renderer for 3D, live input, .themes rigs or audio-driven export. If browser automation is unavailable, use the offline player's built-in movie export. Inspect real playback, prepare edit-update.mjs --inline for review, and preserve the editable file.

## Native Node drawing

For a Node-only 2D script when local project dependencies are allowed, run `node "$S/canvas-render.mjs" --node /absolute/new-directory`. This creates a fresh private project using the packaged Shorts Studio Bun lockfile. Bun may download pinned packages. Do not use this on an offline-only request unless dependencies are cached and network access is disabled. The helper runs a path, pixel and PNG test under the current Node runtime. Only after success, place the .cjs drawing script in that directory and import `const {createCanvas, Path2D} = require("@napi-rs/canvas")`. This API differs from node-canvas. For an ESM file use named imports. Never change the user's application dependencies. If no compatible binding is available, use the SDK browser path for compatible work and disclose any limitation.
