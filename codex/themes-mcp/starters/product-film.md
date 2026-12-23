# Direct an original product film

## Prove the object before directing motion

For an original mechanism start with **product-proof.html** in this folder. Save a local copy. It contains the runtime and a static dial study. Search for `async function build({T,F,root,rig,brand})`. Replace its body, save and refresh. No server, package manager, hosted rendering or account is needed. Keep the original artwork and dimensions alongside the brief. A printed graphic is not a model. For a fixed object check construction from multiple views and test its interaction with the surrounding scene. Do not invent a joint.

### Build from mounting faces

Use the sample in product-proof.html for switches, rotary controls and face-mounted hardware. Keep your own silhouette. Make the physical cause and the receiver visible in the same study. A lamp has to illuminate something. A gauge needs a readable scale. For a freestanding mechanism or a shape these primitives cannot represent, use the raw joint API below.

Create a workbench with `const B=F.workbench({T,F,root,rig,brand})`. All dimensions are in scene units, angles in radians and names unique. Supply Three.js materials. The builder needs no world-space coordinate arithmetic.

- `B.base(name,[w,h,d],material)` rests on the floor. `B.disc(diameter,depth)` is a round alternative to the box size.
- `B.stack(name,parent,x,rear,[w,h,d],material)` seats an upright box on a box. The front stays forward and positive rear is away from the viewer. For example, stack a narrow neck on a foot, a wider housing on the neck and a front control on the housing. Use a top face mount only to turn the control toward the ceiling.
- `B.face(name,parent,"front",x,y,size,material,angle,drive)` seats the back of this part on a named face. Local positions are offsets from the centre. On a box top use "top" and positive y toward the rear. Children inherit motion. The optional drive is ["spin",radians] around local Z or ["slide",distance] along local X. When objects should stack, mount one on the other.
- `B.label(parent,text,width,color,x,y)` is for approved plain lettering. Use approved artwork for existing logos. `B.lamp(parent,color,power,at)` adds real emission and a point light at a travel fraction. `B.mesh(name)` returns the underlying mesh.
- End with `return B.finish("moving feature")`. This creates deterministic poses. It samples intersections between sibling discs and boxes mounted on the same side at 33 positions including both ends. It checks the support centre and the mark footprint. Thin bevels are approximated by the enclosing profile. It cannot prove that surfaces on different levels clear one another, that a joint can support a load, or that the effect is visible.

### Inspect every build

1. Identify the audience and what they will discover. Test two ideas with the mark hidden. Choose the one whose payoff depends on this particular design. Identify the force, constraint, change and consequence. Include the receiving surface or secondary part if the action needs one.
2. Work in consistent units with Y up and the front facing +Z. Model the profile, walls, negative space, clearance, axle and stops before polishing materials. Check the silhouette against supplied views. Use exact supplied artwork with ThemesFilm.mark or wrap. Use brand only for an approved plain wordmark.
3. Attach rigid parts to rig.hinge or rig.slide. Both take name, parent, pivot, axis, start and end in the parent's coordinates. Use radians or scene units. The returned group starts at the pivot. Pose every joint with rig.set(name,u) from absolute progress. Declare rig.mate(name,meshA,pointA,meshB,pointB,tolerance,at) in each part's local coordinates. Use a real surface contact, at a specific fraction or "always". Track two distinct local points with rig.track(name,movingMesh,from,to).
4. Open the copy. Save the rendered sheet and read window.inspection.report. Five columns show front, three-quarter, top, a cropped feature and rear. Rows show ready, mid travel and payoff. Compare each pose with the references. Follow a named feature through its arc. Look for clipping, hovering, impossible hinges, missing bores, reversed type, intersections and obscured results. Verify axis, contacts and clearances against the numbers. The report samples five fractions plus declared contacts and replays them backwards. It cannot test all collisions, visibility or truth of the chosen mates.
5. Record view, state, observation, defect and repair. Have a separate reviewer inspect the pixels where available. Resolve every critical defect and render again. If visual access is missing or the mechanism remains implausible, report the gap before animating. Keep failed sheets.

