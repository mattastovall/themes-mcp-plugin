---
name: themes-project-architecture
description: Design and audit native editable Themes animations, imported timelines, precomps, reusable instances, parent nulls and control rigs. Use before generating layers and after reopening the project.
---

For new work follow [project architecture](../themes-mcp/references/project-architecture.md) before writing layers. For an edit inspect existing structure first. Opening or showing a project is read-only. Use [native timeline routing](../themes-mcp/references/native-timeline.md) for delivery and live sync.

- Plan scenes from story beats, reuse from common source art, and controllers from shared motion. Keep independent offsets local. Preserve compositing and audio.
- Use [project-architecture.mjs](../themes-mcp/scripts/project-architecture.mjs) with the native writer. Review inspectArchitecture warnings. Run the proof edits in the architecture guide on a copy, reopen, then compare against the original. Report missing proof.

Default to named createControlRig inputs for custom animation parameters. Promote their curves from child scenes. Never encode unrelated values in Position X/Y or a layer name.
