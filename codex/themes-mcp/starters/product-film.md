# Direct an original product film

## Quick API check

- Use F.surface only with metal, lacquer, ceramic, glass or rubber. Use new T.MeshPhysicalMaterial for other finishes. F.settle requires positive frequency and decay. F.lens returns a shoot function, without eye or aim properties.
- Run F.motionAudit(take) on a captured export. untracked lists shots with no measured handoff. Omit tracking only for deliberate contrasts. quiet lists spans of at least .75 seconds with very little decoded RGB change. Inspect these for stalled action. The audit skips gaps in playback evidence and cannot tell which part moved.

## Lettering on products and in the picture

1. **Lock the wording.** Copy the supplied text exactly, including case, punctuation, units and symbols. Use approved artwork for a logo. Keep live captions separate from ink attached to a physical object. Identify what must be readable, when, and at which delivery size.
2. **Measure the clear surface.** In the receiving part's own coordinates, find the largest flat or wrapped rectangle clear of bevels, fasteners, seams, openings, the lens barrel and moving parts. Reserve a visible margin on every side. A plaque 0.62 units wide may have only 0.46 units available. Mount the mark on that part, facing out and just above its surface. Verify the actual ink against the silhouette from both oblique angles. A clear canvas margin alone says nothing about the surface behind it.
3. **Set a hierarchy.** Give the brand, model and supporting copy separate boxes and sizes. Fit the measured ink including accents and descenders. Use a real loaded font. Wait for document.fonts.load before drawing a custom face. Preserve glyph proportions and deliberate spacing. Avoid fillText's optional maximum width, nonuniform mesh scale and stretching a texture across an unrelated aspect ratio. Use intentional line breaks between words. Keep units and model names together.
4. **Make time to read.** If fitting the full line makes it too small, enlarge the panel, move secondary copy to a second clear line or compose a dedicated insert. Choose the reading angle before animating the rest. Leave the whole mark readable through the intended beat. Keep reflections from washing out contrast. Let a viewer read it once at normal speed. Never drop or rewrite approved words to make them fit.
5. **Inspect the export.** Read back each required line from the delivered frames without the script. Compare with the approved copy. Look at entry, middle, exit and the worst angle or glare during the move. Check clipping, occlusion, mirrored wraps, stretching, shimmer, incorrect characters and visibility at phone size. For overlays, keep text inside the supplied safe area and away from platform controls. Repair the layout or lens and repeat the check after export.

```js
// A grip 0.62 units wide with its front at local z = 0.38.
// First measure the usable area left of the lens at the intended angles.
const title = F.lettering(grip, {
  text: 'ATLAS', width: .46, height: .135, inset: .01,
  weight: 800, color: 0xfff7de, readAt: [0, 24, 36]
})
title.position.set(-.015, .455, .383)
const model = F.lettering(grip, {
  text: '35 / EXPEDITION', width: .48, height: .10, inset: .006,
  color: 0xffdf9a, readAt: [0, 24, 36]
})
model.position.set(-.015, .34, .383)
```

The starter prints TURN on a moving cap. The lettering follows the surface as it rotates. Inspect its reading frames with `--copy="TURN"`.

On a rigid flat mesh use `face:'front'` (+Z) or `face:'top'` (+Y) for automatic placement. For example `F.lettering(lid,{face:'top',at:[0,.04],text:'RACK',width:1.1,height:.28,readAt:[24,36,48]})` seats the ink horizontally on the lid. The optional offset [u,v] is measured from the face center toward +X and up (+Y on the front, −Z on top). Omit face for manual placement, groups and wraps. The helper probes the center, corners and edge midpoints. Check the space between probes and the view past neighboring parts. A lid that closes over the mark, a label copied to another prop and a highlight crossing the ink can all spoil an otherwise correct layout.

Width, height and inset are physical units. On a cylinder, width is arc length and radius is the local printing radius. Keep the readable portion facing the camera. Use align left, center or right, a CSS family, numeric weight, and explicit newlines for multiple lines of the same size. For custom painted artwork use F.fitText inside print. It uses the current fill style and a box in canvas pixels. Its size and bounds describe the source pixels. Enlarging the texture alone cannot make an on-screen line bigger.

