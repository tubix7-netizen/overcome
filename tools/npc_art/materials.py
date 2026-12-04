"""Portable cloth texture tiles and game-inspired Blender preview lighting.

Prepare the collection before GLB export. Use the preserved PBR Material
Output to export again from a saved preview blend, or call set_gltf_outputs.
"""

from collections.abc import Mapping
import math
import struct
import tempfile
import zlib
from dataclasses import dataclass
from pathlib import Path

import bpy
import numpy as np
from mathutils import Vector

from .toon import ENGINE_OUTPUT, PREVIEW_OUTPUT


UV_NAME = 'WAO textile UV'
TINT_NAME = 'WAO · environment tint'
PBR_OUTPUT = 'WAO · textured glTF output'
IMAGE_PREFIX = 'WAO Textile · '
TEXTURED = 'wao_textile_family'
UP = Vector((0, 0, 1))


@dataclass(frozen=True)
class Surface:
    repeat: float
    roughness: float
    metallic: float
    seed: int
    palette: tuple
    cloud: float
    brush: float
    yarn: float
    twill: bool = False


SURFACES = {
    'Flax': Surface(.40, .94, 0, 121, (1.00,.96,.90), .16,.07,.050),
    'Indigo': Surface(.34, .94, 0, 173, (.81,.90,1.00), .21,.085,.040),
    'Brick': Surface(.37, .92, 0, 407, (1.00,.91,.84), .21,.087,.048),
    'Olive': Surface(.35, .94, 0, 547, (.94,1.00,.88), .19,.07,.042, True),
    'Leather': Surface(.23, .77, 0, 807, (1.00,.92,.81), .18,.10,0),
    'Bronze': Surface(.095, .67, .26, 882, (1.00,.90,.77), .12,.065,0),
    'Parchment': Surface(.16, .95, 0, 927, (1.00,.96,.87), .14,.060,0),
    'Wax': Surface(.09, .79, 0, 1049, (1.00,.89,.87), .10,.06,0),
}
FAMILIES = {name.casefold(): name for name in SURFACES}


def _surface(material):
    # The separator also excludes head materials such as Bronze skin.
    label = material.get(TEXTURED) or material.name.split('·', 1)[0].split('.', 1)[0]
    return FAMILIES.get(str(label).strip().casefold())


def _noise(rng, x, y, width, height):
    """Periodic value noise with continuous matching edges."""
    lattice = rng.random((height, width))
    tx, ty = x * width, y * height
    ix, iy = np.floor(tx).astype(int), np.floor(ty).astype(int)
    fx, fy = tx - ix, ty - iy
    fx = fx * fx * (3 - 2 * fx)
    fy = fy * fy * (3 - 2 * fy)
    a = lattice[iy % height, ix % width]
    b = lattice[iy % height, (ix + 1) % width]
    c = lattice[(iy + 1) % height, ix % width]
    d = lattice[(iy + 1) % height, (ix + 1) % width]
    return ((a + (b - a) * fx) * (1 - fy) + (c + (d - c) * fx) * fy) * 2 - 1


def _png(rgb):
    def chunk(kind, data):
        return struct.pack('>I', len(data)) + kind + data + struct.pack('>I', zlib.crc32(kind + data))

    height, width, _ = rgb.shape
    rows = b''.join(b'\0' + row.tobytes() for row in rgb)
    return (b'\x89PNG\r\n\x1a\n'
            + chunk(b'IHDR', struct.pack('>IIBBBBB', width, height, 8, 2, 0, 0, 0))
            + chunk(b'sRGB', b'\0')
            + chunk(b'IDAT', zlib.compress(rows, 7))
            + chunk(b'IEND', b''))


def _tile(surface, size=256):
    rng = np.random.default_rng(surface.seed)
    x, y = np.meshgrid(np.arange(size) / size, np.arange(size) / size)
    bending = .009 * _noise(rng, x, y, 5, 6)
    cloud = _noise(rng, x, y, 4, 5)
    brush = _noise(rng, x + bending, y, 17, 5)
    grain = _noise(rng, x, y, 56, 58)
    dye = .87 + surface.cloud * cloud + surface.brush * brush + .013 * grain
    if surface.yarn:
        warp = np.cos(math.tau * (x + .22 * bending) * 51)
        weft = np.cos(math.tau * (y - .12 * bending) * 47)
        if surface.twill:
            repeat = np.cos(math.tau * (x * 17 - y * 17))
            cloth = .46 * warp + .27 * weft + .27 * repeat
        else:
            cloth = .42 * warp + .34 * weft + .24 * warp * weft
        dye += surface.yarn * cloth
    else:
        pores = _noise(rng, x + bending, y - bending, 73, 67)
        dye -= .023 * np.maximum(0, pores) ** 2
    temperature = .030 * _noise(rng, x, y, 3, 4)
    rgb = dye[...,None] + temperature[...,None] * np.asarray(surface.palette)
    rgb = np.clip(rgb, .52, 1.0)
    encoded = np.where(rgb <= .0031308, rgb * 12.92, 1.055 * rgb ** (1 / 2.4) - .055)
    return (encoded * 255 + .5).astype(np.uint8)


