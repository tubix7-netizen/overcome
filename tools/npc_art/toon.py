"""Eevee toon studio for WAO actors, with portable material outputs preserved."""

from collections.abc import Mapping

import bpy
from mathutils import Vector


STUDIO = 'Studio · preview only'
PREVIEW_OUTPUT = 'WAO · Blender preview output'
ENGINE_OUTPUT = 'WAO · glTF output'
KEY_DIRECTION = Vector((-.64, -.61, .54)).normalized()
FACE_DIRECTION = Vector((-.19, -.97, .29)).normalized()
PORTRAIT_SKIN_DIRECTION = Vector((-.13, -.93, .34)).normalized()


def _linear(rgb):
    channels = (int(rgb[i:i + 2], 16) / 255 for i in (0, 2, 4))
    return tuple(c / 12.92 if c < .04045 else ((c + .055) / 1.055) ** 2.4 for c in channels)


def _placed(nodes, node_type, location, label=None):
    node = nodes.new(node_type)
    node.location = location
    if label:
        node.label = label
    return node


def _ramp(node, stops):
    ramp = node.color_ramp
    ramp.interpolation = 'EASE'
    for index, (position, color) in enumerate(stops):
        if index < 2:
            element = ramp.elements[index]
            element.position = position
        else:
            element = ramp.elements.new(position)
        element.color = (*color, 1)


def _scaled(color, scales):
    return tuple(min(channel * scale, 1) for channel, scale in zip(color, scales))


def _mixed(first, second, amount):
    return tuple(a * (1 - amount) + b * amount for a, b in zip(first, second))


def _toon(material):
    name = material.name.casefold()
    base = tuple(material.diffuse_color[:3])
    if max(base) < .018:
        return

    face_skin = name.startswith('pilgrim') and ('skin' in name or 'ear' in name)
    skin = face_skin or any(word in name for word in ('skin', 'cheek', 'ear blush', 'complexion'))
    hardware = not skin and any(word in name for word in ('bronze', 'metal', 'brass'))
    iris = 'iris' in name
    if skin:
        swatch = _mixed(base, _linear('F7BAA3'), .32)
        dark = _mixed(_scaled(swatch, (.93,.91,.96)), _linear('C59183'), .16)
        mid = _scaled(swatch, (.98,.96,.99))
        light = _scaled(swatch, (1.02,1.02,1.00))
        high = light
        if face_skin:
            dark = _mixed(_scaled(swatch, (.83, .76, .79)), _linear('AD7F83'), .10)
            mid = _scaled(swatch, (.95, .90, .94))
    else:
        swatch = _scaled(base, (.93, 1.01, 1.13)) if 'flax' in name else base
        dark = _scaled(swatch, (.47,.54,.63))
        mid = _scaled(swatch, (.67,.76,.83))
        light = _scaled(swatch, (1.11,1.08,1.02))
        high = _scaled(swatch, (1.13,1.10,1.04))
    if iris:
        dark = _scaled(swatch, (.72, .74, .86))
        mid = _scaled(swatch, (.88, .89, .98))
    if any(word in name for word in ('eye white', 'sclera', 'eye gleam', 'catchlight', 'glint', 'reflection')):
        dark, mid, light, high = (_scaled(swatch, scale) for scale in ((.83,.87,.96),(.92,.94,.99),(1,1,1),(1.05,1.05,1.05)))

    material.use_nodes = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    previous = next((node for node in nodes if node.type == 'OUTPUT_MATERIAL' and node.is_active_output), None)
    preview_output = nodes.get(PREVIEW_OUTPUT)
    if preview_output:
        preview_output.is_active_output = True
        return
    if previous and not previous.name.startswith('WAO ·'):
        previous.name = ENGINE_OUTPUT
        previous.label = ENGINE_OUTPUT
    for node in nodes:
        node.location.y += 760
    geometry = _placed(nodes, 'ShaderNodeNewGeometry', (-490, 120), 'Smoothed surface normal')
    incidence = _placed(nodes, 'ShaderNodeVectorMath', (-250, 120), 'Direction of the painted key light')
    incidence.operation = 'DOT_PRODUCT'
    direction = FACE_DIRECTION if skin else KEY_DIRECTION
    incidence.inputs[1].default_value = PORTRAIT_SKIN_DIRECTION if face_skin else direction
    ramp = _placed(nodes, 'ShaderNodeValToRGB', (-20, 120), 'Cool shadows, local color, warm light')
    stops = ((.00,dark),(.16,dark),(.23,mid),(.46,mid),(.53,light),(.91,light),(1,high))
    if skin:
        stops = ((.00,dark),(.035,dark),(.16,mid),(.25,light),(.95,light))
    if face_skin:
        stops = ((.00, dark), (.06, dark), (.20, mid), (.27, mid), (.39, light), (1, light))
    if hardware:
        stops = ((.00,dark),(.11,dark),(.19,mid),(.40,mid),(.47,light),(.93,light))
    _ramp(ramp, stops)
    emission = _placed(nodes, 'ShaderNodeEmission', (285, 120), 'Matte ink and paint')
    output = _placed(nodes, 'ShaderNodeOutputMaterial', (490, 120), PREVIEW_OUTPUT)
    output.name = PREVIEW_OUTPUT
    output.is_active_output = True
    links.new(geometry.outputs['Normal'], incidence.inputs[0])
    links.new(incidence.outputs['Value'], ramp.inputs[0])
    links.new(ramp.outputs[0], emission.inputs['Color'])
    links.new(emission.outputs[0], output.inputs['Surface'])
    if hasattr(material, 'line_color'):
        material.line_color = (*_scaled(dark, (.70, .68, .72)), .7)


