"""Editable costume and rig geometry based on the approved pilgrim models."""

import math
import bpy
from mathutils import Vector

from .proportions import FRAMES, fitting

COLORS = {
    "Flax · oat": "D3B184", "Flax · light": "E1C396", "Flax · shade": "A68B6A",
    "Flax · seam": "B79570", "Indigo · mantle": "253950", "Indigo · light": "465D76",
    "Indigo · dark": "1E2C41", "Indigo · seam": "678297", "Brick · scarf": "8E3E32",
    "Brick · light": "AD543B", "Brick · dark": "69302A", "Brick · seam": "CF9B70",
    "Olive · trousers": "3F4948", "Olive · seam": "747868", "Leather · umber": "57413A",
    "Leather · tan": "986848", "Leather · dark": "3F302B", "Leather · seam": "C09868",
    "Bronze": "B98A4D", "Bronze · light": "D2AC66", "Parchment": "F2D2A0",
    "Wax": "994336", "Skin · brother": "CB8D64", "Skin · sister": "D69A75",
}


def color(hex_code):
    srgb = tuple(int(hex_code[i:i + 2], 16) / 255 for i in (0, 2, 4))
    return tuple(channel / 12.92 if channel < .04045 else ((channel + .055) / 1.055) ** 2.4 for channel in srgb) + (1,)


def material(name, hex_code, roughness=.79, metallic=0):
    mat = bpy.data.materials.new(name)
    mat.diffuse_color = color(hex_code)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = mat.diffuse_color
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Specular IOR Level"].default_value = .27
    return mat


def mesh_object(collection, label, coordinates, faces, materials, indices=None, smooth=True):
    mesh = bpy.data.meshes.new(label)
    mesh.from_pydata(coordinates, [], faces)
    mesh.update()
    for mat in materials:
        mesh.materials.append(mat)
    for poly in mesh.polygons:
        poly.use_smooth = smooth
        if indices:
            poly.material_index = indices[poly.index]
    obj = bpy.data.objects.new(label, mesh)
    collection.objects.link(obj)
    return obj


def mark(obj, bone):
    obj["bone"] = bone
    return obj


def blender_primitive(collection, obj, name, shade, bone, smooth=True):
    for current_collection in list(obj.users_collection):
        current_collection.objects.unlink(obj)
    collection.objects.link(obj)
    obj.name = name
    obj.data.materials.append(MATS[shade])
    for poly in obj.data.polygons:
        poly.use_smooth = smooth
    return mark(obj, bone)


def ellipsoid(collection, name, pos, radii, shade, bone, direction=None, segments=14, rings=9):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, location=pos)
    obj = bpy.context.object
    obj.scale = radii
    if direction:
        obj.rotation_mode = 'QUATERNION'
        obj.rotation_quaternion = Vector(direction).to_track_quat('Z', 'Y')
    return blender_primitive(collection, obj, name, shade, bone)


def block(collection, name, pos, dims, shade, bone, bevel=.009, angle=0):
    bpy.ops.mesh.primitive_cube_add(size=1, location=pos)
    obj = bpy.context.object
    obj.dimensions = dims
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    bevel_modifier = obj.modifiers.new("Rounded edges", 'BEVEL')
    bevel_modifier.width = bevel
    bevel_modifier.segments = 2
    bpy.ops.object.modifier_apply(modifier=bevel_modifier.name)
    obj.rotation_euler.y = angle
    return blender_primitive(collection, obj, name, shade, bone, smooth=False)


def path_tube(collection, name, centers, radii, shade, bone, sides=8, plane=None, weights=None):
    coordinates = []
    for row, center in enumerate(centers):
        center = Vector(center)
        tangent = (Vector(centers[min(row+1, len(centers)-1)]) - Vector(centers[max(row-1, 0)])).normalized()
        guide = Vector(plane or (0, 1, 0))
        across = tangent.cross(guide).normalized()
        depth = across.cross(tangent).normalized()
        wide, deep = radii[row] if isinstance(radii[row], tuple) else (radii[row], radii[row])
        for index in range(sides):
            angle = math.tau * index / sides
            coordinates.append(center + across * (wide * math.cos(angle)) + depth * (deep * math.sin(angle)))
    faces = []
    for row in range(len(centers)-1):
        faces.extend((row*sides+k, row*sides+(k+1)%sides, (row+1)*sides+(k+1)%sides, (row+1)*sides+k) for k in range(sides))
    faces.append(tuple(range(sides-1, -1, -1)))
    faces.append(tuple(range(len(coordinates)-sides, len(coordinates))))
    faces = [tuple(reversed(face)) for face in faces]
    obj = mark(mesh_object(collection, name, coordinates, faces, [MATS[shade]]), bone)
    if weights:
        for row, influences in enumerate(weights):
            for name, influence in influences.items():
                if influence:
                    group = obj.vertex_groups.get(name) or obj.vertex_groups.new(name=name)
                    group.add(list(range(row*sides, (row+1)*sides)), influence, 'REPLACE')
    return obj