def _image(family):
    name = IMAGE_PREFIX + family
    image = bpy.data.images.get(name)
    if image is not None:
        return image
    texture = _tile(SURFACES[family])
    filename = f'{family.lower()}-pigment.png'
    with tempfile.TemporaryDirectory(prefix='wao-pigment-') as directory:
        path = Path(directory) / filename
        path.write_bytes(_png(texture))
        image = bpy.data.images.load(str(path), check_existing=False)
        image.name = name
        image.colorspace_settings.name = 'sRGB'
        image.pack()
    image.filepath_raw = f'//textures/{filename}'
    return image


def _is_circular(label):
    return any(word in label for word in ('tunic · folded', 'trouser', 'linen sleeve', 'sleeve cuff',
            'wrist wrap', 'travel boot', 'boot cuff', 'boots', 'waist belt', 'shoulder mantle',
            'wrap scarf', 'wrap skirt', 'long skirt', 'inner robe', 'leggings', 'highland mantle', 'canvas leggings'))


def _uv_layout(obj, fallback_repeat):
    mesh = obj.data
    layer = mesh.uv_layers.get(UV_NAME) or mesh.uv_layers.new(name=UV_NAME, do_init=False)
    points = [obj.matrix_world @ vertex.co for vertex in mesh.vertices]
    center = sum(points, Vector()) / len(points)
    minimum = Vector(tuple(min(point[i] for point in points) for i in range(3)))
    maximum = Vector(tuple(max(point[i] for point in points) for i in range(3)))
    span = maximum - minimum
    circular = _is_circular(obj.name.casefold())
    axis = UP
    if circular and span.z > .08 and any(word in obj.name.casefold() for word in ('sleeve', 'trouser')):
        lower = [point for point in points if point.z <= minimum.z + span.z * .19]
        upper = [point for point in points if point.z >= maximum.z - span.z * .19]
        axis = (sum(upper, Vector()) / len(upper) - sum(lower, Vector()) / len(lower)).normalized()
    across = (Vector((1, 0, 0)) - axis * axis.x).normalized()
    front = across.cross(axis)
    relative = [point - center for point in points]
    radii = (max(.012, .5 * span.x), max(.012, .5 * span.y))
    radius = math.sqrt((radii[0] ** 2 + radii[1] ** 2) / 2)
    normal_matrix = obj.matrix_world.to_3x3().inverted_safe().transposed()
    for face in mesh.polygons:
        mat = mesh.materials[face.material_index] if face.material_index < len(mesh.materials) else None
        surface = SURFACES.get(_surface(mat)) if mat else None
        repeat = surface.repeat if surface else fallback_repeat
        norm = (normal_matrix @ face.normal).normalized()
        if circular and abs(norm.dot(axis)) < .87:
            loops = [relative[mesh.loops[index].vertex_index] for index in face.loop_indices]
            angles = [math.atan2(point.dot(across) / radii[0], point.dot(front) / radii[1]) / math.tau + .5
                      for point in loops]
            if max(angles) - min(angles) > .5:
                angles = [angle + 1 if angle < .5 else angle for angle in angles]
            turns = max(1, round(math.tau * radius / repeat))
            for index, point, angle in zip(face.loop_indices, loops, angles):
                layer.data[index].uv = (angle * turns + .17, point.dot(axis) / repeat + .39)
        else:
            # Flatten each face onto its best-facing axis. Pattern transitions
            # stay fine even at simplified bevels, seams, and accessory caps.
            dominant = max(range(3), key=lambda index: abs(norm[index]))
            h, v = ((1,2),(0,2),(0,1))[dominant]
            for index in face.loop_indices:
                point = relative[mesh.loops[index].vertex_index]
                layer.data[index].uv = (point[h] / repeat + .17, point[v] / repeat + .39)


def _node(tree, node_type, name, position):
    node = tree.nodes.new(node_type)
    node.name = name
    node.label = name
    node.location = position
    return node