Copy the inspected build function unchanged into your scene. Use an async setup with the same geometry and transfer absolute travel to the film. For example, inside setup after lighting and before adding a directed camera move,

```js
const assembly = await ThemesFilm.assemble(ctx, build)
if (assembly.report.issues.length) throw Error(assembly.report.issues.join(", "))
const progress = ThemesFilm.curve([[0,0],[.7,.08],[1.1,.9],[1.5,1]])
ctx.frame(t => assembly.pose(progress(t)))
```

Derive timing, perspective and lighting from the product. Reinspect changed geometry, rigging, branding or contacts. Screen the actual animation below even if the sheet passed.

## Stage the film

Copy product-film.offline.html (product-film.html in the plugin's starters directory) and replace window.ThemesExample. The example demonstrates a cap engaging a spindle. Design a different mechanism, action and shot structure for your brief. Inspect product-film.js separately. The classic scripts are 1.0.0/core.js, 1.0.0/three.js, 1.2.1/stage.js, 1.7.1/film.js and your scene in that order. Use 1.7.1/themes.d.ts for signatures.

Before presenting any cut, open the actual saved file, including after repairs. A syntax check misses runtime failures. If an offline host has supplied a .review directory, read its failure.json or READ-ME.txt first. Match the source hash and all script hashes. If the client cannot open videos, have the host attach all ordered pages to the critique turn. Say which evidence was missing. Replay and inspect the new cut before calling a defect fixed. Keep each failed take. When delivering a single document, inline your scene script and test that copy from another directory.

## Review and revise

Open **Review film** and **Watch at 1×**. Mark a moment during the screening, add a note, then save the film, notes and decoded evidence. The evidence HTML contains the actual export in numbered image sheets and a larger detail view. Save each take separately. Load prior notes on the revision, select a note to jump to its frame and check it in context. The offline player sends nothing. It does not include a model. A local screening log cannot establish who watched it.

For an authorized reviewer client, the browser SDK runs the whole loop.

```js
const result = await ThemesFilm.directFilm({
  player, settings: ThemesExample.settings, brief, client, maxRevisions: 2,
  async save(record, take) {
    // Archive the Blob and notes before changing the editable source.
    await archive(record.movieDigest, take.movie, record)
  },
  async revise({record, take, signal}) {
    // Edit a copy. Return its new player and settings at the same timebase.
    return creator.repair(record.report, take, signal)
  }
})
```

Supply your own brief, client, archive and creator. The SDK does not select a service. For each export the client's async open receives the exact movie Blob, movieDigest, frames, fps, index and AbortSignal. Return a session with a synchronous frame callback for live ImageData, an async critique callback and optional close. Keep frame processing fast. A client with native timed input should deliver the whole movie. Include sound when requested and available. The standard scene export is silent.

The critique callback receives take, previous, prompt and signal. Return {report, receipt} using the types in themes.d.ts. Keep receipts separate from generated text. For an image client actually deliver take.images in order and take.detail before returning a receipt with mode images, movieDigest and pages. For movie delivery use a trusted transport receipt with movieDigest, reviewer, start 0, end equal to frames, rate 1, interrupted false and actual audio coverage. If the client cannot establish timed coverage leave it unverified. Recovered frames fill evidence gaps only. The browser never counts them as live presentations.

Inspect the product before looking at the source. Test an interchangeable logo, trace the physical cause and payoff, read lettering and check lighting, pacing, framing, and easing. Report one observation in each third and every authored join by incoming frame. Give defects stable IDs, original frames, repair directions and observable retests. On every revision recheck each prior ID on its original frame. Keep unresolved issues in findings. If the same problem survives, change the underlying staging or geometry. Preserve earlier versions and protected work.

A nonempty findings list at the limit returns needs-revision. Image evidence alone always leaves a clean review provisional. Ready-for-signoff still requires independent creative judgment. Neither the API nor a numeric grade approves a film. Use reviewLoop for other renderers. The lower-level screenMovie reads a local constant-rate movie up to 3,600 frames and supports a live onFrame receiver. An interrupted or hidden screening needs a fresh pass.

## Decide what the audience discovers

- Separate publishable graphics from measurements and modeling references. Keep the elevation, swatch sheet and reference thumbnails off camera. Match silhouette, openings, proportions, materials and articulation before embellishing. Check both negative spaces and thickness in profile. Attach supplied marks to their intended surfaces with correct aspect and contrast. Never approximate them with plain type. Use only approved words.
- Derive two competing ideas from how the object works, feels or is used. Imagine swapping the product. Discard any idea that survives with a logo change. Decide what the opening makes the viewer wonder, which physical change answers it, and why this audience should care. The last image should resolve that question.
- For each shot write its duration, new information, attention target, force, lens distance and exit cue. Try framing from inside the action, changing scale to explain a consequence, or allowing negative space to build tension. In a restrained film, a moving highlight can reveal thickness or a finish. A nearly fixed orbit for the full runtime rarely delivers a sequence. settings.shots only adds navigation. Implement actual distinct camera and subject poses in frame().
- Choose how to cross each boundary. A contour can align with the next detail, an approaching surface can hide a cut, an impact can launch a camera move, and an abrupt still response can break established rhythm. Name the reason. Keep text attached to a surface or revealed by the action where appropriate. Let essential words settle upright and readable before leaving. Time accents against requested audio and check the encoded track.

## Build in absolute seconds

Use const F=ThemesFilm, T=Themes3D.THREE in async setup(ctx). All helpers run locally. The native objects remain editable.

- F.curve([[0,0],[.2,-.08],[.55,1,2],[.9,1.2]]) returns a sampler. Keys carry seconds, scalar or vector value and optional slope per second. Interior slopes are shared, ends rest by default, outside poses clamp. Put a carried cut on an interior key. Drive position and aim with F.lens(ctx.camera,{eye,aim,roll,fov}). Use a sampler or a fixed value for each property. For example F.lens(ctx.camera,{eye:[0,1,4],aim:[0,0,0],fov:32})(0) stages a static closeup. Use radians for roll and degrees for field of view. Keep eye away from aim and avoid crossing the up axis. Offset the camera only when it clarifies or follows action.
- Use F.drop(t-start,height,gravity,restitution) for clearance above contact. Add the object half-height and support height. Use F.settle(t-start,hz,decay) for a compliant response from 0 to 1 with overshoot. Delay loose parts, anchor the pivot and clamp rigid stops. Do not bounce every element.
- F.light(ctx,{floor:0,span:6,key:[3,5,2]}) adds reflections, a shadow receiver and a key. Enable castShadow and receiveShadow on appropriate meshes. Keep the shadow frustum tight. Use F.surface("metal"|"glass"|"rubber"|"lacquer"|"ceramic", options) for native physical materials. Glass needs visible things behind it, credible wall thickness, thickness and attenuationDistance in scene units, and edge reflections. Check overlap and occlusion from the actual camera. Use opaque proxies only during iteration.
- F.turned([[0,0],[1,0],[1,1],[.9,1],[.9,.1],[0,.1]],material,.02,192) makes a hollow vessel with rounded transitions. Order radius and height from bottom to outer wall, lip and inner wall. Inspect seams and highlights in motion. For other shapes build the actual geometry. await F.mark(parent,dataURL,width,height,optionalGeometry) returns a mesh to position on the part. Embed artwork bytes. Use matching cylindrical geometry for wraps.
- F.grains(count,geometry,material,i=>ctx.random(),(obj,seed,t,i)=>{obj.position.y=F.drop(t-seed,1)}) returns {mesh,sample}. Add mesh and call sample(t) inside frame, including frame zero. Particle motion now starts on your first sample, after setup has initialized all curves. Use seeds once. Distribute origins on the actual releasing surface and vary delay, size, speed and drag together. Inspect contacts and volume.

## Frame and light the product

Before animating, put the visible parts into one group. At several wide poses after shoot(t) measure F.clearance(camera,product,.08). It returns a conservative extra distance along local +Z to fit a centered perspective camera with 8% margins. Apply the largest necessary distance with camera.translateZ(distance) after posing the camera throughout the shot. Never fit independently on every frame. Preserve designed macro crops. Check exposure on dark and pale parts and watch for mark clipping, reversed text or disappearing highlights. Draw the light falling on nearby objects when that effect is part of the story. Avoid defaulting to the same neutral pedestal for every brand.

F.light now uses a seamless sweep behind the subject on the negative Z side. Use sweep:false for a full orbit, or orient the receiver for the actual angle. Set fill for the environment intensity, key for shadow direction, and color for the sweep. Extend any added wall past the full frame. Use await F.wrap(parent,dataURL,radius,width,height,angle) on upright cylinders. Set radius just outside the wall and angle in radians from +Z. Respect image aspect including transparent space. Place and orient the logo so viewers can actually read it. Always await textures before the opening frame.

## Verify the edit

Tag the same meaningful edge in both shots. At frames k-2,k-1,k,k+1 (k is first incoming), call F.project(camera,part,localStart,localEnd) after posing each shot. F.join(samples,fps) returns before and after velocities, velocityJump, extrapolated gap and directionCos. Components are center x right and y down in frame heights, natural log projected length, and unwrapped angle in radians. On a continuous cut look for small gap and velocity jump, matching sign and speed of apparent shrinkage, directionCos near 1 when translating, and no stop or roll reset. A slowly rotating edge can foreshorten. Verify the actual silhouette across ±3 frames and at speed. For deliberate contrasts judge the eye handoff instead.

Open file:// offline. Play from frame zero to the end. Scrub away and back. Move each control while paused at a relevant pose. Export and decode the movie. Compare first, action, contact and closing frames to the brief. If the multi-shot strip looks like one pose or the mark disappears, repair and repeat. Keep the first submission. Describe what changed and cite times. Playback, brand fidelity and creative review are independent. Leave full-motion judgment open if only sampled frames are available.

## Direct, see, correct

Choose a visible consequence. If a blade closes, what separates? What does that separation make possible? Cover the logo and describe the film from its pictures. Build the contact, its consequence and the last image as three test poses before animating the rest. Check that a viewer can identify the change without your explanation. Compare a macro view that reveals the mechanism with a wider view that reveals its effect. Cut only when the change in viewpoint earns new information. Do not let a title, diagram or decorative particles explain an event left out of the scene.

Archive the first editable file. From its browser page run the following in a user gesture or browser automation. No server or dependencies. A receiver can be a browser bridge that saves one JPEG at a time to local files or passes it to a visual model. Here a single page is available to inspect directly using the browser.

```js
const pages = []
const { movie, playback, changes } = await ThemesFilm.review(
  player, ThemesExample.settings, page => pages.push(page)
)
const first = new Image()
first.src = pages[0].image
document.body.append(first)
Themes.download(movie, "first.webm")
```

Use a fresh paused copy. Leave it in the foreground. Keep controls untouched during capture. The exported movie plays at 1×. Muted is the default. For sound, supply {muted:false} as the fourth argument when audio is available and permitted. Check the exported track and listen separately. The API never unmutes the system. Use ThemesFilm.watch(video,{frames,fps}) for an existing constant-rate video at zero, paused at normal speed with looping off. Give it a real visible video element with a supported codec. Interrupted playback rejects. Report elapsed seconds, onTime, callback gaps and dropped frames separately. A frame may already have been painted before callbacks begin. A missing interval [a,b) covers a through b-1. Never assume a gap was seen.

After playback, inspect renders every source frame in order with frame number and seconds. Each page holds up to 48 frames. Read left to right, top to bottom. For long movies stream pages instead of retaining them. The changes array is mean absolute RGB difference at thumbnail resolution. A spike can be an intended cut. Use it to find a neighborhood, never to grade the work. Inspect the full-size actual export at contact, highlights, fast moves and the mark. To repeat a range use for await (const page of ThemesFilm.inspect(player, ThemesExample.settings, {start:42,end:54})) with your receiver. Early exit restores the playhead.

Prefer direct review of the complete movie at normal speed with its intended sound. If the host only accepts images, read all pages and state that timed motion perception is unverified. A browser playing the movie is a timing check. Preserve any missed ranges and audio limitations.

Before reading the scene code, write down what you think just happened in each shot. Record the time, where the eye landed, what evidence was missing and the proposed correction. If the cause was invisible, change blocking, lens or lighting before adjusting ease. If the effect appears before contact, move the release and offset the response. If the change only works in slow motion, redistribute time from a weaker beat. Compare frame neighborhoods and rewatch the whole revision. Keep or roll back each change based on what actually became clearer. Record regressions and any unresolved problems separately.

Playback also reads the decoded picture locally on each callback. playback.picture entries carry the frame and a delta with normalized change and center [x,y] from the top left. Null delta marks a first frame or gap. Null center means no detected change. The center tracks changing pixels, including effects and backgrounds. It cannot identify the product or a viewer’s actual gaze. Check pictureError for blocked pixels. Set pixels to false on watch to time delivery only.

## Block on the actual set

The first frame callback argument is already in seconds. F.surface returns a material, so change glass.opacity directly. Use logo dimensions in scene units. For instance art measuring 380 × 64 pixels on a part one unit wide could use width 0.8 and height 0.8 * 64 / 380. Position and orient the actual ink against the surface. Inspect it from the delivery camera.

F.light puts the floor at Y = 0 unless you set floor. A centered mesh around Y = 0 will be partly buried. Set a single floor for the entire move. For an airborne subject leave room for its lowest feature and shadow. F.floorCheck(player, ThemesExample.settings) returns floorY and floor findings at shot starts and twelve poses. Each entry counts visible meshes below or crossing the plane. Inspect the flagged frames. Set pieces, deliberate intersections and hidden geometry can give misleading counts. Instanced particles need separate checks. Custom floors may be unknown. F.review includes the same report. If a local host provides a .review folder, verify its source digests and actually view every page for this take.

## Correct a carried edge

After staging the cause and subject, use F.carry for a small optical correction through a matched action. Keep a centered perspective camera and an absolute lens function. Supply a stable edge and a desired on-screen center, log length and angle at the cut in F.project units. Choose the four rates from the intended travel before it slows, in units per second. The helper owns camera zoom and view offset. It preserves the base shot outside the blend, imposes the requested trajectory within two frames and eases between them. Recheck the result at full size for breathing or background slip. Skip unrelated contrast cuts.

```js
const readEdge = () => F.project(camera, part, localA, localB)
const move = F.carry(camera, shoot, readEdge, {
  at: cutFrame / fps, fps, pose: desiredPose, velocity: carriedRates, blend: .3
})
// In frame(t), pose the subject first and call move(t) instead of shoot(t).
```

Do not fit an invisible edge, a fundamentally different shape or a large camera error this way. Reblock first. For animated cuts inspect the same feature at k−2 through k+1 and replay with handles.

## Replay a saved export or reference

Use a local file picker and pass the selected File to `await ThemesFilm.watchFile(input.files[0], {fps, frames})`. Supply actual timing for a constant-rate movie. The film plays at 1× in an overlay with sound off by default. For sound review call from a user gesture with `{muted:false}` as the third argument. A file opened directly as a video URL can block pixel reads. Check pictureError, missing intervals, dropped frames and onTime. A playback log never establishes that the reviewer saw or heard the film.
