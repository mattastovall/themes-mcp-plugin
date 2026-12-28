# Original films inspired by a reference

Default to an original interpretation, including when asked to recreate a style. Only an explicit request to match a timeline permits the separate private matching workflow. Never release the reference or its timeline. Treat the original movie and all derived review data as private.

## Separate review and creation

The reviewer works locally outside the creative folder. Run node scripts/reference-film.mjs listen MOVIE EXCERPTS. The output is four short, randomly named and shuffled stereo impressions. Confirm the model hears audio with a blind check. Supply the creator with the product brief, unordered qualities such as material, tempo and contrast, and the impressions as listening inputs only. Do not forward the original URL, movie, source shots, frames, timestamps, sequence, copy, full soundtrack, earlier renditions or detailed reviewer logs. If the creator already saw them, start with a clean creator context. In a single context avoid viewing the source and use an independent reviewer for comparison.

The creator invents the premise, art direction, copy, camera path, order, cadence and sound motif. Keep a new score independent of the supplied impressions. Choose dimensions and duration from the brief. Submit themes_sdk originalFilm with listened and shots containing start, end, uses (geometry, photography, footage, graphics or type), optional recorded. All times describe the new film only. Save originalReview as decision.json. Do not mix originalFilm with referenceFilm.

## Direct the film from one shared beat sheet

Read compelling-scripts, visual-pacing, pacing-and-rhythm and audiovisual-emotion together. Write the last image first and name the opening question it answers. Choose one person, a desire, a concrete obstacle and an action that can change it. Plant a visual detail or sound that returns with a different meaning.

Give each original beat an ID and range. In that same row write the choice or discovery, what proves it onscreen, the landing word if any, the change in feeling, where the eye should travel, why the camera moves and the sound or quiet that motivates the next beat. Keep the sheet local. Use cinematic-choreography and visual-attention for the handoff, pacing-and-rhythm for anticipation and release, and editorial-intelligence to test a simpler cut.

Read adjacent rows with “because” or “therefore” between them. If they could swap places without changing what the audience understands or feels, rewrite or combine them. Reserve the strongest contrast for the decisive turn. Leave time for its consequence before the brand. Review the export muted for the visual argument, audio alone for the emotional arc and together at 1× for sync and clarity. Revise the weakest link and check its neighbors.

## Character continuity

Choose a real sequence for the person whose choice drives the story. Review the original takes together before cutting. Keep a separate local sources.json per role containing only approved shots of the same performer. Check distinctive clothing, hair, hands, setting, props and their changing state. Match screen direction, eyelines and action phase, allowing deliberate changes that the viewer can follow. If coverage runs out, use a neutral object insert or restructure the action. Do not pass another person's hands or reaction off as the lead's.

Mark each recurring lead shot with character set to an anonymous role such as "artist" in originalFilm.shots. Use one principal role per shot. Tag at least two appearances. Leave unrelated cutaways untagged. For motion footage, draw actual changing JPEG frames during the shot. After author, run this locally with reviewer-approved manifests.

    node scripts/studio-assets.mjs cast OUT/result.json artist=ARTIST/sources.json

Additional roles use additional role=manifest arguments. This checks each tagged shot separately for draws from the approved media on at least half its frames, conflicting roles and at least three distinct images for moving shots of three frames or more. It cannot identify people or see whether an image was obscured. Keep the log local. Inspect review/cast-*.jpg in shot order and review the action around each join in the actual movie. Reject a hidden performer, an unexplained substitution or a prop change even if the hash check passes. Repair and recheck the return and adjacent shots.

## Source assets