def apply_toon_materials(materials):
    """Style the local Blender copy while retaining each material's viewport swatch."""
    materials = materials.values() if isinstance(materials, Mapping) else materials
    for material in materials:
        if not material.name.startswith(('Backdrop', 'Plinth', 'Field', 'Studio')):
            _toon(material)


def _ground_material(material, field, anchors):
    warm_paper = _linear('F1E6D0')
    base = _linear('B9B687') if field else _linear('E4D6BA')
    near = _linear('DFCF9F') if field else _linear('F2E7D2')
    material.diffuse_color = (*base, 1)
    material.use_nodes = True
    nodes = material.node_tree.nodes
    links = material.node_tree.links
    nodes.clear()
    position = _placed(nodes, 'ShaderNodeNewGeometry', (-850, -240))
    noise = _placed(nodes, 'ShaderNodeTexNoise', (-620, -225), 'Subtle ground pigment')
    noise.inputs['Scale'].default_value = 2.1 if field else .42
    noise.inputs['Detail'].default_value = 2.0
    pigment = _placed(nodes, 'ShaderNodeValToRGB', (-385, -225))
    _ramp(pigment, ((.11, base), (.80, near)))
    diffuse = _placed(nodes, 'ShaderNodeBsdfDiffuse', (-850, 120), 'Receive contact shadows')
    diffuse.inputs['Color'].default_value = (1, 1, 1, 1)
    response = _placed(nodes, 'ShaderNodeShaderToRGB', (-620, 120))
    luminance = _placed(nodes, 'ShaderNodeRGBToBW', (-390, 120))
    exposure = _placed(nodes, 'ShaderNodeValToRGB', (-200, 120))
    _ramp(exposure, ((.03,(.52,.55,.66)),(.22,(.67,.70,.79)),(.62,(1,1,1))))
    shade = _placed(nodes, 'ShaderNodeMixRGB', (100, 120))
    shade.blend_type = 'MULTIPLY'
    shade.inputs[0].default_value = 1
    contact = _placed(nodes, 'ShaderNodeMixRGB', (530, 120), 'Settle feet in a soft ground shadow')
    contact.inputs[2].default_value = (*_linear('948874' if field else '9D8B75'), 1)
    emission = _placed(nodes, 'ShaderNodeEmission', (760, 120))
    output = _placed(nodes, 'ShaderNodeOutputMaterial', (970, 120))
    links.new(position.outputs['Position'], noise.inputs['Vector'])
    links.new(noise.outputs['Fac'], pigment.inputs[0])
    links.new(diffuse.outputs[0], response.inputs[0])
    links.new(response.outputs[0], luminance.inputs[0])
    links.new(luminance.outputs[0], exposure.inputs[0])
    links.new(pigment.outputs[0], shade.inputs[1])
    links.new(exposure.outputs[0], shade.inputs[2])
    shadow = None
    for index, (x, y) in enumerate(anchors):
        row = -630 - 230 * index
        offset = _placed(nodes, 'ShaderNodeVectorMath', (-640, row))
        offset.operation = 'SUBTRACT'
        offset.inputs[1].default_value = (x+.045, y-.10, 0)
        scale = _placed(nodes, 'ShaderNodeVectorMath', (-440, row))
        scale.operation = 'MULTIPLY'
        scale.inputs[1].default_value = (3.7, 5.0, 0)
        distance = _placed(nodes, 'ShaderNodeVectorMath', (-230, row))
        distance.operation = 'LENGTH'
        mask = _placed(nodes, 'ShaderNodeValToRGB', (-25, row))
        _ramp(mask, ((.14, (.35,.35,.35)),(1.0,(0,0,0))))
        links.new(position.outputs['Position'], offset.inputs[0])
        links.new(offset.outputs[0], scale.inputs[0])
        links.new(scale.outputs[0], distance.inputs[0])
        links.new(distance.outputs['Value'], mask.inputs[0])
        if shadow is None:
            shadow = mask.outputs[0]
        else:
            combined = _placed(nodes, 'ShaderNodeMath', (300, row))
            combined.operation = 'MAXIMUM'
            links.new(shadow, combined.inputs[0])
            links.new(mask.outputs[0], combined.inputs[1])
            shadow = combined.outputs[0]
    contact.inputs[0].default_value = 0
    if shadow is not None:
        links.new(shadow, contact.inputs[0])
    links.new(shade.outputs[0], contact.inputs[1])
    links.new(contact.outputs[0], emission.inputs['Color'])
    links.new(emission.outputs[0], output.inputs['Surface'])
    return warm_paper