The local review command checks readAt frame numbers in rushes and after export. Pass each required string independently from the brief, for example `--copy="ATLAS" --copy="35 / EXPEDITION"`. This flags a missing or altered text string without guessing from pixels. Keep the original spelling, punctuation, case and spaces. For intentional line breaks supply the exact multiline string. For custom artwork compare against the source visually. Open type-*.png at actual size before looking at the expected words. These are full frames from the scene in rushes and from the movie after export. Inspect lettering.json in the preflight and the type lines in READ-ME.txt after export. Measurements come from the authored geometry. The report flags sampled opaque blockers, reversed corners and large aspect changes. It also estimates projected ink height. They cannot establish legibility, lighting, reading speed or exact spelling. Check the same frames in the decoded film.

### Titles, captions and end cards

- Plan the final reading composition first. Give each message a primary line and a clear alignment. Put supporting copy below it. Use the supplied typeface, weight and artwork. Check numerals, symbols, ligatures and fallback glyphs in the actual language. Keep accents and connected writing intact when animating text.
- Keep editorial text in screen space. Check the platform safe area and the actual crop for every aspect ratio. Leave breathing room around the longest line and between lines. Break at natural phrases. Preserve product names, numbers with units and required disclosures. If the words overflow, reflow the layout or extend the shot.
- Reserve a stable reading interval after the entrance and before the exit. Start counting once the last word is legible. Play once at normal speed and read the whole message aloud. Keep captions synchronized to speech. Move the text or change the timing if a caption competes with a necessary action.
- Check the brightest and darkest background under each line during motion. Reframe, use negative space or add a restrained backing when contrast fails. Inspect the encoded version for shimmer, thin strokes that disappear, substitution, clipped descenders and collisions with controls. Recheck at phone size.

## Give the action weight and a consequence

Before building a shot list, describe three pictures with the logo covered. What stops the customer? Which physical property of this particular object changes that situation? What can they do in the last picture that was impossible in the first? Keep a recognizable landmark in both views. For example, a boot sinks in loose snow, a snowshoe spreads that load across the webbing, then its broad track crosses the drift beside the deep boot print. A close-up of a latch alone leaves the central promise unproven.

### Frame the cause

Pick the width in world units visible at the point of interest. For a width of 2, a front-facing 1-unit feature at that depth fills half the picture horizontally. Each dolly key contains absolute seconds, width, azimuth and elevation in degrees, then screen X and Y from the upper left. Azimuth zero looks from +Z. Positive azimuth moves the eye towards +X. Interpolate through 360 for a continuous turn. The helper interpolates log width. Give the lens time to accelerate before a cut by placing keys outside the shot.

```js
const detail = F.dolly(camera, {
  aim: [housing, [0, .24, .15]], fov: 32,
  keys: [[3.6, 2.1, -24, 18, .42, .52], [5.8, 1.2, 14, 12, .57, .42]]
})
// Use {start:96, shoot:detail} in shots at 24 fps.
```

Aim may also be a world point or a function of seconds returning one. Aim beside the moving joint so its travel stays visible. A low foreground edge, clear working plane and distant landmark establish speed and depth. Check the near plane during the whole move. When a single move spans two lenses, use the existing match controls on a real silhouette.

### Transfer momentum

Use a single frame for impact, the insert and the secondary response. For a spring-mounted stop hit by a descending ram, start with the measured closing speed. A press travelling 1 unit in .5 seconds with quadratic acceleration arrives at 4 units per second.

```js
const fps = 24
const {hit, stroke} = F.plunger(ram, {
  name: 'ram meets sprung stop', frame: 120, fps, tip, receiver: stop,
  tolerance: .001, lift: 1, approach: .5, dwell: .08, release: .4
})
const recoil = F.impact({
  frame: hit.frame, fps, speed: 4, mass: 1, load: 3,
  hz: 3, decay: 9, restitution: 0
})
const rest = stop.position.y
function pose(t) {
  stop.position.y = rest - recoil(t).offset
  stroke(t)
}
// Use pose and contacts: [hit] in F.sequence.
```