- For full-bleed photos use node scripts/studio-assets.mjs photos-hd OUT ID... with 1–20 selected numeric Pexels photo IDs. This reads actual JPEG dimensions, requires at least 1920×1080 and limits working width to 2880 without upscaling. Verify the subject, crop and permission for the intended use. Keep sources.json private.
- Find authorized local live action with node scripts/studio-assets.mjs videos ROOT "phrase". Use node scripts/studio-assets.mjs footage ROOT OUT selection.json with [{"id":"rush","name":"city.mov","start":1,"length":1.5}]. Choose 0.125–5 seconds per selection. Inspect the 1280×720 center crop. Only use independently approved sources. Never pass the reference or its derivatives. Keep the source movies and manifests outside the project bundle.
- Inline selected 24 fps JPEG frames in filename order as footage:{rush:[base64jpeg,...]} alongside photos and sounds in ThemesStudio.load. Draw the returned footage.rush.frame(seconds) with drawImage. Time clamps at both ends. Use 2–420 frames per reel with 420 total across reels. Use different sections for longer work. The film receives no clip audio or movie container.
- For small images run node scripts/studio-assets.mjs photos OUT "public phrase" 8 to source Openverse StockSnap CC0 candidates. Only send generic search terms. Review the sheet, source license and suitability before use. Avoid implied endorsements. Keep sources.json local and separate. No acceptable photos means report missing coverage.
- Run node scripts/studio-assets.mjs sounds ROOT "terms" to search authorized local WAVs and node scripts/studio-assets.mjs trim ROOT OUT selection.json with [{ "id":"lever","name":"lever.wav","start":0,"length":0.4 }]. Audition the actual recording. Preserve attack and room decay. Mix recorded texture, designed tones and quiet, checking peaks and loudness. Keep licensed stems local.
- Inline scripts/studio.js with SDK core, three and stage. Use const rig=ThemesStudio.rig(renderer,scene,{intensity:1,seed:7}). Use rig.finish("chrome"|"resin"|"brushed"|"enamel",overrides) for MeshPhysicalMaterial and rig.turn(radians) to move the environment. Bevel real edges, give transparent parts thickness and nearby objects to reflect, set cast and contact shadows. Inspect grazing reflections and highlight rolloff through motion. Call rig.dispose() on teardown.
- await ThemesStudio.load({photos:{key:jpegBase64},sounds:{key:wavBase64}}) returns images and clips. ThemesStudio.place(stereoBuffer,clips.key,seconds,{gain,rate,pan,offset,length,fade}) mixes a recording before mastering. Embed only approved media for local work. Never put the supplied listening clips in code or assets.

## Movement inside the frame

Start with a fixed viewpoint. Name the visible action, the point of contact and what continues moving afterward. Use actual moving clip frames for human action. Check the action at normal speed before adding a camera move. Choose the editorial relationship for each beat.

- For continuous action, identify the last incoming and first outgoing pose. Carry gaze, screen direction and action phase across the edit. Use a sound bridge to connect spaces. ThemesStudio.take(reel, [[0,0],[0.6,0.35],[1,1]]) returns a function of output seconds that samples the corresponding source seconds. Use ascending output times. Adjacent segments share speed, with a stop on reversal or a repeated source time. Intentional holds and reversals are possible. Retiming samples existing frames. It generates no in-between poses.
- For parallel action, use ThemesStudio.panels(g,[left,right],{axis:"x",weights:[2,1],gap:6}). Supply a decoded frame for each lane and paint the gap background first. Use "y" for stacked lanes. Size changes crop around the center. Time each action independently and swap attention on a gesture.
- For a graphic cut, use ThemesStudio.matte(g,frame,(mask,w,h)=>{mask.font="900 160px sans-serif";mask.fillText("LISTEN",30,h/2)}). Paint an alpha silhouette in the callback. Movement inside type, a hand-drawn reveal or a moving silhouette can carry the idea. Preserve the reading window.
- For secondary motion, build one emitter per contact with ThemesStudio.burst({seed:7,count:30,speed:500,gravity:900,drag:1,angle:-1,spread:0.8,life:0.6}). Call it with seconds since impact. Draw the returned x,y offsets relative to the contact position, using alpha and vx,vy for trails. Units are pixels, seconds and clockwise radians from horizontal. Choose the force and lifespan for the material. Skip particles when nothing has been struck.

For a style comparison, hold footage and sound constant. Compare direct cuts, parallel action and graphic treatment. A finished story can stay in one style or change grammar with the stakes. Check muted readability, actual motion within each shot, sync and visual continuity independently.

## Camera and surface motion

Inline the offline core, three, stage, creative/1.8.0/film.js and scripts/studio.js in that order. Use a perspective camera at zoom 1 with no transformed parent. Sample a single rail in absolute seconds. Pass {through:true} as the third rail argument to enter and exit at the adjacent segment speed. The default eases the first and last poses to rest. Interior keys share tangents. At a reversal the affected component eases to zero. Aim is a world position. Yaw, pitch and roll use radians with zero yaw facing the subject from positive Z. Use unwrapped angles and keep pitch inside ±π/2. Vertical FOV is in degrees.

