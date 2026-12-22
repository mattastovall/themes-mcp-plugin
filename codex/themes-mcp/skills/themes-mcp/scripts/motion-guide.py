"""In-memory Blender Workbench preset for motion reference, run before -f or -a.

Supply a separate output directory with Blender's -o. Never save over the scene.
"""
import bpy


def color_image(shader):
    """Find the color texture upstream of Base Color, ignoring normal/roughness maps."""
    pending = [shader.inputs["Base Color"]]
    seen = set()
    while pending:
        for link in pending.pop().links:
            node = link.from_node
            if node in seen:
                continue
            seen.add(node)
            if node.type == "TEX_IMAGE" and node.image:
                return node
            pending.extend(pin for pin in node.inputs if pin.type == "RGBA")
    return None


def configure(scene):
    render = scene.render
    render.engine = "BLENDER_WORKBENCH"
    render.use_compositing = False
    render.use_sequencer = False
    render.use_motion_blur = False
    render.film_transparent = False
    render.image_settings.file_format = "PNG"
    render.image_settings.color_mode = "RGB"
    render.image_settings.compression = 10
    scene.view_settings.view_transform = "Standard"
    scene.view_settings.look = "None"
    scene.view_settings.exposure = 0.8
    scene.view_settings.gamma = 1
    scene.display.render_aa = "5"
    shading = scene.display.shading
    shading.light = "STUDIO"
    shading.color_type = "TEXTURE"
    shading.show_shadows = False
    shading.show_specular_highlight = False
    shading.show_object_outline = False
    shading.show_cavity = False
    for camera in bpy.data.cameras:
        camera.dof.use_dof = False
    # Workbench uses the editing UV layer. Match the active render UVs.
    for mesh in bpy.data.meshes:
        for uv in mesh.uv_layers:
            if uv.active_render:
                mesh.uv_layers.active = uv
                break
    for material in bpy.data.materials:
        if not material.node_tree:
            continue
        nodes = material.node_tree.nodes
        shader = next((n for n in nodes if n.type == "BSDF_PRINCIPLED"), None)
        if not shader:
            continue
        material.diffuse_color = shader.inputs["Base Color"].default_value
        image = color_image(shader)
        # Prevent Workbench from displaying a displacement or roughness map
        # as the color of a material whose base is a constant.
        for node in list(nodes):
            if node.type == "TEX_IMAGE" and node != image:
                nodes.remove(node)
        if image:
            nodes.active = image
            print("Guide texture", material.name, image.image.name)


if not bpy.app.background:
    raise RuntimeError("Run this temporary preset in a separate background Blender process.")
configure(bpy.context.scene)