The impulse models one collision along the direction of travel, followed by a free damped oscillation of the receiver. Speed is positive. Mass and load are the striker and receiver masses in the same units. Restitution ranges from 0 to 1. Use zero for a seated stroke. With rebound, author the striker's separation too. The returned offset and velocity are signed, in scene units and units per second. Apply them to the base pose on every seek. Decay is exponential per second and hz is the damped oscillation frequency. The helper does not solve sustained forces, penetration or subsequent collisions. For a sliding, melting or tearing material, animate the corresponding change in its surface instead.

Inspect each contact's response samples in seq.inspect(). They end at a quarter second or the last frame of the current shot, whichever comes first. Travel measures the receiver anchor's world displacement since contact. Shift measures projected displacement as a fraction of frame height with the impact camera frozen. A null shift means the anchor was unavailable in that view. A moving parent can carry the receiver. A rigid wall can transfer force to another part. Judge the actual motion and consequence in the film.

## Block the film in three passes

When reference movies are available, look at each in motion and lay out a frame per second. Identify the first problem, the mechanical action, the instant the world changes and the last brand image. Write the equivalent beats for the new product. Sketch two different transitions from the consequence of the action. A shared circle is enough for the maths, but the audience needs to see why that particular object comes next. Pick the cut that still makes sense with all the type hidden.

1. **Design the product and its world.** Choose a signature shape, a physical finish and a graphic system. Give the first image a reason to exist before the product appears. Build the shape into the product and draw its artwork on the actual surface. Keep artwork clear of moving hardware. For a cylindrical wrap, width is arc length around Y, centred on +Z. For a flat label omit radius and position it just above the face.
2. **Prove the action.** Give a force a visible source, a point of contact and a consequence. Frame the receiver and keep a fixed reference through impact. Following a falling part exactly can hide the fall. Use fitShot on the assembled product for the pack shot. Its eye is a direction from the centre. Its fill is a fraction of the limiting viewport dimension. Keep sets and stray particles outside that group. With a fixed lens at 31 degrees vertical in 9:16, the width in view is only 0.31 times the camera distance.
3. **Carry the result into the cut.** Reuse the same world for inserts. For a change of set, continue one moving outline into an object with a new function. F.handoff aligns the primary diameter and checks the other. F.cap reads the real top (+Y) or bottom of a closed native CylinderGeometry, including after rotation. F.contour measures a centred local XY face. Supply explicit edges for other axes. Never claim a match from a hidden guide.

### Build a case in the light it will be filmed in

Start with the product at its closest camera distance. Make gaps, joins, fasteners and printed artwork read there. Check the same object under the final wide lens. Preserve the dimensions and mechanism between shots.

```js
const F=ThemesFilm, T=Themes3D.THREE
const rig=F.light(ctx,{cards:{warm:0xffebd6,cool:0xddeaff,angle:.2},
  floor:-.75,span:5,color:0x1c2628,key:[-3,4,2],fill:.72})
const casing=F.shell(ctx.scene,{size:[1.7,1.5,.55],radius:.24,bevel:.025,
  material:F.finish("enamel",0x0a564d),
  slots:[{width:1.2,height:.27,radius:.12}]})
const slider=F.shell(ctx.scene,{size:[.38,.22,.43],radius:.1,
  material:F.finish("brushed",0xe5b562,{relief:.001})})
slider.position.z=.19
// Inside pose(t), with t in absolute seconds
// ctx.scene.environmentRotation.y=.2+.25*Math.sin(t)
```

The outside dimensions include the bevel. By default the front is +Z. For a horizontal plate set `face:"top"`. Size always means X, Y, Z. Slot centres are relative to the face centre. Slot X runs along +X, slot Y runs along +Y on the front and −Z on top. Leave more than twice the bevel width between cutouts and around the rim. The openings pass all the way through the shell. Place the real receiver or cavity behind them.