```js
const shoot = ThemesStudio.rail(camera, [
  {t:-1, aim:[-1,0,0], distance:8, yaw:-0.8, pitch:0.2, fov:36},
  {t:1, aim:[0,0,0], distance:5, yaw:0, pitch:0, fov:32},
  {t:3, aim:[1,0,0], distance:3, yaw:0.65, pitch:-0.15, roll:0.08, fov:28}
])
const strip = ThemesStudio.ribbon({width:5, height:2.8125})
scene.add(strip.mesh)
const shape = ThemesFilm.curve([[0,[0,0]], [1,[1.2,0.3]], [2,[4,0]]])
function draw(t) {
  shoot(t)
  strip.update(footage.rush.frame(t), ...shape(t))
  renderer.render(scene,camera)
}
```

Use independent foreground, subject and background depths so translation creates parallax. The rail interpolates distance and projected frame height logarithmically. For a dolly zoom hold distance × tan(FOV / 2) constant at each key. To maintain a pullback across a cut, check projected size and its rate of change on both sides, including subject motion. Sample the same visible edge at frames −2, −1, 0 and +1 with ThemesFilm.project and pass those samples to ThemesFilm.join. For a bending edge use the current vertex positions. Review the rendered movement too.

The sheet accepts a decoded image, live action frame or a canvas of original art. It center-crops to cover. The center stays anchored while positive bend brings both edges toward the viewer. At 2π the edges meet if twist is zero. Twist rotates cross sections about the curved centerline. The reverse side mirrors the artwork. Turn text toward camera for the reading interval. The default is unlit with a 1280px texture width. Use lit:true with scene lighting for a printed surface. Animate the same mesh through the change, retaining its UVs, and call strip.dispose() on teardown. Avoid holding a clip past its last frame.

## Art direction and composition

For original work, compare two different premises in a thumbnail and a few bars before committing. Start from the physical act, material or emotional question. Sketch the opening, decisive turn and last frame at delivery aspect. Cover the brand name. What shape, proportion, type detail, texture or use of negative space still identifies the subject? Carry that decision into the quiet shots. Keep approved marks intact. If the same animation could introduce an unrelated product, revise the idea first.

Draw a silhouette using your own vertices. Make it do different jobs, for example a cut in a map can become a river and then an opening into the destination. Make the join at matching position and scale. Precompute correspondence once in setup. Supply simple closed contours as ordered [x,y] points in the same coordinates. The returned function gives a Path2D for fill, stroke or clip. It aligns winding and start by sampling equal distances along each perimeter, keeping the original corners. Inspect the middle. Deep concavities may cross. For a hole, create a separate contour and combine with an even-odd fill. For unrelated shapes, design an intermediate silhouette.

```js
const open = ThemesStudio.morph([[0,25],[90,23],[92,27],[0,30]],
  [[0,12],[35,0],[95,10],[95,54],[24,60],[0,45]], {samples:128})
// In draw, with normalized time u
g.save()
g.clip(open(u*u*(3-2*u)))
g.drawImage(frame, 0, 0, 96, 60)
g.restore()
```

For a new score, sing the smallest recognizable phrase. Try one return over a held bass and another over a moving bass. Keep one rhythmic or melodic feature recognizable. Let the harmony withhold or answer a question at the choice. Choose entrances, inversions and rests by ear. Give the bass and melody independent contours. Thin the middle register under speech. Compare the dry phrase with the final mix, then listen without picture for the emotional turn.

```js
const keys = ThemesSound({duration: 4})
let prior = []
for (const [at, tones] of [[0,[57,60,64,71]], [1.5,[53,57,60,64]], [3,[55,59,62,69]]]) {
  prior = keys.voice(prior, tones, {low:52, high:74})
  prior.forEach((n,i) => keys.note(n, at+i*.016, {
    gain:.06, pan:(i-1.5)*.2, attack:.02, length:.94, release:.25,
    partials:[1,.28,.13,.06], decay:1.6, vibrato:3
  }))
}
```

