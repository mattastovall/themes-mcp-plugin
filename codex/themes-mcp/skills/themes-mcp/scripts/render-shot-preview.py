"""Render a shot-board GLB with its authored camera in an isolated Blender process.

blender -b --factory-startup --disable-autoexec --python-exit-code 1 --python render-shot-preview.py -- BOARD_DIR FRAME
"""
import json
from pathlib import Path
import sys

import bpy
from mathutils import Vector

folder = Path(sys.argv[sys.argv.index("--") + 1]).resolve(strict=True)
frame = int(sys.argv[sys.argv.index("--") + 2])
kit = json.loads((folder / "shot.json").read_text())
still = folder / f"frame-{frame:03d}.png"
project = folder / "shot.blend"
if still.exists():
    raise FileExistsError(still)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=str(folder / "shot.glb"))
scene = bpy.context.scene
scene.camera = next(obj for obj in scene.objects if obj.type == "CAMERA" and obj.name == kit["camera"]["name"])
scene.camera.data.sensor_fit = "VERTICAL"
scene.camera.data.sensor_height = 24
scene.camera.data.lens = kit["scene"]["cameras"][0]["lensMm"]
scene.render.resolution_x, scene.render.resolution_y = {"9:16": (360, 640), "16:9": (640, 360), "1:1": (480, 480)}[kit["aspect"]]
scene.render.resolution_percentage = 100
scene.render.engine = "CYCLES"
scene.cycles.samples = 8
scene.world = bpy.data.worlds.new("Studio")
scene.world.use_nodes = True
scene.world.node_tree.nodes.get("Background").inputs[0].default_value = (.55, .57, .60, 1)
light = bpy.data.lights.new("Softbox", "AREA")
light.energy, light.shape, light.size = 180, "DISK", 3
lamp = bpy.data.objects.new("Softbox", light)
scene.collection.objects.link(lamp)
lamp.location = (-2, -3, 4)
lamp.rotation_euler = (Vector((0, 0, 1)) - lamp.location).to_track_quat("-Z", "Y").to_euler()
scene.render.fps = 24
scene.frame_set(frame)
scene.render.image_settings.file_format = "PNG"
scene.render.filepath = str(still)
if not project.exists():
    bpy.ops.wm.save_as_mainfile(filepath=str(project))
bpy.ops.render.render(write_still=True)

# Keep the camera frames available to reviewers who open a local HTML board.
import html
cards = []
for png in sorted(folder.glob("frame-[0-9]*.png")):
    name = html.escape(png.name, quote=True)
    cards.append(f'<figure><img src="{name}" alt="Rendered camera frame"><figcaption>{name}</figcaption></figure>')
review = f"""<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Camera frame review</title><style>body{{font:16px system-ui;margin:2rem;background:#f6f5f0;color:#212527}}main{{display:flex;flex-wrap:wrap;gap:1rem}}figure{{margin:0}}img{{max-width:100%;max-height:65vh}}figcaption{{padding:.5rem 0}}</style>
<h1>{html.escape(kit['subject'])} · {html.escape(kit['framing'])} · {html.escape(kit['aspect'])}</h1><main>{''.join(cards)}</main>
<p><a href="board.html">Scrub the 3D pose</a> · <a href="shot.blend">Blender source</a></p>"""
(folder / "frames.html").write_text(review, encoding="utf-8")
