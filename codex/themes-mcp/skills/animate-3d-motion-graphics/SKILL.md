---
name: animate-3d-motion-graphics
description: Build playable custom animations, 3D product ads, interactive visualizations, motion graphics, kinetic type, UI demos, creative tools and music-driven montages. Use for editable scenes, live camera or material adjustments, offline playback and movie export. Keep existing Themes cuts in their editor.
---

For a reference film, inspect its timing and subject first. For a requested playable 3D recreation, start the editable draft without launching a renderer. When the user also wants a native Blender project, use `themes_scene_reconstruct` and follow the [video reconstruction steps](../themes-mcp/SKILL.md).

The Codex marketplace includes editable offline files at `../../starters/<id>.html` relative to this skill. A local asset match already contains the path. Copy a matching file to a new project file before editing. Leave bundled assets intact. If no local asset matches, call `themes_sdk` with a short query describing the visible effect. If hidden, discover the exact tool through `themes_discover` and call `themes_execute` with its current version. On short catalogs use `themes_access_catalog` and `themes_access_tool`. Honor a requested renderer or format. Keep the style picker for genuinely underspecified productions and use the motion editor for saved cut refinements.

1. Pick the closest technique. For a clock, ledger, levitating tin, tablets and water, choose gravity-switch. For a vault chase and powder reveal, choose heist. Other choices include product-turntable, exploded-assembly, powder-formation, cinematic-flythrough, kinetic-typography, ui-demo, music-driven-montage and interactive-configurator.
2. Save the entire selected.offline file to the working folder as index.html. It already contains editable source and a working player. Start from it even for extensive changes. If discovery is stale, the [public library](https://www.themegen.ai/creative/1.1.0/library.json) has the same offline, source and preview links. Use trusted HTTPS downloads and check success before opening.
3. Edit `window.ThemesExample` near the end. Set the labels from the brief, replace geometry or choreography in setup, then refresh. Keep the bundled runtime intact. For a new composition retain the working stage and replace the example setup. Loading scripts alone does not draw a scene. Use Themes3D.mount or ThemesStage.open. Bind live slider input to player.change. Keep client secrets and private URLs out.
4. The preview uses `settings.start`. Keep a readable pose there, even for reveals that start blank. Retain the control identifiers used by the scene. Read their values inside each draw or frame callback so changes also work while paused.
5. Play and scrub the file directly with the network disabled. Check that a slider changes a paused frame, reset, reload and decode an exported clip. Inspect actual reference frames before claiming a match. Deliver the playable file and name any unverified behavior.

No dependency install, local server or remote render is required. Use hosted services for requested Blender projects, saved assets and sharing. See the [browser reference](../themes-mcp/references/browser-sdk.md).
