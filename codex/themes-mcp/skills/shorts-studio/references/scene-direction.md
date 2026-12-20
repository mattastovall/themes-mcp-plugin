# Direct the change inside the scene

When a brief calls for a film, begin with a subject in motion, the obstacle and the visible consequence. Keep staging alive between spoken phrases. Let the viewer learn from the movement. Try a wordless action pass before typesetting. Retain required captions, disclosures and user-specified graphics in the final cut.

## Choose a handoff

- Stay in the shot while a cause unfolds. Follow the object through a change of speed, a collision or a reaction. Give the camera inertia. The sound of the next event can lead the picture.
- For continuous-move across takes, track an anchor through the last frames and the first frames of the next shot. Match direction, contact and speed. Let a trailing part or a sound decay carry through.
- For spatial-3d, block two spaces on one camera path, or align a shared opening between sets. Project near and far geometry through the move. Verify occlusion, camera clearance and parallax. A zoom on a single plane cannot show depth relationships.
- For match-cut, align two objects or actions in frame and timing, then change their meaning. For example, let a rotating gear become the face of a clock. Keep the eye on the axle.
- For contrast-cut, earn the interruption. Cut from a deafening mechanism to a quiet bedroom on the exact instant the clock stops. Let a tiny tick break the silence. Protect the first reaction before changing angles.

Use creative_direction plan. Set transition on the incoming beat. In its bridge specify anchor, outgoing, incoming and followThrough. Read handoffs for the seam checks. These are directing decisions. Author the action and the camera path in the scene source or the owned shots. Use illustrated-short to assemble the rendered shots with the unchanged soundtrack, leaving motion unset for clean joins.

Review the complete lead-in, cut and recovery at normal speed and inspect adjacent frames. Temporarily mute the sound and hide optional graphics. If the only visible event is a new label, slide, scale drift or wipe, restage the action. Keep an intentional still when tension or comprehension requires it. For a diagram show the working process and preserve the reader's landmarks. Use graphic transitions only where they convey additional meaning or the user wants them.

## Worked example

The night shift uses nine impacts, one descending camera path, a perspective passage and a circular match into a clock. The same hit frames trigger the soundtrack, recoil and particles. The final camera move slows to let the light spread. Build original scenes for new briefs.

Run in a new writable copy of the skill with Node, Bun and FFmpeg. The soundtrack and render destination must be new.

```sh
bun install --frozen-lockfile --ignore-scripts
node scripts/night-shift.mjs
node scripts/render.mjs scripts/night-shift.mjs night-v01
node scripts/verify.mjs night-v01
```
