---
name: cinematography
description: Plan lenses, product photography, depth of field, focus pulls, camera travel, parallax, framing and shot motivation for Themes films.
---

# Choose the view that tells the story

Name the discovery at the end of the shot. Test a locked view first. Set camera position for perspective, then focal length and sensor crop for framing. Track a stable hero feature and keep the product legible.

## Decide what the move reveals

| Intention | Try | Protect |
| --- | --- | --- |
| Concentrate pressure | Push toward a detail | Face proportions and focus distance |
| Reveal context | Pull back from a stable mark | Apparent shrinkage through each boundary |
| Explain form | Orbit a stationary object | Label angle, floor and moving highlight |
| Follow a subject | Truck alongside it | Look room and depth separation |
| Reorient geography | Crane above the obstruction | Direction of travel |
| Transfer attention | Rack focus across depth | The moment each plane becomes readable |
| Distort space | Dolly while counter-zooming | Constant subject size and deliberate background change |
| Let a gesture carry | Lock the camera | Silhouette and negative space |

## Lay out the lens

For a frontal feature of width W at optical depth Z, normalized width is focal length × W / (sensor width × Z). Use the active sensor dimension after cropping. A rotating cylinder needs a stable mark or evaluated silhouette. Do not feed its uncorrected printed label width into a frontal plane test. Move back and lengthen the lens for flatter product proportions. Move closer with a wider lens to emphasize depth. A turntable rotates the product relative to lights. An orbit changes viewpoint, occlusion and background parallax.

For a continuous pullback measure equal fractional shrinkage per frame. Work in log apparent size and keep its derivative nonzero at the cut. Carry the move beyond both trims. Describe screen travel separately from world coordinates. For a lens change match apparent velocity rather than copying key spacing.

## Inspect a take

Choose near and far landmarks visible throughout. Compare relative displacement. Use focusError in the same units as the accepted limit. Mark close crops as their own shot and validate the protected detail. Examine the first stable frame, fastest move and exit. Decide whether lost clarity comes from lens, blocking, motion blur or lighting before requesting another take.

## Check the result

Call themes_review_cinematography with normalized projected rectangles and matched landmarks. Confirm the intended parallax, focus and readability in the render. At continuous cuts check signed speed with themes_validate_continuity.

Example for `themes_review_cinematography` with illustrative data

```json
{"purpose":"mark stays legible","samples":[{"at":0,"subject":{"x":0.25,"y":0.1,"w":0.5,"h":0.8},"lens":{"focalMm":50,"sensorWidthMm":36,"subjectWidth":0.36,"depth":1}}]}
```

Use measured tracks or clearly identified planning estimates. Only the supplied intervals and properties are checked. Report missing evidence. Keep approved material and scope intact. For revisions inspect the affected frames and adjacent action, make the smallest authorized repair and replay at speed. Review alone does not authorize production or publication.
