# Design a native project for the next animator

Use this before writing a new sequence, importing animation or reorganizing a project. Opening a file is read-only. Keep useful names, IDs, existing rigs and local changes. Work on a copy. One simple move can stay in one comp.

## Start from edits

1. Read the source construction and inventory the elements, shared functions, clocks, masks, camera, blend order, controls and fonts. Write a short internal plan for each beat. Name the change a person will make, its driver, affected layers and an unrelated witness. Preserve the original timing and audio.
2. Put scene instances in the master with numbered names, colored entry markers, score, dialogue and a disabled reference when supplied. Keep it scannable in playback order subject to overlap and paint order. Put shared grade and transition passes where they receive the intended backdrop. Prefer one or two levels of drill-down. Never precompose a single ordinary layer just to lower a count.
3. A precomp isolates a scene or reusable component. Instance one source for repeated identical art with independent instance transforms. Duplicate the source only for genuinely divergent internal edits. A neutral parent moves a group. A keyed driver owns actual shared motion. A Fields rig binds meaningful parameters such as spread or phase to followers. Use [the rig SDK](../../motion-graphics-direction/references/rig-sdk.md) for procedural relationships. Preserve independent offsets, text, masks, paths, easing and secondary animation. Recover the source function first, then exact shared channels, then fit residual keys. Never bake over the source or invent controls that do nothing.
4. Name by intent. Use CTRL for a driver, ADJ for an adjustment, MATTE for a mask source, AUDIO for a mix and REF for a guide. Label controls orange, comps purple, text green, art blue, adjustments pink, mattes yellow, audio teal and references gray unless the project already has conventions. Distinguish an offset control from the source of the animation.
5. Keep crossing mattes, adjustments, tracked references, 3D, expressions and external rig dependencies intact. Move a whole dependency island or leave the pass at the common parent. Preserve interleaved painting. Never flatten an unsupported effect. Existing rigs need the runtime's dependency-aware precomposeLayers operation. Use unprecomposeLayers on a disposable copy for supported reversals. Keep the original archive for lossless rollback.

## Authoring example

Pass architecture to writeTimeline. List scene operations in extraction order, then work inside each host. Use layer IDs and local integer frames for writer keys. The architecture helpers and stored document use integer ticks. A neutral controller changes no initial geometry. Only lift identical X/Y channels sharing a clock.

```js
const architecture = [
  { action:"scene", id:"flight", name:"02 Flight", marker:"#ae8cff", ids:["wingL","wingR"] },
  { action:"controller", host:"flight", id:"path", name:"Flight path", ids:["wingL","wingR"], lift:["x","y"] },
  { action:"instance", source:"flight", id:"second", name:"Second flight", start:480000 }
]
```

For imports use organize(document, plan) from scripts/project-architecture.mjs. It returns a copy. The default scene background is transparent. Use opaque only for a scene that owns the background. Instances share art and can have different start, duration, sourceStart and transform. Use instance only where the new occurrence belongs in the paint stack. The writer flags large flat projects. Supply flatReason only for a real dependency or a deliberately flat brief.

## Practice and verification

| Source | Construction | Edit to prove |
|---|---|---|
| Staggered text | Type block driver above live words | Replace a word and change the entrance |
| Grid | Wall driver, row controls, independent cards | Move the wall, then replace one card |
| Swarm | Shared wing source where identical, flight per pair, global offset | Move one flight, then all flights |
| Product | Pivot at hinge, matte and local grade inside scene | Rotate hinge without moving background |
| Character | Shoulder → elbow → hand with local follow-through | Move shoulder, retain wrist overlap |
| Intro | Scene instances and separate score | Trim one instance without slipping sound |
| Procedural import | Bind original function to a native driver | Change a parameter at an unseen time |

Reopen the saved file. Run inspectArchitecture(doc). Resolve or explain warnings about excess roots, duplicate motion, unused nulls, deep nesting, repeated runs or missing names. For checkImport include path (instance IDs from master to leaf) and drivers (for example {x:"path"}) for lifted channels. Check all occurrences and their global timing. Compare world geometry, live copy, fonts, media and rendered frames, especially at overlaps, extrema and transitions. Test every controller on a disposable copy. Check intended motion and an unaffected witness, undo and reopen. Check a different edit from the one used to build the rig. A visual match alone cannot prove editability. Report remaining differences. Present the fitted master with internal scenes closed unless the user requested a specific graph. Publish and verify the linked tab.
