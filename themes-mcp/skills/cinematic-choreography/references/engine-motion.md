# Reuse a 3D shot for compositing

Keep the editable scene, rig, dependencies and render settings with the project. Use a named empty, socket, bone or rigid surface for each planned insert. Record the same evaluated pose and camera that create each frame. For a screen, record its four corners in the screen object's local units. For a hand-held graphic, parent a flat socket to the hand. For cloth, facial deformation, reflections or motion blur, render the element and occlusion in the engine.

## Capture once

Run commands from this skill directory. Staged Blender shots made by produce.py include NNN/source.blend, clip.mp4, motion.json and receipt.json. NNN is the zero-based padded shot index. Each receipt.motion identifies the exact plate and available targets, including Armature::Bone. For custom Blender scenes bake animation and simulations first. Match viewport and render constraints, use a single full-frame camera per shot, square pixels, integer fps and no post-render lens distortion or stabilization.

    blender -b scene.blend --disable-autoexec --python-exit-code 1 --python scripts/engine_motion.py -- SHOT capture.json

For Three.js import the recorder from scripts/engine-motion.mjs. Pass actual engine objects. Use a fixed frame clock, standard WebGL depth, a full viewport and the drawing buffer size. Update projection after any lens change.

    const rec = motionRecorder({shot, width, height, fps, targets: {screen, wrist: handBone}})
    for (let frame = 0; frame < count; frame++) {
      evaluateScene(frame / fps)
      camera.updateProjectionMatrix()
      rec.sample(frame, camera)
      renderer.render(scene, camera)
      await saveFrame(frame)
    }
    // Write rec.json(count) to capture.json alongside the rendered frames.

For either custom path encode exactly those frames at the captured rate starting at timestamp zero. Bind only the corresponding original render. A digest protects later reuse but cannot establish that the initial pairing was correct.

    uv run scripts/composite.py bind clip.mp4 capture.json bound/000

For importing an external render into produce.py use a graphic or footage shot with the original media SHA and add --motion-root bound. Match output size and frame rate exactly. The normalized clip gets its own motion receipt. Keep the original binding for work on the original plate.

## Composite locally

Call themes_cinematic_scene or adcut_cinematic_scene with action plan_composite. Supply composite.motion from the matching receipt, composite.target, composite.artSha256 and composite.corners. Use SHA-256 of the actual 8-bit RGBA PNG. Corners are four coplanar local XYZ points in top-left, top-right, bottom-right, bottom-left order, e.g. [[-1,0.5,0],[1,0.5,0],[1,-0.5,0],[-1,-0.5,0]]. Include film when it references these exact bytes. Use the standalone receipt for a re-encoded intermediate. Send only the receipt to MCP. Save the returned plan field as plan.json.

    uv run scripts/composite.py apply clip.mp4 motion.json plan.json art.png NEW_OUT

For occlusion include composite.matteSha256 and append --matte visibility.mp4 with synchronized grayscale frames, white visible and black hidden. Render the mask from the same scene and camera. Inspect the projected PNGs at boundaries, highest velocity, crossings and contact. Retain plan.json, art, matte and projection.json with the output. Import composite.mp4 as a new take and preserve the source plate, original mix and revision history.

## Reopen

    bun scripts/archive.ts RENDER_DIR @adcut/composition
    bun scripts/restore-motion.ts RENDER_DIR/film.adcut 0 NEW_DIR @adcut/composition

Run Bun where the runtime resolves. In Themes substitute @adcut/editor-runtime/document. The archive stores shot clips and lossless compressed motion as project files. Restore returns clip.mp4, motion.json and receipt.json. Keep native scene files and artwork separately. Apply again from the restored original to revise artwork without accumulated resampling.

engine-motion/v1 uses consecutive zero-based frames with row-major 4×4 matrices multiplying column vectors. Project local points by projection × view × world[target], divide by w, then convert normalized device coordinates to top-left pixel centers. Keep engine-native axes. Always work before cropping, retiming or stabilization and apply those edits to the combined result. A generative restyle can move objects independently. Check against the final pixels throughout the shot. If registration drifts, composite before restyling or regenerate a matched pass. Never rebind a changed plate to force an old track through validation.
