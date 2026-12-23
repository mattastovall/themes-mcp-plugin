# Themes Creative starters 1.2.1

Open a [library entry](library.json) via its preview link or save its offline HTML file directly. The latter contains the player, assets and example source. Search near the end for `window.ThemesExample`. Edit the labels, control definitions or setup function and refresh. No external video, install, local server or account is needed. The public productions have generic labels. Only use authorized artwork and assets.

For an imported recording use `const cues = ThemesStage.onsets(audio)` once in setup with a decoded AudioBuffer. This returns candidate attack times in seconds at 10 ms resolution, with a default 80 ms minimum gap and 0.12 peak-relative rise threshold. Check against the actual notes and adjust by ear for legato, swing, dense mixes and speech. Drive drawing and playback from the same buffer. Use the exact supplied mark and its geometry when working to a brand reference.

For a smaller linked file load the 1.0.0 runtime and 1.2.1 starter as classic scripts. Copy the linked example source into the last script for custom work. Include three.js for 3D only. The player uses the page body for playback and controls. To compose multiple layers or players, use ThemesStage.canvas or Themes3D.mount on your own canvas.

```html
<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><body>
<script src="https://www.themegen.ai/creative/1.0.0/core.js"></script>
<script src="https://www.themegen.ai/creative/1.2.1/stage.js"></script>
<script src="https://www.themegen.ai/creative/1.2.1/kinetic-typography.js"></script>
<script>
ThemesExample.settings.labels.title='PLAY|IT|LOUD'
ThemesStage.open(document.body,ThemesExample).then(p=>window.player=p)
</script>
```

Canvas setup receives g, controls, labels, width, height, frames and fps. Return a draw(seconds, frame) function and optional AudioBuffer named audio. Use absolute time for deterministic seeks. Keep randomness seeded and allocate geometry, images and audio once. A custom slider calls player.change with a patch on every input event. Use player.seek(frame), player.play(), player.pause(), player.export({start:0,end:24}) and player.dispose(). Frame numbers are zero-based and end is exclusive. PNG works on a clean canvas. WebM needs WebCodecs. Browser audio starts on Play.

Check the first frame, seek backwards, change each parameter while paused, reset, edit and reload, reopen offline and decode an exported clip. Compare adjacent frames at shot boundaries. Keep private services, saved revisions and hosted rendering in Themes. Never bundle credentials or signed links. See [types](themes.d.ts) and [licenses](../1.0.0/LICENSES.txt).

# Themes Creative 1.0.0

Write ordinary JavaScript in an HTML file. Open it from disk and refresh after edits.
The first two classic scripts provide the canvas and Three.js APIs. Use core alone for 2D.
Load physics.js only for Rapier. Add recipes.js to use prebuilt scenes.

```html
<!doctype html>
<meta charset="utf-8">
<canvas id="preview" style="height:70vh"></canvas>
<label>Rotation <input id="turn" type="range" min="0" max="6" step=".01"></label>
<script src="https://www.themegen.ai/creative/1.0.0/core.js"></script>
<script src="https://www.themegen.ai/creative/1.0.0/three.js"></script>
<script>
const T = Themes3D.THREE
async function start(){
  const slider = document.getElementById('turn')
  const player = await Themes3D.mount(document.getElementById('preview'), ctx => {
    ctx.studio()
    const tin = new T.Mesh(new T.CylinderGeometry(1,1,.55,160),
      Themes3D.material('foil','#687587'))
    ctx.scene.add(tin)
    ctx.frame(t => { tin.rotation.x = ctx.controls.turn + .3*Math.sin(t) })
  }, {fps:24,frames:120,controls:[{name:'turn',min:0,max:6,value:1}]})
  slider.value = player.values.turn
  slider.oninput = () => player.change({turn:slider.valueAsNumber})
  player.play()
}
start()
</script>
```

## Ready to edit