def loft(collection, name, loops, bone, shades, sides=28, crease=.006, weights=None, trim=()):
    coordinates = []
    for row, (x, y, z, width, depth) in enumerate(loops):
        for i in range(sides):
            a = math.tau * i / sides
            wrinkle = crease * (math.sin(5*a+row*.73) + .36*math.sin(8*a-row*.4))
            coordinates.append((x + (width+wrinkle)*math.cos(a), y + (depth+wrinkle)*math.sin(a), z + .58*wrinkle))
    faces, indices = [], []
    for row in range(len(loops)-1):
        for i in range(sides):
            faces.append((row*sides+i, row*sides+(i+1)%sides, (row+1)*sides+(i+1)%sides, (row+1)*sides+i))
            a = math.tau * (i+.5) / sides
            tone = 0
            if len(shades) > 1 and (row in trim or math.sin(a) > .72):
                tone = 1
            if len(shades) > 2 and row not in trim and -.87 < math.sin(a) < -.55 and (i+2*row) % 7 < 3:
                tone = 2
            indices.append(tone)
    faces.extend((tuple(range(sides-1, -1, -1)), tuple(range(len(coordinates)-sides, len(coordinates)))))
    indices.extend((0, 0))
    obj = mark(mesh_object(collection, name, coordinates, faces, [MATS[shade] for shade in shades], indices), bone)
    if weights:
        for row, influences in enumerate(weights):
            for name, influence in influences.items():
                if influence:
                    group = obj.vertex_groups.get(name) or obj.vertex_groups.new(name=name)
                    group.add(list(range(row*sides, (row+1)*sides)), influence, 'REPLACE')
    return obj


def sheet(collection, label, rows, shades, bone, bands=None, thickness=.004):
    cols = len(rows[0])
    coords = [point for row in rows for point in row]
    faces, mat_ids = [], []
    for j in range(len(rows)-1):
        for k in range(cols-1):
            faces.append((j*cols+k, (j+1)*cols+k, (j+1)*cols+k+1, j*cols+k+1))
            mat_ids.append(bands(j,k) if bands else 0)
    obj = mark(mesh_object(collection, label, coords, faces, [MATS[shade] for shade in shades], mat_ids), bone)
    bpy.context.view_layer.objects.active = obj
    shell = obj.modifiers.new("Fabric thickness", "SOLIDIFY")
    shell.thickness = thickness
    bpy.ops.object.modifier_apply(modifier=shell.name)
    return obj


def ribbon(collection, name, centers, widths, shade, bone, seam=None):
    rows = []
    for i, center in enumerate(centers):
        center = Vector(center)
        tangent = Vector(centers[min(i+1, len(centers)-1)]) - Vector(centers[max(i-1, 0)])
        cross = tangent.cross(Vector((0, 1, 0)))
        if cross.length < .01:
            cross = Vector((1, 0, 0))
        offset = cross.normalized() * widths[i] / 2
        rows.append([center-offset, center, center+offset])
    obj = sheet(collection, name, rows, [shade], bone, thickness=.007)
    if seam:
        for col in (0, 2):
            points = [tuple(row[col].lerp(row[1], .19) + Vector((0, -.003 if row[1].y < 0 else .003, 0))) for row in rows]
            path_tube(collection, name + " · tooling", points, [.0018]*len(points), seam, bone, 5)
    return obj


