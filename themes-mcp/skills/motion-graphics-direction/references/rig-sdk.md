# How to construct a motion rig

Default to named createControlRig inputs for custom animation parameters. Promote their curves from child scenes. Never encode unrelated values in Position X/Y or a layer name. See [named animation controls](../../themes-mcp/references/project-architecture.md#named-animation-controls) for the native panel, keyframes and binding example.

Use [programmable effects](programmable-effects.md) for custom SkSL, multipass sampling, procedural geometry, Python frame caches and a searchable local template library.

**Working from a reference or outside the checkout?** Follow [render, inspect and revise](rig-review.md) for installed-plugin project I/O, native playback and a visual comparison after each change.

Use the [local JS module](../scripts/rig-sdk.mjs) and [six executable studies](../examples/rig-studies.mjs) from this skill. Node or Bun can import the module directly. The result is ordinary editable Themes Fields JSON. A saved cut needs no JS callback. Check the target runtime with `themes_animation_discover` for each unfamiliar field, its units, inputs and limits. The [path rig notes](path-rigs.md) explain guide selection and named shortcuts.

In the checkout, run `bun run themes-rig` and import `rig, applyRig` from `scripts/story-cut/rig-sdk/index.mjs`. In Bun, `const next = await applyRig(doc, r.build(output))` applies the graph and its saved sliders together. Use `readProject` and `saveProject` from `scripts/story-cut/project-file.ts` with the original media. Avoid unpacking SQLite or hand-writing graph edges. An unfamiliar operator fits into the same graph via `r.node(kind, op, {source,...})`.

For keyed sliders use `r.build(output, {animatePanel:true})` and pass the entire result to `applyRig`. To verify a saved panel in the checkout import `evaluateRig`. Call `const {instances, diagnostics} = await evaluateRig(doc, rigId, tick)` before and after a `keyRig` edit. A raw evaluation of the ink layer misses owner overrides. Keep the panel and check the resolved bindings. For text and artwork also render an actual frame.


## Distort type and vectors

Shape the exact copy with `r.text("North West",180,{width:720,tracking:-3})`. This creates live Inter Bold glyphs in a point run. Skia shapes the spaces and kerning **before** fitting the horizontal advance to 720 px. The height follows the font size. Width excludes outer ink bearings. Keep `x:"x+offset"` and `y:"y+offset"` to preserve spacing and line breaks. A constant x stacks all glyphs. For a different width, fit the run again or scale both x positions and scaleX. Use explicit newlines for line breaks, `{wrap:true}` for the original box layout, or `{font:"inter-regular",unit:"word"}` for word motion. Inspect the painted cap height, weight, spaces and counters. For a heavier impression stack a few horizontally offset copies **before** the finish. Avoid closing the counters.

Use `.distort({...})` once on the final painted stream. This processes the transparent ink in layer pixels after drawing and before compositing. It works on glyphs, a painted curve, a grid, artwork from `r.layer(id)` or their shared `r.stack(...)`. Keep clean elements and the background outside the treated layer. The pass clips at the layer edges. A separate treatment needs its own rig. For true geometry edits use `curve.oscillate(...)` before stroking or `items.bindGuide(rest,guide)` to move objects with a curve. Pixel displacement leaves the guide and paths editable and does not move their hit targets.

```js
// On a 960 × 540 sketch. Read and save with rig-review.mjs.
const r = rig(doc,{id:"press",name:"Press"});
const bend = r.number("bend",14,0,50,[],"Wave height");
const drag = r.number("drag",26,0,90,[[0,26],[.45,0],[1,26]],"Smear");
const word = r.text("North West",180,{width:720,tracking:-3})
  .map({x:"x+120",y:"y+150"});
const rule = r.line([[120,370],[840,370]]).stroke(6);
const picture = r.stack(word,rule).distort({
  waveY:bend,frequency:1.3,phase:"-time*.6",smear:drag,mix:.38,
  ink:["#eeeeec","#ed6a21"],front:"1.25-progress*1.5",softness:.18,
  roughness:1.7,grain:.4,streak:.15,dust:.18,scratches:1,seed:7
});
saveRig(input,doc,r.build(picture,{animatePanel:true}),"Press.themes");
```

All numeric settings take numbers, named scalar controls or Fields expressions. Use uniform expressions such as time or control names. The first instance supplies the pass. Omit unused settings.

- Bend across the image with `waveY` in pixels or shear rows with `waveX`. Set frequency in cycles across the layer and phase in turns. Key amplitude, frequency and phase independently. A descending phase moves right or down.
- For wet ink, `smear` is the horizontal radius in pixels at left and optional `smearEnd` is its value at right. Animate both to follow the exposure. `bias` ranges from −1 (trail to left) to 1 (right), 0 is centered. `mix` from 0–1 controls blurred coverage, default .6. Preserve some sharp ink for legibility. Raise `trailGain` from 1 toward 1.6 to fill gaps in dense exposures without increasing the distance. It multiplies the alpha of the smear component (0–4).
- `ink` supplies two sRGB hex colors across the alpha silhouette. `front` is normalized x, `softness` the transition width. Decrease front to bring the second color in from the right. Set `frontEnd` too for a band with a trailing edge. Move both edges beyond the frame for clean holds. Omit ink to keep the source colors.
- `roughness` jitters individual samples in pixels, `tear` displaces occasional rows in pixels. `grain` and vertical `streak` affect the ink, `dust` covers the film plane, each 0–1. `scratches` counts broken vertical lines (0–32). Seed fixes the pattern. By default noise changes every frame. To hold exposures drive `exposure` and motion from the same source-frame control.
- Keep the original rational fps. Use `[r.frameFraction(12), value]` for a key on absolute frame 12, including rigs with a nonzero start. Pass the complete build with animatePanel enabled. Reopen and test a control. Compare the source, first and revision at equal frame indices, including holds and reverse seeks. Check thin lines, extreme deformation, letter collisions and smear outside the silhouette. Older editor builds lack this pass.

### Stagger the letterforms

Watch the width of a counter, stem or crossbar through the turn. If the gap between its edges changes, animate the glyph before adding a trail. Give neighboring glyphs their own clock. A negative delay starts at the last item, positive at the first, zero makes them simultaneous. The clock, delay and optional positive numeric period use the same units. The default clock is time in seconds. `attr_localTime` is signed, and `attr_phase` wraps into [0,1) when a period is supplied. For a hold, pass the same held frame expression to the clock and the film exposure. For a grid pass rank and last expressions for one row.

```js
const delay = r.number("delay", -1.5, -3, 3, [], "Frames per letter");
const amplitude = r.number("stretch", .38, 0, .7);
const letters = r.text("MOVE", 160, {tracking:12})
  .stagger({clock:"time*24", delay, period:24})
  .capture({widthFactor:"1+stretch*cos(6.283185*attr_phase)"})
  .map({scaleX:"attr_widthFactor", x:"x+120+52*(1-attr_widthFactor)", y:"y+140"});
```

Use the actual frame rate. Here 52 is an approximate half advance in pixels. Measure the actual ink bounds for proportional type. The origin is at the left. An explicit scaleX replaces the fitted scale. Verify indices with a temporary index-based vertical offset, especially for spaces and ligatures. For tight lettering, move the boundary between two letters once and use it as the right edge of one and the left edge of the next. Divide each available span minus its gap by the unscaled ink width and subtract the scaled left bearing from the target x. Keep the two outer boundaries fixed. Check the thinnest letter, the direction of travel and the reopened spelling at the peak. Compare against a zero-delay render with identical ink settings.

### Use a measured signal

Fit the fewest independent drivers that explain the move. A driver may be position, orientation, exposure, a count or a custom measurement. Verify its units and bounds against the pictures. Generate dependent artwork from those controls so editing a driver changes all its followers.

```js
// Import inspectMotion from scripts/rig-inspect.mjs. Use a matching project clock.
const scan = inspectMotion("source.mp4", { focus:["x"] });
const keys = r.signalKeys(scan.rows[0], "x", {
  map: x => x * 960, tolerance: .75
});
r.number("leader", keys[0][1], 0, 960, keys, "Center X");
const result = r.build(r.grid(1,1,{w:40}).map({x:"leader-20"}), {animatePanel:true});
```

`signalKeys(rows, nameOrReader, options)` accepts any scalar in row.values or a function such as `row => row.values["rim.light"]`. It uses source milliseconds. Set `originMs` to the source time corresponding to composition zero for an excerpt. Use `period:360` to unwrap degrees, `mode:"hold"` for discrete states, and `tolerance` in mapped output units to reduce keys with bounded error at measured samples. For mixed motion, set `mode: row => jumpAfter.has(row.index) ? "hold" : "linear"` where `jumpAfter` contains the last exposures **before** hard changes. This keeps both sides of each interpolation change during compression. Check discrete identities separately from continuous size or position. Confirm the direction at angle wraps. Missing measurements throw unless you deliberately choose `missing:"hold"` after a known value. A missing span can hide a reversal. Inspect it before accepting a hold. Split cuts into separate windows and check coverage, stride, gaps and reopens. Never drive a control from an unverified correlation.

### Stretch adjacent shapes

Use `stretchSpans` when one interval expands as the next contracts. Follow the two edges of each mark in consecutive frames. Equal displacement means translation. Changes in their separation indicate stretch. If only the fringe moves, measure the sharp core again before deforming it.

```js
const row = r.grid(4, 1, { w: 80, h: 60 }).stretchSpans({
  widths: [80, 80, 80, 80], edges: [0, 90, 180, 270, 360],
  gap: [8, 8, 24, 8, 8], offset: 300,
  clock: "time*24", period: 24, delay: -1.5, amplitude: 30,
});
```

Supply 2–16 instances in index order. Use one unscaled visible width per instance, optional `bearings` from each local origin to its first painted pixel, and one extra edge. For vertical travel use `axis: "y"` and measure heights. Each shared edge reserves half its gap on each side. The first and last edges stay fixed relative to the offset. Amplitude is limited by the narrower adjacent slot. Pass uniform controls for amplitude, delay, offset or clock. Set the clock to the actual frame rate for delays in frames. Negative delay starts at the high-index end. Verify both directions and zero delay.

For live type, render an index probe before entering widths. A space may occupy no painted instance. In that case leave it in the text and reserve its distance with a wider gap. Remeasure after changing words or fonts. Compare the dry forms at the crest and return before adding trails.

### Directional ink trails

Watch which end resolves first, when the direction changes and how much ink survives between stems. Time the pull independently of the color boundary. A receding color can cross a trail that still moves the other way. Fit the new wording first. Compare an early pass, the strongest pull, both turns, a repeated frame and the cleanest pose.

```js
// Place the source first. The same method accepts live type or painted vectors.
const pull = r.number("pull", 0, -1, 1, [[0,0],[.25,1],[.56,-1],[1,0]]);
const load = r.number("load", .72, 0, 1);
const type = r.text("East West",180,{width:720}).map({x:"x+120",y:"y+150"});
const prints = type.inkTrail({
  dx:"-116*pull", dy:"-3*pull", density:load, falloff:.6, samples:5
});
const ink = prints.distort({
  smear:"65*(1+pull)", smearEnd:"65*(1-pull)", bias:"-.84*pull",
  mix:.48, trailGain:1.3, roughness:4, grain:.45, streak:.18
});
```

`inkTrail` lays 1–16 copies behind the original in composition pixels. Positive dx points right and positive dy points down. Use numbers, named controls or per-item expressions for dx, dy and density. Density sets the sum of copy opacities (0–1), independent of sample count. Overlap still composites normally. It replaces opacity on the copies, so drive density to zero when the source fades. Falloff is a fixed exponent from 0 (even) to 8 (concentrated near the face). Start with 4–6 copies. Add samples only if the trail shows steps. Stack artwork before the single final distortion pass. Keep the total instance and node budgets in view.

If the whole word fades equally, vary trail density by position, e.g. `"load*clamp(.7+(.5-x/960)*pull,.15,1)"`. To increase density without closing counters, shorten the radius on the resolving side and add a faint cap-height underprint behind the letters. For a tall mixed-case setting, lift selected lowercase glyphs as you scale them vertically so their baselines stay aligned. Check both the new copy and a replacement word. [Measure the rendered result](rig-review.md#compare-ink-and-smear).

### Frame keys and holds

Separate the file frame rate from the changes in the artwork. A 59.94 fps recording can show an irregular sequence of two or three identical poses. Retain the file rate. Measure the frame where each new pose first appears. Follow one visible driver through those changes, then evaluate all its followers from that driver. Keep expressions that should freeze off the continuous `time` clock.

```js
// Absolute composition frames. Use the first visible frame of each pose.
// The value stays at 0 through frame 4, jumps to 1 at 5, then ramps to 2 at 10.
const keys = r.frameKeys([[0, 0], [5, 1, "linear"], [10, 2]], "hold");
const pose = r.number("pose", 0, 0, 2, keys, "Pose");
const moving = r.text("Move", 110).map({ x: "x+80+pose*60", y: "y+90" });
const ink = moving.distort({ grain: .4, seed: 4, exposure: pose });
const result = r.build(ink, { animatePanel: true });
```

`r.frameKeys(samples, mode)` converts absolute frame numbers to the rig's local fractions using the exporter clock, including a nonzero start frame. Modes are `"linear"` (default) and `"hold"`. A third item on a sample overrides the outgoing interpolation. Pass the returned keys to `r.number` or replace an entire saved track with `keyRig(doc, id, {pose: keys})`. Use increasing frames. Preserve the end of a ramp before a pause, then use one hold key at that boundary. Inspect the two neighbors of every change and reverse seek to a held pose. During a pause the uncompressed frame hashes should repeat if every layer holds.

On an animated Bézier or mask, use `r.morphGuide("rail", poses, {interpolation:"hold"})` with the same frame numbers as the scalar tracks. Use `[frame, points, "linear"]` for an individual outgoing glide. The editor interpolates path vertices, so the builder inserts the matching pose on the last displayed frame before a jump. Edit both copies when adjusting a held section directly in the editor. An adjacent change needs no extra pose. Only hold the driver if the artwork actually pauses. Retain the original easing during continuous motion.

The native limit is 128 morph keys per path, including inserted hold boundaries. For longer tracks the builder removes identical interior poses of a continuous hold. It compares all anchors and tangent handles, keeps both boundaries and rejects tracks that still exceed the budget. Fit continuous motion with fewer guide poses and measure the in-between frames. A signed-distance field can change abruptly at a small mask, so inspect the first and last visible marks.

To fit a densely tracked, continuously moving guide, supply `maxError` in composition pixels, for example `r.morphGuide("window", poses, {closed:true, maxError:1})`. The SDK inserts poses at the largest interpolation errors, checking anchors and absolute Bézier handle endpoints at the original sample times. If the 128-key limit prevents that accuracy, the error reports the remaining deviation. Check the visible cells near the edge before accepting a looser tolerance. Use separate sections for held poses. Omit `maxError` to retain the authored timing.

### Winding a gradient stroke

Start with `guide.curl({progress, radius, taper, side:-1})`. Progress is the released fraction from .001 to 1. Keep the native guide live and paint the gradient by normalized arc distance after winding. If the open stroke matches but a tight coil hides the wrong end, adjust these optional controls independently.

```js
const along = r.number("slip", 0, -.1, .1, [], "Along guide");
const across = r.number("lift", 0, -.1, .1, [], "Across guide");
const rate = r.number("turns", 1, .6, 1.5, [], "Winding rate");
const wound = guide.curl({
  progress, radius, taper, side: -1, samples: 160,
  turnRate: rate, settleAlong: along, settleAcross: across, settleAngle: 2.3
});
```

Offsets are signed fractions of the full guide length in its local tangent and normal directions. They ease in from zero at the join over `settleAngle` radians of winding. Rate multiplies the turn angle. These artistic adjustments can change the painted length. For a length constraint keep rate at 1 and both offsets at 0. Compare the joint, outer diameter, inner tip, color order and exposed root at the tightest roll. Then move a handle, release fully and scrub back.

### Keep a moving assembly editable

- Paint first and then map opacity. `.paint(fill)` resets opacity to one. For marks at the crossings of a rotating grid use the same pivot, angle and line length for each line and its marks. Intersect each column with the row and hide the mark after it leaves either finite segment. Test the first and last count change.
- The vector and image instance limit is 256 per stream, including intermediate copies. The final path limit is 4,096 vertices including holes. Count all repeats, glyphs, outline passes and marks before rendering. Use dotGrid for sprites. The SDK catches oversized static grid stacks. Still render the result to check data-dependent counts and shaped glyphs. For film wear prefer built-in dust and scratches. For many echoes of the same word, group paths on one source shape, hide the source paint, and use `r.layer(id).repeat({count:20,stepX:0,stepY:0})` before placing the copies along the guide. Paint far copies first and put the solid face last. For custom outlined letters keep counters as holes. Check a single source in the renderer before multiplying it. Use `.distort` once at the end for a shared warp.
- If a frame must hold, use one keyed exposure clock for every moving layer, including separate dust or crease layers. Verify the hashes from `rig-render.mjs --frames` for both frames. A nearly identical MP4 frame can hide a moving fleck.

- **Revealing a pattern inside a mask.** Sample the field at each shape’s center before changing scale. Check whether a primitive starts at its corner or its center. Map animated positions before `.field(mask)`, then drive both scale axes from inward distance with a clamped falloff. Paint first and map opacity last. For a four-corner diamond made with a closed equal-edge polyline, use five samples in `.stroke(0, [0,0,0,0], 5)`. The closing sample repeats the first point. Four samples make a triangle. For an axis-aligned unit-scale rectangle positioned by its top-left corner, call `.field(mask).scaleFromCenter(49, 64, "max(.0001,clamp(-attr_pathSigned/40,0,1))")` with its unscaled width and height. This compensates the corner while the mark shrinks about the sampled center. An optional fourth argument sets vertical scale separately. Paths drawn around their origin can use scaleX and scaleY directly.
- **Gradient grids.** Capture the cell size from the nearest guide once at the center, then repeat the artwork into color strips. Sampling the field on each strip bends the square. Start with 24 strips per tile, and increase only if banding is visible. For tiny cells, check the minimum visible size and avoid a constant seam overlap larger than the entire cell. Inspect both the peak bend and return after editing the guide.
- **Separating glyphs.** Inspect a highly staggered pose and a changed word at 4×. Check the space between neighboring letters, especially overhanging letters, dots and descenders. If an isolated streak travels with the wrong letter, try slight positive tracking while retaining the fitted width. Recheck the letter centers. For stubborn pairs split before the overhanging glyph, translate the second run to the measured join, then stack the two runs before applying one selector. Check the join on a flat pose and at maximum separation. Do not erase marks in the exported movie.
- **Distressed titles.** Inspect the incoming edge and outgoing edge separately. Anchor both to the same held clock as grain. If the gaps in mixed case leave a moving trail too thin, place a faint strip at cap height beneath the text inside the treated stream. Key its opacity to the smear and retain open counters. A single ink interval cannot show a returning band on both sides at once.

## Shade a solid in space

Use `sweep` on an ordered spine. Compare a neutral render first. Fit the silhouette, crossing order and camera before adding finish. The bundled renderer and matching editor support these options. Older engines ignore material attributes.

```js
const rim = r.number("rim", 1.8, 0, 3, [], "Bevel width")
const strip = spine.sweep({
  radius:4, extrude:[0,0,-76], color:[1,1,1,1],
  sideColor:[.76,.003,.002], bevel:rim, bevelSteps:4, bevelEdges:"front", faceAmbient:1,
  bevelColor:[.52,.52,.52], ambient:.38, gloss:.12,
  contact:.45, contactSoftness:5
})
```

- **Bevel** rounds the long edges of an extrusion, or both ends of a tube with `cap:"flat"`. Width is in pixels and clamps to fit. Use 1–8 bevelSteps, usually 3. Keep a cylinder's first and last spans at least twice the bevel width. Give an extrusion one front color and an optional sideColor and bevelColor. Front is the guide face at zero extrusion. Side includes the back. For cylinder caps, the curved wall uses sideColor. Use opaque linear RGB or RGBA with alpha 1. The light shades each finish. Inspect the inner bend and rim at full size. A duplicate face can cover the bevel. Use faceAmbient:1 for a bright graphic front with directional walls. When strips meet, bevel only exposed edges. Use bevelEdges:"front" on the face at the guide, "back" at the offset copy or "both" (default). For flat cylinders front is the final station and back is the first. Set bevel to zero where edges butt together.
- **Soft contact** belongs on the receiving sweep. Start at `contact:.55, contactSoftness:6`. Contact controls proximity darkening from 0 to 1. ContactSoftness filters that shading and received cast shadows over 0–32 image pixels while respecting depth breaks. Scene softness controls the light's penumbra in world units. If the crossover has two dark lines, turn down contact and inspect the cast shadow alone. At a cusp that pinches, split the stations into two ranges meeting at the turn with overlapping round caps.
- **Spatial gradients** vary across the actual surface, even within one large triangle. Use `gradient:{type:"radial",space:"world",from:[480,260],to:[710,260],colors:[[1,.15,.9],[.35,.01,1],[.05,0,.55]],power:1.4}`. Pass 2–4 opaque linear RGB stops. Spacing defaults to equal. To keep a bright face and a narrow rim, repeat the bright color and use `positions:[0,.78,1]` for three stops. Supply one strictly increasing number per stop, starting at 0 and ending at 1. Positions apply after power. Use linear for a directional ramp or radial for distance from the first point. Power above one expands the first color. Use XYZ endpoints for depth. World coordinates are before camera projection. Local follows layer transforms. Screen stays fixed in output XY. A gradient replaces face color. Explicit sideColor and bevelColor override it on those surfaces. Endpoints, stops, power, contact, softness and bevel width accept numeric controls or expressions. Keep values consistent within a single sweep.
- **Multiple solids** can share one ordered station stream. Set groupSize to the station count of each solid. For disks or pillars make two stations per center. Use a single shadow pass and move the same guide for all members. For a group of spheres use a short nonzero Z span and round caps, with a radius driven by the group index. Two identical XYZ stations collapse. Budget the total station and vertex counts before choosing sides. For unfilled rings use closed strokes. For a surface that rotates in depth, define the two long-edge centers in XYZ and the extrusion offset, and animate a shared scene camera. Inspect short edges and silhouette breaks from both sides. Use `samples` only on curves. Item streams already contain their samples.

```js
const pillars = r.dotGrid(2, 6, {size:1})
  .capture({n:"floor(index/2)", end:"index-2*floor(index/2)"})
  .map({x:"160+125*attr_n",y:"270"})
  .sweep({groupSize:2, z:"-60+60*attr_end",radius:48,sides:36,
    cap:"flat",bevel:2,sideColor:[.015,.01,.28],ambient:.85,
    gradient:{type:"radial",from:[480,270],to:[840,270],
      colors:[[1,.16,.88],[.14,0,1]]}})
```

For a group of spheres use two stations per sphere with the same XY and a short Z span. Keep the default round caps. Capture the center and radius once per pair. A radial XY ramp centered on that pair follows a moving ball. A shared world ramp across the group makes the bright region stay put as balls move in and out of it. Check both large and small spheres against the inner rim, particularly at maximum compression. Keep contact shadows separate from painted bands.

When matching winding strips, solve the camera on the flat frame, then measure the visible length, radius and pitch at both ends of the curl. Compare the amount of flat material before and after the turn. Use the same source frames for every driver. For a weave, track a distinguishing color at each crossing. Inspect ingress, closest approach and release at the central cusp. A high silhouette match can hide a depth reversal there. Keep long repeat chains within the count limit by nesting one strip of stations and a second repeat for the strip count.

For perspective matching, subtract target, rotate yaw then pitch then roll in degrees. Multiply rotated XY by zoom × focal / (focal − rotated Z), then add output center and pan. Keep the receiving plane close to the size of the visible frame. Large, tilted rectangles can hit the coverage limit. Animate one driver, then check an unseen camera or light edit. Compare first and final renders at the same exposure and inspect adjacent frames on the return.

## Share depth, cast shadows and animate a camera

Use `r.scene("studio", options)` once on the camera rig and `r.scene("studio")` on each other rig in the **same composition**. Build each with a unique rig id. The scene takes only opaque sweeps and planes. They can intersect, move through each other and cast real directional shadows between layers. For one rig, call scene once and return `r.stack(wall, strand, other)`. Use the [offline renderer](rig-review.md) on the saved project.

```js
// After importing readRig, saveRig and rig as in rig-review.md.
const base = readRig("Sketch.themes")
const back = rig(base, {id:"paper", name:"Receiver"})
back.scene("studio")
const wall = back.plane({z:-90, color:[.9,.88,.84,1]})
saveRig("Sketch.themes", base, back.build(wall), "Wall.themes")

const doc = readRig("Wall.themes")
const r = rig(doc, {id:"wire", name:"Studio"})
const orbit = r.number("orbit", 0, -35, 35, [], "Camera yaw")
const darkness = r.number("shade", .38, 0, 1, [], "Cast shadow")
r.scene("studio", {yaw:orbit, pitch:"6*sin(time*1.57)", focal:1600,
  zoom:1, light:[-.45,-.65,.85], shadow:darkness, softness:4})
const cable = r.line([[180,170],[720,380]]).sweep({
  radius:30, z:"45*sin(time*3.14)", color:[.02,.22,.88,1]})
saveRig("Wall.themes", doc, r.build(cable), "Result.themes")
```

- For a projected grid, fit the corners first, then check the small marks independently in the same frames. Use x right and y down. Apply yaw, pitch, then roll. Positive yaw brings the right side closer, positive pitch brings the bottom closer, and positive roll is clockwise. With positive focal length the scale is `zoom * focal / (focal - z)` after rotation. Fit repeating row offsets, sizes and directions in the plane before projection. For a sweep use four RGBA channels or a color port.
- The camera looks toward negative Z. Use degrees for scene yaw, pitch and roll. Sweep roll and orbit angle use radians. Aim at `target:[x,y,z]` (default composition center at Z=0), then `pan:[dx,dy]` in output pixels. Zoom is a positive multiplier. Focal 0 gives an orthographic view. For perspective, keep every rotated vertex below 98% of focal distance. Scene projection and light override local sweep settings. Animate numeric values with Fields expressions, controls or keys.
- Light points toward the source in world coordinates. Move it sideways to read height from the shadow offset. Set shadow 0–1, softness 0–40 in world pixels and bias near 1. Increase bias for self-shadow speckles. Reduce it if contacts detach. Each sweep defaults to cast and receive. Use `cast:false` or `receive:false` selectively. A plane defaults to receive only and fills the comp at Z=0. Extend x, y, w and h past the frame for camera moves. Keep its Z behind the lowest back surface.
- Keep the camera rig active throughout. The top active member composites the group. Put flat artwork, titles, masks, blend effects and overlays outside the group. Each unrelated scene or untagged rig has its own depth. Imported models and arbitrary footage do not share this pass.
- Inspect the closest crossing, the widest camera angle and the return in reverse. Change yaw without changing any paths. Check parallax on all members, including the receiver. Render once with shadow zero and once with the light on the opposite side. A shadow should move across the receiver and disappear when the caster is hidden. Check held frames at full size before committing.

## Sweep a real 3D tube, rope, knot or ribbon

For solid moving guides, cables, depth crossings and shaded extrusions use **sweep**. The bundled renderer and matching Themes editor turn these live Fields stations into triangles with parallel-transport frames, normals, lighting and a shared per-pixel depth buffer. No mesh bake or browser code. Older runtimes only see the carrier points. Keep the review and project on the matching runtime.

```js
const radius = r.number("tubeRadius", 11, 2, 25, [], "Thickness");
r.number("spin", 0, -10, 10, [[0,0],[1,6.283185]], "Spin");
const rail = r.path("guide").frame(192); // or r.path(id,{maskIndex:0})
const cables = [[.03,.22,.8,1],[1,.38,.02,1]].map((color,i) =>
  rail.sweep({radius, color, orbit:"tubeRadius*1.12",
    angle:"spin+12.56637*attr_u+"+i*Math.PI,
    z:"45*sin(6.283185*attr_u)", light:[-.5,-.8,.5], ambient:.48})
);
const change = r.build(r.stack(...cables), {animatePanel:true});
```

- For a single strand use `curve.sweep({samples:200,radius:14,color:[1,0,0,1]})`. For a parametric XYZ spine use `r.dotGrid(220,1,{size:1}).capture({u:"index/219"}).map({x:...,y:...}).sweep({z:"...",radius:...})`. Use index/N for closed paths. All stations must stay in path order. Set `closed:true` on each closed sweep. Avoid a duplicate endpoint. Smooth the guide before sampling.
- Radius, z, aspect, roll, orbit, angle, pitch, ink, ambient, gloss, focal and each light component accept numbers, Fields expressions or named scalar ports. Coordinates are pixels, +Z toward viewer, Y down. Angles are radians. Orbit offsets the entire tube around the guide. Roll rotates its cross-section. For ribbons use aspect 0.06 and roll. Sides 3–48 (20 default), cap "round", "flat" or "none". Use a single focal length per group, 0 orthographic or e.g. 1300 perspective about comp center. Keep geometry behind the camera plane.
- Color is linear RGBA. For gradients map red, green, blue on stations before sweep and omit color. Use ambient 1 and gloss 0 for flat ink. For engraved rings set pitch in pixels of 3D path length and ink in 0–1. Keep opaque strokes together in one contiguous stack, with any background, type or shadows outside it. No depth sort. For depth across layers use the same scene name on each member.
- Measure the centerline, width, orientation and which strand comes forward at each fold. A projected offset alone leaves depth ambiguous. Fit Z independently. Leave at least a diameter of separation at crossings. For a knot alternate high and low at successive visits, vary orbit angle separately from the spine height and close on whole turns. Check the exact same crossings before and after a reversal and inspect a thickness change.

### Extrude a stroke in a fixed direction

For a folded sheet or a stroke with a deep side wall use a single oblique rectangular solid. Keep the front edge coincident with its guide. Offset the rear edge by XYZ in composition pixels. Perspective makes the offset change across the image. Key the amount down to zero as it unwinds. Avoid a stack of thin strokes that leaves stripes at wide separations.

```js
const axis = r.path("edge").frame(220);
r.number("amount",1,0,2,[],"Extrusion");
const shared = {radius:6, focal:800, cap:"flat", ambient:1, gloss:0};
const wall = axis.sweep({...shared, color:[.75,0,0,1],
  extrude:["80*amount",0,"-160*amount"]});
const edge = axis.sweep({...shared, z:.2, aspect:.02, color:[1,1,1,1]});
const ink = r.stack(wall,edge);
```

An oblique section has four hard faces and flat or open ends. Supply the same focal length to both sweeps. Roll turns the width axis around the tangent. Use aspect on round or elliptical sections only.

### Track an editable 3D spine from video

Start with `r.path(id)` for existing paths, masks or guide groups. If a driver is missing, track its control vertices in composition pixels. Use `const rail = r.morphGuide("rail", [[0,[[30,60],[120,40],[210,60]]],[24,[[30,60],[120,110],[210,60]]]])` and then `rail.sweep({radius:12})`. Each pose is an absolute composition frame with matching point count and order. Each point is [x,y] or [x,y,inX,inY,outX,outY] with handle offsets in pixels. Pass `{closed:true}` as the third argument for a loop. The hidden shape layer is saved automatically when the graph uses it. Do not also pass it to saveRig. Set closed on the sweep too.

Use reference frames before, at and after changes of direction. Interpolate the unwrapped rotation angle of a coiling path. Blending projected XY halfway through a half-turn can collapse the coil. Check the moving foreground separately from the background. For solid tubes, use measured center coordinates directly. A shading pass often has a screen offset that would shift the whole tube if applied to its centerline.

### Bind several existing strands to an editable guide

Keep an unmodified rest curve. Build a second curve from the visible, adjustable rail. On each **ordered** strand call `strand.bindGuide(rest, rail).sweep({radius:10})`. Each station carries its along-tangent and normal offset into the new frame. For example `{strength:0.5}` as the third argument applies half the displacement. The paths must have matching directions and starting seams. Use the same station order on both rails. Hide the rest guide, then bend the live one and verify every attached strand moves. Preserve attr_u before binding if your expressions use it. Binding replaces path attributes.

### Contact, outlines and moving ribs

Start with a plain sweep. Compare contact silhouettes against the source before adding detail. Use `contact:.8` for depth-based screen-space darkening where an upper fold passes over a lower one. Use `outline:1.5` for a thin dark rim in pixels. Both default to zero. Contact uses the visible depth buffer, so it cannot cast a shadow on another layer. Keep stacks contiguous. Use a broad offset low-opacity guide stroke behind the stack for a paper shadow.

For beaded loops try `{closed:true, ribs:120, ridge:7, ink:.92, lineWidth:2, outline:1.5, contact:.7}`. Adjust **ribs** for a fixed count that travels with a stretching strand. **pitch** fixes spacing instead, rounding the count on closed paths. Choose one. Set **ridge** in pixels to bow each line around the tube toward or away from the viewer. Reverse its sign if the arcs face the wrong way. Use **lineWidth** for the width of the dark line at half intensity. This detail lives on the 3D surface. Overlaying painted disks can reintroduce end caps wherever the depth order reverses. Inspect the closing span at high zoom and play through the tightest reversal.

For two winding strands first check whether one stays still. A stationary rail plus a second path moving around it calls for a single offset. For screen-space offsets use mapped X/Y and derive a companion Z field from the relative direction of the offset and tangent. For a rotating bundle in space use orbit and angle on a shared rail. Keep a real driver underneath any visible guide marks. A traced guide overlay that cannot steer the motion is only decoration.

## Animate round handles

Use `const moved=r.circleTrack("handle",[[0,250,150,80],[20,260,170,54]])` for a flat ellipse. Each sample supplies composition frame, center X, center Y and diameter in pixels. Pass the returned layer in the last array of saveRig. This replaces position and size animation on the copy. Include the first pose and both ends of each hold. Times use the document rate. The source stays editable.

Measure the fixed frame of reference too. For nested tangent circles, use the measured outer center and radius in **both** the guide and the follower math. When they touch on the left, the inner center is the outer left edge plus the current inner radius, with the same center Y. Test a new diameter. Comparing a few pixels near the farthest contact is more useful than judging the crowded end alone.

## Fit changing widths or gaps between handles

Use one **unit sprite per interval**. Give each a positive relative weight. The fit uses the measured arc length on each frame. The width can stretch while the height stays in pixels.

```js
const rail = r.sightline(r.path("start"), r.path("finish"));
r.number("bias", 0, -1, 1, [[0,-1],[1,1]]);
const cells = r.dotGrid(12, 1, {size:1}).fitIntervals(rail, {
  weight: "1.1+bias*(2*index/11-1)",
  height: "24+4*cos(index)"
});
const result = r.build(cells, {animatePanel:true});
```

- For an existing path or mask pass its curve directly. Apply per-item captures before fitting. Use expressions or numbers for weight and height. Expression values below 0.0001 are floored. Fit expects unstyled centered unit dots. For glyphs or arbitrary artwork use `.slide` with their actual advances.
- For **N marks with pinned ends**, fit N−1 gaps. On a straight rail, each gap begins at `attr_pathX-0.5*attr_pathTX*attr_pathScale` and the corresponding Y expression. Reset both scales for the markers and append the final endpoint once. Blend from uniform to weighted spacing by mixing `index/(N-1)` with `attr_spanStart` before interpolating between handles. This avoids a separate sum for each prefix.
- `attr_spanStart` and `attr_spanEnd` are fractions of total length. `attr_pathScale` is the allocated width in pixels. On a bend the widths meet in arc length. Check the silhouettes at tight turns and at the closed seam. Test min/max weights and a changed guide after reopening.

For a horizontal gradient across each cell, use square unit sprites and repeat the fitted row in place with `{count:steps, columns:steps, stepX:0, stepY:0}`. The cell index changes fastest. Capture `u` as `(floor(index/cellCount)+0.5)/steps` with numeric counts substituted. Offset each strip along the tangent by `(attr_u-0.5)*attr_pathScale`. Its width is the allocated width divided by steps plus a small measured overlap for antialiasing. For an ellipse multiply the height by `sqrt(4*attr_u*(1-attr_u))`. Test both ends of the color ramp, the widest cell and a subpixel joint. A strip layout approximates a continuous fill.

## Project dots and wire meshes

Use one coordinate system for the guide and the point where you measure falloff. A screen-space rectangle crossing a tilted card stays rectangular on screen. For a mask painted onto the card, measure in card coordinates before projecting. Check the near and far rows separately.

A circle becomes an ellipse under a local transform. Start with centered unit dots. After projecting their centers, supply the screen displacement per unit along each local axis, (a,b) and (c,d), in Canvas order. These can be expressions. For perspective they vary by row and column. For example, with u and v in card space and positive perspective denominator:

```js
const projected = r.dotGrid(9, 9, {size:1})
  .capture({u:"index-9*floor(index/9)-4", v:"floor(index/9)-4"})
  .capture({z:"1/(1-0.08*attr_v)"})
  .map({x:"480+50*attr_u*attr_z", y:"230+28*attr_v*attr_z"})
  .affineDisk({a:"50*attr_z", b:0, c:"4*attr_u*attr_z*attr_z",
               d:"28*attr_z*attr_z", diameter:0.6});
```

This replaces rotation and both scales while retaining each center. The projection is local, so large dots near a vanishing point can still drift. Keep the denominator away from zero. For a true disappearance also set opacity to zero. The minimum axis scale is 0.0001.

For wireframes compute positions and visibility once on a shared grid. Capture a row number before filtering. Use `grid.range("row", i, i).curve().stroke(2, rgba, samples)` for each contiguous line and stack the results. Repeated RGBA values share nodes within a rig. Split disjoint visible runs so a stroke cannot bridge hidden points. Test near tangency and give an entirely hidden row two distinct offscreen samples if it would otherwise collapse.

## Weave strands along a spine

```js
const n = 96;
const strands = r.path("guide").frame(n).strands({
  samples:n, count:4, radius:12,
  phase:"attr_u*6.2831853+time*0.8",
  depth:"3*sin(attr_u*18.849556)"
});
const ink = r.stack(
  strands.map({scaleX:16,scaleY:16}).paint([0.04,0.03,0.02,1]),
  strands.map({scaleX:12,scaleY:12}).paint([0.85,0.8,0.72,1])
).sort("depth");
```

Use the actual point count before repeat for `samples`. Phase is in radians and radius in pixels. A custom spine can pass `nx:"-attr_dy", ny:"attr_dx"` from a captured tangent. A zero normal holds the center. Each point retains `attr_strand` (zero based), `attr_strandAngle`, `attr_front` (−1 to 1) and `attr_depth` (base depth plus front). Choose the sign from a real crossing. A base depth difference greater than two keeps the front bundle clear of the rear one.

For tightly packed beads the painter can expose a full circle where depth reverses. Draw the body as a continuous tube and add open seams in its local tangent frame. Use unit sprites from `strands`. Pass the number of points across **all** strands before any filter. For a four-strand trefoil use a base depth such as `2.3*sin(3*attr_u*6.2831853+phase)`. Align its extrema to the actual crossings.

```js
const rim = strands.map({scaleX:30, scaleY:30})
  .paint([0.03,0.02,0.02,1]).capture({depth:"attr_depth-0.54"});
const body = strands.map({scaleX:25, scaleY:25}).paint([0.78,0.72,0.65,1]);
const seams = strands.beadSeams({points:4*n, diameter:30, lift:0.44})
  .paint([0.03,0.02,0.02,1]);
const tube = r.stack(rim,body,seams).sort("depth");
```

Each seam uses seven short oval sprites. Keep the rim behind nearby faces and lift the seam above them. At crossings leave more depth between the bundles than the combined offsets plus the two strand radii in depth units. Check thickness extremes and twist in both directions. Use a small offset shadow between the two bundles for contact, separate from the shadow on the paper. Start at low density when tuning. A high instance count can slow interactive preview.

Paint cast shadows first. Sort all bead outlines, faces and highlights together, once. Keep equal-depth passes in drawing order. For a closed path, match the end phase and avoid double painting the seam. Inspect a full turn for isolated round caps where depth reverses. Adjust phase or the shared depth profile if caps march over a crossing. Preserve shading at the back of the tube even when the front looks too dark.

## Bound a live driver before projecting it

If a handle should stay within a circular range, limit the point used by the graph. Keep its original layer editable. Supply numbers or Fields expressions. A negative animated radius collapses to the center.

```js
const rim = r.path("rim");
const pole = r.dotGrid(1,1,{size:1})
  .atCenter(rim).capture({cx:"x",cy:"y"})
  .field(rim).capture({rad:"attr_pathLength/6.283185307"})
  .atCenter(r.path("pole"))
  .clampRadius({centerX:"attr_cx", centerY:"attr_cy", radius:"attr_rad"});
```

For a wire sphere, apply this to both poles before deriving depth. Divide the centered coordinates by the radius, then use `sqrt(max(0,1-u*u-v*v))` for depth. Generate the wire samples and intersection marks with the same projection. Start each loop on the hidden side to avoid a chord across the visible face. A filtered curve needs at least two points. If an entire loop can disappear, keep valid geometry and hide its paint. Test a pole outside the rim, an edge-on pose, and a smaller rim on a saved copy.

## Aim and measure between live handles

Repeat uses of a plain path and its center share geometry. Reuse a single handle variable for masked paths. When approaching 128 nodes, branch after the common measurements and vary only the final paint or offset.

For a line between two editable dots use `const rail=r.sightline(r.path("a"),r.path("b"))`. Use `rail.stroke(1)` to paint it. For more targets, `r.sightline(origin, east, west, north)` chooses the closest center each frame. Supply symmetric closed handles. A tie selects the first and an exact overlap falls back to the positive X direction. This heading works without an atan2 expression.

- Use `marker.follow(rail,{progress:0,spread:0})` to aim local +X at the target. For a centered mark next to an endpoint use `marker.offsetFrom(a,b,{along:0,normal:50})`. It derives the perpendicular from the two live centers. A nearest-point normal can point down the rail near a tip. Positive normal is clockwise in canvas space. Use opposite signs for a pair. At coincidence the fallback axis points right. For offsets from a curved interior use a path field.
- Where two segments meet, average their **unit** tangents and normalize again to bisect the turn. Check that short segments do not lose influence. At a reversal choose an explicit fallback. Inspect frames on both sides of a nearest-target switch.
- For a disk filling the space between finite segments, project both endpoints of each onto the other segment. Pick the shortest connector, center the disk at its midpoint, and use its length as the **diameter**. Handle crossings separately with zero gap. Judge both contacts at extreme angles.

## Animate wave crossings

Use [waveCrossings](../examples/path-composition.mjs) for marks riding the intersections of a moving window and a changing wave. The window, wave and artwork stay editable. Read the original at both reversals before choosing keys. Measure cycles from left to right, including half cycles. Measure amplitude from the centerline to one crest. Match the starting trough or crest before tuning rotation.

```js
import { waveCrossings } from "./examples/path-composition.mjs";

const result = waveCrossings(doc, {
  baseline: "axis",                  // open path, or [[60,270],[900,270]]
  boundary: "window",                // closed shape, or {layerId:"matte", maskIndex:0}
  marker: "badge",                   // existing artwork
  frequency: 3.5, amplitude: 94,
  frequencyKeys: [[0,3.5],[0.25,4.5],[0.5,1.5],[0.75,2.5],[1,3.5]],
  amplitudeKeys: [[0,94],[0.18,42],[0.37,138],[0.6,62],[0.82,135],[1,94]],
});
```

In the checkout import `waveCrossings, applyRig` from `scripts/story-cut/rig-sdk/index.mjs` and run `await applyRig(doc, result)`. Pass the full result so the animation survives. Animate the window transform on its original layer. Hide the source badge and baseline paint to avoid duplicate ink. Keep the window visible if it belongs in the design.

- **Hold or sweep.** For abrupt changes at the turn, hold the old count through frame N−1 and key the new one at N. Divide both frame numbers by the full frame count. In the 295-frame study the counts change at 75, 148 and 221. The reference holds its amplitude. Omit amplitudeKeys to match it. The example above deliberately animates both.
- **One moving curve.** `axis.oscillate({frequency,amplitude,phase,profile})` accepts numbers or scalar controls. Frequency is 0–32 cycles along the guide (0–12 on the waveCrossings panel), amplitude is pixels along its normal, phase is degrees and profile 0 gives a cosine. On a left-to-right horizontal guide phase 0 starts low, 180 starts high. Increasing profile rounds the crests. Use `.wave({wavelength,...})` when spacing must stay fixed in pixels as the guide grows.
- **Live contacts.** Feed the same deformed curve to the stroke and `art.crossings(wave,window,{align})`. Use align 1 to follow the local tangent or 0 to stay upright. For layered marks, pass a builder `marker: (r, attach) => ...` and attach each part separately. Rotate local offsets around attr_pathX/Y by attr_heading times followSlope. Stacking the parts before crossings would cycle through parts at successive hits.
- **Check the limits.** Keep both vertical edges inside the baseline and the amplitude below half the window height for exactly two contacts. Additional intersections create additional copies. Touching without crossing creates none. Check the frame on each side of a reversal and scrub back after moving the window. Verify real marker artwork in a native render.

## Change an existing animation

Choose `r.build(output, {animatePanel: true})` when building a custom rig with keyed sliders. Otherwise the keyed channels stay on the ink layer. For a saved panel, edit only the requested inputs on the owner. In the checkout import `keyRig, applyRig` and use normalized times within the saved range. This replaces a whole track. Keep any keys you still need.

```js
const next = await applyRig(doc, keyRig(doc, "crossings", {
  amplitude: [[0, 94], [0.3, 22], [0.65, 0], [1, 94]],
}));
```

Reopen the result with its media. Compare frequency keys before and after, then check that the two marks turn level when the wave flattens. For a single constant use one key at 0.

## Local waves and soft masks

Measure the original guide once. Let each closed mask contribute zero at its edge, rising smoothly to its gain over the inward falloff in pixels. Overlaps add. Negative gain subtracts. Use a layer outline or `r.path(layerId, {maskIndex: 0})`.

```js
const masks = [
  {curve: r.path("zone"), falloff: r.number("softness", 48, 1, 150)},
  {curve: r.path("accent"), gain: 0.5},
];
const ripple = r.path("rim").oscillate({
  closed: true, masks, frequency: r.number("cycles", 16, 1, 32),
  amplitude: r.number("height", 10, 0, 50), speed: 0.6,
});
const output = ripple.stroke(4);
```

Use `closed: true` on loops. Fractional counts blend neighboring whole counts so the seam stays joined. Speed is turns per second from time zero. For changing speed key phase in degrees, using the accumulated travel. For a gradient, use closely spaced `ripple.samples(count).map(...)` with overlapping dots and compute colors from x for a stationary wash or attr_pathU for a traveling ramp.

For other effects use `items.inside(masks).map({scaleX: "1+2*attr_inside", scaleY: "1+2*attr_inside"})`. Clamp attr_inside to 0–1 for a union with capped strength. An open stroke needs a closed region for signed distance. Use `guide.frame(128).curve(true)` to join its ends for measurement while keeping the visible stroke open. Test outside, at each boundary, inside both and after separating the masks again.

For staggered rows, start with centered sprites. Give odd rows half a step of horizontal offset. Apply the field after staggering and scale around each center. This also works beyond the 256 vector limit of `r.grid`.

```js
const dots = r.dotGrid(18, 7, {size: 8, x: 38, y: 59, stepX: 50, stepY: 50, staggerX: 25});
const grow = "1+4*clamp(attr_inside,0,1)";
const ink = dots.inside(masks).map({scaleX: grow, scaleY: grow});
```

## Project a handle onto a rail

```js
const rail = r.path("guide");
const { probe, hit, reveal } = rail.project(r.path("handle").center());
const dot = hit.map({ scaleX: "16", scaleY: "16" });
const stroke = reveal().stroke(8);
const result = r.build(r.stack(stroke, dot));
```

Supply **one** point sprite. Use `center()` on a symmetric circle or rectangle, or use a point with an explicit position. The probe stays at the cursor. The hit lands on the finite rail, clamped at both ends. Both retain `attr_pathTX`, `attr_pathTY`, the normal, distance and `attr_travel`. Use that same measurement for the label, line and art. For a closed contour pass `{closed:true, seam:0.25}` to project, with the seam measured in arc fractions. Test crossing it in both directions. The end is exact and the intervening path is sampled. For a rigid card, offset its center by half its **rotated** extent along the contact normal. Check both sides, a vertical line and both ends.

For a number grid, select one glyph or vector per cell using `floor(5.99*clamp(attr_pathWeight,0,1))` and `.range("level",i,i)`. Check the cell count and transformed corners through the largest rotation. For an animated readout, derive the digits from one rounded percentage. Reopen and render the actual glyphs before trusting their metrics. A graph-only check cannot establish that the text paints.

### Keep a face against a moving contour

Use the direction from the projected hit back toward the controlling pin for a square resting against an edge. This can differ from the path tangent near a corner. `hit.contactFrame(pinX,pinY)` returns a function taking (across, toward) offsets in pixels. Positive toward points at the pin. Positive across is a clockwise quarter-turn from that axis in screen coordinates. The path normal supplies a fallback at exact contact. Pass numbers, expressions or named scalar controls.

```js
const pinX = r.number("pinX",420,0,960), pinY = r.number("pinY",80,0,540);
const pin = r.dotGrid(1,1,{size:1}).map({x:"pinX",y:"pinY"});
const {hit} = r.path("outline").project(pin);
const corner = hit.contactFrame(pinX,pinY);
const face = r.stack(corner(-48,0),corner(48,0),corner(48,96),corner(-48,96)).curve(true);
const ink = face.stroke(5);
```

Test the straight, the curved side, the exact vertex and a pin on the contour. For a visible connector avoid a zero-length path by ending a fraction of a pixel beyond the contact, e.g. `corner(0,-.02)`. If the contact jitters, compare nearby pin projections, reject hits on remote branches, then project the averaged point back onto the curve.

For a row of touching circles or squares, use `fitIntervals` on a unit sprite stream. Set both size axes from `attr_pathScale`, keeping each center on its own station. Change one weight and move the span endpoint. Verify the sum of the radii between every pair of centers and the first and last edges. For a hard shape switch, use a held key with two streams sharing weights and timing. Thin outlines are sensitive to the centerline and stroke width, so compare the joins at full resolution.

## Pin artwork through a turn

Renderer text starts at the paragraph origin. A glyph can have the correct station and still overprint the line. Follow the guide first, offset the station along its normal, then place the local ink center on that station. Supply the final rotation in degrees and scales explicitly. The default rotation is 0 and scaleY defaults to scaleX.

```js
// Closed circle starting at the right and moving clockwise.
const letters = r.text("0123456789", 49).follow(rail, {progress: .05, spread: 1})
  .field(rail).map({x: "x+24*attr_pathNX", y: "y+24*attr_pathNY"})
  .place({anchorX: 15.4, anchorY: 29.5, rotation: "108+index*36"});
```

For a rolling path, substitute the angle used to build each arc. A crossing carries attr_heading. A bare follow does not. These offsets approximate Inter Bold digits at 49 px. Measure a new anchor for other artwork or type. Rectangles and ellipses use half their local width and height for a centered pivot. Sprites already have a centered pivot. Inspect real ink at both extremes and through a quarter turn in a reopened render. Verify that the same edge stays clear when the guide is resized.

## Reuse handles and artwork

- For a magnetic card, use `items.atCenter(handle).field(rail,{orientation:"toward",align:1,drive:"progress",progress:1})`. For a centered square sprite stretched along its local X axis, set length to the measured distance less the contact padding. Move its center halfway toward the projected point. Guard a zero distance before dividing. Check the text separately since glyphs can have different pivots.
- For two steering dots, start with `items.atCenter(a).capture({ax:"x",ay:"y"}).atCenter(b)`. The current origin is B and the stored coordinates are A. Express offsets in the axis from A to B and its perpendicular. A swarm can create a loose response. For timed passes through the center, drive along-axis motion with `sin(phase)` and cross-axis motion with `sin(2*phase)`. Check the direction on each center crossing.
- For individual scalar inputs, `const {x,y,width,height}=r.bounds(layerId)` reads the four live layer bounds sockets. Pass these ports to nodes directly. Avoid editing graph indices after build. For a contour that needs evaluated source styling, use `r.path(id,{geometryOnly:false})`. Keep geometry-only sampling for ordinary guides.
- If the source is a symmetric closed handle, `atCenter` uses the midpoint of opposite stations. It resets rotation. Center the artwork around its local origin before attaching it. For asymmetric artwork choose an explicit pivot.

## Infer the relationship

1. Compare a quiet pose, first contact, strongest response and release. Describe what would happen if the animator stopped moving the handle or dragged it backwards. Continued motion suggests dynamics. The same pose at the same distance suggests a spatial field. Time one cycle before choosing a delay.
2. Name the invariant. A rigid tile keeps its outline. A string keeps its endpoints. A word keeps its reading order. Choose instances for independent objects and a curve for connected geometry. Preserve the original source and its keys.
3. Identify what each item measures. Distance to the nearest contour controls proximity. Arc length measures travel along a path. Index preserves order. A tangent gives heading. Explicit progress lets unrelated properties share one timing curve. Avoid using vertex index for equal physical spacing.
4. Build one branch with exaggerated amplitude. Inspect the guide alone with `r.build(guide.stroke())`, then the resting items, then one driven property. Each build prunes unused branches. Preview these as alternatives against the same base revision. Save only the chosen result.
5. Share one response across related properties. Tune radius in pixels first, then falloff exponent and smoothness. Use softZone near the contour to avoid a sudden direction flip. Add lag, rebound or a pinned spring only after the resting pose works. Tune damping by watching the release.
6. Test a change the reference never shows. Move the source, double an item's width or reverse the sweep. If the effect depends on the original coordinates, find the missing live relationship.
7. Record source times for each reversal, hold and peak. Normalize the **composition** bounds inside a screen recording. Compare at the same times, including the frames before and after each reversal. A flock can reach the right target half a cycle late. A grid can be centered at rest and clipped during rotation. For a row tied to vertices, unequal spans require the actual vertices. Equal arc segments will drift.

## Combine studies

From the skill directory, supply the actual document and an existing open shape layer ID. This example turns the spring's output into the moving guide for a field of needles. Show the guide and needles together to diagnose lag.

```js
import { rig } from "./scripts/rig-sdk.mjs";
export function needles(doc, layerId) {
  const r = rig(doc, { id: "needles", name: "Compass sweep" });
  const kick = r.number("pluck", 60, -120, 120);
  const guide = r.path(layerId).spring({ kick, pinStart: 1, pinEnd: 1, damping: 4 });
  const needles = r.grid(16, 9, { w: 22, h: 4 }).field(guide, {
    orientation: "tangent", align: 1, radius: r.number("reach", 180, 10, 500)
  });
  return r.build(r.stack(needles, guide.stroke(2)));
}
```

| Study | What to borrow | Check |
| --- | --- | --- |
| repel | `r.path(id,{maskIndex:0})` measures a contour. Reverse strength for attraction. | Cross the contour slowly and check both sides. |
| grid | Apply scale, spin and displacement to copies in one field. | Inspect the corners of the largest tile for collisions. |
| anchors | Use `.slide(guide,{focus,gap,scale})` when widths change. | Check order, available length and the seam on closed paths. |
| response | Key progress and adjust x1, y1, x2, y2 to drive several properties together. | Check overshoot at intermediate frames, including opacity limits. |
| spring | Displace ordered samples, then reconnect them. | Compare open ends against the source at peak displacement. Set closed explicitly for loops. |
| orient | Compare tangent, normal and toward on long asymmetric marks. | Look for jumps where two guide segments are equally close. |

## Extend beyond the examples

Before writing a long expression, look for a live geometric measurement. Check the installed operator catalog first. The following methods need `curveRoll`, `curveSections` or `curveCrossings` in the target runtime. A hosted service and a local project can have different versions.

| Relationship | Construction | Failure to test |
| --- | --- | --- |
| A moving end bends the remaining length | `guide.roll({restLength, heading, side})` returns an open curve. It reads both endpoints every frame. Measure the intended straight length in pixels once. Heading is degrees from +X. Optional dx and dy are live offsets in pixels. | A taut line stretches beyond reach. Inside reach, a tangent arc follows a straight lead. Once the lead runs out, the arc can turn at the start. Use side `negative` or `positive` to keep one winding by projecting opposite-side drags onto the baseline. With `auto`, change sides at full extension to avoid a flip. |
| A boundary reveals pieces of a line | `guide.sections(boundary,{strokeWidth,color,opacity,outside})` returns painted paths, one per visible run. Color is linear RGBA. Boundary must be closed. | Check fully covered and fully outside, tangency, a slit narrower than one pixel and a concave window. A continuous piece crossing a closed seam stays one piece. Its attr_endU can exceed 1. attr_startU and attr_endU use the original arc. |
| Contact events carry copies | `items.crossings(guide,boundary,{align,turn})` returns copies in guide order. Inspect attr_pathU, attr_heading in degrees and attr_entering. Turn adds degrees. | The second input must be closed. Touching without changing sides gives no event. IDs follow order and can change when crossings appear. |

Keep an editable source layer even when hiding its paint. On a path layer, edit the last vertex of the selected group. For a gesture, use the group’s morph keys with matching vertex counts, unchanged incoming and outgoing handles where possible, and time in layer ticks. Keep an unkeyed copy for direct manipulation when the demonstration contains keys. Use the returned curve in `.slide()` for lettering and `.stroke()` for the guide. Verify actual glyph metrics and spacing through the renderer at maximum bend and just before and after closure.

For patterned strokes, start with `guide.samples(count)` for evenly spaced points with pathU and path normals. Capture the original arc and normals before a second field overwrites them. Keep phase and color anchored to the source. Project onto the boundary to get signed distance for taper. One option is to reconnect displaced points via `.curve(true)` on a loop, then cut that curve into sections. Sampling alone can miss small intervals. Distinguish clipping a decorated outline from clipping the centerline before decoration.

- Use `r.path(id,{groupId})` for a vector group, `r.layer(id)` for artwork and `r.text(copy,size)` for glyphs. The document-only evaluator lacks glyph layout and artwork streams. Verify these two sources in a render-capable preview. Keep sources in composition pixel space. `r.line([[x,y],...])` builds a new polyline.
- Use `guide.segments(6,{start:0.1,end:0.9,inset:0.04})` for equal distances. Inset removes that fraction from each end of each piece. Stroke and stack the pieces. These are construction parameters. For one animated window pass numeric ports to `.trim(start,end)`.
- For a new parametric shape, sample a normalized coordinate once. For example, declare `r.number("cycles",3,1,8)` and use `r.trace(160,{x:"50+800*attr_u",y:"270+90*sin(6.283185*cycles*attr_u+time)"})`. Open traces include both endpoints. Closed traces omit the duplicate. Use Fields expressions with simple unique identifiers. Use `.capture({phase:"index*0.1"})` before a map to refer to the original phase as `attr_phase`.
- For a missing wrapper use `r.node(outputKind,op,options)` with the discovered native schema. Top-level ports become edges and other values become literal parameters. Use `instances` or `curve` as the output kind for chainable results. Reuse ports within one rig. Stay within 128 reachable nodes. If the measurement itself is missing, report it and isolate a minimal failing example.

## Adapt a path example

Import [pathStudy](../examples/path-studies.mjs) for complete Fields graphs. The sample layout is 960 × 540. Adjust pixel distances, counts, colors and grid origins for the composition. Supply live IDs from the cut. A guide or mask argument accepts a shape layer ID or an object with layerId and the same options as r.path. Use maskIndex for a native mask. Omit unused inputs.

```js
import { pathStudy } from "./examples/path-studies.mjs";
const { operations, panel } = pathStudy(doc, "diffraction", {
  id: "split", guide: { layerId: "line", groupId: "arc" },
  mask: { layerId: "window", maskIndex: 0 }
});
```

Use the same save and verify steps below. For a custom layout import pathStudies and give its functions ports from the same rig. Closed masks gate the examples by signed distance. The rove example measures distance to a small moving target and can also use an open curve.

| Recipe | Live inputs | What to change |
| --- | --- | --- |
| waveform | guide, mask | Sample the guide via frame(count) before measuring the mask. Displace along the retained normal. Change cycles, falloff, speed and amplitude. Keep enough samples to cover the largest circumference. |
| diffraction | open guide, closed mask | Keep the outside white. Give three waves distinct phases inside the mask. Taper them to zero at the boundary. Use arc distance for constant wavelength in pixels. Test the smallest window. |
| autosize | guide | Use slide with fitMode fill for changing length. For ordinary copy use r.text(copy,size).slide(guide,{fitMode:"fill"}). The numeric study changes the glyph as well as the size. |
| rove | guide, moving target as mask | Measure the original stations, choose one glyph per station, restore order, then pack. Leave room for upright digits on vertical turns. |
| aim | guide, artwork layer ID | Point copies of right-facing artwork toward the nearest point on the finite line. Check both sides and both end caps. Use a hidden, tightly framed source. |
| spiral | none | An open procedural curve varies its radius. Use measured advances to fill it. Leave room between adjacent turns at minimum radius. |
| repeller | closed mask | Push interior points through the nearest boundary and add clearance. Dense grids can bunch up at corners or switch sides at the medial axis. |
| lens | closed mask | Pull toward the edge with negative strength. Drive the inside scale separately from signed distance. |
| braid | guide | Animate the projected spine and twist separately. Rotate the offset in screen space through tight folds. Sort both strands and their highlight bands together by depth. Check which strand covers each crossing. This remains a 2D projection. |
| contacts | open guide | Set fitMode centers to anchor the outer centers. Zero gap makes the circles touch on a straight line. Arc spacing on a bend does not solve 2D collisions. |
| coil | open guide | Use `guide.spring({...}).curl({progress,radius:0.14,taper:0.55})`. Animate the fraction lying on the guide from 0.001 (wound) to 1 (released). Radius is a fraction of length. Taper 0 gives constant curvature. Use side -1 for the other direction. Compare tip height before full extension and keep marks spaced by arc length. |

The sliding-anchors preset accepts fitMode too. The default shrink preserves short rows. Fill scales measured advances, word spaces and gaps together. Centers places outer centers on the endpoints. Closed guides use the seam gap. Inspect attr_pathScale for the resulting horizontal scale. Check that the target runtime advertises these options before saving.

## Save and verify

See [complete compositions](../examples/path-composition.mjs) for the difference between solving the geometry and matching the picture. Compare the painted side of a baseline, number of visible turns, stroke profile, color phase and release frame alongside the source. For letters sitting on a baseline, use slide with real glyph advances. Following bounding-box centers can put the whole word on the wrong side.

If both vertices of a straight two-point guide coincide with all handles at zero, the editor rejects empty geometry. Keep the rest guide intact and drive the last point with dx and dy, or retain a small nonzero handle at closure. For a negative-side curl with a horizontal heading, try a horizontal drag across the start and back. Compare positions just before and just after closure. Use a separate raw preview for the unstyled intervals if the art hides a gap.

Read the current revision and full document from the cut or local project. A summary lacks the source layers. Choose a free ID. Frame ranges are start inclusive and end exclusive. Number keys are [fraction of rig duration, value] pairs in increasing order. Use an interior key for a visible final hold.

Preview the returned `operations` in `themes_animation_preview`. Apply via `themes_apply_timeline_operations` at the verified revision. Read back the new revision before applying `[panel]` alone if present. If this second step fails, inspect the existing output before retrying just the panel. By default keyed inputs stay on the Fields layer. With r.build(output, {animatePanel:true}), apply [result.animation] after the panel at the new revision if animation is present. It moves the keys onto the saved controls. Read `themes_get_story_cut.rigControls` before offering static controls via `themes_present_controls`. Preserve keys on revisions.

In local tests resolve `evaluateRelatedLayer(doc,compositionId,layer,tick)` before calling `evaluateVisualLayer` on the result. Compare visible properties at the same tick after changing one slider. Scrub backward, reload, retest a guide edit and check undo. Separately play the full motion at speed. Record which checks actually ran.

In a Themes web checkout use `readProject` and `saveProject` from `scripts/story-cut/project-file.ts` for local .themes copies. Use `await applyRig(doc, result)` in Bun for the graph, panel and any animated panel keys. Render the reopened project with `bun scripts/story-cut/themes-render.ts INPUT.themes OUTPUT.mp4`. A system command that only accepts .adcut cannot verify this format. Check the rendered colors, gaps and visible silhouettes, including a reversed gesture. A changing control value alone is insufficient evidence.
