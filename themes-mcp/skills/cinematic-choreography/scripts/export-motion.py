"""Blender background exporter. Read-only. See motion-review/SKILL.md."""
import argparse
import json
import sys
import math
import numpy as np

import bpy
from bpy_extras.object_utils import world_to_camera_view
from mathutils import Vector
from mathutils.bvhtree import BVHTree

parser = argparse.ArgumentParser()
parser.add_argument("output")
parser.add_argument("--track", action="append", default=[])
parser.add_argument("--contact", nargs=2, action="append", default=[])
parser.add_argument("--rigid", action="store_true", help="Sample crossing edges, cache rigid geometry")
parser.add_argument("--contact-range", nargs=2, type=int, help="Zero-based start and exclusive end")
parser.add_argument("--curves", help="Optional local sidecar for authored key handles")
args = parser.parse_args(sys.argv[sys.argv.index("--") + 1:])
scene = bpy.context.scene
objects = {key: scene.objects[key] for key in args.track + sum(args.contact, [])}
start = scene.frame_start
data = dict(source="blender", fps=scene.render.fps / scene.render.fps_base,
            frames=[], cuts=[], beats=[], contacts=[])
for m in scene.timeline_markers:
    if start <= m.frame <= scene.frame_end:
        data["beats"].append(dict(at=m.frame-start, label=m.name))
        if m.camera and m.frame > start:
            data["cuts"].append(dict(at=m.frame-start, intent="unknown"))


def rounded(seq):
    return [round(v, 6) for v in seq]


def mesh_tree(obj):
    mesh = obj.data
    return BVHTree.FromPolygons([obj.matrix_world @ v.co for v in mesh.vertices],
                                [p.vertices[:] for p in mesh.polygons])


edges = {}
trees = {}


def crossing(a, b):
    # Use sampled mesh edges in the second object's local space. Any hit is a
    # surface intersection candidate. Absence of hits cannot prove clearance.
    if b.name not in trees:
        trees[b.name] = BVHTree.FromObject(b.original, graph)
    if a.name not in edges:
        v, e = a.data.vertices, a.data.edges
        xyz = np.empty((len(v), 3), dtype=np.float32)
        idx = np.empty((len(e), 2), dtype=np.int32)
        v.foreach_get("co", xyz.ravel())
        e.foreach_get("vertices", idx.ravel())
        edges[a.name] = xyz[idx[::max(1, len(e)//6000)]]
    mat = np.array(b.matrix_world.inverted() @ a.matrix_world)
    transformed = edges[a.name] @ mat[:3, :3].T + mat[:3, 3]
    lo, hi = np.min(b.bound_box, axis=0), np.max(b.bound_box, axis=0)
    nearby = ((transformed.max(axis=1) >= lo) & (transformed.min(axis=1) <= hi)).all(axis=1)
    for x, y in transformed[nearby]:
        ray = Vector(y-x)
        if ray.length and trees[b.name].ray_cast(Vector(x), ray.normalized(), ray.length)[0] is not None:
            return True
    return False


def sample(obj):
    mat = obj.matrix_world
    pts = [world_to_camera_view(scene, cam, mat @ Vector(v)) for v in obj.bound_box]
    track = dict(id=obj.name, position=rounded(mat.translation),
                 rotation=rounded(mat.to_quaternion()), hidden=bool(obj.hide_render))
    if min(p.z for p in pts) > 0:
        x, y = [p.x for p in pts], [1-p.y for p in pts]
        w, h = max(x)-min(x), max(y)-min(y)
        if min(w, h) > 1e-6:
            track["box"] = rounded([min(x), min(y), w, h])
        a, b = [world_to_camera_view(scene, cam, mat @ Vector(v))
                for v in [(0, 0, 0), (1, 0, 0)]]
        track["roll"] = round(math.degrees(math.atan2((a.y-b.y)*scene.render.resolution_y,
                                                       (b.x-a.x)*scene.render.resolution_x)), 4)
    return track


original = scene.frame_current
cameras = set()
try:
    for f in range(start, scene.frame_end+1):
        scene.frame_set(f)
        graph = bpy.context.evaluated_depsgraph_get()
        cameras.add(scene.camera)
        cam = scene.camera.evaluated_get(graph)
        mat = cam.matrix_world
        evaluated = {k: o.evaluated_get(graph) for k, o in objects.items()}
        data["frames"].append(dict(position=rounded(mat.translation),
                                   rotation=rounded(mat.to_quaternion()), lens=cam.data.lens,
                                   tracks=[sample(evaluated[k]) for k in args.track]))
        if args.contact_range and not args.contact_range[0] <= f-start < args.contact_range[1]:
            continue
        for a, b in args.contact:
            left, right = evaluated[a], evaluated[b]
            if left.hide_render or right.hide_render:
                continue
            if (crossing(left, right) if args.rigid else mesh_tree(left).overlap(mesh_tree(right))):
                data["contacts"].append(dict(at=f-start, label=a+" / "+b))
finally:
    scene.frame_set(original)
if args.curves:
    curves = []
    for o in cameras | set(objects.values()) | {c.data for c in cameras}:
        anim = o.animation_data
        if not anim or not anim.action:
            continue
        for layer in anim.action.layers:
            for strip in layer.strips:
                bag = strip.channelbag(anim.action_slot)
                for curve in bag.fcurves if bag else []:
                    curves.append(dict(owner=o.name, path=curve.data_path, axis=curve.array_index,
                                       keys=[[rounded(k.co), rounded(k.handle_left),
                                              rounded(k.handle_right), k.interpolation]
                                             for k in curve.keyframe_points]))
    with open(args.curves, "w") as out:
        json.dump(curves, out)
with open(args.output, "w") as out:
    json.dump(data, out, allow_nan=False, separators=(",", ":"))
