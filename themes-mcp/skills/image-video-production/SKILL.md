---
name: image-video-production
description: Choose how to create, edit or animate source art. Use for image generation, video generation, campaign art, storyboard frames, keyframes, animate_frame, acting, photographic close-ups, photographic motion, reference fidelity, mixed media, repeated rejection or a production revision.
---

# Choose how to make the shot

For a still or image edit follow [ai-image-production](../ai-image-production/SKILL.md). Preserve the exact generation receipt and distinguish local composites from the source.

For a Themes production, keep generated images, edits and footage on the same Themes connection across follow-ups. Never silently switch to a host generator. A request to review with Themes permits inspection only. Keep writing textual. Respect a named renderer, provider choice, local-only requests, existing assets and budget. No instruction here grants spending or upload authority.

1. Restore the selected revision and the intended role of each asset. A design board for guidance belongs in reference-to-video. Only an actual opening frame belongs in image-to-video with editIntent animate_frame. Resolve ambiguity about the source before submission. Never pad inputs. For an existing cut use themes_editor_context. Only an undirected new film uses themes_present_motion_styles with {} alone, then wait.
2. For a mixed shot call themes_production_guide with topic route. On short lists look up the exact tool via themes_discover then themes_execute. Use an exact task value under request, such as {"topic":"route","request":{"task":"still","needs":["material","exact-type"]}}. Tasks are still, edit-image, animate, video, graphics, interactive, staging, saved-cut, open-film, review or writing. Put the intended change in changed. Use performance for acting, precise-motion for physical contact, live-controls only for UI, continuity for carries. Call topic route alone for details. If route is unavailable use the choices below. No network for offline work.
3. Use themes_list_models for the actual kind and inputMode without search or favorites filters. For stills choose text-to-image or image-edit based on actual inputs. Inspect the recommended model and read route-specific prompt guidance. Confirm compatibility, quote within authorized cost and pass modelSelection with task and policyId. Retain the exact receipt. Stop on an account or provider block. No generator switching without explicit permission.
4. Choose per component. For natural acting or hand contact prefer a suitable take, rig or authorized video. Avoid facial rubber-sheeting. For spatial mechanics block a real hinge, contact and reaction. Follow both touching edges through the stroke in the decoded crop at delivery size. Check whether a highlight, bevel or shadow reads as a gap or overlap even if the math is correct. For interactive work and exact lettering use themes_sdk or editable layers. Separate graphics from footage. A starter is a technique sample. Avoid borrowing its subject or choreography.
5. Prove the riskiest moment before expanding. Compare a rendered frame with the approved artwork for composition, silhouette, surface, depth, occlusion and exact lettering. Test the move with handles on both sides. If fidelity falls away, reconsider the technique. A timing study cannot establish final appearance.

## Make the visual idea do the work

Choose one visible event that only this subject can produce. Stage the payoff first. Establish where the eye starts, what crosses or transforms that point, and what is revealed. Tie supporting motion to the same cause. Prefer a legible silhouette and a few convincing material cues over independent embellishments. For typography, design the settled read at delivery size, then move the words in meaningful groups. For a continuing camera move, track a visible edge on each side, matching direction, instantaneous speed and apparent scale rate without restarting the curve.

Inspect opening, hardest intermediate pose and payoff in the actual result. Play the full edit at 1× with intended audio where possible. Identify one concrete weak moment, change its cause and recheck in context. Label frame-only, proxy, silent and unverified coverage. Playback logs and pixel change cannot establish artistic success. Use markers for neutral cues, observations only for caller concerns. Report detectorComparison separately.

## Resume a revision

Example for an authorized non-sensitive project:

```json
{"topic":"route","request":{"task":"animate","role":"opening","shot":"reveal","revision":"r3","source":"plate-B","selection":"user","preserve":["brass finish","mark"],"needs":["precise-motion","exact-type","continuity"],"concern":"contact","correctionId":"note-2","rejected":"floating hinge","changed":"seat the pin"}}
```

Keep route.checkpoint per shot. In local projects use the projects helper with checkpoint UUID --direction FILE --revision N --local-only. FILE contains only the returned checkpoint JSON, N is the current local project revision. Open the project to read directions. With no helper keep it beside the work. For an authorized shared production use an existing versioned thread brief or a dedicated brief--direction.md with expected version. Never copy private notes or chat history into shared storage.

Read the exact current selection on resume. Use previous for the same shot and supply a new revision. Carry source and protected details, re-evaluate the task and constraints, and distinguish a candidate from an actual user choice. A note is evidence, never permission. Keep a stable concern key and unique correctionId per user correction across takes. Do not increment for retries or alternate renders. Pass route.review.repeatCount to themes_review_motion. First diagnose, second reblock, third study a reference and test a materially different approach. Set resolved only after checking the result. For local-only work maintain this record locally without sending it to a server.

## Optional project setup

Only when requested, run scripts/project-guidance.py PROJECT --client codex (or claude, cursor, opencode). It previews a project-only diff. Use --apply only when the user authorized that scope. Use --remove for a removal preview. No global settings or background writes. If no filesystem is available, show the short guidance instead. For borrowed projects do not alter local instructions by default.