Choose `F.finish(kind,color,{repeat:[1,1],relief:.002,seed:7})` for brushed, anodized, enamel, textile or paper. This gives a physical material with repeatable roughness and height maps. Check the texture at grazing angles. Reduce relief on small parts or pinched UVs. Use the existing surface function for plain glass or rubber. The optional light cards appear in reflections. Set the key to show the contact shadow. Set up lighting once and animate the environment rotation in pose. If replacing the rig, detach its environment and dispose the returned render target.

### Inspect the joint and the finish before export

Run `F.contactStudies(player,ThemesExample.settings)` or open each `study-*.jpg` from `review-file.mjs --rushes`. In the top row, gold is the first contact mesh and blue the second. The fixed orthographic view looks across the approach. Inspect the tip, seat and separation before, at and after impact. These views isolate the two rigid meshes. They exclude other components, printed overlays, deformations and material effects. A permanent hinge stays seated throughout. Use the stop or switch it operates to demonstrate a change.

When the scene has environment lighting, the lower row shows the same contact frame with reflections rotated −60°, as authored and +60°. Look for a bevel disappearing into the background, a white patch obscuring type or a metal surface losing its contour. Adjust the card angle in setup or the light position, then check the contact in the real movie. These diagnostic angles do not change the authored shot.

### Working example inside setup

The stamp becomes a pressure switch. Its press launches a field from the point of contact. Replace the illustration and effect with the actual product's design and consequence. Use 144 frames at 24 fps with starts 0, 48 and 96.

```js
const F=ThemesFilm,T=Themes3D.THREE,{camera,scene}=ctx
F.light(ctx,{floor:-2,span:6,key:[3,5,2],fill:.35,exposure:.9,color:0x254d40})
const stamp=new T.Group(), unit=new T.Group()
scene.add(stamp,unit)
function disc(parent,r,color){
  const metal=F.grit(F.surface("metal",{color}),{brush:.8,strength:.006})
  const m=new T.Mesh(new T.CylinderGeometry(r,r,.18,96),metal)
  m.rotation.x=Math.PI/2
  m.castShadow=true
  parent.add(m)
  return m
}
const seal=disc(stamp,.9,0xd9a853), key=disc(unit,.28,0xd9a853)
const housing=disc(unit,.91,0x135143)
housing.position.z=-.18
function word(g,w,h){
  g.fillStyle="#f4efcf"
  F.fitText(g,"PUSH",{x:w*.06,y:h*.12,width:w*.88,height:h*.76,weight:900})
}
F.print(stamp,{width:1.25,height:.42,paint:word}).position.z=.092
const field=new T.Group()
unit.add(field)
field.position.set(0,1.22,.25)
const reveal=F.imprint(field,{width:1.7,height:.55,paint:word,from:[0,-1.22,-.2],
  at:3.75,duration:1.6,color:0xffd26a,spread:.9})
const a=F.cap(seal), b=F.cap(key)
const path=F.curve([[0,[.5,.5,.74,-.1]],[2,[.5,.5,.34,0]],[3.7,[.5,.52,.13,0]]])
const pair=F.matchShots(camera,{
  from:{start:0,world:stamp,feature:a},
  to:{start:48,world:unit,feature:b},
  path
})
const play=F.sequence(camera,{frames:144,fps:24,pose(t){
  key.position.z=-.04*Math.exp(-90*(t-3.75)**2)
  reveal(t)
},shots:[
  ...pair,
  {start:96,world:unit,shoot:F.lens(camera,{eye:t=>[6-t,.9,7],aim:[0,.35,0],fov:32})}
]})
ctx.frame(play)
```

Use `...pair` directly in the sequence. Each insert aims down its own face normal. Place the last path key well after the cut. A key ending exactly on the edit can flatten the incoming speed and cause a reversal during repair. A cylinder rotated toward the camera still uses cap in local space. If a contour exceeds the mesh bounds, measure the part again. The face stays front-on even when the part rotates. Use this for planar graphic matches. For oblique moves, retain the authored lenses with `follow` and `handoff` as below. Inspect the entire silhouette, reflections, occlusion and type. A perfect edge match can still look like a jump.

