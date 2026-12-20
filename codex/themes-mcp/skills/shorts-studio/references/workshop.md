# Design a recurring video style together

Start with an idea the user cares about. Read prior decisions and inspect accessible references. Separate observed details from guesses. If the user says “I like the drawing but the motion feels too slick,” keep the drawing, camera and audio. Offer one useful contrast. For example, show a clock hand moving smoothly versus jumping two teeth and settling. Ask which feels closer. When the user delegates, choose, explain briefly and continue. Do not make a new style a prerequisite for making a film.

## Build a working draft

Call the host's creative_direction tool with action design and a design object. Start with what is known. Missing fields lead to a suggested next step. Send the full updated design on each call. The draft is stateless. Keep a copy in the working project. Derive the proposed defaults from the story. Use userDirected only for concerns the user actually chose.

```json
{
  "action": "design",
  "design": {
    "behavior": ["Show two matched motion studies before widening the shot list.", "Follow the moving beam through each cut, then hold the destination."],
    "title": "Clockwork mornings",
    "recipe": "illustrated-short",
    "art": "Two-color screen print with a single copper moving part",
    "animation": "A stepped jump, a short recoil and a long rest",
    "camera": "Locked close-up until the final wide reveal",
    "pacing": "Cut on the second click, leave the last beat quiet",
    "type": "Short cream captions below the mechanism",
    "sound": "Dry clock ticks with a softer second impact",
    "accent": "#AA522D",
    "motion": {"transition":"cut","textEntrance":"fade","frames":8},
    "userDirected": ["art"],
    "avoid": ["Reference logos", "Original narrator identity"]
  }
}
```

Choose a recipe using animation_recipes and its motionSupport. For original artwork or a novel combination, illustrated-short accepts authored clips. Its look is a broad family. The scene code, supplied animation or authorized generation determines the actual artwork, camera and performance. Preserve the user's subject, framing and original sound. A style definition alone does not render those elements.

## Compare a moment

1. Pick a difficult 3–6 second passage with two shots. Hold source media, duration, audio and subject fixed. For a motion comparison keep the transition fixed. For a transition comparison keep lettering and action fixed.
2. Get the builtin style ID and revision from animation_recipes for the draft's recipe. Pass those, the real brief, editable true, accent and motion to animation_compose. For a saved version use the private style ID and exact revision. The optional overrides affect only this composition. Without the updated host keep a local draft and author the comparison explicitly in the scene or editing software.
3. Use [scene direction](scene-direction.md) first for narrative. For optional graphic motion read [motion and type](motion.md). Pass motionSupport.signature.motion for the matching treatment. Use custom with validated tracks for a new transition. Cut keeps adjacent shots intact, dip goes through black, and wipe uses the accent. Keep a single focal cue on continuous diagrams. Preserve requested timing, copy and audio.
4. Render and show playable versions with the same framing. Composition JSON alone cannot show the result. The standalone render script does not interpret native composition keyframes. Check the joins, type, action, sound and final hold on the actual preview. Offer the tradeoff in plain language. Change only what the user asks to refine.
5. Carry accepted decisions forward. After bespoke theme approval save privately unless declined or one-off, using style_save with the returned definition, a fresh UUID and expectedRevision 0. For a revision read style_get first, merge only the changes, preserve examples, character and other rules, and use the last read revision. Verify the saved revision with style_get. Apply to a project or transfer to another host only within the requested scope.


## Resume in another chat

Read styles_list and style_get. Use the saved revision, even when the subject changes. Check every user-direction principle before presenting or rendering. Include approved still or video-passage example IDs with source revision and time range when accessible. Keep asset IDs private. Restore pacing, follow-through, transition logic and how the user wants options reviewed. Do not infer that previous production or spending approvals carry forward. On a revision conflict, read the latest version and reconcile changes. Keep a local draft if write access is unavailable and tell the user it has not been saved to the library.
