# Programmable effects in editable Themes projects

Inspect the reference at the onset, peak and release. Identify the operation that is missing. Start with [native tools](rig-sdk.md), including distort, sweeps and live path bindings. For new relationships between shapes use Fields expressions and procedural geometry. For new pixel operations use SkSL. Reserve an isolated Python source for simulations or specialized libraries.

Keep the source artwork live, expose the few controls that explain the motion and try variants on the same frames. Inspect the actual pixels, masks, motion and cost. Revise until the reference holds up at speed. Save a new project, reopen it, change a control and seek backward. Record any differences. A successful compilation alone says nothing about visual fidelity.

## Try a shader

Use Node 22+, FFmpeg and ffprobe with the bundled [review renderer](rig-review.md). The examples use imports relative to this skill directory. Choose unique output paths. Use a project with the correct dimensions and frame clock. For an existing layer use `r.layer(id)` for its source pixels, position the result in layer space and hide the original if needed. Keep the original editable.

```js
import { rig, slider } from "./scripts/rig-sdk.mjs";
import { readRig } from "./scripts/rig-review.mjs";
import { shader, effect, effectLibrary } from "./scripts/effect-lab.mjs";
import { directionalInk } from "./examples/directional-ink.mjs";

const input = "Sketch.themes";
const doc = readRig(input);
const comp = doc.compositions[doc.rootCompositionId];
const r = rig(doc, {id:"print"});
const ink = directionalInk();
ink.controls.trailLength.keys = [[0,0],[0.5,120],[1,0]];
const check = await shader.compile(ink, comp);
if (!check.ok) throw Error(check.message);
const title = r.text("Go There", 120, {width:560}).map({x:"x+60",y:"y+72"});
const build = r.build(r.shader({...ink, input:title}));
const options = {build, rigId:"print"};
console.log(await effect.benchmark(input,[0,12,24,12],options));
await shader.inspect(input,"Alpha.mp4",{
  ...options, pass:1, frames:[0,12,24],
  source:"uniform shader inputLayer; half4 main(float2 p){return half4(half3(inputLayer.eval(p).a),1);}"
});
await shader.preview(input, "Trial.mp4", options);
const comparison = effect.compare("Reference.mp4","Trial.mp4","Trial review");
console.log(comparison);
```

Use complete, time-aligned movies for comparison. Inspect the pair, contact sheets and timing errors. A selected-frame preview concatenates samples and drops gaps.

The editor runs SkSL through CanvasKit on hardware WebGL2 when available. It reuses unchanged artwork across slider edits and keeps intermediate passes on the GPU. A new shader may pause briefly while the driver compiles it. If the preview context fails, the editor retries that frame in software.

Measure playback in the editor with changing parameters and fresh frames. Export and the offline lab still run these passes in software. Check the exported image for small differences in filtering and precision. `effect.benchmark` measures software rasterization and RGBA readback, excluding encoder time. Compare unique frames with repeat seeks to separate render cost from cache hits.

After evaluating the chosen trial, save the implementation and optionally keep its JSON template in a private local library.

```js
await effect.publishToProject(input,doc,build,"Ink.themes");
const saved = readRig("Ink.themes");
console.log(effect.read(saved.visualPrograms["print-fields"]));
const library = effectLibrary("./My Effects");
await library.save("directional-ink","shader",ink,"Distressed typography");
console.log(await library.search("typography"));
const {options:template} = await library.read("directional-ink");
// On another rig, call other.shader({...template,input:otherTitle}).
```

Templates can use `shader`, `proceduralGeometry` or `proceduralSource`. Save JSON settings without live ports, callbacks or cached media. Rebind named inputs per project. Use a fresh slug for each variant. Combine passes or compose geometry upstream. Keep a template experimental until it works on multiple inputs.

To revise code without rebuilding the artwork, pass `effect.revise(saved,"print",newSourceOrPassArray)` as the build on the saved file. Keep the same uniform and sampler bindings. In the editor select the artwork or its control layer. In **Properties → Composite → Effects**, drag a value to preview it or click the diamond to toggle a keyframe. The effect switch shows the input while preserving Mix and its animation. Expand **Shader source** to edit the passes. **Apply shader** compiles every pass before committing a single undoable edit. Open **Nodes** from the effect menu to edit the graph.

### SkSL contract

