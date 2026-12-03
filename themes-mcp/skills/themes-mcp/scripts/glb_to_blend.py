"""Convert an exported Themes GLB to a native Blender project.

With Blender installed:
  blender --background --factory-startup --disable-autoexec --python glb_to_blend.py -- scene.glb scene.blend
With a project-local Python environment containing Blender's bpy module:
  python glb_to_blend.py scene.glb scene.blend
"""
import argparse
import os
from pathlib import Path
import sys
import tempfile

def convert(source: Path, destination: Path) -> None:
    import bpy

    if source.suffix.lower() != ".glb" or destination.suffix.lower() != ".blend":
        raise ValueError("Expected a .glb source and .blend destination")
    with source.open("rb") as stream:
        if stream.read(4) != b"glTF":
            raise ValueError("Source has an invalid GLB signature")
    if destination.exists():
        raise FileExistsError(destination)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    if "FINISHED" not in bpy.ops.import_scene.gltf(filepath=str(source.resolve())):
        raise ValueError("Blender could not import the scene")
    if not any(obj.type == "MESH" for obj in bpy.context.scene.objects):
        raise ValueError("The exported scene has no mesh")
    with tempfile.TemporaryDirectory(dir=destination.parent) as temp:
        staging = Path(temp) / "scene.blend"
        if "FINISHED" not in bpy.ops.wm.save_as_mainfile(filepath=str(staging)):
            raise OSError("Blender could not save the project")
        os.link(staging, destination)
    print(f"Saved {destination} with {len(bpy.context.scene.objects)} objects and {len(bpy.data.actions)} actions")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("source", type=Path)
    parser.add_argument("output", type=Path)
    args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else None)
    convert(args.source, args.output)