def _tex_nodes(tree, family, position):
    x, y = position
    uv = _node(tree, 'ShaderNodeUVMap', 'Surface weave UV', (x - 195, y))
    uv.uv_map = UV_NAME
    texture = _node(tree, 'ShaderNodeTexImage', 'Seamless ' + family.lower() + ' pigment', (x, y))
    texture.image = _image(family)
    texture.extension = 'REPEAT'
    texture.interpolation = 'Linear'
    tree.links.new(uv.outputs['UV'], texture.inputs['Vector'])
    return texture


def _textured_pbr(material, family, *, active):
    surface = SURFACES[family]
    material.use_nodes = True
    tree = material.node_tree
    previous = next((node for node in tree.nodes if node.type == 'OUTPUT_MATERIAL' and node.is_active_output), None)
    existing = tree.nodes.get(PBR_OUTPUT)
    if existing:
        if active:
            existing.is_active_output = True
        return
    y = 520 if not active else 0
    output = _node(tree, 'ShaderNodeOutputMaterial', PBR_OUTPUT, (550, y))
    bsdf = _node(tree, 'ShaderNodeBsdfPrincipled', 'Matte game surface', (220, y))
    tint = _node(tree, 'ShaderNodeMix', 'Pigment × dyed base color', (-30, y))
    tint.data_type = 'RGBA'
    tint.blend_type = 'MULTIPLY'
    tint.inputs['Factor'].default_value = 1
    # Blender's glTF exporter preserves this as baseColorFactor, so textureless
    # fallback viewers retain the underlying character palette.
    next(socket for socket in tint.inputs if socket.identifier == 'A_Color').default_value = (
        *(min(channel / .87, .99) for channel in material.diffuse_color[:3]), 1)
    image = _tex_nodes(tree, family, (-300, y - 45))
    tree.links.new(image.outputs['Color'], next(sock for sock in tint.inputs if sock.identifier == 'B_Color'))
    tree.links.new(next(sock for sock in tint.outputs if sock.identifier == 'Result_Color'), bsdf.inputs['Base Color'])
    tree.links.new(bsdf.outputs[0], output.inputs['Surface'])
    bsdf.inputs['Roughness'].default_value = surface.roughness
    bsdf.inputs['Metallic'].default_value = surface.metallic
    bsdf.inputs['Specular IOR Level'].default_value = .24 if family == 'Leather' else .19
    if not active and previous:
        previous.is_active_output = True
    else:
        output.is_active_output = True


def prepare_textiles(collection):
    """Assign woven UVs and packed base-color textures before exporting a character."""
    bpy.context.view_layer.update()
    materials = set()
    for obj in collection.all_objects:
        if obj.type != 'MESH' or not obj.data.polygons:
            continue
        textured = [material for material in obj.data.materials if material and _surface(material) in SURFACES]
        if not textured:
            continue
        if obj.data.users > 1:
            obj.data = obj.data.copy()
        _uv_layout(obj, SURFACES[_surface(textured[0])].repeat)
        materials.update(textured)
    for material in sorted(materials, key=lambda item: item.name):
        family = _surface(material)
        material[TEXTURED] = family
        _textured_pbr(material, family, active=True)
    return len(materials)


def _multiply(tree, name, position):
    node = _node(tree, 'ShaderNodeMixRGB', name, position)
    node.blend_type = 'MULTIPLY'
    node.inputs[0].default_value = 1
    return node


def _add_preview(material):
    if not material.use_nodes:
        return
    tree = material.node_tree
    emission = next((node for node in tree.nodes if node.type == 'EMISSION' and node.label == 'Matte ink and paint'), None)
    if not emission or not emission.inputs['Color'].is_linked or tree.nodes.get(TINT_NAME):
        return
    output = next((node for node in tree.nodes if node.type == 'OUTPUT_MATERIAL' and node.is_active_output), None)
    if output:
        output.name = PREVIEW_OUTPUT
        output.label = PREVIEW_OUTPUT
    source = emission.inputs['Color'].links[0].from_socket
    family = material.get(TEXTURED)
    if family:
        image = _tex_nodes(tree, family, (-245, -345))
        normalized = _multiply(tree, 'Normalize pigment', (20, -345))
        normalized.inputs[2].default_value = (1/.87,1/.87,1/.87,1)
        tree.links.new(image.outputs['Color'], normalized.inputs[1])
        pigment = _multiply(tree, 'Dye and light bands', (250, -80))
        tree.links.new(source, pigment.inputs[1])
        tree.links.new(normalized.outputs[0], pigment.inputs[2])
        source = pigment.outputs[0]
        _textured_pbr(material, family, active=False)
    tint = _multiply(tree, TINT_NAME, (460, -80))
    emission.location.x = 690
    if output:
        output.location.x = 900
    tree.links.new(source, tint.inputs[1])
    tree.links.new(tint.outputs[0], emission.inputs['Color'])


