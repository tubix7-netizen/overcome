"""Build editable faces, painted features and hairstyles for WAO characters."""

import math

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree


def srgb(value):
    return value / 12.92 if value < 0.04045 else ((value + 0.055) / 1.055) ** 2.4


PAINT = "WAO Paint"
FRINGE_LIGHT = Vector((-.24, -.89, .59)).normalized()
HEAD_RESOLUTION = {
    "workshop": ((80, 84), (67, 29), 49, (48, 16), (12, 5)),
    "portrait": ((44, 52), (45, 19), 33, (36, 13), (9, 3)),
    "field": ((24, 32), (23, 11), 15, (24, 9), (7, 2)),
}


def hex_color(value):
    if not isinstance(value, str):
        raise ValueError(f"Expected an RGB hex color, got {value!r}")
    value = value.removeprefix("#").upper()
    if len(value) != 6 or any(channel not in "0123456789ABCDEF" for channel in value):
        raise ValueError(f"Expected an RGB hex color, got {value!r}")
    return value


def tint_hex(value, color, weight):
    base = tuple(int(value[i:i + 2], 16) for i in (0, 2, 4))
    target = tuple(int(color[i:i + 2], 16) for i in (0, 2, 4))
    return "".join(f"{round((1 - weight) * a + weight * b):02X}" for a, b in zip(base, target))


def profile_choice(profile, key, default, options):
    value = profile.get(key, default)
    if value not in options:
        raise ValueError(f"{key} must be one of {', '.join(options)}")
    return value


def paint_swatch(hex_code):
    return tuple(srgb(int(hex_code[i:i + 2], 16) / 255) for i in (0, 2, 4))


def mix_color(base, color, weight):
    return tuple((1 - weight) * a + weight * b for a, b in zip(base, color))


def gaussian(x, z, center_x, center_z, radius_x, radius_z):
    return math.exp(-((x - center_x) / radius_x) ** 2 - ((z - center_z) / radius_z) ** 2)


def smoothstep(start, stop, value):
    t = min(1.0, max(0.0, (value - start) / (stop - start)))
    return t * t * (3 - 2 * t)


def paint_mesh(obj, colors):
    """Apply linear vertex pigments as the material color in Blender and glTF."""
    mesh = obj.data
    attribute = mesh.color_attributes.new(name=PAINT, type='FLOAT_COLOR', domain='POINT')
    attribute.data.foreach_set('color', [channel for color in colors for channel in (*color, 1.0)])
    mesh.color_attributes.active_color_index = len(mesh.color_attributes) - 1
    mat = mesh.materials[0]
    if not mat.get('wao_paint_attribute'):
        mat['wao_paint_attribute'] = PAINT
        shader = mat.node_tree.nodes.get('Principled BSDF')
        vertex = mat.node_tree.nodes.new('ShaderNodeVertexColor')
        vertex.layer_name = PAINT
        vertex.label = 'Painted character color'
        vertex.location = (-290, 50)
        mat.node_tree.links.new(vertex.outputs['Color'], shader.inputs['Base Color'])


def apply_portrait_paint(materials):
    """Restore painted color to the Blender portrait after cel materials are applied."""
    materials = materials.values() if isinstance(materials, dict) else materials
    for mat in materials:
        if not mat.get('wao_paint_attribute'):
            continue
        nodes, links = mat.node_tree.nodes, mat.node_tree.links
        output = next((node for node in nodes if node.type == 'OUTPUT_MATERIAL' and node.is_active_output), None)
        if not output or not output.inputs['Surface'].is_linked:
            continue
        surface = output.inputs['Surface'].links[0].from_node
        if surface.type != 'EMISSION':
            continue
        color = surface.inputs['Color']
        if not color.is_linked:
            continue
        if nodes.get('WAO Painted Color'):
            continue
        shade = color.links[0].from_socket
        vertex = nodes.new('ShaderNodeVertexColor')
        vertex.layer_name = PAINT
        vertex.label = 'Cheek, lip and iris pigments'
        vertex.location = (surface.location.x - 620, surface.location.y - 320)
        relative = nodes.new('ShaderNodeVectorMath')
        relative.operation = 'DIVIDE'
        relative.inputs[1].default_value = tuple(max(c, .001) for c in mat.diffuse_color[:3])
        relative.label = 'Paint relative to the material swatch'
        relative.location = (surface.location.x - 410, surface.location.y - 255)
        multiply = nodes.new('ShaderNodeMixRGB')
        multiply.name = 'WAO Painted Color'
        multiply.blend_type = 'MULTIPLY'
        multiply.inputs[0].default_value = 1.0
        multiply.label = 'Paint under the cel light'
        multiply.location = (surface.location.x - 180, surface.location.y + 130)
        links.new(vertex.outputs['Color'], relative.inputs[0])
        links.new(shade, multiply.inputs[1])
        links.new(relative.outputs['Vector'], multiply.inputs[2])
        links.new(multiply.outputs['Color'], color)


def material(name, color, roughness=0.77):
    label = f"Pilgrim · {name} · {color}"
    found = bpy.data.materials.get(label)
    if found is not None:
        return found
    color = (*paint_swatch(color), 1.0)
    result = bpy.data.materials.new(label)
    result.diffuse_color = color
    result.use_nodes = True
    shader = result.node_tree.nodes.get("Principled BSDF")
    shader.inputs["Base Color"].default_value = color
    shader.inputs["Roughness"].default_value = roughness
    shader.inputs["Specular IOR Level"].default_value = 0.22
    return result


def mesh_object(collection, name, vertices, faces, palette, material_indices=None):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(vertices, [], faces)
    mesh.update()
    result = bpy.data.objects.new(name, mesh)
    collection.objects.link(result)
    result["bone"] = "head"
    for mat in palette:
        mesh.materials.append(mat)
    for face in mesh.polygons:
        face.use_smooth = True
        if material_indices is not None:
            face.material_index = material_indices[face.index]
    return result


def catmull(a, b, c, d, t):
    return 0.5 * (
        2 * b + (-a + c) * t + (2 * a - 5 * b + 4 * c - d) * t * t
        + (-a + 3 * b - 3 * c + d) * t * t * t
    )


def cross_sections(vertices, count, starts_at=0, flip=False, *, closed=True):
    faces = []
    ring_count = (len(vertices) - starts_at) // count
    for ring in range(ring_count - 1):
        start = starts_at + ring * count
        for side in range(count if closed else count - 1):
            a = start + side
            b = start + (side + 1) % count
            f = (a, b, b + count, a + count)
            faces.append(f[::-1] if flip else f)
    return faces


def hair_shadow_mesh(objects):
    """Collect the modeled hair surfaces that can cast a painted fringe shadow."""
    vertices, polygons = [], []
    for obj in objects:
        if not obj.name.startswith("Hair ·"):
            continue
        offset = len(vertices)
        vertices.extend(vertex.co for vertex in obj.data.vertices)
        polygons.extend(tuple(offset + index for index in face.vertices) for face in obj.data.polygons)
    return BVHTree.FromPolygons(vertices, polygons) if polygons else None


