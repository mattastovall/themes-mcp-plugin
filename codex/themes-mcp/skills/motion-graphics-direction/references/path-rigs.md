# Path rigs for motion graphics

For new rigs, use the [rig SDK and recipe index](rig-sdk.md#adapt-a-path-example). It covers waveforms, RGB diffraction, automatic type sizing, roving focus, line targets, spiral type, mask fields, braids, touching circles and spring markers. Check the target operator schema before applying a saved graph.

A useful question when studying a reference is what the artist could change with one handle. Identify the moving guide, the quantity measured from it and the properties that respond. Test the relationship by changing one control and checking a second pose.

## Elastic type in a saved Themes cut

In [François Lefebvre’s demonstration](https://x.com/lachamade/status/2137457146354974847), one part of the line can be large and moving while another is already still. The bend travels, the characters turn and their proportions stay intact. A staggered entrance only changes when letters appear.

1. Inspect the current cut, its format, clock and active selection. Query `themes_animation_discover` with `{"category":"preset","name":"elastic-type"}`. Read the returned schema, example and control groups. If the server lacks the preset, say so. For ordinary type on a fixed curve inspect `glyphs` and `textOnCurve`. For deformed outlines inspect `bend`.
2. Design the settled line first. The preset creates new lettering on the root composition. Preserve existing artwork and avoid doubling a visible title. Use a single short line of 2–48 visible graphemes in Inter Regular or Bold. Inspect supported glyphs and spacing with the actual copy. The initial centering is estimated. Set optional left edge `x`, resting baseline `y`, `size` and `tracking` in pixels for precise placement.
3. Try the operation below as a variant in `themes_animation_preview` with the saved cut ID, revision and a range inside the cut. Use a fresh ID and retime the example to fit. Each interior pose is [travel fraction, horizontal offset in canvas widths, vertical offset in canvas heights]. Positive Y moves down. Use 1–6 increasing poses, leaving at least 0.04 between them and the implicit rest endpoints at 0 and 1. The guide describes a moving handle. A mask or an existing layer is a different input.
4. Poll the preview, then compare a second take with one control changed. Check the leading, middle and last character through the fastest turn. Watch at delivery speed, scrub backward and inspect the last hold. Increase tracking or soften a sharp direction change if neighbors touch. Check all crops, especially at high response. Finish with the approved words readable.
5. Apply the chosen operation with `themes_apply_timeline_operations` at the current revision. Read back `themes_get_story_cut.rigControls`. Use the operation ID as `rigId`. Offer only matching live inputs through `themes_present_controls`, using the relevant groups from discovery. Keep the visible Fields layer and its control owner together. For a revision use `rigCommand` action `patch` and `setSavedConstructionInput` on that rig. Preserve any existing keys. Recheck the saved result.

```json
{
  "type": "motionPreset",
  "name": "elastic-type",
  "id": "ribbon",
  "text": "FOLLOW THROUGH",
  "font": "inter-bold",
  "startFrame": 0,
  "endFrame": 162,
  "path": [[0.22,-0.11,-0.21],[0.53,0.06,0.22],[0.76,-0.1,-0.11]],
  "controls": {"trail":0.24,"falloff":0.28,"smoothness":0.92,"rebound":0.12}
}
```

| Direction | Adjustment | What to inspect |
| --- | --- | --- |
| Bigger gesture | Raise `amount`. Zero returns the resting line. | Keep the top and sides inside the crop. |
| Longer trail | Increase `trail`. At 0.26 the last character starts 26% of the clip after the first. | A longer trail leaves less time to travel. |
| Pin the tail | Raise `falloff` toward 1. Zero transmits the full move. | The head should retain its travel. |
| Sharper or softer turns | Try `smoothness` 0.42 for a quick pickup or 1 for the full approach. | Check the narrowest bend. |
| Sizes react too much | Lower `response` or cap `maxScale`. | Inside turns can still shrink to make room. |
| Add spring | Raise `rebound` from 0 to 0.14, then try 0.36. | Look for a secondary swing after the guide changes direction. |
| Adjust the settle | `frequency` sets cycles in the rebound window. Increase `damping` for a quicker decay. Both require rebound. | A second vibration should serve the beat. |

The spring is a damped expression evaluated at the requested time. Each glyph samples its own delayed clock, measures velocity from adjacent times and turns toward its neighbors. The available spacing limits enlargement. This is an estimate on tight folds and mixed-width lettering. A motion diagram for the layer transform alone cannot verify the internal glyph motion.

## Use a live guide

Read `themes_get_story_cut` first. A guide points at real geometry, including an animated or hidden layer. Choose one of these selectors from the document.

- For a vector group use `{"layerId":"line","groupId":"route"}`. The group ID is optional for a single group. Use `copyIndex` for a repeater. A primitive rectangle or ellipse only needs layerId.
- For a mask use `{"layerId":"clip","maskIndex":0}`. Path vertices, SVG path data, rectangle and ellipse masks work. Use `contourIndex` for a vector hole or an SVG subpath. All indices start at zero. This measures a contour. Feather, opacity, inversion, boolean mask combinations and raster alpha are separate operations.
- For a composite mask choose `{"layerId":"clip","maskId":"ink","strokeIndex":0}`. Read the actual ID and stroke from the pixel treatment recipe. This follows drawn paths, rectangles and ellipses, the axis of a gradient or a brush centerline. It respects tracking, mask placement and fixed bounds. For an alpha, subject, tile or luma matte first obtain a traced contour. A pixel region has no unique path.
- The default follows the full path through stroke reveals. Set `ignoreTrim:false` only for a single nonempty trimmed section. Optional compositionId selects that composition's pixel space and clock. The output is in the root composition. Account for nesting transforms when choosing the guide.

Call `themes_animation_discover` with category `preset` and an exact name below. Inspect its schema, example and controlGroups. Replace the example guide, ID and timing. For saved art use `items.kind` of `layers`, with copies such as `[{"layerId":"badge","x":320,"y":210,"scale":0.7}]`. These are source copies. The original remains unchanged and can still be visible. For a generated grid use up to 256 intact cells.

| Desired movement | Preset | Setup and adjustment |
| --- | --- | --- |
| Attract or repel from a shape | `mask-repeller` | Use positive strength to repel, negative to attract. Both sides move away from or toward the contour. For a closed guide set direction to outward to follow its exterior normals. For both sides increase softZone in pixels to smooth the crossing. |
| Distort a tiled field | `dynamic-grid` | Set grid columns, rows, width, height and shape. Raise radius first. Adjust strength, spin in degrees and scale change. Allow clearance for rotated corners. |
| Fit changing widths to a path | `sliding-anchors` | Use text, a single row of cells or layer copies. Sweep focus from 0 to 1 for magnification. Offset positions the row in unused length and wraps on closed paths. Increase gap for spacing. An overfull row shrinks uniformly. Inspect tight bends and self-intersections. |
| Share an animated response | `graph-control` | Use drive progress with keyed inputValue, distance to respond to the guide, or index for an ordered wave. The same cubic drives position, rotation, scale and opacity. |
| Make a flexible line | `path-spring` | Set pinStart and pinEnd to 1 to lock open ends. Set kick in pixels and trigger in seconds. Higher tension or frequency speeds oscillation. Damping settles it. Use lag and rebound for moving guides. A closed loop has no endpoints. |
| Orient objects to a line | `line-orientation` | Set orientation to tangent, normal or toward. Align sets how far to turn. Use long thin cells or asymmetric artwork to see direction. Check corners and places with two equally near segments. |
| Combine responses | `path-effector` | Use one influence radius, falloff exponent and smoothness with shared movement, scale, spin, align and opacity. For custom Fields graphs discover the field `pathEffector` and connect source instances and a curve, usually `pathSource` with geometryOnly true in composition_pixels. |

For elastic type on an existing moving guide use the following variant. Trail is in seconds here. A fixed guide has no velocity. Key the guide itself to drive growth. For type with no magnification set scale to zero.

```json
{"type":"motionPreset","name":"sliding-anchors","id":"chain","guide":{"layerId":"guide","groupId":"route"},"startFrame":0,"endFrame":120,"items":{"kind":"text","text":"ELASTIC","size":64},"controls":{"scale":0,"velocity":1.5,"maxScale":1.75,"trail":0.32,"gap":14}}
```

Preview the chosen example on the cut before applying it. Compare the rest, crossing, maximum deflection and exit, then seek backward to the same frames. Apply at the current revision. For each group match the returned controlIds against `rigControls` after saving. Drop empty groups. Keep easing and curvePresets only when all four handles are available. Present with `themes_present_controls` using the preset ID as rigId. Drag the two handles in Response to draw the shared cubic. The panel title for this plot is Easing.

For animation, `"keys":{"inputValue":[[0,0],[0.5,1],[1,0]]}` sweeps the graph. Key x1, y1, x2 or y2 to animate its shape instead. Pairs use clip fractions and values. Keep times strictly increasing and inspect for overshoot. The panel intentionally omits keyed channels. For revisions send `rigCommand` action `patch` with `setSavedConstructionInput`, retaining the existing keys in rig-local ticks. Edit the source path to change the gesture without rebuilding the rig.

The native operator publishes pathX, pathY, pathTX, pathTY, pathNX, pathNY, pathDistance, pathSigned, pathArc, pathU, pathLength, pathWeight and pathFit. Use the attr_ prefix in downstream map expressions. On a closed contour negative signed distance is inside. On open paths the sign follows winding. In slide mode distance measures proximity to focus. Dynamic history requires a direct pathSource. The spring uses a deterministic damped response with endpoint weights. For colliding ropes use a separate constraint solver.

## More constructions from the references

Use the presets above for the supported parts of [Lefebvre’s studies](https://x.com/lachamade/media). For other operators inspect category `field` before building a small graph. Check the remaining limitations in the last column.

| Reference | First experiment in Themes | What needs proof or additional tooling |
| --- | --- | --- |
| [Type that fits the path](https://x.com/lachamade/status/2118586254703104482) and [sliding anchors](https://x.com/lachamade/status/2014113797103825122) | Sweep focus in `sliding-anchors`. For fixed sizes use `glyphs` and `textOnCurve`. | Watch pathFit on short paths. Test the last character on a short path. |
| [Actual Bézier slices](https://x.com/lachamade/status/2134156863084077548) and [type linked to slice length](https://x.com/lachamade/status/2114588421868208162) | Trim the guide with `curveTrim`, then feed it to `pathEffector` in slide mode. A single point at offset 0 or 1 marks an end. | Exact preservation of the original control handles needs a separate test. A sampled trim can differ at high curvature. |
| [Editable response graph](https://x.com/lachamade/status/2108779406659301566) | Drive `graph-control` with inputValue. For more properties reuse attr_pathWeight in a downstream `map`. | Use `graph-control` to redraw the response once for all three channels. |
| [Rolling endpoint](https://x.com/lachamade/status/2105114575859314907) and [curling lettering](https://x.com/lachamade/status/1892812687450525709) | Feed a path-frame `curveExpression` into slide mode. Bend only beyond the roll point. Preserve the earlier tangent. | A reusable curl needs continuous arc length and tangent at the join. Test both directions and an inflection. |
| [Dynamic grid](https://x.com/lachamade/status/2102171631753810042) and [type grid](https://x.com/lachamade/status/2103233850880995576) | Use `dynamic-grid` with an animated small ellipse as guide. For a type grid wire a shaped collection to `pathEffector`. | Reuse one field for translation, size and angle. Check that neighboring edges still meet when the point crosses the center. |
| [Crossing markers](https://x.com/lachamade/status/2098401384051699727) and [wire sphere](https://x.com/lachamade/status/2107670525267042377) | Place known crossings with `instancePoints`. Apply `pathEffector` with tangent alignment. For a second guide capture the first pathU before projecting again. | Use curveCrossings for transverse crossings of a path with a closed boundary. Verify order changes when contacts appear or vanish. |
| [Arrows oriented by a line](https://x.com/lachamade/status/2023979426065612913) and [projection onto a curve](https://x.com/lachamade/status/1747784126248186062) | Use tangent to run along the line or toward to point at it. For a snap use attr_pathX and attr_pathY. | Use `line-orientation` for segment projection. Equal distances choose the first segment. `nearest` selects instances and does not solve this curve problem. |
| [Smoothed corners](https://x.com/lachamade/status/2011631952957489389), [phase weaving](https://x.com/lachamade/status/2008022757616021679) and [masked waves](https://x.com/lachamade/status/2007638527824277581) | Feed `curveSmooth` into `curveWave`. Offset phases for colored strands. Preserve rest distance for a stable wavelength. | Sample points as instances, then use a second guide with `pathEffector` for a mask envelope. Reconnect with `instancesToCurve` and test the closed seam. |
| [Repelling mask](https://x.com/lachamade/status/1967298111392694399) and [two-sided falloff](https://x.com/lachamade/status/1765496093796602050) | Split by the sign of attr_pathSigned for different strengths on the two sides. | Choose `mask-repeller` for a live contour. Test both windings. |
| [Path spring](https://x.com/lachamade/status/1921409570892612058), [twisted rope](https://x.com/lachamade/status/1933642826975158386) and [guide pair](https://x.com/lachamade/status/1718706089959506403) | Use `path-spring` for the strand. For two guides capture the first arc pose, then blend toward the second. Use `curveConstraints` with `simulate` for linked rest lengths. | Check solver budgets, pin drift, crossing order and seek reproducibility. Test the guide pair at matching normalized distances. |
| [Magnifying dock](https://x.com/lachamade/status/1806449528809333235) | Set items to layer copies on a straight guide. Animate focus through the row. Check pathFit when the dock fills. | Use `sliding-anchors` for icons or glyphs. Test the outer items and the reset. |
| [Projected surface effector](https://x.com/lachamade/status/2058753444467355859) | Project the outline into composition pixels with `pathSource` geometryOnly. Compare its falloff against the surface coordinates. | Verify perspective and occlusion on two faces before treating this as a 3D rig. |
