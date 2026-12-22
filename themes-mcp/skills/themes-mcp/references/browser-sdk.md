# Local HTML authoring

Use the [versioned API](https://www.themegen.ai/creative/1.0.0/api.md) and [types](https://www.themegen.ai/creative/1.0.0/themes.d.ts). Read themes_scene_inspect without arguments for sdkGuide.browser.

Use classic scripts at https://www.themegen.ai/creative/1.0.0/ in order. core.js provides Themes, three.js adds Themes3D, physics.js supplies Rapier and recipes.js supplies editable starting scenes. The latter two are optional. Use the portable HTML examples for offline work. Find settings and sceneSetup near the end of each file. Inline owned media as data URLs. Never embed secrets. Bind input events to player.change and use absolute-time transforms for repeatable seeks. Verify export by decoding the result. Keep the source and show limitations of approximate models.

Use the hosted scene tools when users want saved revisions, render jobs, model inputs or publication. Keep private and provider operations hosted. Existing saved timelines and recovery procedures are unchanged.