# Each ring gives height, width, and the front, side and rear depths.
BROTHER_PROFILE = (
    (-0.116, 0.010, -0.065, -0.028, -0.002),
    (-0.112, 0.034, -0.083, -0.011, 0.026),
    (-0.101, 0.052, -0.092, 0.001, 0.047),
    (-0.082, 0.067, -0.091, 0.010, 0.061),
    (-0.059, 0.082, -0.091, 0.014, 0.080),
    (-0.031, 0.094, -0.093, 0.013, 0.100),
    (-0.010, 0.103, -0.095, 0.010, 0.110),
    (0.013, 0.104, -0.095, 0.008, 0.115),
    (0.036, 0.106, -0.098, 0.007, 0.118),
    (0.063, 0.104, -0.100, 0.008, 0.116),
    (0.086, 0.098, -0.092, 0.012, 0.107),
    (0.108, 0.080, -0.067, 0.015, 0.086),
    (0.128, 0.047, -0.024, 0.019, 0.057),
    (0.137, 0.008, 0.008, 0.020, 0.031),
)

SISTER_PROFILE = (
    (-0.107, 0.009, -0.063, -0.031, -0.003),
    (-0.104, 0.022, -0.082, -0.013, 0.023),
    (-0.095, 0.042, -0.088, -0.002, 0.044),
    (-0.080, 0.059, -0.087, 0.007, 0.060),
    (-0.057, 0.073, -0.090, 0.010, 0.077),
    (-0.032, 0.090, -0.093, 0.011, 0.097),
    (-0.010, 0.100, -0.097, 0.009, 0.107),
    (0.013, 0.100, -0.096, 0.007, 0.112),
    (0.039, 0.101, -0.097, 0.007, 0.115),
    (0.063, 0.102, -0.097, 0.008, 0.113),
    (0.085, 0.093, -0.090, 0.010, 0.103),
    (0.107, 0.076, -0.065, 0.015, 0.084),
    (0.127, 0.045, -0.024, 0.017, 0.058),
    (0.136, 0.008, 0.008, 0.020, 0.031),
)

