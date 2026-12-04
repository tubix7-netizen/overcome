"""Build an editable Blender character, a skinned GLB, and a lighting preview."""

from math import radians
from pathlib import Path

import bpy
from mathutils import Quaternion, Vector

from . import mesh
from .catalog import lower_garment_for
from .faces import apply_portrait_paint, build_head
from .materials import apply_textile_preview, prepare_textiles
from .proportions import frame_for
from .toon import apply_toon_materials, set_toon_studio


FAMILIES = {
    "flax": {"Flax · oat": (1, 1, 1), "Flax · light": (1.13, 1.11, 1.09),
             "Flax · shade": (.84, .82, .80), "Flax · seam": (.91, .88, .84)},
    "mantle": {"Indigo · mantle": (1, 1, 1), "Indigo · light": (1.25, 1.22, 1.17),
               "Indigo · dark": (.71, .77, .81), "Indigo · seam": (1.45, 1.30, 1.23)},
    "scarf": {"Brick · scarf": (1, 1, 1), "Brick · light": (1.18, 1.20, 1.17),
              "Brick · dark": (.76, .72, .73)},
    "pants": {"Olive · trousers": (1, 1, 1), "Olive · seam": (1.26, 1.26, 1.22)},
    "leather": {"Leather · umber": (1, 1, 1), "Leather · tan": (1.41, 1.38, 1.33),
                "Leather · dark": (.63, .70, .70), "Leather · seam": (1.69, 1.59, 1.48)},
}


def palette_for(preset):
    result = dict(mesh.COLORS)
    for family, tone in preset.get("colors", {}).items():
        channels = tuple(int(tone[i:i+2], 16) for i in (0, 2, 4))
        for material, multipliers in FAMILIES[family].items():
            result[material] = "".join(f"{min(255, round(c * k)):02X}" for c,k in zip(channels, multipliers))
    skin = preset.get("face", {}).get("skin")
    if skin:
        result["Skin · " + preset["body"]] = skin
    return result


def set_preview_stance(rig, frame, elder=False):
    """Stagger feet and relax arms in the portrait render; export in rest pose."""
    def turn(name, x, y):
        bone = rig.pose.bones[name]
        inverse = bone.bone.matrix_local.to_quaternion().inverted()
        front = Quaternion(inverse @ Vector((1, 0, 0)), radians(x))
        side = Quaternion(inverse @ Vector((0, 1, 0)), radians(y))
        bone.rotation_quaternion = front @ side

    for side, sign in (("L", 1), ("R", -1)):
        weight = 1.45 if frame in {"sturdy", "full"} else 1.0
        turn("upper_arm." + side, 1.8 * sign, 2.75 * sign / weight)
        turn("forearm." + side, -3.4 - sign * 2.2, 1.8 * sign / weight)
        upper = -4.5 if sign > 0 else 2.0
        bend = 5.8 if sign > 0 else .65
        turn("thigh." + side, upper, sign * .62 * weight)
        turn("shin." + side, bend, 0)
        turn("foot." + side, -(upper + bend), -sign * .62 * weight)
    if elder:
        turn("chest", 3.5, 0)
        turn("neck", -2, 0)
    bpy.context.view_layer.update()
    evaluated = bpy.context.evaluated_depsgraph_get()
    soles = (ob.evaluated_get(evaluated) for ob in rig.children if ob.name.startswith("Stitched sole"))
    lowest = min((ob.matrix_world @ vertex.co).z for ob in soles for vertex in ob.data.vertices)
    rig.location.z += .003 - lowest


def generate_npc(preset, directory, lighting="outdoor", render=True):
    """Run in a background Blender process. It resets that process's scene."""
    target = Path(directory).resolve()
    target.mkdir(parents=True, exist_ok=False)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    scene = bpy.context.scene
    if scene.world is None:
        scene.world = bpy.data.worlds.new("WAO sky")
    scene.unit_settings.system = "METRIC"
    scene["wao_npc_name"] = preset["name"]
    scene["wao_npc_id"] = preset["id"]
    frame = frame_for(preset)
    scene["wao_npc_frame"] = frame
    lower_garment = lower_garment_for(preset)
    scene["wao_npc_lower_garment"] = lower_garment
    scene["wao_preview_light"] = lighting

    mesh.set_palette(palette_for(preset))
    collection = bpy.data.collections.new(preset["name"])
    scene.collection.children.link(collection)
    variant = preset["body"]
    face = preset.get("face", {})
    bone_specs, scale = mesh.build_body(collection, variant, preset.get("height", 1),
                                       preset.get("width", 1), preset["outfit"], frame, lower_garment)
    build_head(collection, variant, 1.653 * scale, profile=face)
    rig = mesh.rig_character(collection, preset["name"], bone_specs)
    rig["wao_npc_role"] = preset["outfit"]
    rig["wao_npc_frame"] = frame
    prepare_textiles(collection)
    model = target / (preset["id"] + ".glb")
    mesh.export_character(collection, rig, model)

    mesh.stage_collection(scene)
    apply_toon_materials(bpy.data.materials)
    apply_textile_preview(bpy.data.materials, setting=lighting)
    apply_portrait_paint(bpy.data.materials)
    set_toon_studio(scene, field=(lighting == "outdoor"))
    mesh.editor_view(scale)
    camera = scene.camera
    camera.location = (1.75, -7.8, 2.11 * scale)
    camera.data.ortho_scale = 2.13 * scale
    mesh.aim(camera, (0, 0, .91 * scale))
    scene.render.resolution_x = 720
    scene.render.resolution_y = 860
    scene.eevee.taa_render_samples = 32
    bpy.ops.object.select_all(action="DESELECT")
    bpy.context.view_layer.objects.active = None
    bpy.context.preferences.filepaths.save_version = 0
    scene.render.filepath = "//" + preset["id"] + ".png"
    bpy.ops.wm.save_as_mainfile(filepath=str(target / (preset["id"] + ".blend")), compress=True)
    if render:
        set_preview_stance(rig, frame, face.get("age") == "elder")
        scene.render.filepath = str(target / (preset["id"] + ".png"))
        bpy.ops.render.render(write_still=True)
    return model