For a real throw, create a trajectory once and sample in pose. For example, `const arc=F.flight({from:[0,1,0],to:[1,.1,0],at:1,duration:.6,bounce:.2})` and `part.position.fromArray(arc(t))`. Use a common parent space, Y up, with the end at the part centre on a horizontal receiver. Rebounds are vertical with no sliding. Match gravity to scene units. The printed field is art-directed motion, separate from ballistic travel.

To keep your moving cameras, give each shot its own `shoot` function and a `handle` in seconds. Pass the same fps as the sequence. The camera orbits into the shared view, follows the path through the cut and returns to the second lens. Only the middle of the move needs to be face-on.

```js
const movingPair=F.matchShots(camera,{
  fps:24,path,blend:.3,
  from:{start:0,world:stamp,feature:a,shoot:stampLens,handle:1.2},
  to:{start:48,world:unit,feature:b,shoot:unitLens,handle:1.6}
})
```

Keep the feature visible in both handles. Match the direction of travel and apparent growth or shrinkage to the shared path. Leave more than two frames on each side and allow extra time for a large angle change. Check the whole move at speed for backtracking, a sudden zoom or a trip through the housing. The join metrics cover the cut itself. Inspect the approach and the release separately.

### Feed paper, ribbon or tape from a roller

Attach the feed to the outlet. Local −Y points down the strip and +Z faces the camera. The free end reveals the bottom of the texture first. Use a double-sided material when the reverse is visible. The printed area grows with exposed length, preserving the spacing of the artwork. Use the same length for the roller rotation.

```js
// In setup, with an existing outlet group, printed material and roller
const strip=F.feed(outlet,{width:.9,length:2,material:paper})
const advance=F.curve([[1,0,0],[2,.6],[3,2,0]])
// In pose(t)
const exposed=Math.min(2,Math.max(0,advance(t)))
strip(exposed,s=>.3*Math.exp(-5*s)+.7*(s/2)**3)
roller.rotation.x=-exposed/rollerRadius
```

The function receives distance from the outlet in local units and returns the tangent angle in radians from −Y toward +Z. Use the time of the last release to add a damped flutter. Keep the outlet fixed. Inspect a side angle to see the bend. This is a prescribed shape. It does not model collisions or fabric dynamics.

For a cut from the bent paper to a full-frame print, use `strip.feature` with `F.follow` on the paper shot. On the incoming shot use `match:F.handoff(strip.feature,F.contour(flat,width,length/4))` for a centred flat print of the same dimensions. The live contour tracks the full width halfway down the exposed sheet and the middle quarter of its length. Finish the feed before the cut to keep the image registered. Check both axes. If the bend foreshortens the art, look squarely at the paper before the cut.

### Check the images before a full export

If a perfect speed match still jumps, check the visible shape. At the last outgoing and first incoming frames the inspector casts rays just inside each measured rim. A foreground floor or prop can hide half the incoming shape. Lift the subject, clear the set or choose a different outline. These probes are advisory. They skip transparent surfaces, thin overlays, material arrays and instanced effects, and cannot detect every obstruction.

Run `ThemesFilm.rushes(player,ThemesExample.settings)` and open every returned JPEG data URL in `image`. Each row is a shot's first, middle and last frame. A question mark flags a low-contrast image. A sample with seekChange changed on repeat seek. Check rotation increments, stale visibility and other dependencies on earlier frames. Check for cropped type, missing products, floor intersections, repeated compositions and motion with no visible result. Repair and repeat. In a source checkout with Chrome, run `node packages/three/creative/review-file.mjs path/to/index.html fresh-output --rushes` for trusted local projects. Inspect rushes-*.jpg and rushes.json. These are authored samples. Remove the flag and choose a new directory to check the actual movie at speed.

## Carry one move through different worlds

Before building the timeline, draw a three-beat cause and effect. What familiar object sets the problem? What contour on it can become a working part of the product? How does using the product change the world from the opening? Design the actual silhouettes, scale and materials on both sides. Vary the rhythm. A long pullback, a loaded pause before impact and several quick reactions can all belong to the same film. Avoid resetting every camera curve at each edit.

