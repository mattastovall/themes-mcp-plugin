# Building an original animation

Use [a canvas stage](primitives-2d.offline.html) or [a Three.js stage](primitives-3d.offline.html) when the composition calls for original movement. Both downloads include runtime code, controls, a timeline and a movie exporter. Open from disk. The examples use the pinned [player API](../1.1.0/api.md), [types](../1.1.0/themes.d.ts) and [licenses](../1.0.0/LICENSES.txt). Smaller editable sources are [2D](primitives-2d.js) and [3D](primitives-3d.js).

## Plan the action

Write down what the viewer should notice first, what changes, and why the last image matters. Translate the actual brief into a short list of timed beats. Let the subject motivate the graphic system. A quiet observation can use a locked camera and a long hold. A chase can move aggressively. Each new angle should reveal new information.

Before animating, specify a position, scale and reading direction for the eye at each transition. For a continuing move, check the subject's screen position and velocity on either side of the join. Preserve apparent size change on a pullback and maintain orientation for important lettering. Use a deliberate contrast when the story calls for one. Establish the cause of an action before its consequence. Check contact, weight, follow-through and clearance.

## Author a scene

1. Save the complete offline file. Find `window.ThemesExample=` near the end. Keep the runtime and author the scene inside `setup`. Choose width, height, fps, frames and a visible opening pose in `settings`. For an eight-second film at 24 fps use 192 frames. The neutral stages size the preview to the canvas. For other starters set the displayed canvas aspect ratio to match its pixels.
2. Draw the action from seconds or frame number. Assign absolute poses. Seed variation once. Keep each live value in the controls array and read it during drawing. Replace all reads when deleting a control. Test each slider while its subject is visible.
3. For Three.js use `Themes3D.THREE`. Use native `MeshStandardMaterial` with a color or a known preset such as `material('foil','#cb872e')`. Arbitrary preset names fail. Set the camera position before aiming. Stage moving parts across the image and keep the camera clear of surfaces.
4. Treat examples as techniques. Replace the rhythm, composition and geometry for each new subject. Make word timing answer the copy. Integrate lettering through scale, perspective, occlusion and motion as appropriate. Avoid recycled motifs. Check every label, product name and URL against the brief or reference.
5. On a music-led edit map beats or syllables to frames. Supply an AudioBuffer to the canvas stage and verify sound in the downloaded movie. Embed authorized files when offline playback matters. Keep private inputs on the user's device.

## Review

Play the full piece at speed. Step through both sides of each cut and every contact. Check legibility, cropping at the requested aspect ratio, the payoff and accidental intersections. Scrub back, reset, change a value and reopen offline. Decode the movie and confirm duration and sound. Be specific about what remains untested.

A client that cannot save files can provide links to the starter and supply customized source in its response. Label the starter as an example. A link to an unchanged example is not a finished project.