def add_long_skirt(collection, fit):
    """Make a lined ankle-length skirt with a separate folded side panel."""
    sections = 64
    # Waist, hip, knee and intentionally broad low hem in authored units.
    profile = (
        (1.047,.151,.113), (1.015,.155,.119), (.966,.174,.134),
        (.892,.183,.142), (.810,.193,.151), (.713,.203,.164),
        (.614,.217,.179), (.511,.231,.189), (.407,.249,.206),
        (.318,.263,.222), (.263,.273,.235), (.238,.278,.239),
        (.226,.280,.240), (.214,.282,.241),
    )

    def cloth_point(row, angle, offset=0):
        z, width, depth = profile[row]
        t = (profile[0][0] - z) / (profile[0][0] - profile[-1][0])
        folds = (.002 + .011 * t) * math.sin(7 * angle + .22 + .80 * t)
        folds += .0048 * t * math.cos(11 * angle - .42)
        hem = t**3 * (.008 * math.sin(3*angle+.5) + .004*math.cos(7*angle))
        return fit(
            (width + folds + offset) * math.cos(angle) + .006 * t * t,
            (depth + .80 * folds + offset) * math.sin(angle) + .002,
            z + hem,
        )

    def skin(obj, rows_and_angles):
        groups = {name: obj.vertex_groups.new(name=name) for name in
                  ("hips", "thigh.L", "thigh.R", "shin.L", "shin.R")}
        for vertex, (row, angle) in enumerate(rows_and_angles):
            z = profile[row][0]
            drop = max(0, min(1, (.966 - z) / .365))
            swing = drop * drop * (3 - 2 * drop)
            below_knee = max(0, min(1, (.60 - z) / .38))
            shin = .64 * below_knee
            left = .5 + .5 * math.tanh(2.7 * math.cos(angle))
            weights = (1 - swing, (swing - shin) * left, (swing - shin) * (1 - left),
                       shin * left, shin * (1 - left))
            for name, weight in zip(groups, weights):
                if weight > 0:
                    groups[name].add([vertex], weight, 'REPLACE')

    angles = [math.tau * i / sections for i in range(sections)]
    row_map = [(row, angle) for row in range(len(profile)) for angle in angles]
    front_count = len(row_map)
    coordinates = [cloth_point(row, angle, offset) for offset in (0, -.004) for row, angle in row_map]
    faces, colors = [], []
    for row in range(len(profile) - 1):
        for side in range(sections):
            next_side = (side + 1) % sections
            upper, lower = row * sections, (row + 1) * sections
            face = (upper + side, lower + side, lower + next_side, upper + next_side)
            faces.extend((face, tuple(front_count + vertex for vertex in reversed(face))))
            # A narrow indigo hem plus a warm fold on the reverse lining.
            colors.extend((2 if row >= len(profile)-3 else 0, 1))
    for end in (0, (len(profile)-1) * sections):
        for side in range(sections):
            a = end + side
            b = end + (side + 1) % sections
            rim = (a,b,b+front_count,a+front_count)
            faces.append(tuple(reversed(rim)) if end else rim)
            colors.append(2 if end else 1)
    skirt = mark(mesh_object(collection, "Linen · ankle-length wrap skirt", coordinates, faces,
                              [MATS[m] for m in ("Flax · oat", "Flax · shade", "Indigo · seam")],
                              colors), "hips")
    skin(skirt, row_map * 2)

    # The indigo overlap curves across the left-front side and flares at the hem.
    cols = 12
    panel = []
    samples = []
    panel_positions = []
    for row in range(len(profile)):
        t = row / (len(profile)-1)
        for column in range(cols):
            across = column / (cols-1)
            angle = 3.65 + (.37 + .37*t) * across - .18*t
            relief = .009 + .007*t + .005 * math.sin(math.pi * across)
            samples.append((row, angle))
            panel_positions.append(cloth_point(row, angle, relief))
    for row in range(len(profile)-1):
        for side in range(cols-1):
            idx = row * cols + side
            panel.append((idx,idx+cols,idx+cols+1,idx+1))
    indices = [int(i % (cols-1) in (0, cols-2) or i // (cols-1) == len(profile)-2)
               for i in range(len(panel))]
    overlap = mark(mesh_object(collection, "Indigo · long skirt overlap panel", panel_positions, panel,
                                [MATS["Indigo · mantle"], MATS["Indigo · dark"]], indices), "hips")
    skin(overlap, samples)


def build_body(collection, variant, height, width_scale, outfit, frame_name="balanced",
               lower_garment="trousers", *, neck_only=False):
    sister = variant == "sister"
    scale = (.948 if sister else 1) * height
    width = (.889 if sister else .977) * width_scale
    skin = "Skin · " + variant
    frame = FRAMES[frame_name]
    lm = fitting(width, scale, frame)

    def loop(z, rx, ry, offset=.006):
        x, y, height = lm(0, offset, z)
        return x, y, height, lm(rx, 0, z)[0], lm(0, ry, z)[1]

    course = ("Flax · oat", "Flax · shade")
    leathers = ("Leather · umber", "Leather · dark")
    bones = {
        "root": ((0,0,0), (0,0,.19), None),
        "hips": (lm(0,0,.84), lm(0,0,1.028), "root"),
        "spine": (lm(0,0,1.028), lm(0,0,1.214), "hips"),
        "chest": (lm(0,0,1.214), lm(0,0,1.432), "spine"),
        "neck": (lm(0,0,1.432), lm(0,0,1.527), "chest"),
        "head": (lm(0,0,1.527), lm(0,0,1.774), "neck"),
    }

    loft(collection, "Linen tunic · folded body", [
        loop(.874,.146,.106), loop(.902,.154,.113), loop(.971,.148,.106),
        loop(1.035,.138 if sister else .147,.103), loop(1.081,.143 if sister else .154,.108),
        loop(1.149,.150 if sister else .164,.115), loop(1.223,.161 if sister else .171,.121, .000),
        loop(1.290,.171 if sister else .179,.112, .001), loop(1.344,.160,.094),
        loop(1.391,.121,.077), loop(1.429,.061,.061),
    ], "chest", course, crease=.005, trim=(0,), weights=[
        {"hips":1}, {"hips":1}, {"hips":.9,"spine":.1}, {"hips":.45,"spine":.55},
        {"hips":.15,"spine":.85}, {"spine":.75,"chest":.25}, {"spine":.25,"chest":.75},
        {"chest":1}, {"chest":1}, {"chest":1}, {"chest":1},
    ])
    loft(collection, "Neck", [
        loop(1.391, .051, .050, .004), loop(1.436, .054, .050, .004),
        loop(1.491, .052, .052, .001), loop(1.509, .051, .053, 0),
        loop(1.525, .050, .053, -.001), loop(1.544, .045, .050, .003),
        loop(1.575, .035 if sister else .040, .045, .009),
    ], "neck", (skin,), sides=20, crease=0,
         weights=[
             {"neck": 1}, {"neck": 1}, {"neck": 1}, {"neck": .92, "head": .08},
             {"neck": .75, "head": .25}, {"neck": .45, "head": .55}, {"head": 1},
         ])

    if neck_only:
        return bones, scale

    if lower_garment == "long-skirt":
        add_long_skirt(collection, lm)
    else:
        hem_rows = []
        for j in range(8):
            t = j / 7
            row = []
            for k in range(39):
                u = k/38
                a = -.89 + u*math.tau*1.005
                flare = (.143 if sister else .154) + (.057 if sister else .050)*t**1.15
                pleat = (.002+.009*t)*math.cos(5*a+.9)
                fall = (.241 if sister else .186) + .018*max(0,-math.sin(a))
                fall += (.111 if sister else .034)*max(0,-math.cos(a))
                if outfit in ("elder", "clergy", "scribe"):
                    fall += .187
                twist = .024*t*math.sin(a+.83) + .018*t*t*math.sin(2*a)
                z = 1.036 - t*fall + twist
                row.append(lm((flare+pleat)*math.cos(a)+t*.003, (.101+.073*t**1.05+pleat)*math.sin(a)-.003, z))
            hem_rows.append(row)
        sheet(collection, "Wrap tunic · overlapping lower panels", hem_rows, course, "hips",
              lambda j,k: int(k==37 or (j==6 and k in (36,37))), thickness=.005)
        path_tube(collection, "Hand-sewn tunic hem", [
            tuple(Vector(a).lerp(Vector(b), .89)) for a,b in zip(hem_rows[-2],hem_rows[-1])
        ], [.0022]*39, "Flax · seam", "hips", 5)
        if sister and outfit != "smith":
            overlay = []
            for j in range(8):
                t = j / 7
                row = []
                for k in range(9):
                    u = k/8
                    a = -2.97 + (.65+.25*t)*u + .16*t
                    flare = .150+.066*t
                    fold = (.004+.009*t)*math.sin(u*math.tau*1.35+.8*t)
                    row.append(lm((flare+fold)*math.cos(a)-.012, (.109+.079*t+fold)*math.sin(a)-.018,
                                  1.027 - (.327 + .044*u)*t + .077*u*t**4))
                overlay.append(row)
            sheet(collection, "Indigo wrap panel · traveling tunic", overlay,
                  ("Indigo · mantle", "Indigo · dark"), "hips",
                  lambda j,k: int(k in (0,7) or j==6), thickness=.006)
            path_tube(collection, "Indigo wrap panel · woven hem", overlay[-1], [.0018]*9, "Indigo · seam", "hips", 5)

    arm_size = frame["arm"] * width_scale ** .28
    leg_size = frame["leg"] * width_scale ** .22
    if lower_garment == "long-skirt":
        leg_size *= .88
    hand_size = frame["hand"]
    foot_size = frame["foot"]
    def arm(x, y, z):
        reach = max(0.0, min(1.0, (1.355-z)/.43))
        return lm(x - math.copysign(.018*reach, x), y, z-.054*reach)

    def radii(profile, factor):
        return [tuple(radius*factor for radius in pair) for pair in profile]

    for sign, side in ((1,"L"), (-1,"R")):
        shoulder = arm(sign*.167, .003, 1.355)
        elbow = arm(sign*(.255 if sister else .262), -.010, 1.153)
        wrist = arm(sign*(.307 if sister else .326), -.026, .981)
        first_knuckles = arm(sign*(.320 if sister else .340), -.035, .928)
        hip = lm(sign*(.092 if sister else .084), .013, .907)
        knee = lm(sign*.098, -.022, .526)
        ankle = lm(sign*.106, .004, .139)
        toe = lm(sign*.108, -.121, .069)
        upper = "upper_arm." + side
        fore = "forearm." + side
        hand = "hand." + side
        thigh = "thigh." + side
        shin = "shin." + side
        foot = "foot." + side
        bones[upper] = (shoulder,elbow,"chest")
        bones[fore] = (elbow,wrist,upper)
        bones[hand] = (wrist,first_knuckles,fore)
        bones[thigh] = (hip,knee,"hips")
        bones[shin] = (knee,ankle,thigh)
        bones[foot] = (ankle,toe,shin)
        arm_centers = [
            arm(sign*.123,.008,1.335), arm(sign*.150,.006,1.339), arm(sign*.182,.003,1.328),
            arm(sign*.213,0,1.272), arm(sign*.237,-.002,1.207),
            elbow, arm(sign*.274,-.015,1.106), arm(sign*.285,-.019,1.065),
        ]
        sleeve_profile = [(.039,.049),(.051,.058),(.058,.063),(.059,.059),
                          (.051,.052),(.046,.050),(.047,.044),(.041,.039)]
        path_tube(collection, "Linen sleeve." + side, arm_centers,
                  radii(sleeve_profile, arm_size), "Flax · oat", upper, 16, weights=[
                      {"chest":1}, {"chest":.40,upper:.60}, {upper:1}, {upper:1},
                      {upper:.85,fore:.15}, {upper:.45,fore:.55}, {fore:1}, {fore:1},
                  ])
        path_tube(collection, "Rolled sleeve cuff." + side, [arm(sign*.274,-.014,1.112),arm(sign*.279,-.017,1.098),
                                                           arm(sign*.285,-.020,1.073),arm(sign*.290,-.022,1.062)],
                  radii([(.044,.044),(.050,.046),(.046,.044),(.041,.039)], arm_size), "Flax · light", fore, 16)
        path_tube(collection, "Leather wrist wrap." + side,
                  [arm(sign*.291,-.021,1.070),arm(sign*.299,-.026,1.040), arm(sign*.305,-.026,1.002),wrist],
                  radii([(.037,.036),(.036,.033),(.030,.030),(.026,.025)], arm_size), "Leather · umber", fore, 14)
        for dz, sx in ((1.055,.297),(1.010,.304)):
            path_tube(collection, "Wrist wrap bound edge." + side,
                      [arm(sign*(sx-.001),-.025,dz+.004),arm(sign*(sx+.001),-.026,dz-.004)],
                      radii([(.040,.035),(.038,.034)] if dz>1.04 else [(.033,.032),(.031,.031)], arm_size),
                      "Leather · tan", fore, 14)
        ellipsoid(collection, "Palm." + side, arm(sign*.316,-.030,.955), (.030*hand_size,.023*hand_size,.042*hand_size), skin, hand,
                  (sign*.2,-.10,1))
        for index in range(4):
            y = -.052 + index*.012
            x = sign*(.327+(.002 if index<2 else 0))
            z = .913 + (0, -.006, -.003, .006)[index]
            path_tube(collection, "Finger." + side, [arm(x,y,z+.018),arm(x+sign*.002,y-.002,z),arm(x-sign*.006,y-.004,z-.012+index*.002)],
                      [radius*hand_size for radius in (.0085,.0081,.0061)], skin, hand, 7, plane=(1,0,0))
        path_tube(collection, "Thumb." + side, [arm(sign*.301,-.045,.970),arm(sign*.289,-.051,.949),
                    arm(sign*.297,-.055,.937)], [radius*hand_size for radius in (.012,.0105,.008)], skin, hand, 8, plane=(1,0,0))

        leg_w = .083 if sister else .087
        profile = [
            (.151, .106, .005, .043, .049),
            (.214, .106, .009, .049, .055),
            (.282, .104, .022, .057, .066),
            (.357, .102, .020, .060, .069),
            (.430, .100, .008, .058, .063),
            (.506, .098,-.012, .055, .058),
            (.550, .096,-.015, .057, .058),
            (.620, .093,-.003, .066, .069),
            (.700, .091, .002, .078, .078),
            (.800, .087, .006, leg_w, .083),
            (.916, .080, .008, leg_w-.011, .074),
        ]
        leg_loops = [(*lm(sign*x,y,z), rx*leg_size, ry*leg_size) for z,x,y,rx,ry in profile]
        leg_name = "Travel leggings." if lower_garment == "long-skirt" else "Travel trousers."
        loft(collection, leg_name + side, leg_loops, thigh, ("Olive · trousers",),
             sides=18, crease=.0035, weights=[{shin:1},{shin:1},{shin:1},{shin:1},{shin:.90,thigh:.10},
                   {shin:.64,thigh:.36},{shin:.39,thigh:.61},{shin:.07,thigh:.93},{thigh:1},{thigh:1},
                   {thigh:.74,"hips":.26}])
        loft(collection, "Leather travel boot." + side, [
            (toe[0],-.046,.019,0.0666*foot_size,0.1187*foot_size), (toe[0],-.051,.037,0.0684*foot_size,0.1196*foot_size),
            (toe[0],-.049,.059,0.0648*foot_size,0.1122*foot_size), (toe[0],-.032,.086,0.0594*foot_size,0.0994*foot_size),
            (toe[0],-.019,.107,0.0585*foot_size,0.0883*foot_size), (ankle[0],-.006,.136,0.0558*foot_size,0.0764*foot_size),
            (ankle[0],.008,.188,0.0576*foot_size,0.0672*foot_size), (ankle[0],.010,.254*scale,0.0639*foot_size,0.0699*foot_size),
            (ankle[0],.010,.275*scale,0.0657*foot_size,0.0708*foot_size),
        ], shin, ("Leather · umber",), sides=24, crease=.0018, weights=[
            {foot:1},{foot:1},{foot:1},{foot:.98,shin:.02},{foot:.74,shin:.26},
            {foot:.30,shin:.70},{shin:1},{shin:1},{shin:1}
        ])
        loft(collection, "Stitched sole." + side, [
            (toe[0],-.046,.004,0.0666*foot_size,0.1214*foot_size), (toe[0],-.047,.012,0.0693*foot_size,0.1242*foot_size),
            (toe[0],-.047,.022,0.0693*foot_size,0.1242*foot_size), (toe[0],-.047,.028,0.0657*foot_size,0.1196*foot_size),
        ], foot, ("Leather · dark","Leather · tan"), sides=20, crease=.001, trim=(2,))
        loft(collection, "Turned boot cuff." + side, [
            (ankle[0],.010,.242*scale,0.0657*foot_size,0.0727*foot_size), (ankle[0],.009,.252*scale,0.0693*foot_size,0.0754*foot_size),
            (ankle[0],.009,.270*scale,0.0702*foot_size,0.0773*foot_size), (ankle[0],.009,.282*scale,0.0657*foot_size,0.0718*foot_size),
        ], shin, ("Leather · tan","Leather · umber"), sides=18, crease=.002, trim=(0,2))
        for z in (.177,.202,.227):
            wrap = [(.150,-.042,.009),(.132,-.061,.004),(.106,-.066,0),
                    (.082,-.061,-.004),(.061,-.042,-.009)]
            path_tube(collection, "Boot wrap." + side,
                      [lm(sign*(.106+(x-.106)*foot_size), y*foot_size, z+dz) for x,y,dz in wrap],
                      [.0034]*5, "Leather · seam", shin, 5, plane=(0,0,1))

    belt_z = 1.046 if sister else 1.038
    belt_width = .145 if sister else .152
    loft(collection, "Broad travel belt", [loop(belt_z-.031,belt_width+.004,.112),loop(belt_z-.025,belt_width+.008,.116),
        loop(belt_z+.008,belt_width+.006,.116),loop(belt_z+.014,belt_width+.002,.109)],
        "hips", leathers, sides=28, crease=.002, trim=(0,2))
    x,y,z = lm(.013,-.120,belt_z-.013)
    for edge in (-1,1):
        block(collection, "Bronze buckle", (x+edge*.026,y-.005,z), (.007,.011,.034), "Bronze", "hips", .003)
        block(collection, "Bronze buckle", (x,y-.005,z+edge*.016), (.052,.011,.007), "Bronze", "hips", .003)
    block(collection, "Buckle tongue", (x+.002,y-.012,z), (.039,.006,.004), "Bronze · light", "hips", .002)

    # The satchel strap is visible below the collar and offsets the scarf on the other diagonal.
    front = [lm(-.113,-.091,1.373),lm(-.104,-.112,1.314),lm(-.055,-.126,1.232),
             lm(-.006,-.123,1.160),lm(.054,-.114,1.084),lm(.119,-.105,1.013),lm(.164,-.080,.977),
             lm(.188,-.038,.969),lm(.192,.018,.973),lm(.174,.057,.990)]
    ribbon(collection, "Satchel strap · front", front, [.032]*len(front), "Leather · tan", "chest", "Leather · seam")
    back = [lm(-.113,-.091,1.373),lm(-.125,-.040,1.400),lm(-.122,.033,1.399), lm(-.089,.090,1.365),
            lm(-.049,.120,1.280),lm(.026,.130,1.165),lm(.094,.120,1.075),lm(.153,.095,1.005)]
    ribbon(collection, "Satchel strap · back", back, [.033]*len(back), "Leather · tan", "chest", "Leather · seam")

    # A one-shoulder mantle forms a clear diagonal at the overhead gameplay angle.
    def mantle_point(t, a):
        span = math.sin(t*math.pi*.5)
        wobble = (.002+.008*t)*math.sin(a*6+t*.75) + .004*t*math.cos(a*9)
        rx = .068+(.170 if sister else .182)*span
        ry = .062+.104*span
        left = max(0,-math.cos(a))
        back_drape = .062*max(0,math.sin(a))
        front_drape = .023*max(0,-math.sin(a))
        offset = .029*max(0,math.cos(a))
        left_fall = (.109 if sister else .124)*left
        z = 1.464-(.117 + left_fall + back_drape + front_drape-offset)*t**2.26 + wobble
        x = -.008+(rx+wobble)*math.cos(a) - .035*t*left
        y = .005+(ry+wobble)*math.sin(a)
        return x, y, z

    shoulder_cover = .73 if outfit == "smith" else .91 if outfit == "elder" else .97
    if outfit != "smith":
        mantle = [[lm(*mantle_point(j/9 * shoulder_cover, .14+(k/37)*math.tau*.969))
                   for k in range(38)] for j in range(10)]
        sheet(collection, "Asymmetric indigo shoulder mantle", mantle,
              ("Indigo · mantle","Indigo · dark","Indigo · light"), "chest",
              lambda j,k: 1 if j==8 or k in (0,36) else 0, thickness=.005)
        path_tube(collection, "Indigo mantle · selvedge", [
            tuple(Vector(a).lerp(Vector(b),.84)) for a,b in zip(mantle[-2],mantle[-1])
        ], [.0024]*38,"Indigo · seam","chest",5)
        for k in range(7):
            a = Vector(mantle[-2][2+k])
            b = a.lerp(Vector(mantle[-1][2+k]), .55)
            a.y += .005
            b.y += .005
            path_tube(collection, "Seven-letter hem stitch", [a,b], [.0022,.0022], "Leather · seam", "chest", 5)

    scarf = []
    for j in range(10):
        t = j/9
        row = []
        for k in range(37):
            a = math.tau*k/36
            front = max(0,-math.sin(a))
            back = max(0,math.sin(a))
            drape = shoulder_cover * (.40+.137*front-.085*back + .12*math.sin(a*2+.66))
            x,y,z = mantle_point(t*drape,a)
            fold = .006*math.sin((t*1.54+.13*math.sin(a+.4))*math.tau)
            z += .009 + .035*(1-t)**2+fold
            x += (.005+.005*t+fold)*math.cos(a)
            y += (.006+.005*t+fold)*math.sin(a)
            row.append(lm(x,y,z))
        scarf.append(row)
    sheet(collection,"Brick-red wrap scarf",scarf,("Brick · scarf","Brick · dark","Brick · light"),"chest",
          lambda j,k: int(j==4 and 14<k<34),thickness=.006)
    tail = []
    tail_length = .315 if sister else .256
    if outfit in ("guard", "villager"):
        tail_length *= .76
    if outfit == "smith":
        tail_length *= .46
    for j in range(10):
        t = j/9
        row = []
        for k in range(10):
            u = k/9-.5
            tail_width = .70 if outfit == "smith" else 1.0
            trail = ((.029 if sister else .025) + (.146 if sister else .224)*t)*tail_width + .028*math.sin(math.pi*t)
            x = trail+(.091+.048*math.sin(math.pi*t)-.049*t*t)*u*tail_width
            y = -.126 - .068*math.sin(math.pi*t*.78) + .020*math.sin(u*math.pi*2.8+t*.9)*(.23+.77*t)
            z = 1.466-tail_length*t+u*(.05+.058*t)-(.035+.035*abs(u))*t**5
            row.append(lm(x,y,z))
        tail.append(row)
    sheet(collection, "Front scarf · folded tail", tail, ("Brick · scarf","Brick · dark","Brick · light"), "chest",
          lambda j,k: 1 if k==8 or (k==7 and j>4) else 0, thickness=.005)
    path_tube(collection, "Scarf tail · running stitch", [tuple(Vector(row[-1]).lerp(Vector(row[-2]),.36)+Vector((0,-.004,0))) for row in tail],
              [.0019]*10, "Brick · seam", "chest", 5)
    for k in range(4):
        start=Vector(tail[-1][k*2+1])
        path_tube(collection, "Scarf fringe", [start, start+Vector((.003,-.002,-.005-(k%3)*.002))],
                  [.0018,.0010],"Brick · light","chest",5)

    # Folded cloth at the back remains readable beyond the hair.
    back_tail = []
    for j in range(8):
        t = j/7
        row = []
        for k in range(8):
            u = k/7-.5
            row.append(lm(-.031-.083*t+(.082-.035*t)*u,
                          .119+.104*math.sin(t*math.pi*.73)+.010*math.sin(u*math.tau+t),
                          1.463-(.249 if sister else .303)*t+.054*u))
        back_tail.append(row)
    sheet(collection,"Back scarf · free end",back_tail,("Brick · scarf","Brick · dark","Brick · light"),"chest",
          lambda j,k: 1 if k in (0,3,6) else (2 if k==4 else 0), thickness=.007)

    if outfit != "smith":
        brooch_x,brooch_y,brooch_z = lm(-.121,-.150,1.336)
        ellipsoid(collection,"Bronze scarf pin",(brooch_x,brooch_y-.006,brooch_z),
                  (.017,.019,.007),"Bronze","chest",(0,-1,0),segments=16)
        block(collection,"Inset seal",(brooch_x,brooch_y-.014,brooch_z),(.012,.003,.015),
              "Bronze · light","chest",.002,math.pi/4)

    # Separate equipment meshes can be swapped or hidden in Blender.
    pack = lm(.150,.066,.957)
    block(collection, "Leather dispatch satchel", pack, (.126*width*frame["hip"],.087,.139*scale), "Leather · umber", "hips", .020, -.10)
    flap = (pack[0],pack[1]+.045,pack[2]+.031)
    block(collection, "Satchel flap", flap, (.126*width,.018,.064*scale), "Leather · tan", "hips", .014, -.10)
    block(collection, "Satchel strap closure", (pack[0],pack[1]+.054,pack[2]+.012),(.021,.010,.059),"Leather · dark","hips",.005)
    ellipsoid(collection, "Satchel clasp", (pack[0],pack[1]+.061,pack[2]-.010),(.009,.009,.004),
              "Bronze","hips",(0,1,0), segments=12, rings=6)
    for sign in (-1,1):
        path_tube(collection, "Satchel stitching", [(pack[0]+sign*.049*width,pack[1]+.047,pack[2]+z) for z in (-.059,-.024,.012)],
                  [.0019]*3,"Leather · seam","hips",5,plane=(1,0,0))
    px,py,pz = lm(-.129,-.071,.951)
    block(collection, "Folded letter case", (px,py,pz), (.073,.052,.099), "Leather · umber", "hips", .012,.15)
    block(collection, "Parchment packet", (px-.005,py-.008,pz+.049), (.053,.032,.037), "Parchment", "hips", .003,.15)
    ellipsoid(collection, "Wax letter seal", (px-.008,py-.027,pz+.047), (.012,.012,.006), "Wax", "hips",
              (0,-1,0),segments=12,rings=7)
    add_outfit_detail(collection, outfit, lm)
    return bones, scale


def add_outfit_detail(collection, outfit, at):
    if outfit == "smith":
        # The apron starts under the shoulder mantle and overlaps the belt.
        rows = []
        for row in range(8):
            t = row / 7
            points = []
            for col in range(13):
                u = (col-6) / 6
                x = (.081 + .070*t)*u
                y = -.154 + .015*u*u - .058*math.sin(t*math.pi*.60)
                z = 1.308 - .600*t + .019*u*t
                points.append(at(x, y, z))
            rows.append(points)
        for sign in (-1, 1):
            straps = [at(sign*.067,-.155,1.275), at(sign*.094,-.127,1.333),
                      at(sign*.103,-.080,1.391), at(sign*.104,-.023,1.420),
                      at(sign*.099,.037,1.411), at(sign*.092,.085,1.369)]
            ribbon(collection, "Smith apron · shoulder strap", straps, [.027]*len(straps),
                   "Leather · umber", "chest")
        side = ("Leather · tan","Leather · umber")
        apron = sheet(collection,"Smith apron",rows,side,"chest",
                      lambda r,c: int(c in (0,11) or r==6),thickness=.008)
        # Blend the apron into the hip so it follows the tunic when posed.
        for row in range(len(rows)):
            lo = row*len(rows[0])
            hi = (row+1)*len(rows[0])
            blend = min(1,max(0,(row-2)/4))
            for name, weight in (("hips",blend),("chest",1-blend)):
                if weight:
                    group = apron.vertex_groups.get(name) or apron.vertex_groups.new(name=name)
                    indices = list(range(lo,hi))
                    if len(apron.data.vertices)==len(rows)*len(rows[0])*2:
                        offset = len(rows)*len(rows[0])
                        indices += list(range(lo+offset,hi+offset))
                    group.add(indices,weight,'REPLACE')
        for vertex in apron.data.vertices:
            if not vertex.groups:
                group = apron.vertex_groups.get("chest")
                group.add([vertex.index],1,'REPLACE')
        return

    if outfit == "guard":
        # A separate rounded shield and raised boss make the role legible from above.
        center = Vector(at(-.302,-.119,1.070))
        ellipsoid(collection,"Guard shield · hide",center,(.125,.161,.029),
                  "Leather · umber","forearm.R",(0,-1,.04),segments=18,rings=9)
        distance = Vector((0,-.021,0))
        ellipsoid(collection,"Guard shield · field",center+distance,(.105,.141,.020),
                  "Indigo · mantle","forearm.R",(0,-1,.04),segments=18,rings=8)
        ellipsoid(collection,"Guard shield · rivet",center+Vector((0,-.039,0)),(.034,.034,.014),
                  "Bronze","forearm.R",(0,-1,0),segments=14,rings=7)
        return

    if outfit in ("scribe", "clergy"):
        x,y,z = at(-.116,-.143,1.098)
        block(collection,"Codex · leather cover",(x,y,z),(.102,.041,.118),
              "Leather · umber","hips",.006,-.19)
        block(collection,"Codex · vellum page edges",(x-.004,y-.021,z+.003),(.085,.013,.099),
              "Parchment","hips",.004,-.19)
        block(collection,"Codex · clasp",(x+.034,y-.030,z),(.018,.007,.036),
              "Bronze","hips",.003,-.19)
        return

    if outfit == "elder":
        path_tube(collection, "Folded shoulder sash",
                  [at(-.179,-.121,1.335),at(-.140,-.173,1.241),at(-.096,-.151,1.104),
                   at(-.088,-.138,1.009)], [(.019,.010),(.021,.009),(.023,.008),(.020,.007)],
                  "Flax · light","chest",8)
        return

    if outfit == "merchant":
        x,y,z = at(-.135,-.136,.973)
        ellipsoid(collection,"Merchant’s tied purse",(x,y,z),(.045,.032,.047),
                  "Leather · tan","hips",(0,-.15,1),segments=13,rings=7)
        path_tube(collection,"Purse drawstring",[(x-.021,y-.022,z+.029),(x,y-.036,z+.024),(x+.022,y-.022,z+.029)],
                  [.003]*3,"Leather · seam","hips",6)


def rig_character(collection, name, bone_specs):
    data = bpy.data.armatures.new(name + " · bind skeleton")
    rig = bpy.data.objects.new(name + " · armature", data)
    collection.objects.link(rig)
    bpy.ops.object.select_all(action='DESELECT')
    bpy.context.view_layer.objects.active = rig
    rig.select_set(True)
    rig.show_in_front = False
    data.display_type = 'OCTAHEDRAL'
    bpy.ops.object.mode_set(mode='EDIT')
    for name, (head, tail, parent) in bone_specs.items():
        bone = data.edit_bones.new(name)
        bone.head, bone.tail = head, tail
        if parent:
            bone.parent = data.edit_bones[parent]
            bone.use_connect = (bone.parent.tail-Vector(head)).length < .000001
    bpy.ops.object.mode_set(mode='OBJECT')
    for obj in list(collection.objects):
        if obj.type != 'MESH':
            continue
        bone_name = obj["bone"]
        if not obj.vertex_groups:
            group = obj.vertex_groups.new(name=bone_name)
            group.add(list(range(len(obj.data.vertices))), 1, 'REPLACE')
        if any(not vertex.groups for vertex in obj.data.vertices):
            raise ValueError(f"Unweighted vertices in {obj.name}")
        obj.parent = rig
        modifier = obj.modifiers.new("Skin", "ARMATURE")
        modifier.object = rig
        modifier.use_deform_preserve_volume = True
        del obj["bone"]
    return rig


def export_character(collection, rig, filepath):
    # Merge only disposable copies so the .blend keeps each fabric and accessory editable.
    bpy.ops.object.select_all(action='DESELECT')
    copies = []
    for obj in list(collection.objects):
        if obj.type != 'MESH':
            continue
        copy = obj.copy()
        copy.data = obj.data.copy()
        collection.objects.link(copy)
        copy.select_set(True)
        copies.append(copy)
    bpy.context.view_layer.objects.active = copies[0]
    bpy.ops.object.join()
    model = bpy.context.object
    model.name = collection.name + " · skinned model"
    rig.select_set(True)
    bpy.ops.export_scene.gltf(filepath=str(filepath), export_format='GLB', use_selection=True,
                             export_animations=False, export_cameras=False, export_lights=False,
                             export_yup=True, export_vertex_color='MATERIAL')
    mesh = model.data
    bpy.data.objects.remove(model, do_unlink=True)
    bpy.data.meshes.remove(mesh)


def aim(obj, target):
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat('-Z', 'Y').to_euler()


def stage_collection(scene):
    studio = bpy.data.collections.new("Studio · preview only")
    scene.collection.children.link(studio)

    for name, mat_hex, rough in (
        ("Backdrop · warm stone","92847B",.97),
        ("Plinth · unglazed clay","665954",.91),
        ("Plinth · rim","9D8270",.88),
    ):
        MATS[name] = material(name,mat_hex,roughness=rough)

    floor = block(studio,"Studio backdrop",(0,0,-.21),(200,200,.18),"Backdrop · warm stone","none", bevel=.006)
    floor.hide_set(True)
    for center in (-.53,.53):
        for z, radius, depth, shade in ((-.057,.432,.110,"Plinth · unglazed clay"),(-.086,.434,.012,"Plinth · rim")):
            bpy.ops.mesh.primitive_cylinder_add(vertices=64,radius=radius,depth=depth,location=(center,0,z))
            cylinder = bpy.context.object
            bevel = cylinder.modifiers.new("Softened lip", 'BEVEL')
            bevel.width = .007
            bevel.segments = 3
            cylinder = blender_primitive(studio,cylinder,"Display plinth",shade,"none",smooth=False)
            cylinder.hide_set(True)

    for name, position, energy, size, hex_code in (
        ("Key · warm window",(-3.4,-4.5,5.1),650,3.8,"FFDDC2"),
        ("Fill · cool bounce",(3.9,-2.8,3.0),320,4.2,"DBE5FF"),
        ("Rim · late sun",(1.6,3.1,4.5),750,3.0,"FFE3BD"),
    ):
        light = bpy.data.lights.new(name,'AREA')
        light.energy = energy
        light.shape = 'DISK'
        light.size = size
        light.color = color(hex_code)[:3]
        obj = bpy.data.objects.new(name,light)
        obj.location = position
        studio.objects.link(obj)
        aim(obj,(0,0,1.05))
        obj.hide_set(True)

    for name, location in (("Front · three-quarter",(1.59,-8.1,1.94)),("Back · three-quarter",(-1.3,8.1,2.60))):
        camera = bpy.data.cameras.new(name)
        camera.type = 'ORTHO'
        camera.ortho_scale = 2.51
        obj = bpy.data.objects.new(name,camera)
        obj.location = location
        studio.objects.link(obj)
        aim(obj,(0,0,.91))
        obj.hide_set(True)
    scene.camera = studio.objects["Front · three-quarter"]
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.25,.23,.22,1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value = .45
    scene.render.engine = 'BLENDER_EEVEE_NEXT'
    scene.eevee.taa_render_samples = 48
    scene.render.resolution_x = 1450
    scene.render.resolution_y = 1250
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    return studio


def editor_view(height=1):
    for screen in bpy.data.screens:
        for area in screen.areas:
            if area.type != 'VIEW_3D':
                continue
            space = area.spaces.active
            space.overlay.show_floor = False
            space.overlay.show_axis_x = False
            space.overlay.show_axis_y = False
            space.overlay.show_cursor = False
            space.shading.type = 'SOLID'
            space.shading.color_type = 'MATERIAL'
            space.shading.light = 'STUDIO'
            space.shading.studiolight_rotate_z = .15
            space.region_3d.view_rotation = (Vector((0,0,.88))-Vector((1.45,-8.1,2.15))).to_track_quat('-Z','Y')
            space.region_3d.view_perspective = 'ORTHO'
            space.region_3d.view_location = (0,0,.88*height)
            space.region_3d.view_distance = 2.85*height


def set_palette(new_colors):
    MATS.clear()
    for name, hex_code in new_colors.items():
        metal = name.startswith("Bronze")
        MATS[name] = material(name, hex_code, .59 if metal else .83, .39 if metal else 0)


MATS = {}
