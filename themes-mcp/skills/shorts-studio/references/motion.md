# Motion, rhythm and on-screen graphics

## Direct the eye

1. Decide what a viewer should be able to say afterward. Give that fact the clearest contrast and an unobstructed hold.
2. Prepare the change. Let a glance, a pause, a small reverse movement or a sound establish where the eye should go.
3. Land the important action on the meaning of a spoken word or a musical accent. A quiet beat can carry more information than a busy one. Match screen direction and the position of the point of interest across a cut.
4. Let the lighter part follow. A label may arrive a few frames after its pin, a trail can lag the primary shape, and a landing can rebound once. Reduce the amplitude each time. Keep numbers, axes and reading text stable.
5. Start with 10–14 frames for a quick handoff and 18–26 frames for a drift at 30 fps. Leave at least a second for a short result, longer for unfamiliar text. Read the words aloud at normal speed. Shorten the effect or remove it if the viewer has to choose between reading and watching.
6. Watch without sound, then listen with the screen hidden. Check the full-speed cut on a phone. Ask a fresh viewer what changed and why. A passed file check cannot measure understanding or retention.

## On-screen graphics and type

Start with the picture. Reserve a stable area for the main thought and place each secondary label beside what it explains. Keep numbers on one baseline. Use a bold face for the takeaway and a quieter weight for its support. An accent can track a moving part or mark a result. Avoid unrelated ornament and template names. Leave room for platform controls, faces, moving hands and the longest approved line.

Review the editable composition's typeReview checks for small type and short reading windows. These are estimates. Measure rendered contrast against the brightest and darkest frames behind a label, aiming for 4.5 to 1 for ordinary text. Use the host's creative_direction graphics action with actual timed bounds and the appropriate safe area. Split a long thought or extend the shot before shrinking type. Preserve approved wording, legal lines and word timing. Verify the entry, hold and exit at phone size.

## Create and reuse a transition

In the optional local review page open Make a transition. With no page available, author the same motion object directly. Name it, choose the shape, color and direction, then adjust the frame count and trailing accent. Preview plays a simple A/B test independently of the selected clip. Copy motion returns the complete motion object. Give the object to the agent with a request like this.

> Apply this motion to the transition at frame 90 only. Keep the subject, timing and audio unchanged. Show me the two versions before saving a reusable style.

In either updated host, use the prefixed animation_recipes tool to get a recipe ID, style revision and motionSupport.signature.motion. Send that motion object with the actual brief, id, revision and editable true to animation_compose. For a custom pass substitute your copied object. Add atFrames such as [90] inside motion to replace the automatic cue list. Frames count from zero. Omit atFrames to follow the actual shot boundaries or the diagram's focal handoff. Windows shrink to half the space available on either side and skip joins with fewer than two frames available per side.

For advanced designs see [example.json](example.json). Add up to eight independent rectangle or ellipse tracks. Each pose contains seven values in this order.

    [phase, centerX, centerY, width, height, opacity, rotationDegrees]

Center and size use fractions of the composition. Use 3–12 ordered poses per track. Start at phase -1 with zero opacity, include phase 0 at the cue, and finish at 1 with zero opacity. Position an intermediate pose close to the endpoint to slow the arrival. Make a second track reach its resting point later for follow-through. Match the travel to the subject and avoid covering a word at its reveal.

For a reusable style, include motion under design in creative_direction with action design. After approval use the private style_save flow and verify the revision. A preview alone does not save a style. Use cut and hold for a plain comparison. The standalone Shorts Studio renderer handles source shots. The native composition supplies the motion layers.
