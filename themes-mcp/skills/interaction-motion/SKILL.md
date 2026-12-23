---
name: interaction-motion
description: Create or audit UI motion for buttons, menus, dialogs, panels, drag gestures and feedback. Choose response timing, interruption behavior, accessibility and reduced motion for interactive interfaces.
---
For new custom animation, 3D, interactive graphics, type, sound or browser tools, start with `themes_sdk` (via `themes_access_catalog` and `themes_access_tool` on short lists). Save the offline example, edit its source, preview and export locally. Honor explicit choices and keep saved cuts in the Themes editor.
# Motion for an interface

For a user-operated control start with the action, frequency, input method and expected result. For a filmed interface or fixed timeline reveal use [animation principles](../animation-principles/SKILL.md). Follow the host design system, motion tokens and accessible components. Keep an audit read-only unless changes were requested.

## Choose a response

- **Frequent work.** A repeated editor command should give immediate feedback. Skip decorative travel on scrubbing, typing and repeated shortcuts. Never delay the underlying action for playback.
- **Spatial continuity.** Show where a panel came from and where it goes. Anchor a popover to its trigger. Keep the pointer target stable.
- **Expressive feedback.** Reserve a larger gesture for a meaningful, infrequent result. Show success only after confirmation. Keep errors visible and actionable.

## Build

Map idle, pressed, pending, success, error and cancellation where applicable. Define what happens if the user reverses direction mid-transition. Use the current visual position for retargeting. Cancel obsolete completion callbacks. Keep state, focus, hit testing and visibility consistent.

| Control | Starting trial | Stress test |
| --- | --- | --- |
| Button | Immediate color change, 90 ms release | Repeat with Space and Enter. Check for duplicate requests. |
| Menu | 120 ms opacity and 4 px travel from trigger, 90 ms exit | Dismiss halfway, reopen, then Escape. Check focus returns. |
| Side panel | 200 ms transform with cubic-bezier(0.2,0.8,0.2,1) | Reverse at 40%. Check for a jump or stale overlay. |
| Direct drag | Track the pointer without smoothing. Settle on release. | Grab again during settling and test cancellation. |
| Async save | Keep the layout stable while pending. Announce the outcome. | Simulate slow success, rejection and retry. |

For a drag release with a compatible spring try mass 1, stiffness 400 and damping 40 for critical damping in a linear spring model. Preserve release velocity when appropriate. Constrain overshoot near hard limits. For a scheduled transition use duration and easing. Avoid animating layout on every frame when a transform suffices.

## Audit

1. Record the trigger and state change. Reproduce with keyboard, pointer and touch where supported. Check fast repetition, reversal and latency. Test focus during entry and exit, including dismissal before the animation completes.
2. With reduced motion enabled, remove nonessential zoom, parallax, spring and travel. Preserve state through immediate placement, focus, text or contrast. Ensure completion works when no transition event fires.
3. Check narrow and wide layouts, clipped overlays, scroll position and frame delivery under load. Separate slow data from slow feedback by comparing input, first visible response and completion times.
4. Report each finding with component, reproduction, observed consequence, smallest proposed change and retest. Distinguish measured behavior from hypotheses. For a subjective adjustment offer a replay with only the relevant controls. Preserve approved values.