Use your own changes. voice accepts 2–6 MIDI notes with distinct pitch classes. Supply an empty previous array for the first chord or a chord of the same size. It chooses ascending pitches within the inclusive range, minimizing squared semitone travel from the previous voicing. Put doubling, bass and intentional leaps on separate lines. note takes MIDI pitch and absolute start seconds. Length includes the release. Partials are relative amplitudes from the fundamental upward. Higher components fade faster and harmonics at or above Nyquist are omitted. Decay is exponential per second. Detune and vibrato depth are in cents. Vary attack, note length and intensity according to the gesture. Mix stems before mastering.

## Lettering, depth, texture and performance

Apply these decisions to the original brief. Respect supplied typography, artwork and recordings. Use only techniques that support the subject.

**Lettering.** Start with the final readable arrangement. Set the font after it loads and fit the type to the surface it labels. Use pathType on a sampled baseline for a rim, fold, cable or hand-lettered arc. Consecutive points must differ. Order them in reading direction. Tracking adds pixels between kerned pairs. Offset moves the line along the path and extends past the endpoints when needed for an entrance. Set stroke to true for outlines. The function returns scale and per-grapheme poses. It shrinks uniformly when advances exceed path length. Check actual ink, accents, edge clearance and readability at the tightest bend. For connected scripts or a complex shaping run, paint the intact line instead.

**Staging.** Block the most important silhouette and the empty reading area first. Choose what a foreground object reveals as it passes. Use compose for layered canvas work. X and Y in the example are pixels on the canvas at depth zero. Positive layer z moves toward the lens. Camera x and y are offsets. Positive camera z pushes forward. The distance focal minus layer z minus camera z must stay positive. Drawing starts at each projected local origin with rotation in radians. Planes paint from far to near and return projected centers and scales in input order. Keep clear of the near plane. Inspect occlusion and edge crops. Use the 3D rig for surfaces that turn edge-on or intersect.

**Materials.** Choose texture from the material and the scale of the shot. Create a repeat pattern once per surface with kind paper, brushed or weave. Apply over a base color in that surface's coordinate system. Orient the brushing along the part. Strength controls opacity from 0 to 1. Use a stable integer seed. Check fine detail in the compressed movie for shimmer and reduce strength if it competes with type. Add directional light and contact shadows separately.

```js
const grain = ThemesStudio.texture(g, {kind:"paper", seed:28, strength:.18})
const edge = Array.from({length:61}, (_,i) => {
  const a = (i/60-.5)*1.8
  return [160*Math.sin(a), -160*Math.cos(a)]
})
function drawLabel(t) {
  return ThemesStudio.compose(g, [
    {z:-240, draw(c) { c.fillStyle="#212429"; c.fillRect(-1100,-700,2200,1400) }},
    {x:640, y:360, z:90, rotate:-.08, draw(c) {
      c.beginPath()
      c.arc(0,0,224,0,Math.PI*2)
      c.fillStyle="#ffe7bb"
      c.fill()
      c.fillStyle=grain
      c.fill()
      c.fillStyle="#212429"
      c.font="bold 38px sans-serif"
      ThemesStudio.pathType(c,"NORTH WIND",edge,{tracking:2})
    }}
  ], {x:30*Math.sin(t), focal:1000})
}
```

**Playing a phrase.** Choose a lead, an answer and a rest. Perform the same notes twice. On the second pass change touch, pitch approach, breath or release to express the turn. Place intended accents precisely. Time grace notes and pickups around them. Compare the two performances dry and at equal perceived volume before adding room or echo.

```js
const reed = ThemesSound({duration:3})
const tone = {partials:[1,.12,.45,.06,.2], attack:.036, decay:.4, release:.16}
reed.note(65, .08, {...tone, velocity:.54, length:.32})
reed.note(69, .35, {...tone, velocity:.9, length:1.3, bend:-38, glide:.09,
  vibrato:14, vibratoDelay:.32, swell:.48})
reed.note(67, 1.7, {...tone, velocity:.68, length:.8, bend:12, glide:.05})
```

Velocity ranges from 0 to 1. A lighter touch softens upper harmonics and lengthens the attack. Bend starts up to 2400 cents above or below the target and settles over glide seconds. VibratoDelay postpones vibrato and brings it in over 80 ms when positive. Swell from 0 to 1 shapes a sustained note around its midpoint. These are synthesis controls. They leave recorded stems unchanged.

## Type, mixing and pacing review

For sequences, block the payoff and reaction first. Choose where a continuous gesture carries across a cut, where the eye redirects and where movement brakes to let a word register. Vary spacing within the shot as well as shot length. For each phrase give the most important change the strongest sync. Let the other layers enter earlier, tail across a cut or drop away. Check actual speech by ear.

