# Human blocking in Three.js and Blender

Use the character shot kit's human.actor and human.camera for new staged human shots. For a working two-actor example call themes_cinematic_scene or adcut_cinematic_scene with action rig_example. Edit film and call compile. Save the returned film as film.json. Preserve the same actor ID, body and clothing across cuts. The primitive Elements scene is useful for spatial layout. Retain previously approved performers unless a change was requested.

## Direct the performance

* Set kind to performer, rig to adult-a or adult-b, and color to the shirt color. See assets/rigs.json for the two GLB digests. Use a unique short actor ID so Blender can preserve it as the armature name.
* Position in meters, Z up, facing -Y at yaw zero. Key frame zero. Angles are degrees. Use gaze (0 to 1, centered at .5) for a head turn, nod for pitch, lean for the spine, stride for opposing leg swing and reach for a right-arm raise. For subtle performance or likeness work use an approved custom character. The base bodies lack facial blend shapes. For reactions and dialogue follow [GNM face setup](gnm.md). Do not silently discard expressions, blinks or age changes.
* Key leftWrist, rightWrist, leftAnkle or rightAnkle on **every** pose of a controlled limb. Each is XYZ in actor space before translation, yaw and scale. Targets override arm or leg swing on that limb. Match the wrist joint to the handle offset, not the fingertip to the center of a prop. Use leftGrip or rightGrip from 0 to 1 for finger curl. Inspect thumb clearance and silhouette from the delivery camera.
* For a planted foot convert its world ankle point to actor space on every sampled frame by subtracting position, undoing yaw and dividing by size. Include shoe height. For hard contact throughout a turn or accelerating move, key every frame in the contact interval. The solver rejects impossible targets. Adjust the body position, timing or point and retry locally. Inspect elbow and knee direction, shoe slip, penetration and weight transfer. A solved wrist alone cannot prove a good grasp.
* Do a short preview in motion before authorizing any restyle. Reuse the approved performance, camera and source scene. Retain local editability, run the normal Themes or AdCut generation and verification workflow and inspect the generated result separately.

## Local runtime

Run from the cinematic-choreography skill directory. Use Node 22+ with Three.js installed in a project, Python 3.11+, FFmpeg and Blender 5.3. Set THREE_PROJECT to an absolute project directory containing three. If needed, use a local dependency folder with npm install --prefix ./runtime --ignore-scripts three@0.166.1 and export THREE_PROJECT="$PWD/runtime". No global install or provider key is needed.

    node scripts/test-humanoid.mjs
    node scripts/bake-rig.mjs film.json 0 0 performance.glb
    python3 scripts/produce.py film.json RENDER --look studio --width 448 --blender /path/to/blender

The two indices are zero-based shot and actor. produce.py automatically bakes all staged rigged performers. Each shot folder includes rig-N.glb for each actor slot, source.blend, clip.mp4 and motion.json. The baked GLB carries the entire actor transform. Attach it once at the scene origin. Do not apply the actor placement twice. To edit the performance update pose keys and bake again in a new revision. Keep the source scene and original film. archive.ts embeds the animated GLBs with motion. restore-motion.ts restores them to the same numbered names. See [engine motion](engine-motion.md) for archive commands and registered inserts. With rig_example run node scripts/test-humanoid.mjs RENDER/000 to compare the GLBs with the Blender motion.

## Native Three.js use

Load the baked GLB with GLTFLoader and play its first clip with AnimationMixer. For exact frame sampling set LoopOnce, clampWhenFinished and mixer.setTime(frame / film.fps). Or for live pose editing import the controller below, load a fresh bundled GLB per performer and resample after edits.

    import {humanoid} from './scripts/humanoid.mjs'
    import {motionRecorder} from './scripts/engine-motion.mjs'
    const {scene: model} = await loader.loadAsync('./assets/' + actor.rig + '.glb')
    scene.add(model)
    const driver = humanoid(THREE, model, actor)
    const record = motionRecorder({shot: shot.id, width, height, fps: film.fps, targets: driver.targets})
    for (let frame = 0; frame < shot.frames; frame++) {
      updateCamera(frame)
      driver.sample(frame)
      record.sample(frame, camera)
      renderer.render(scene, camera)
      await saveFrame(frame)
    }
    const capture = record.json(shot.frames)

Three.js uses Y up. Convert film XYZ to (X,Z,-Y) for camera and props. The controller handles actor conversion. Use projection from the actual render camera. In Blender the corresponding targets include Mira::Head, Mira::hand_l, Mira::hand_r, Mira::foot_l and Mira::foot_r. Use the receipt for exact IDs. Recheck local surface axes before switching engines.