- Use `source` or `passes: [first, second]` on the final stack of one rig. A pass receives premultiplied RGBA and must return premultiplied RGBA. Coordinates are in composition-sized layer pixels. Linear sampling returns transparent pixels beyond the canvas.
- Declare only the uniforms you need. `uniform shader inputLayer` selects the previous pass, initially the artwork. `originalLayer` always selects that artwork. Supply up to three additional live Fields streams via `inputs: {maskLayer:r.layer("mask")}` and declare `uniform shader maskLayer;`. Without an input, the first pass receives a transparent canvas.
- `uniform float time` is local seconds at the exact sampled tick. `uniform float2 resolution` is width and height. `uniform float seed` defaults to the recipe's fixed 24-bit seed. A control named seed can drive it.
- Each other `uniform float` binds by name to a slider, an existing `r.number` port, a constant or a Fields expression such as `"0.5+0.5*sin(time*4)"`. The first primary instance supplies uniform attributes. Use a named image input for per-pixel variation. Use `slider(value,min,max,keys,label)` for a custom label. SkSL reserves names such as `distance`, so the [ink example](../examples/directional-ink.mjs) uses `trailLength` with the label Distance.
- One main function, up to four passes, 8,192 ASCII characters per pass, 32 panel controls including Mix. Use literal loops of the form `for(int i=0;i<32;i++){...}` with a maximum of 64 iterations. No nested loops, arrays, preprocessor directives or helper functions. The compiler also bounds depth, expanded work, sample calls and image size. Inspect `shader.compile` for pass and line diagnostics. Unsupported shaders fall back to the original artwork with a warning in normal playback. Strict lab previews fail on a rejected pass.
- Use the matching editor and offline plugin. The saved Fields graph carries the versioned recipe on the ink program's Mix control. Use `effect.read` and `effect.revise` to retain bindings. Older renderers cannot interpret these effects.

## Build geometry

Use a JSON expression map or an author-side callback returning one. Only the native Fields graph travels in the project. Nothing executes JavaScript from a saved project. Use `attr_u` for normalized station progress, `time` for local seconds, and `attr_name` for captured attributes. The SDK translates Math constants and function notation to Fields syntax. Use functions supported by Fields.

```js
const guide = r.path("guide");
const ribbon = r.proceduralGeometry({
  inputs:{guide}, samples:256, output:"ribbon",
  controls:{twists:slider(3,0,20),width:slider(80,1,300),speed:slider(1,-5,5)},
  generate:{
    attributes:{lift:"Math.sin(attr_u*Math.PI)"},
    rotation:"attr_u*twists*Math.PI*2+time*speed",
    width:"width*attr_lift", z:"40*attr_lift"
  }
});
```

Use `instances` for mapped transforms, particle positions and attributes. With no guide the source is a generated point stream. Pass `inputs:{instances:existing}` for a time-varying deformation. Use `path` to reconnect stations into a curve, `bezier` with four static XY pairs in `generate.points` for a cubic, or `r.morphGuide` for animated Bézier handles. Ribbon rotation is roll in radians on the native sweep mesh. Use the ordinary SDK for further painting, sampling, stacking or shading. The callback receives **expression strings**, so build formulas with string interpolation. General JavaScript and arbitrary mesh topology are outside this compiler.

## Regenerate a Python source offline

Author a local script that defines `render(data,width,height,time,controls)`. It receives tightly packed, straight RGBA8 bytes and returns the same byte count. Frames arrive in order, and module state can evolve within one bake. Use the supplied time and seed. Keep stdout for frame bytes. Read the reviewed script into the project explicitly.

```js
import {readFileSync} from "node:fs";
import {integer} from "./scripts/rig-sdk.mjs";
import {regenerate} from "./scripts/procedural-source.mjs";
const script = readFileSync("./ink_diffusion.py","utf8");
const source = r.proceduralSource({
  name:"Ink diffusion", runtime:"python", script, dependencies:["numpy"],
  inputs:{artwork:title}, controls:{viscosity:slider(.6,0,1),seed:integer(42)},
  output:{format:"rgba",cache:"frames"}
});
await effect.publishToProject(input,doc,r.build(source),"Source.themes");
await regenerate("Source.themes","print","Baked.themes",{
  image:process.env.REVIEWED_PYTHON_IMAGE_ID, reviewedScript:script
});
```

Run only code you have reviewed. Choose a trusted, locally installed, volume-free Docker image with `/usr/bin/python3` and the listed dependencies. Pass its full `sha256:…` ID from local configuration. Never obtain that authority from a shared project. No image pulls or package installs occur. The runner checks the script against the supplied source, disables network access and host mounts, runs unprivileged with a read-only filesystem, and limits CPU, memory, processes, wall time and output. Only pixels and recipe data go to the process.

One composition-sized artwork stack, up to 120 frames and a single 16-megapixel PNG atlas with sides up to 8192 px are supported. The hidden cache layer, script, dependencies, control bindings, image ID, tick table and hashes travel together. The editor and plugin read the PNG without Python. Before the first bake they show the input. After editing the source or controls, regenerate to a new file. The existing cache stays visible until then. Mix works live between artwork and cache. For a new implementation use `effect.revise` with reviewed Python source, save a new project and regenerate.