class Head:
    def __init__(self, collection, variant, z, profile, detail="workshop"):
        self.collection = collection
        self.sister = variant == "sister"
        self.nose_tip_z = -.0315 if self.sister else -.0345
        self.z = z
        self.detail = detail
        (self.face_resolution, self.eye_resolution, self.lid_sections,
         self.scalp_resolution, self.lock_resolution) = HEAD_RESOLUTION[detail]
        self.rings = SISTER_PROFILE if self.sister else BROTHER_PROFILE
        self.age = profile_choice(profile, "age", "young", ("young", "adult", "elder"))
        self.beard_style = profile_choice(profile, "beard", "none", ("none", "short", "long"))
        self.hair_style = profile_choice(profile, "hair_style", "long" if self.sister else "swept",
                                         ("swept", "long", "short"))
        default_skin = "D69A75" if self.sister else "CB8D64"
        skin = hex_color(profile.get("skin", default_skin))
        self.skin_hex = skin
        self.skin = material("Ochre skin" if self.sister else "Bronze skin", skin)
        self.broad = self.age == "adult" and not self.sister and self.beard_style != "none"
        self.elder = self.age == "elder"
        self.eye_x = (.0508 if self.sister else .0505) + (.0029 if self.broad else 0)
        self.eye_z = .0048 if self.sister else .0078
        self.mouth_z = -.0625 if self.sister else -.066
        hair = hex_color(profile.get("hair", "BFAF99" if self.elder else "422C28"))
        self.hair_base = paint_swatch(hair)
        blush, warmth, light, shadow, shade = (
            ("EA827D", "C07869", "FFD3AC", "995455", "B06859")
            if self.sister else
            ("DA7D6C", "B86959", "FAC799", "904952", "AD6C60")
        )
        skin_shift = tuple(new - old for old, new in zip(paint_swatch(default_skin), paint_swatch(skin)))
        self.paint_colors = tuple(
            tuple(max(.015, min(.98, channel + .72 * offset))
                  for channel, offset in zip(paint_swatch(swatch), skin_shift))
            for swatch in (blush, warmth, light, shadow, shade)
        )

        self.ear_outer = material("Ear skin", skin)
        self.ear = material("Ear warmth", tint_hex(skin, "88534B", .30))
        self.ear_light = material("Ear inner rim", tint_hex(skin, "EBAD8C", .18))
        self.sclera = material("Eye · painted sclera and iris", "EBDFD9")
        self.eyelid_skin = material("Skin · eyelid", skin)
        self.lash = paint_swatch("321F29" if self.sister else "3A2727")
        brow = "705044" if self.sister else "614537"
        if "hair" in profile or self.elder:
            # Pale hair still casts a darker, low-contrast brow against the forehead.
            brow = tint_hex(hair, tint_hex(skin, "54382D", .65), .60 if self.elder else .54)
        self.brow = material("Warm brow", brow)
        self.iris = paint_swatch("9D6039" if self.sister else "825235")
        self.iris_rim = paint_swatch("362333" if self.sister else "2D2228")
        self.iris_light = paint_swatch("F2BC64" if self.sister else "E29E51")
        self.pupil = paint_swatch("221622")
        self.glint = paint_swatch("FCF3E4")
        self.lips = material("Skin · lips", skin)
        self.lip_light = paint_swatch(tint_hex(skin, "E3A08D", .38))
        self.lip_shadow = paint_swatch(tint_hex(skin, "4F302E", .82 if self.sister else .79))
        if "hair" in profile or self.elder:
            self.hair = self.fiber_palette("Hair", hair)
        else:
            self.hair = tuple(material(f"Hair · {part}", color) for part, color in zip(
                ("umber base", "chestnut", "walnut", "copper brown", "dark umber"),
                ("352424", "49312B", "422C28", "54372E", "382724")))
        if self.beard_style != "none":
            beard = tint_hex(hair, "EBCAA5", .20 if self.elder else .065)
            self.beard = self.fiber_palette("Beard", beard)
        if self.elder:
            self.wrinkle = material("Skin · warm crease", tint_hex(skin, "6D4B41", .32))
            self.wrinkle_shine = material("Skin · raised fold", tint_hex(skin, "F0C9A1", .18))

    @staticmethod
    def fiber_palette(label, color):
        return (
            material(f"{label} · base", tint_hex(color, "232022", .23)),
            material(f"{label} · midtone", color),
            material(f"{label} · low", tint_hex(color, "292226", .15)),
            material(f"{label} · warm tips", tint_hex(color, "E9C3A0", .18)),
            material(f"{label} · dark", tint_hex(color, "271F24", .31)),
        )

    def profile(self, z):
        row = 0
        while row < len(self.rings) - 2 and self.rings[row + 1][0] < z:
            row += 1
        a, b, c, d = (
            self.rings[min(max(index, 0), len(self.rings) - 1)]
            for index in (row - 1, row, row + 1, row + 2)
        )
        t = max(0, min(1, (z - b[0]) / (c[0] - b[0])))
        width, front, center, back = [catmull(a[i], b[i], c[i], d[i], t) for i in range(1, 5)]
        if self.broad:
            jaw = max(0.0, 1.0 - abs((z + .076) / .066))
            cheek = math.exp(-((z + .028) / .054) ** 2)
            width *= 1 + .21 * jaw + .068 * cheek
            front -= .0045 * jaw
        if self.elder:
            cheek_hollow = math.exp(-((z + .038) / .033) ** 2)
            width *= 1 - .072 * cheek_hollow
        return width, front, center, back

    def face_y(self, x, z):
        width, front, center, _ = self.profile(z)
        ratio = min(1, abs(x / max(width, 0.001)))
        c = math.sqrt(1 - ratio * ratio)
        y = center + (front - center) * c ** 0.82
        bridge_z = .002 if self.sister else -.002
        bridge_width = .0118 if self.sister else .0140
        bridge_height = .0055 if self.sister else .0088
        bridge_height += .0035 if self.elder else .0024 if self.broad else 0
        bridge = bridge_height * math.exp(-((z - bridge_z) / 0.036) ** 2)
        tip_z = self.nose_tip_z
        tip_falloff = .018 if z >= tip_z else .0105
        tip = (.0089 if self.sister else .0108) * gaussian(x, z, 0, tip_z, .0108, tip_falloff)
        y -= bridge * math.exp(-(x / bridge_width) ** 2) + tip
        alar = gaussian(abs(x), z, .0105, tip_z - .0028, .0062, .0070)
        y -= .0015 * alar
        y += .0050 * gaussian(abs(x), z, self.eye_x, self.eye_z + .001, .026, .018)
        y -= .0025 * gaussian(abs(x), z, self.eye_x, self.eye_z + .024, .032, .010)
        if self.elder:
            y += .0068 * math.exp(-((abs(x) - .064) / .023) ** 2 - ((z + .048) / .019) ** 2)
            y += .0034 * math.exp(-((abs(x) - .052) / .026) ** 2 - ((z + .004) / .010) ** 2)
        y -= .0041 * gaussian(abs(x), z, .063, -.024, .026, .014)
        y -= (.0030 if self.sister else .0023) * gaussian(x, z, 0, self.mouth_z - .002, .025, .014)
        return y

    def head_mesh(self, hair_shadow):
        vertices = []
        colors = []
        levels, sides = self.face_resolution
        bottom = self.rings[0][0]
        top = self.rings[-1][0]
        for i in range(levels):
            z = bottom + (top - bottom) * i / (levels - 1)
            width, _, center, back = self.profile(z)
            for j in range(sides):
                theta = 2 * math.pi * j / sides
                # Spend more rings around the eyes and the nose bridge than behind the hair.
                theta -= .34 * math.sin(theta)
                x = width * math.sin(theta)
                c = math.cos(theta)
                y = self.face_y(x, z) if c >= 0 else center + (back - center) * -c
                point = (x, y, self.z + z)
                vertices.append(point)
                pigment = self.skin_paint(x, z, c)
                if hair_shadow and z > .036 and c > .26:
                    _, _, hit, distance = hair_shadow.ray_cast(point, FRINGE_LIGHT, .056)
                    if hit is not None and distance > .0006:
                        falloff = min(1, (z - .036) / .022, (c - .26) / .30)
                        pigment = mix_color(pigment, self.paint_colors[3], .47 * falloff)
                colors.append(pigment)
        faces = cross_sections(vertices, sides)
        faces.extend((tuple(range(sides - 1, -1, -1)), tuple(range(len(vertices) - sides, len(vertices)))))
        face = mesh_object(self.collection, "Face · continuous sculpt", vertices, faces, (self.skin,))
        paint_mesh(face, colors)

    def skin_paint(self, x, z, facing):
        base = self.skin.diffuse_color[:3]
        front = max(0, facing) ** 0.7
        blush, warmth, light, shadow, shade = self.paint_colors
        cheek = gaussian(abs(x), z, .064, -.024, .027, .016)
        cheek *= 1.05 if x > 0 else 0.95
        result = mix_color(base, blush, cheek * front * (.57 if self.sister else .30))
        highlight = gaussian(abs(x + .002), z, .048, -.016, .027, .030)
        result = mix_color(result, light, highlight * front * .26)
        temple = gaussian(abs(x), z, .088, .021, .020, .052)
        result = mix_color(result, shade, .25 * temple)
        brow_bone = gaussian(abs(x), z, .056, .037, .039, .014)
        result = mix_color(result, light, .12 * brow_bone * front)
        brow_socket = gaussian(abs(x), z, self.eye_x, self.eye_z + .014, .032, .012)
        result = mix_color(result, warmth, .39 * brow_socket * front)
        bridge = gaussian(x, z, -.004, self.nose_tip_z + .012, .0065, .020)
        result = mix_color(result, light, .24 * bridge * front)
        side_plane = gaussian(x, z, .0082 - .060 * (z - self.nose_tip_z),
                              self.nose_tip_z + .004, .0042, .014)
        underside = gaussian(x, z, .002, self.nose_tip_z - .0055, .010, .004)
        result = mix_color(result, shadow, (.14 * side_plane + .18 * underside) * front)
        if self.elder:
            aged_cheek = gaussian(abs(x), z, .071, -.041, .026, .022)
            lower_lid = gaussian(abs(x), z, .054, -.006, .032, .008)
            result = mix_color(result, shade, .34 * aged_cheek * front + .14 * lower_lid * front)
        tone_beneath_lip = gaussian(x, z, .001, -.076, .026, .010)
        result = mix_color(result, warmth, .12 * tone_beneath_lip * front)
        chin = gaussian(x, z, -.001, -.095, .030, .017)
        result = mix_color(result, light, .18 * chin * front)
        under_jaw = gaussian(x, z, .036, -.108, .042, .015)
        return mix_color(result, shadow, .11 * under_jaw)

    def eye(self, side):
        cx = self.eye_x
        cz = self.eye_z + (.0005 if side > 0 else 0)
        width = .0318 if self.sister else .0316
        lift = .0027 if self.sister else .0020
        top = .01625 if self.sister else .0128
        bottom = .0134 if self.sister else .0112
        if self.broad:
            width += .0011
            top *= .92
        if self.elder:
            lift -= .0019
            top *= .74
            bottom *= .92

        upper_arc, lower_arc = (
            ((0, .64, .95, 1, .87, .56, 0), (0, .62, .94, 1, .85, .49, 0))
            if self.sister else
            ((0, .54, .83, .98, 1, .71, 0), (0, .66, .95, 1, .82, .48, 0))
        )

        def lid(t, upper):
            position = min(6, max(0, 3 * (t + 1)))
            segment = min(5, int(position))
            knots = upper_arc if upper else lower_arc
            controls = [knots[min(6, max(0, k))] for k in range(segment - 1, segment + 3)]
            curve = max(0, catmull(*controls, position - segment))
            return cz + lift * t + curve * (top if upper else -bottom)

        name = "L" if side > 0 else "R"
        _, warmth, light, shadow, _ = self.paint_colors
        sclera = self.sclera.diffuse_color[:3]
        sclera_shade = paint_swatch("B69C9B")
        iris_x = side * (cx - .0007) - .00065
        iris_z = cz + (.0027 if self.sister else .0022) + (.0010 if self.elder else 0)
        iris_width = .0175 if self.sister else .0157
        iris_height = .0166 if self.sister else .0147

        def lash_weight(t):
            return smoothstep(-.99, -.66, t) * (1 - smoothstep(.82, 1, t))

        def pigment(x, z, t, v, upper):
            shade = smoothstep(.61, 1.0, v)
            tear = (1 - smoothstep(-1, -.59, t)) * .18
            white = mix_color(sclera, sclera_shade, .40 * shade + tear)

            iris_dx = (x - iris_x) / iris_width
            iris_dz = (z - iris_z) / iris_height
            radius = math.hypot(iris_dx, iris_dz)
            amber = smoothstep(.04, .85, -iris_dz) * (1 - smoothstep(.63, 1, radius))
            color = mix_color(self.iris, self.iris_light, .94 * amber)
            rim = smoothstep(.73, .96, radius)
            color = mix_color(color, self.iris_rim, max(.76 * rim, .44 * shade))
            pupil = 1 - smoothstep(.43, .52, math.hypot(iris_dx, iris_dz * .98))
            color = mix_color(color, self.pupil, pupil)
            color = mix_color(white, color, 1 - smoothstep(.97, 1.028, radius))

            highlight = math.hypot((x - iris_x + .0055) / .0036, (z - iris_z - .0034) / .00315)
            color = mix_color(color, self.glint, .98 * (1 - smoothstep(.47, 1.12, highlight)))
            # A lower reflected bounce in the amber iris, opposite the key light.
            glimmer = math.hypot((iris_dx - .42) / .126, (iris_dz + .46) / .106)
            color = mix_color(color, self.glint, .67 * (1 - smoothstep(.12, 1.15, glimmer)))
            ink_width = (.00365 if self.sister else .00305) * lash_weight(t)
            lash = 1 - smoothstep(ink_width * .76, ink_width + .0004, upper - z)
            return mix_color(color, self.lash, .94 * lash * lash_weight(t))

        # One colored cornea patch keeps the iris, pupil and glint on the same surface.
        columns, rows = self.eye_resolution
        points, colors = [], []
        for row in range(rows):
            v = row / (rows - 1)
            for column in range(columns):
                t = -.998 + 1.996 * column / (columns - 1)
                x = side * (cx + width * t)
                lower, upper = lid(t, False), lid(t, True)
                z = lower + (upper - lower) * v
                bulge = .0025 * math.sin(math.pi * v) * (1 - t * t)
                y = self.face_y(x, z) - .00095 - bulge
                points.append((x, y, self.z + z))
                colors.append(pigment(x, z, t, v, upper))
        faces = cross_sections(points, columns, flip=side < 0, closed=False)
        eye = mesh_object(self.collection, f"Eye.{name} · painted aperture", points, faces, (self.sclera,))
        paint_mesh(eye, colors)

        # The skin rolls over the edge of the cornea and carries the lash pigment.
        for upper in (True, False):
            points, colors = [], []
            direction = 1 if upper else -1
            for index in range(self.lid_sections):
                t = -.993 + 1.986 * index / (self.lid_sections - 1)
                x = side * (cx + width * t)
                z = lid(t, upper)
                taper = (1 - t * t) ** .61
                feather = .0066 if upper else .0042
                lip = (.0035 if self.sister else .0026) * taper * (.74 + .26 * t)
                color = self.skin_paint(x, z, .96)
                rim = mix_color(color, self.lash, .92 * smoothstep(-.96, -.61, t))
                if upper:
                    lanes = (
                        (-.00065, .00169, rim),
                        (.00016, .00199, rim),
                        (lip * .70 + .00018, .00188, rim),
                        (lip + .00070, .00126, mix_color(color, warmth, .43)),
                        (feather * .76 + .00045, .00060, mix_color(color, shadow, .20 * taper)),
                        (feather + .00140, .00016, color),
                    )
                else:
                    lanes = (
                        (-.00058, .00112, mix_color(color, warmth, .61 * taper)),
                        (.00030, .00142, mix_color(color, warmth, .44 * taper)),
                        (.00132, .00134, mix_color(color, light, .23 * taper)),
                        (.00249, .00092, mix_color(color, light, .18 * taper)),
                        (.00360, .00042, color),
                        (feather + .00085, .00016, color),
                    )
                for offset, roll, paint in lanes:
                    height = z + direction * offset * taper
                    y = self.face_y(x, height) - roll * (.56 + .44 * taper)
                    points.append((x, y, self.z + height))
                    base = self.skin_paint(x, height, .96)
                    colors.append(mix_color(base, paint, .83 + .17 * taper))
            lanes_count = len(lanes)
            faces = cross_sections(points, lanes_count, flip=(side > 0) == upper, closed=False)
            label = "upper fold" if upper else "lower fold"
            lid_mesh = mesh_object(self.collection, f"Eye.{name} · {label}", points, faces, (self.eyelid_skin,))
            paint_mesh(lid_mesh, colors)

        brow = []
        for index in range(25):
            t = index / 24
            x = side * ((.0256 if self.sister else .0240) + .059 * t)
            arch = math.sin(math.pi * t ** (1.28 if self.sister else 1.08))
            z = (.0319 if self.sister else .0316) + (.0072 if self.sister else .0069) * arch
            z += (.0009 if side > 0 else 0) * (1 - .67 * t)
            z -= (.0033 if self.sister else -.0005) * t
            thickness = (.0048 if self.sister else .0062) * smoothstep(-.09, .19, t) * (1 - .98 * t ** 1.69)
            if self.elder:
                z += .0024 * arch
                thickness *= 1.20
            for displacement in (-.46 * thickness, .54 * thickness):
                height = z + displacement
                brow.append((x, self.face_y(x, height) - .00135, self.z + height))
        faces = cross_sections(brow, 2, flip=side > 0, closed=False)
        mesh_object(self.collection, f"Eye.{name} · brow", brow, faces, (self.brow,))

    def face_detail(self):
        width = .0287 if self.sister else .0339
        lip_base = paint_swatch(tint_hex(self.skin_hex, "B74951", .61 if self.sister else .35))
        vertices = []
        colors = []
        for i in range(35):
            t = -1 + 2 * i / 34
            x = t * width
            crease = self.mouth_z + (.0073 if self.sister else .0050) * t * t
            crease += (-.0007 if self.sister else .0016) * t
            crease += (.00096 if self.sister else .00035) * math.exp(-(t / .23) ** 2)
            taper = (1 - abs(t) ** 1.18) ** .72
            cupid = 1 + 0.40 * math.exp(-((abs(t) - .33) / .19) ** 2)
            upper = (.0036 if self.sister else .0025) * taper * cupid
            lower = (.0054 if self.sister else .0038) * taper
            glow = .28 + .40 * math.exp(-((t + .16) / .44) ** 2)
            lower_mid = mix_color(lip_base, self.lip_light, glow)
            tint = 1 - abs(t) ** 4
            for z, depth, pigment, strength in (
                (crease - lower, .00065, lip_base, .06),
                (crease - lower * .51, .00153, lower_mid, .86),
                (crease - lower * .17, .00188, self.lip_shadow, .94),
                (crease + upper * .17, .00185, self.lip_shadow, 1.0),
                (crease + upper * .60, .00172, lip_base, .90),
                (crease + upper, .00065, lip_base, .14),
            ):
                vertices.append((x, self.face_y(x, z) - depth, self.z + z))
                colors.append(mix_color(self.skin_paint(x, z, .94), pigment, tint * strength))
        faces = cross_sections(vertices, 6, flip=True, closed=False)
        lips = mesh_object(self.collection, "Lips · closed smile", vertices, faces, (self.lips,))
        paint_mesh(lips, colors)

        # Use one short contour on the shadow side of the nose tip.
        nose_vertices = []
        nose_colors = []
        nose_color = paint_swatch(tint_hex(self.skin_hex, "724945", .52))
        nose_material = material("Nose · skin plane", self.skin_hex)
        nose_z = self.nose_tip_z + (.0036 if self.sister else .0056)
        rows = 23
        for index in range(rows):
            t = index / (rows - 1)
            x = .0071 + .0023 * t - .0034 * t ** 3
            z = nose_z - (.0094 if self.sister else .0126) * t
            strength = math.sin(math.pi * t)
            half_width = (.00096 if self.sister else .0012) * strength ** .68
            for step in (-1, 0, 1):
                u = x + half_width * step
                y = self.face_y(u, z) - .00125
                nose_vertices.append((u, y, self.z + z))
                painted = self.skin_paint(u, z, .98)
                nose_colors.append(mix_color(painted, nose_color, strength * (.76 if step == 0 else 0)))
        nose_faces = []
        for index in range(rows - 1):
            start = index * 3
            for lane in range(2):
                a = start+lane
                nose_faces.append((a, a + 3, a + 4, a + 1))
        nose = mesh_object(self.collection, "Nose · painted tip plane", nose_vertices,
                           nose_faces, (nose_material,))
        paint_mesh(nose, nose_colors)

    def paint_neck(self, neck):
        mat = material("Skin · neck", self.skin_hex)
        neck.data.materials[0] = mat
        points = [vertex.co for vertex in neck.data.vertices]
        bottom = min(point.z for point in points)
        span = max(point.z for point in points) - bottom
        radius = max(abs(point.x) for point in points)
        skin = mat.diffuse_color[:3]
        shadow = self.paint_colors[3]
        colors = []
        for x, y, z in points:
            height = (z - bottom) / span
            front = smoothstep(-.095, .04, -y)
            center = max(0, 1 - (x / radius) ** 2)
            edge = .84 - .145 * center * front
            shade = .71 * smoothstep(edge - .16, edge + .075, height)
            colors.append(mix_color(skin, shadow, shade))
        paint_mesh(neck, colors)

    def ear_mesh(self, side):
        x = side * (0.098 if self.sister else 0.103)
        if self.broad:
            x += side * .009
        center_y = 0.010
        center_z = -.029 if self.elder else -.025
        outer = []
        palette = (self.ear_outer, self.ear, self.ear_light)
        sides = 16 if self.detail == "field" else 26
        for ring, lift in ((0.28, -0.019), (0.61, -0.025), (0.88, -0.029), (1, -0.013), (0.84, 0.004)):
            for j in range(sides):
                angle = 2 * math.pi * j / sides
                h = math.sin(angle)
                dx = ring * (0.017 * math.cos(angle) + 0.0035 * h)
                y = center_y + lift + 0.009 * ring * math.cos(angle)
                outer.append((x + side * dx, y, self.z + center_z + ring * (0.031 if self.sister else 0.034) * h))
        faces = cross_sections(outer, sides, flip=True)
        faces.extend((tuple(range(sides)), tuple(range(len(outer) - 1, len(outer) - sides - 1, -1))))
        if side < 0:
            faces = [face[::-1] for face in faces]
        mesh_object(self.collection, "Ear.L" if side > 0 else "Ear.R", outer, faces, palette,
                    [1] * sides + [2] * sides + [0] * (2 * sides) + [1, 0])

    def scalp(self):
        vertices = []
        sides, rings = self.scalp_resolution
        for i in range(rings):
            p = i / (rings - 1)
            for j in range(sides):
                angle = 2 * math.pi * j / sides
                c, s = math.cos(angle), math.sin(angle)
                front = max(0, c)
                low = -0.064 + 0.144 * front ** 0.72 + 0.020 * s * front
                if self.hair_style == "long":
                    low -= 0.016 * max(0, -c)
                if self.hair_style == "short":
                    low += .016 * (1 - front)
                if self.elder:
                    low += .016 * front * abs(s)
                low += 0.013 * math.exp(-((abs(s) - 0.91) / 0.16) ** 2) * max(0, c + 0.18)
                z = low + (0.137 - low) * math.sin(p * math.pi / 2)
                width, _, yc, back = self.profile(z)
                lift = 0.009 * (1 - p ** 3) + 0.0017 + 0.004 * p**3
                x = (width + lift) * s
                y = (self.face_y(width * s, z) if c >= 0 else yc + (back - yc) * -c) - c * lift
                vertices.append((x, y, self.z + z + 0.009 * p + 0.009 * p**4))
        faces = cross_sections(vertices, sides)
        faces.append(tuple(range(len(vertices) - sides, len(vertices))))
        mesh_object(self.collection, "Hair · scalp and nape", vertices, faces, (self.hair[0],))

    def lock(self, name, keys, mat, hint=(0, -1, 0), thickness=0.49, *, beard=False):
        points = []
        n, subdivisions = self.lock_resolution
        for i in range(len(keys) - 1):
            a, b, c, d = (keys[min(max(j, 0), len(keys) - 1)] for j in (i - 1, i, i + 1, i + 2))
            for step in range(subdivisions):
                points.append(tuple(catmull(*values, step / subdivisions) for values in zip(a, b, c, d)))
        points.append(keys[-1])
        vertices = []
        outward = Vector(hint)
        colors = []
        phase = (sum(map(ord, name)) % 31) / 31
        # A single painted, continuous lock. Tapered sheen follows its own
        # twisting cross-section, so the ends read as hair even from above.
        base = (self.beard if beard else self.hair)[mat].diffuse_color[:3]
        low = tuple(channel * .45 for channel in self.hair_base)
        key = mix_color(base, paint_swatch('FFCB89'), .045 if self.elder else .081)
        last_left = None
        for j, (*location, radius) in enumerate(points):
            at = Vector(location)
            tangent = Vector(points[min(j + 1, len(points) - 1)][:3]) - Vector(points[max(0, j - 1)][:3])
            tangent.normalize()
            left = tangent.cross(outward).normalized()
            if last_left is not None:
                transported = (last_left - tangent * last_left.dot(tangent)).normalized()
                if left.dot(transported) < 0:
                    left.negate()
                left = transported.lerp(left, .58).normalized()
            last_left = left
            normal = left.cross(tangent).normalized()
            progress = j / (len(points) - 1)
            shine = math.exp(-((progress - .33 - phase * .19) / .138) ** 2)
            twist = .26 * math.sin(4.1 * progress + 2.8 * phase)
            for k in range(n):
                angle = 2 * math.pi * k / n
                angle += twist
                ridge = max(0, math.sin(angle))
                transverse = math.cos(angle)
                lift = math.sin(angle)
                if lift > 0:
                    lift = (0.59 + 0.23 * transverse) * lift
                else:
                    lift *= 0.34
                point = at + left * transverse * radius + normal * lift * radius * thickness
                point += normal * 0.09 * ridge ** 6 * radius
                vertices.append((point.x, point.y, self.z + point.z))
                value = min(1, .22 + ridge * .74 + .13 * progress)
                crest = ridge ** 3 * (.13 + .67 * shine) * (.51 + .49 * progress)
                colors.append(mix_color(mix_color(low, base, value), key, crest))
        faces = cross_sections(vertices, n, flip=True)
        faces.extend((tuple(range(n)), tuple(range(len(vertices) - 1, len(vertices) - n - 1, -1))))
        part = "Beard" if beard else "Hair"
        pigment = material(f"{part} · ribbon", "46312C", roughness=.54)
        lock = mesh_object(self.collection, f"{part} · {name}", vertices, faces, (pigment,))
        paint_mesh(lock, colors)

    def hairline(self):
        # Break up the round scalp at the temples and across the back,
        # where most gameplay cameras see the pilgrim.
        long = self.hair_style == "long"
        short = self.hair_style == "short"
        for side in (-1, 1):
            offset = .009 * side
            if not short:
                self.lock(f"temple {side}", (
                    (side*.057,-.067,.114,.003), (side*.086,-.062,.085+offset,.014),
                    (side*.107,-.048,.055,.014), (side*.111,-.036,.021,.011),
                    (side*.097,-.041,-.008,.006), (side*.102,-.046,-.032,.001),
                ), 1, (side*.68,-.8,.2), thickness=.5)
            for row in range(2 if not short else 1):
                points = []
                for step in range(7):
                    t = step / 6
                    az = side * (.23 + .72*row + .40*t + .23*math.sin(3.9*t)) - .11
                    el = 1.35 - t * (1.83 + .19 * row + offset * 3 - .14 * short)
                    radius = .121 + .009 * math.sin(math.pi*t)
                    x = radius * math.sin(az) * math.cos(el)
                    y = .009 + radius * math.cos(az) * math.cos(el)
                    z = .017 + .145 * math.sin(el)
                    if long and step > 4:
                        z -= .011 * (step - 4)
                    points.append((x,y,z,(.006,.020,.026,.025,.021,.011,.0007)[step]))
                self.lock(f"nape {side} {row}", points, 2 if row else 1,
                          (side*.37,.89,.23), thickness=.46)
        if short:
            return
        self.lock("parting curl", (
            (.030,-.041,.137,.001), (.012,-.081,.131,.007),
            (-.021,-.102,.111,.007),(-.054,-.109,.087,.005),
            (-.076,-.104,.078,.003),(-.094,-.086,.076,.0005),
        ), 2, (0,-1,.45), thickness=.52)
        if long:
            self.lock("wispy curl", (
                (.038,-.058,.125,.001), (.043,-.091,.099,.009),
                (.053,-.105,.073,.007),(.072,-.103,.059,.004),
                (.082,-.095,.057,.0005),
            ), 1, (0,-1,.25), thickness=.49)

    def waves(self):
        if self.hair_style == "long":
            self.long_waves()
        elif self.hair_style == "short":
            self.short_waves()
        else:
            self.cropped_waves()

    def short_waves(self):
        # Flatten the sides and let a few points carry the crest silhouette.
        short_layers = (
            ("upper left", (
                (.047,.023,.123,.006), (.017,.015,.141,.023), (-.022,-.005,.143,.025),
                (-.056,-.021,.121,.023), (-.085,-.031,.101,.016), (-.114,-.032,.105,.002),
            ), 2, (0,-.4,1)),
            ("left part", (
                (.035,-.025,.135,.008), (.015,-.051,.129,.021), (-.018,-.073,.116,.024),
                (-.052,-.083,.092,.018), (-.083,-.077,.071,.013), (-.106,-.061,.064,.002),
            ), 1, (0,-.86,.32)),
            ("front curl", (
                (.029,-.051,.124,.006), (.016,-.083,.107,.014), (.003,-.101,.084,.014),
                (-.010,-.104,.071,.007), (-.023,-.103,.067,.002),
            ), 3, (0,-1,.44)),
            ("right part", (
                (.032,-.036,.129,.006), (.059,-.057,.115,.021), (.079,-.065,.096,.020),
                (.099,-.057,.076,.015), (.116,-.047,.063,.009), (.126,-.037,.064,.002),
            ), 1, (.48,-.79,.30)),
            ("back crest", (
                (.028,.020,.137,.010), (.064,.033,.132,.024), (.087,.066,.101,.025),
                (.097,.087,.064,.017), (.110,.085,.037,.002),
            ), 2, (.51,.35,.77)),
        )
        for side in (-1, 1):
            for depth in (.039, .078):
                coords = (
                    (.078, depth, .084, .007), (.098, depth + .012, .053, .022),
                    (.108, depth + .005, .021, .024), (.104, depth -.004, -.008, .018),
                    (.097, depth -.012, -.041, .012), (.109, depth -.022, -.047, .002),
                )
                self.lock("clipped side", tuple((x * side, y, z, w) for x,y,z,w in coords),
                          2, (side,.31,0), thickness=.58)
        for label, coords, shade, direction in short_layers:
            self.lock(label, coords, shade, direction, thickness=.64)

    def surface_trace(self, label, points, width, color):
        vertices = []
        for i in range(len(points) - 1):
            a,b,c,d = (points[min(max(j, 0), len(points) - 1)] for j in (i-1,i,i+1,i+2))
            for step in range(5):
                t = step / 5
                x,z = tuple(catmull(*axis,t) for axis in zip(a,b,c,d))
                nx,nz = -(c[1]-b[1]), c[0]-b[0]
                size = math.hypot(nx,nz)
                radius = width * (.36 + .64 * math.sin(math.pi * (i+t) / (len(points)-1)))
                for side in (-1,1):
                    dx,dz = x + side * nx * radius / size, z + side * nz * radius / size
                    vertices.append((dx, self.face_y(dx,dz) - .00135, self.z + dz))
        faces = [(i,i+2,i+3,i+1) for i in range(0,len(vertices)-2,2)]
        mesh_object(self.collection, label, vertices, faces, (color,))

    def age_lines(self):
        self.surface_trace("Age · forehead", ((-.059,.053),(-.029,.055),(.003,.054),(.030,.056),(.052,.055)),
                           .00074, self.wrinkle)
        self.surface_trace("Age · upper forehead", ((-.040,.068),(-.008,.066),(.023,.068),(.045,.065)),
                           .00060, self.wrinkle)
        for side in (-1,1):
            for label, points, width, color in (
                ("outer eye", ((.090,.005),(.094,.003),(.098,.001)), .00069, self.wrinkle),
                ("lower gully", ((.054,-.014),(.069,-.015),(.081,-.011),(.092,-.006)), .00067, self.wrinkle),
                ("lower lid reflected", ((.044,-.010),(.057,-.011),(.078,-.007)), .00076, self.wrinkle_shine),
                ("smile fold", ((.033,-.035),(.045,-.043),(.052,-.052)), .00073, self.wrinkle),
            ):
                self.surface_trace(f"Age · {label}", tuple((side*x,z) for x,z in points), width, color)

    def beard_point(self, across, progress):
        length = self.beard_style == "long"
        side = abs(across)
        x_root = across * (.105 if length else .113)
        z_root = (-.084 if length else -.080) + .076 * side ** (2.8 if length else 2.40)
        y_root = self.face_y(x_root, z_root) - .0036
        z_tip = (-.177 if length else -.137) + (.088 if length else .090) * side ** (1.65 if length else 2.28)
        z_tip += (.0054 if length else .0033) * math.sin(across * 31.0 + 1.0) * (1-side)
        x_tip = across * (.064 if length else .096)
        y_tip = (-.071 if length else -.058) + .026 * side ** 1.6
        mix = progress ** 1.42
        x = (1-mix) * x_root + mix * x_tip
        z = (1-progress) * z_root + progress * z_tip
        y = (1-progress) * y_root + progress * y_tip
        y -= (.024 if length else .012) * math.sin(math.pi * progress) * (1 - .50 * side)
        width = self.profile(z)[0]
        if z > self.rings[0][0] and abs(x) <= width:
            y = min(y,self.face_y(x,z) - (.006 if length else .004))
        y -= .0016 * math.sin(across * 22) * math.sin(math.pi * progress)
        return x,y,z

    def facial_hair(self):
        long = self.beard_style == "long"
        vertices = []
        faces = []
        shades = []
        columns, rows = (23, 9) if self.detail == "field" else (39, 14)
        for row in range(rows):
            for col in range(columns):
                across = -1 + 2*col / (columns-1)
                x,y,z = self.beard_point(across, row/(rows-1))
                vertices.append((x,y,self.z + z))
        for row in range(rows-1):
            for col in range(columns-1):
                i = row*columns + col
                faces.append((i,i+columns,i+columns+1,i+1))
                shades.append(1 if row > 1 and 3 < col < columns-5 else 2)
        # Close the underside with a narrow volume tucked behind the jaw.
        back = len(vertices)
        for col in range(columns):
            x,y,z = self.beard_point(-1+2*col/(columns-1), 1)
            vertices.append((x*.88, y + (.028 if long else .021), self.z + z + .013))
        for col in range(columns-1):
            i = (rows-1)*columns + col
            faces.append((i,i+1,back+col+1,back+col))
            shades.append(4)
        mesh_object(self.collection, "Beard · jaw mantle", vertices, faces, self.beard, shades)

        for spread in (-.83,-.59,-.34,-.11,.17,.40,.65,.86):
            keys = []
            for progress, radius in ((.19,.004),(.42,.010),(.66,.011),(.84,.007),(1,.001)):
                x,y,z = self.beard_point(spread,progress)
                if progress == 1:
                    z -= .008 if long else .0027
                keys.append((x,y-.0023,z,radius*(1.2 if long else .82)))
            shade = 3 if spread in (-.59,.17,.65) else 1
            self.lock("cut locks", tuple(keys), shade, (0,-1,-.16), thickness=.65, beard=True)

        for side in (-1,1):
            options = ((.002,-.053,.0036),(.014,-.052,.0068),(.032,-.054,.0062),
                       (.047,-.060,.0046),(.063 if long else .064,-.071,.0011))
            keys = tuple((side*x,self.face_y(side*x,z)-.0062,z,r*(1.14 if long else 1.0))
                         for x,z,r in options)
            self.lock("tapered mustache", keys, 3 if long else 2, (0,-1,.28), thickness=.74, beard=True)

    def cropped_waves(self):
        pieces = (
            ("left crown", (
                (0.056, 0.016, 0.126, 0.008), (0.017, 0.002, 0.147, 0.033),
                (-0.022, -0.007, 0.151, 0.029), (-0.059, -0.025, 0.128, 0.030),
                (-0.085, -0.025, 0.114, 0.021), (-0.109, -0.018, 0.114, 0.009),
                (-0.119, -0.004, 0.126, 0.001),
            ), 2, (0, -0.4, 1)),
            ("left sweep", (
                (0.035, -0.034, 0.139, 0.009), (0.009, -0.064, 0.129, 0.025),
                (-0.021, -0.087, 0.117, 0.029), (-0.061, -0.093, 0.093, 0.027),
                (-0.087, -0.088, 0.075, 0.019), (-0.112, -0.075, 0.070, 0.011),
                (-0.129, -0.056, 0.078, 0.001),
            ), 1, (0, -0.8, 0.4)),
            ("forelock", (
                (0.028, -0.058, 0.131, 0.005), (0.026, -0.082, 0.113, 0.016),
                (0.020, -0.100, 0.091, 0.017), (0.005, -0.107, 0.069, 0.012),
                (-0.015, -0.109, 0.055, 0.008), (-0.038, -0.105, 0.055, 0.003),
                (-0.047, -0.099, 0.062, 0.001),
            ), 3, (0, -1, 0)),
            ("right raised crown", (
                (0.009, 0.019, 0.141, 0.010), (0.045, 0.026, 0.149, 0.026),
                (0.070, 0.039, 0.134, 0.024), (0.086, 0.058, 0.106, 0.022),
                (0.112, 0.045, 0.089, 0.013), (0.127, 0.030, 0.095, 0.001),
            ), 2, (0.4, 0.45, 1)),
            ("right temple sweep", (
                (0.025, -0.047, 0.132, 0.008), (0.048, -0.076, 0.117, 0.023),
                (0.075, -0.084, 0.094, 0.025), (0.091, -0.079, 0.071, 0.023),
                (0.103, -0.068, 0.054, 0.017), (0.119, -0.054, 0.045, 0.008),
                (0.132, -0.040, 0.057, 0.001),
            ), 1, (0.35, -0.8, 0.15)),
        )
        for side in (-1, 1):
            sign = "left" if side < 0 else "right"
            for depth, height in ((0.073, 0), (0.035, 0.015)):
                strand = (
                    (0.072, depth + 0.008, 0.098, 0.007),
                    (0.091, depth + 0.012, 0.062, 0.027),
                    (0.107, depth + 0.010, 0.026, 0.022),
                    (0.104, depth + 0.001, -0.015, 0.019),
                    (0.097, depth - 0.007, -0.055 + height, 0.018),
                    (0.110, depth - 0.012, -0.062 + height, 0.009),
                    (0.122, depth - 0.012, -0.058 + height, 0.001),
                )
                self.lock(f"{sign} side wave", tuple((side*x,y,z,w) for x,y,z,w in strand),
                          2 if depth > 0.04 else 1, (side,0.20,0.1), thickness=0.65)
        for label, points, palette, orientation in pieces:
            self.lock(label, points, palette, orientation, thickness=0.57)

    def long_waves(self):
        # Rear sheets hug the neck before flowing apart behind the shoulders.
        for side in (-1, 1):
            sign = "right" if side > 0 else "left"
            offset = 0 if side > 0 else 0.038
            strands = (
                ((0.022, 0.088, 0.108, 0.012), (0.048, 0.103, 0.065, 0.050),
                 (0.068, 0.105, -0.016, 0.049), (0.069, 0.096, -0.102, 0.048),
                 (0.078, 0.101, -0.178, 0.039), (0.093, 0.081, -0.254, 0.035),
                 (0.113, 0.067, -0.305, 0.015), (0.132, 0.070, -0.323, 0.001)),
                ((0.069, 0.068, 0.101, 0.013), (0.095, 0.074, 0.056, 0.031),
                 (0.109, 0.076, -0.006, 0.036), (0.098, 0.065, -0.073, 0.036),
                 (0.115, 0.050, -0.135, 0.033), (0.153, 0.029, -0.197, 0.027),
                 (0.150, 0.015, -0.251, 0.025), (0.167, 0.002, -0.287, 0.001)),
                ((0.082, 0.036, 0.091, 0.007), (0.104, 0.024, 0.052, 0.026),
                 (0.119, 0.007, 0.004, 0.026), (0.104, -0.015, -0.056, 0.023),
                 (0.111, -0.019, -0.102, 0.024), (0.144, -0.031, -0.151, 0.026),
                 (0.156, -0.027, -0.208, 0.018), (0.144, -0.028, -0.253, 0.011),
                 (0.158, -0.038, -0.288, 0.001)),
                ((0.086, -0.017, 0.093, 0.007), (0.108, -0.044, 0.050, 0.017),
                 (0.110, -0.047, 0.001, 0.017), (0.103, -0.043, -0.037, 0.013),
                 (0.107, -0.038, -0.073, 0.014), (0.134, -0.041, -0.105, 0.015),
                 (0.150, -0.052, -0.145, 0.011), (0.143, -0.061, -0.185, 0.006),
                 (0.157, -0.065, -0.215, 0.001)),
            )
            for i, strand in enumerate(strands):
                direction = (side*0.6, 0.82, 0) if i < 2 else (side*0.7, -0.6, 0)
                self.lock(f"{sign} cascade {i+1}",
                          tuple((side*x,y,z+offset*min(1,max(0,-z*6)),w)
                                for x,y,z,w in strand), (4, 2, 1, 3)[i],
                          direction, thickness=0.79 if i == 0 else 0.56)
        pieces = (
            ("swept crest", (
                (0.051, 0.017, 0.135, 0.005), (0.027, -0.008, 0.151, 0.023),
                (-0.010, -0.035, 0.151, 0.027), (-0.048, -0.065, 0.127, 0.023),
                (-0.075, -0.070, 0.102, 0.018), (-0.101, -0.064, 0.084, 0.013),
                (-0.120, -0.049, 0.086, 0.001),
            ), 3, (0,-0.55,0.92)),
            ("long side fringe", (
                (0.028, -0.040, 0.137, 0.008), (0.008, -0.072, 0.128, 0.027),
                (-0.031, -0.094, 0.103, 0.030), (-0.064, -0.098, 0.077, 0.023),
                (-0.086, -0.092, 0.053, 0.016), (-0.106, -0.074, 0.040, 0.012),
                (-0.124, -0.054, 0.043, 0.001),
            ), 1, (0,-0.85,0.25)),
            ("forehead ribbon", (
                (0.024, -0.051, 0.127, 0.005), (0.009, -0.073, 0.111, 0.015),
                (-0.012, -0.095, 0.090, 0.015), (-0.033, -0.104, 0.071, 0.011),
                (-0.052, -0.106, 0.059, 0.006), (-0.072, -0.093, 0.055, 0.001),
            ), 2, (0,-1,0.20)),
            ("narrow side fringe", (
                (0.028, -0.029, 0.137, 0.005), (0.043, -0.064, 0.122, 0.023),
                (0.067, -0.079, 0.104, 0.023), (0.081, -0.080, 0.078, 0.018),
                (0.095, -0.070, 0.054, 0.017), (0.113, -0.053, 0.042, 0.011),
                (0.124, -0.047, 0.022, 0.001),
            ), 2, (0.45,-0.9,0.15)),
            ("right crown sweep", (
                (0.021, 0.012, 0.145, 0.010), (0.049, 0.018, 0.147, 0.029),
                (0.076, 0.036, 0.125, 0.028), (0.095, 0.053, 0.092, 0.023),
                (0.111, 0.057, 0.059, 0.015), (0.111, 0.064, 0.036, 0.001),
            ), 2, (0.4,0.1,0.92)),
        )
        for label, points, palette, orientation in pieces:
            self.lock(label, points, palette, orientation, thickness=0.64)

def build_head(collection, variant, head_z, profile=None, *, detail="workshop"):
    """Build the painted face and apply the selected age and hair profile."""
    face = Head(collection, variant, head_z, {} if profile is None else profile, detail)
    face.scalp()
    face.waves()
    face.hairline()
    face.head_mesh(hair_shadow_mesh(collection.objects))
    neck = collection.objects.get("Neck")
    if neck is not None:
        face.paint_neck(neck)
    for side in (-1, 1):
        face.ear_mesh(side)
        face.eye(side)
    face.face_detail()
    if face.elder:
        face.age_lines()
    if face.beard_style != "none":
        face.facial_hair()