def _iter_materials(materials):
    return materials.values() if isinstance(materials, Mapping) else materials


def set_gltf_outputs(materials, *, enabled=True):
    """Switch the selected material graphs between their glTF and Eevee outputs."""
    for material in _iter_materials(materials):
        if material.node_tree is None:
            continue
        nodes = material.node_tree.nodes
        output = (nodes.get(PBR_OUTPUT) or nodes.get(ENGINE_OUTPUT)) if enabled else nodes.get(PREVIEW_OUTPUT)
        if output:
            output.is_active_output = True


def _torch(tree):
    light = tree.nodes.get('WAO · torch tint')
    if light:
        return light
    points = _node(tree, 'ShaderNodeNewGeometry', 'WAO · world-space location', (-540, -850))
    offset = _node(tree, 'ShaderNodeVectorMath', 'WAO · offset to torch', (-315, -850))
    offset.operation = 'SUBTRACT'
    distance = _node(tree, 'ShaderNodeVectorMath', 'WAO · distance to torch', (-110, -850))
    distance.operation = 'LENGTH'
    falloff = _node(tree, 'ShaderNodeMapRange', 'WAO · soft torch falloff', (110, -850))
    falloff.clamp = True
    falloff.interpolation_type = 'SMOOTHERSTEP'
    falloff.inputs['From Min'].default_value = .30
    falloff.inputs['From Max'].default_value = 2.23
    falloff.inputs['To Min'].default_value = 1
    falloff.inputs['To Max'].default_value = 0
    direction = _node(tree, 'ShaderNodeVectorMath', 'WAO · torch direction', (-110, -1125))
    direction.operation = 'NORMALIZE'
    incidence = _node(tree, 'ShaderNodeVectorMath', 'WAO · light-facing cloth', (110, -1125))
    incidence.operation = 'DOT_PRODUCT'
    bounce = _node(tree, 'ShaderNodeMapRange', 'WAO · warm local bounce', (315, -1125))
    bounce.clamp = True
    bounce.inputs['To Min'].default_value = .55
    bounce.inputs['To Max'].default_value = 1
    torch_amount = _node(tree, 'ShaderNodeMath', 'WAO · visible lamp strength', (545, -850))
    torch_amount.operation = 'MULTIPLY'
    light = _node(tree, 'ShaderNodeMixRGB', 'WAO · torch tint', (740, -850))
    light.inputs[1].default_value = (.42,.52,.74,1)
    light.inputs[2].default_value = (1.58,1.12,.70,1)
    tree.links.new(points.outputs['Position'], offset.inputs[1])
    tree.links.new(offset.outputs['Vector'], distance.inputs[0])
    tree.links.new(offset.outputs['Vector'], direction.inputs[0])
    tree.links.new(direction.outputs['Vector'], incidence.inputs[0])
    tree.links.new(points.outputs['Normal'], incidence.inputs[1])
    tree.links.new(incidence.outputs['Value'], bounce.inputs['Value'])
    tree.links.new(distance.outputs['Value'], falloff.inputs['Value'])
    tree.links.new(falloff.outputs['Result'], torch_amount.inputs[0])
    tree.links.new(bounce.outputs['Result'], torch_amount.inputs[1])
    tree.links.new(torch_amount.outputs[0], light.inputs[0])
    return light


def set_textile_preview_lighting(materials, *, setting='outdoor', lamp_location=(-.35,-.82,1.15)):
    """Choose WAO-style ivory daylight or cool dungeon fill and a positionable amber light."""
    if setting not in {'outdoor', 'dungeon'}:
        raise ValueError(f'Unknown WAO lighting setting: {setting}')
    for material in _iter_materials(materials):
        tree = material.node_tree
        tint = tree.nodes.get(TINT_NAME) if tree else None
        if tint is None:
            continue
        for link in list(tint.inputs[2].links):
            tree.links.remove(link)
        if setting == 'dungeon':
            lamp = _torch(tree)
            tree.nodes['WAO · offset to torch'].inputs[0].default_value = lamp_location
            tree.links.new(lamp.outputs[0], tint.inputs[2])
        else:
            tint.inputs[2].default_value = (1.023,1.012,.983,1)


def apply_textile_preview(materials, *, setting='outdoor', lamp_location=(-.35,-.82,1.15)):
    """Add the packed game textures to the existing Blender toon bands."""
    for material in _iter_materials(materials):
        _add_preview(material)
    set_textile_preview_lighting(materials, setting=setting, lamp_location=lamp_location)