Build the visual system around one transforming detail. Lay out the final still first. Use the current canvas font and fill for a single centered line with a fixed mask. The fit preserves proportions. Tracking is in unscaled font pixels, rise in box heights and stagger the fraction of entrance time between first and last starts. Set progress from absolute time, then hold at 1. For connected scripts and complex shaping draw the whole line as one run with a mask instead.

```js
g.font = "800 120px sans-serif"
ThemesStudio.kinetic(g, title, {x:640,y:360,width:980,height:180,
  progress:(t-enter)/0.38, tracking:-2, stagger:0.36, rise:1})
```

Inline scripts/reference-sound.js. Compose separate stereo stems at the same sample rate. Place actual recordings on a stem with ThemesStudio.place. Develop a sonic idea by changing instrumentation or space on its return. Automate the phrase to clear a path for dialogue or a tactile detail. Gain pairs are ascending absolute seconds and linear amplitudes, interpolated with constant ends. Send feeds a filtered stereo delay after gain. Feedback ranges from 0 to 0.9. Leave room for decay. Finish only the master.

```js
const bed = ThemesSound({duration}), master = ThemesSound({duration})
bed.cue("bed", 0, {length:duration, hz:110, attack:0.2})
master.mix(bed.buffer, {gain:[[0,1],[1,1],[1.18,0.2],[2,0.2],[2.4,1]]})
master.mix(foley.buffer, {delay:0.18, send:0.21, feedback:0.3})
const audio = master.finish(-2)
```

Include shot timing for the new film when known. All fields are optional. Entry and exit are planned focal coordinates from top left. Times are absolute seconds except needed, the duration of a timed read at delivery size. Mark a deliberate rest with hold. Supply the visible landing and intended audio attack independently, including leads across edits.

```json
{"start":2,"end":4,"uses":"type","timing":{"entry":[0.4,0.5],"exit":[0.7,0.5],"read":{"settled":2.4,"until":3.9,"needed":1.2},"accent":{"visual":2.4,"audio":2.3}}}
```

Every author export writes result.json pacing. Inspect repeated lengths, dense cuts and quiet pictures in context. Negative readMargin means insufficient planned stationary frames. focusTravel measures planned distance from the preceding exit. Positive plannedLeadFrames means audio first. attackErrorMs measures the strongest qualifying level rise within 250 ms relative to planned audio, positive when late. peakChangeFrame estimates the largest within-shot luma change at 12 Hz. Null means unknown. These signals cannot establish actual gaze, legibility, semantic sync or silence. Inspect adjacent frames and replay muted, audio alone and together. Keep intentional syncopation. Repair competing accents and recheck.

## Verify

Compose an original pulse before cutting. Move into and out of live-action shots with a shared direction and speed when appropriate. Vary the duration of phrases, use offbeats and purposeful rests, and build to a payoff. Watch through the middle at 1× with sound. Use result.json rhythm to spot repeated spacing, weak movement or attacks away from planned accents. These are diagnostics, not a score. Verify drawnImages (canvas JPEG digests) with node scripts/studio-assets.mjs verify OUT/result.json HD/sources.json MOTION/sources.json using only reviewer-approved manifests. Inspect the actual visible film. Do not count a clip as live action based on a single frame.

Inline the offline SDK. Set window.ThemesExample={settings,setup}. Set settings.width, height, frames and fps explicitly. Supply settings.controls as an array, using [] for a fixed cut. Return {audio,draw} from setup({g}), assign that buffer to ThemesExample.audio, and expose window.player from ThemesStage.open. Run node scripts/reference-film.mjs author HTML OUT decision.json with Chrome and playwright-core installed. Inspect the new movie at speed, listen to it and review the output sheets. Fix and repeat in new folders. Preserve attempts. Return only the new movie for review.

The reviewer runs node scripts/reference-film.mjs audit MOVIE EXPORT HTML CROP EXCERPTS using full or width:height:x:y for CROP and the private listening directory for EXCERPTS. Inspect source reuse, music and concept separately. The heuristic cannot prove originality. Return only qualitative guidance. Never release the reviewer folder, listening clips, comparison sheets or reference traces. Deliver the standalone movie, with local editable files separately when appropriate.