Each example has a linked file and a self-contained download. Save the offline HTML itself and open it in a browser with WebGL2. All geometry, timing, shaders and control definitions are local. Find the settings and sceneSetup function near the end. No installer, server, build or MCP round trip is needed to edit the scene. Scripts are executable code. Use trusted source and never include tokens or private signed links in portable files.

- [Gravity Switch](../1.0.0/gravity-switch.html) · [Offline](../1.0.0/gravity-switch.offline.html)
- [Heist](../1.0.0/heist.html) · [Offline](../1.0.0/heist.offline.html)
- [Product](../1.0.0/product.html) · [Offline](../1.0.0/product.offline.html)
- [Physics](../1.0.0/physics.html) · [Offline](../1.0.0/physics.offline.html)
- [Types](themes.d.ts) · [Optional controls CSS](../1.0.0/controls.css) · [Licenses](../1.0.0/LICENSES.txt)

## APIs

- Themes.canvas(w,h), bytes(input), image(input), font(family,input) accept or create browser-native assets. Inputs can be File, Blob, ArrayBuffer or data URL. Remote URLs need browser CORS permission. Embed owned assets as data URLs for offline use. For local files use a file picker. Pass GLB data as assets keyed by name, then await ctx.element(name). Use self-contained geometry, textures and animations.
- Themes.timeline([{start,end,draw}]) returns a function of seconds and extra arguments. Active clips run in order with elapsed seconds, progress and the extra arguments. End is exclusive. Themes.composite(ctx,image,{x,y,width,height,rotate,alpha,blend,filter}) draws layers. Themes.type(ctx,text,{size,family,weight,align,color,leading,x,y,maxWidth}) draws multiline type. Rotation is in radians.
- Themes.layers.mountScene(root,spec,{onChange}) uses the plugin's editable layer model. Themes.controls.mountControls(root,spec,{standalone:true,onChange}) mounts a form. Load controls.css and set data-controls-theme="dark" for those panels. Themes.mountArtwork supports a separated raster foreground. Themes.shorts.draw(canvas,look,frame,frames,phase) provides eight hand-authored styles at 30 fps. Look names are the keys of Themes.shorts.renderers.
- Themes.mix([{input,start,offset,gain}],duration) renders stereo audio offline in seconds. Themes.movie(canvas,{fps,frames,draw,audio}) awaits draw(frame) before each timestamp. Audio is an optional mixed AudioBuffer. For Three.js use player.export({start,end,mp4,audio,signal,progress}). Default WebM uses VP9 and optional Opus. MP4 requires browser AVC and optional AAC encoding. Browser codec availability varies. Themes.download(await Themes.png(canvas),'still.png') saves the current frame.
- Themes3D.mount(canvas,setup,options) returns a player. Use player.change({zoom:1.2}) on input for a defined control. Built-in $light and $angle adjust light intensity and orbit. Use seek(frame), play(rate), pause(), dispose(). Write absolute transforms from time for reproducible seeking. Use ctx.frame((seconds,frame)=>...) for animated controls. Setup runs once. Read control values inside callbacks. Use ctx.random() only for seeded construction. Physics replays when scrubbing backward.
- Themes3D exposes THREE r166, defineScene, studio lighting through ctx.studio, curve, fly, rail, spline, random, cloner, field, detail, mannequin, humanoid, material, particles, distribute, horizon and motionRecorder. Load [physics.js](../1.0.0/physics.js) before ctx.physics(). Load [recipes.js](recipes.js) after [three.js](three.js) and use Themes3D.recipes[name] as setup with the corresponding example settings. The HTML examples also include editable setup source.
- For optional hosted work, call themes_scene_inspect for the module equivalent and the complete contract. Use themes_scene_create, edit, preview, render, analyze, present and publish for pinned revisions and sharing. Hosted functions use imports from three and @themes/three and a default export. Replace browser file inputs with owned Elements. Keep authentication, persistence, inference, private media retrieval and publication on the service. The hosted backend additionally supports TypeScript, inspection passes, checkpointing and path tracing.