def _stage_object(studio, name, kind):
    return next((obj for obj in studio.objects
                 if obj.type == kind and (obj.name == name or obj.get('wao_studio_role') == name)), None)


def _light(studio, name, kind, position, target, energy, rgb, size):
    obj = _stage_object(studio, name, 'LIGHT')
    if obj:
        obj.data.type = kind
    else:
        light = bpy.data.lights.new(name, type=kind)
        obj = bpy.data.objects.new(name, light)
        studio.objects.link(obj)
    obj['wao_studio_role'] = name
    obj.data.energy = energy
    obj.data.color = rgb
    if kind == 'SUN':
        obj.data.angle = size
    else:
        obj.data.shape = 'DISK'
        obj.data.size = size
    obj.location = position
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()
    obj.hide_render = False
    return obj


def _floor(studio):
    name = 'Studio backdrop'
    floor = _stage_object(studio, name, 'MESH')
    if floor is None:
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(((-100,-100,0),(100,-100,0),(100,100,0),(-100,100,0)), (), ((0,1,2,3),))
        mesh.update()
        floor = bpy.data.objects.new(name, mesh)
        studio.objects.link(floor)
    floor['wao_studio_role'] = name
    if floor.data.users > 1:
        floor.data = floor.data.copy()
    if floor.data.materials and floor.data.materials[0]:
        material = floor.data.materials[0]
        if material.users > 1:
            material = material.copy()
            floor.data.materials[0] = material
    else:
        material = bpy.data.materials.new('Backdrop · WAO studio')
        if floor.data.materials:
            floor.data.materials[0] = material
        else:
            floor.data.materials.append(material)
    floor.location.z = -.091 if len(floor.data.polygons) > 1 else -.002
    floor.hide_render = False
    return material