Use settings with controls:[] if there are no sliders. Supply start frames in settings.shots for the player. Register one sequence with frame. Set every animated property in pose at absolute seconds, including visibility on both sides of a cut. The solver samples times out of order, so avoid accumulating transforms, allocating new meshes or firing events in pose.

### Author a shared path

In setup, given two groups clock and dial with centred front rims facing +Z, replace the sample points with opposite ends of each real rim. Both edges run left to right. Use one curve across the join. Its values are centre x and y in viewport fractions from top left, projected length in frame heights and clockwise angle in radians. A portrait frame at 9:16 is .5625 frame heights wide. The path controls framing. The base lenses still control perspective and parallax.

```js
const F = ThemesFilm
const a = [clock, [-1,0,.1], [1,0,.1]]
const b = [dial, [-.6,0,.2], [.6,0,.2]]
const path = F.curve([[0,[.5,.5,.84,0]], [2,[.5,.47,.42,0]], [4,[.53,.42,.24,0]]])
const wide = F.lens(camera,{eye:[0,.1,4],aim:[0,0,0],fov:32})
const hero = F.lens(camera,{eye:t=>[.12*(t-2),.1,3],aim:[0,0,0],fov:28})
const seq = F.sequence(camera,{fps:24,frames:96,
  // Each world owns all of its props, dust and decals.
  shots:[
    {start:0,world:clock,shoot:F.follow(camera,wide,a,path)},
    {start:48,world:dial,shoot:F.follow(camera,hero,b,path),match:{from:a,to:b,blend:.5}}
  ]})
frame(seq)
console.log(seq.inspect())
```

Derive settings.shots from the same frame numbers used for the actual shots. The review compares these to seq.inspect().starts. A stale list can put whole rows of a proof on the wrong side of an edit. Use separate scene groups as world roots. The sequence shows only the current world after pose runs. Unlisted shared lights and sets stay live. A shot with no world hides all listed roots. Avoid nesting one world inside another.

### Repair existing lenses

Keep the existing shoot functions instead of wrapping them in follow. Add only match to the incoming shot. For analysis alone set repair:false inside match. Omit match for a deliberate contrast. The solver measures the last two outgoing frames, extrapolates centre, log length and angle through the first two incoming frames and reconnects to the incoming lens over blend seconds. Allow blend plus two frames before the next shot. The solver adjusts roll, zoom and view offset. Use a centred perspective camera with no lens shift. Keep both endpoints in the depth range and the edge broad enough to read. For a moving subject place the endpoints on it, not a stationary parent.

Inspect cuts[].before and after for gap and velocityJump in frame heights, log size and radians. Negative size rate means a pullback. Read warnings and slopes for the *whole* recovery. A flat exit needs a curve through the cut. A reversal or spike needs closer base framing, more time or a shared path. Check the projected edge is actually visible and has the same visual meaning. The solver cannot establish occlusion, change perspective to match two shapes, fix an incorrect model or make a stationary camera feel motivated. Inspect consecutive decoded frames and replay at 1×. The local review-file host records these measurements under sequences in review.json.

### Check a second visible contour

A circle viewed obliquely can have the right width and the wrong height. For a matching silhouette set match.crossCheck to {from:oldVerticalEdge,to:newVerticalEdge}, using the same local endpoint format as the main edge. Use a perpendicular diameter or another feature away from the first. The sequence measures this second edge through the corrected camera without fitting it. Inspect cuts[].crossCheck.gap and velocityJump. A warning indicates a centre jump over .02 frame heights, absolute log size gap over log(1.1) or angle gap over .1 radians. These are inspection cues. Change the incoming viewpoint or stage the turn before the join. A deliberately different shape may be appropriate.

### Place real surfaces before directing the camera

For a centred push button, use one stroke to select the mating faces, seat the assembly and time its response. Add the tip to the moving group and mount the receiver separately before setup. Axis points away from the receiver in the moving group's parent space. A front button travels out along +Z even if its cylinder was rotated into place.

```js
const {hit,stroke}=F.plunger(buttonGroup,{
  name:"release",tip:buttonCap,receiver:stop,axis:[0,0,1],
  frame:96,fps:24,tolerance:.002,approach:.4,dwell:.14,release:.75,lift:.08
})
// In sequence options use contacts:[hit]. Set the receiver pose first.
function pose(t){ indicator.visible=stroke(t).applied }
// Use the receiver as the live target in the contact shot.
const insert=F.lens(camera,{eye:[1.2,.7,2],aim:hit.b,fov:32})
```

This works when both rigid meshes expose a centred face perpendicular to travel. Set their orientation before calling plunger and preserve that alignment. For a hole, off-centre contact or oblique mechanism, use explicit anchors.

For a missed contact, inspect offsetWorld from seq.inspect().contacts. This vector points from A to B in world units at impact. Check the anchors in the impact pose first. A point on a rolling sphere rotates with it. Transform the contact point into sphere-local coordinates at impact. Keep the working edge attached during approach, follow-through and release. For a one-time alignment use F.seat(assembly,[tool,tip],[receiver,target]). For a press use the same anchors to drive the motion and the transfer. Coordinates are local to each part. The assembly moves along an axis in its parent's space. Set its rotation before sampling and keep the face flush throughout contact. The receiver must be independent.

```js
const hit={name:"print",frame:96,a:F.anchor(die,"bottom"),b:F.anchor(paper,"top"),tolerance:.002}
const strike=F.press(stamp,{...hit,fps:24,approach:.4,dwell:.14,release:.75,lift:1})
// In sequence options use contacts:[hit] and this pose function.
function pose(t){ ink.visible=strike(t).applied }
```

`F.anchor(mesh,face,u,v)` raycasts a rigid mesh in its own axes once during setup. Use top, bottom, front, back, left or right. Offsets default to zero at the bounding box centre. Use X and Y on front/back, X and −Z on top/bottom, Z and Y on left/right. A hole can return no surface. A contact behind a surface warns that the approach ray hits stock first, even when the points meet. Check the insertion end and the receiver opening. This probe samples one line on each rigid part and can miss collisions off that line or flag deliberate insertions. A rotated plane still uses its local front. For a raised die measure the actual raised mark. Pose the receiver before calling strike. Time the consequence from the same frame.

Use `F.interactionProofs(player,settings,[seq.inspect()])` or read `take.interactions` on a captured film. Each image shows a quarter second before and after contact plus the adjacent frames. The middle row keeps the crop fixed at impact. The last row shows the opening, one second before, half a second and two seconds after, and the final frame. Read those pictures without the shot list. Describe what changed and which part caused it. Compare the actual surfaces, the force and the receiver's response. Check that the tool stays attached to the mechanism. A passing gap test can still describe two invisible or misplaced anchors. The preflight proof samples the authored scene. The captured take uses frames decoded from the actual export. Compare both, including any camera changes during contact. With the local review command, open contact-*.jpg and contacts.json beside rushes-*.jpg. After export, use action-*.jpg or take.interactions[i].action.image for up to 24 consecutive decoded pictures. Look for a short compression, sliding contact, rebound or discontinuity between the five samples. The recorded end frame is exclusive.

Inspect contacts in seq.inspect() for gap, connected and onScreen. Also check the frames leading into contact and following the release. These are point tests. Check the rest of the surfaces for penetration, verify the floor height, and verify the visible consequence is legible at playback size. F.turned revolves around Y. Rotate the entire assembly about X by π/2 to point its Y axis toward +Z. Keep attached details in the same coordinate system.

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

Copy product-film.offline.html (product-film.html in the plugin's starters directory) and replace window.ThemesExample. The example demonstrates a cap engaging a spindle. Design a different mechanism, action and shot structure for your brief. Inspect product-film.js separately. The classic scripts are 1.0.0/core.js, 1.0.0/three.js, 1.2.1/stage.js, 1.8.0/film.js and your scene in that order. Use 1.8.0/themes.d.ts for signatures.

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