def _camera(studio, scene, target):
    if scene.camera:
        return
    camera = bpy.data.cameras.new('WAO portrait camera')
    camera.type = 'ORTHO'
    camera.ortho_scale = 2.75
    obj = bpy.data.objects.new(camera.name, camera)
    studio.objects.link(obj)
    obj.location = Vector(target) + Vector((1.35,-8.1,1.6))
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()
    scene.camera = obj


def set_toon_studio(scene, *, field=False, anchors=None):
    """Set a cream or meadow studio and keep the existing camera if one is assigned.

    Contact shadows are centered on the scene armatures by default. Supply
    ``anchors`` as an iterable of ``(x, y)`` pairs to place them explicitly.
    """
    studio = next((child for child in scene.collection.children
                   if child.name == STUDIO or child.get('wao_toon_studio')), None)
    if studio is None:
        studio = bpy.data.collections.new(STUDIO)
        scene.collection.children.link(studio)
    studio['wao_toon_studio'] = True
    if anchors is None:
        anchors = [tuple(obj.matrix_world.translation[:2]) for obj in scene.objects if obj.type == 'ARMATURE']
        anchors = anchors or [(0, 0)]
    anchors = tuple(anchors)
    count = len(anchors) or 1
    target = (sum(x for x, _ in anchors) / count, sum(y for _, y in anchors) / count, 1.0)
    for obj in studio.objects:
        if obj.type == 'LIGHT' or obj.name.startswith('Display plinth'):
            obj.hide_render = True
    _light(studio, 'Sun · clear morning', 'SUN', Vector(target) + 8 * KEY_DIRECTION, target, 1.67, (1,.94,.86), .13)
    _light(studio, 'Sky · cool bounce', 'AREA', (2.1,-3.3,4.6), target, 155, (.80,.88,1.0), 5.8)
    _light(studio, 'Sky · soft rim', 'AREA', (-.35,3.7,5.1), target, 390, (.95,.97,1.0), 4.1)
    sky = _ground_material(_floor(studio), field, anchors)
    _camera(studio, scene, (target[0], target[1], .91))
    if scene.world is None:
        scene.world = bpy.data.worlds.new('WAO preview world')
    elif scene.world.users > 1:
        scene.world = scene.world.copy()
    scene.world.use_nodes = True
    background = scene.world.node_tree.nodes.get('Background')
    if background:
        background.inputs[0].default_value = (*sky, 1)
        background.inputs[1].default_value = .55
    scene.render.engine = 'BLENDER_EEVEE_NEXT'
    scene.view_settings.view_transform = 'Standard'
    scene.view_settings.look = 'None'
    scene.view_settings.exposure = 0
    scene.view_settings.gamma = 1
    return studio


def add_contour_preview(scene, *, width=.86, color=(.10,.075,.065), alpha=.46):
    """Add optional quiet warm silhouette contours for full-body comparison renders."""
    scene.render.use_freestyle = True
    view_layer = scene.view_layers[0]
    view_layer.use_freestyle = True
    linesets = view_layer.freestyle_settings.linesets
    outline = linesets[0] if len(linesets) else linesets.new('Silhouette contour')
    outline.select_by_edge_types = True
    outline.select_silhouette = True
    outline.select_external_contour = False
    outline.select_border = False
    outline.select_crease = False
    outline.select_edge_mark = False
    outline.select_material_boundary = False
    if outline.linestyle is None:
        outline.linestyle = bpy.data.linestyles.new('Warm local-color lines')
    outline.linestyle.thickness = width
    outline.linestyle.color = color
    outline.linestyle.alpha = alpha
    modifiers = outline.linestyle.color_modifiers
    local_ink = modifiers.get('Local ink') or modifiers.new('Local ink', 'MATERIAL')
    local_ink.material_attribute = 'LINE'
    local_ink.use_ramp = False
