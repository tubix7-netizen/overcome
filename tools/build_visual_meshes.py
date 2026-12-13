"""Bake WAO's authored meshes with Blender. Run blender -b -t 2 -P tools/build_visual_meshes.py."""
import base64
import math
import struct
from pathlib import Path

import bpy
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = Path(__file__).resolve().parents[1]
TAU = math.tau
BAKED = {}


def profile_mesh(name, profile, segments, contour, closed=True, subdivide=False, field_ratio=None):
    """Build in game coordinates, then bake Blender's smooth vertex normals."""
    points = []
    for row, (height, width, depth, center) in enumerate(profile):
        for segment in range(segments):
            angle = TAU * segment / segments
            x, y, z = contour(width * math.sin(angle), height,
                              center + depth * math.cos(angle), angle, row)
            points.append((x, y, z))
    faces = []
    for row in range(len(profile) - 1):
        for i in range(segments):
            a = row * segments + i
            b = row * segments + (i + 1) % segments
            faces.append((a, b, b + segments, a + segments))
    if closed:
        faces.extend([tuple(reversed(range(segments))),
                      tuple(range(len(points) - segments, len(points)))])
    bake_surface(name, points, faces, subdivide, field_ratio)


def record_surface(name, surface):
    surface.calc_loop_triangles()

    def convert(vector):
        return [round(vector.x, 5), round(vector.z, 5), round(-vector.y, 5)]

    BAKED[name] = {
        "positions": [value for vertex in surface.vertices for value in convert(vertex.co)],
        "normals": [value for vertex in surface.vertices for value in convert(vertex.normal)],
        "indices": [index for triangle in surface.loop_triangles for index in triangle.vertices],
    }


def bake_surface(name, points, faces, subdivide=False, field_ratio=None):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(x, -z, y) for x,y,z in points], [], faces)
    mesh.update()
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    if subdivide or field_ratio is not None:
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        if subdivide:
            modifier = obj.modifiers.new("Round the sculpted surface", 'SUBSURF')
            modifier.levels = 1
        graph = bpy.context.evaluated_depsgraph_get()
        evaluated = obj.evaluated_get(graph)
        record_surface(name, evaluated.to_mesh())
        evaluated.to_mesh_clear()
        if field_ratio is not None:
            modifier = obj.modifiers.new("Simplify at gameplay camera distance", 'DECIMATE')
            modifier.ratio = field_ratio
            modifier.use_collapse_triangulate = True
            graph.update()
            evaluated = obj.evaluated_get(graph)
            record_surface(name + "Field", evaluated.to_mesh())
            evaluated.to_mesh_clear()
        bpy.data.objects.remove(obj, do_unlink=True)
    else:
        record_surface(name, mesh)
    bpy.data.meshes.remove(mesh)


def human_face(x, y, z, angle, feminine):
    front = max(0, math.cos(angle))
    bridge = (.061 if feminine else .068) * math.exp(-((y - .283) / .060) ** 2)
    nostril = .025 * math.exp(-((y - .263) / .018) ** 2 - ((abs(x) - .030) / .017) ** 2)
    cheek = (.039 if feminine else .032) * math.exp(-((abs(x) - .096) / .041) ** 2 - ((y - .281) / .043) ** 2)
    socket = .022 * math.exp(-((abs(x) - .068) / .035) ** 2 - ((y - .321) / .017) ** 2)
    brow = (.011 if feminine else .017) * math.exp(-((abs(x) - .070) / .054) ** 2 - ((y - .351) / .019) ** 2)
    jaw = .016 * math.exp(-((abs(x) - .101) / .043) ** 2 - ((y - .201) / .045) ** 2)
    mouth = .012 * math.exp(-((y - .206) / .027) ** 2 - (x / .059) ** 2)
    chin = .021 * math.exp(-((y - .154) / .022) ** 2 - (x / .065) ** 2)
    return x, y, z + bridge * front ** 29 + (nostril + cheek - socket + brow + mouth + chin - jaw) * front


FACE_PROFILE = [
    (.113,.045,.048,.021), (.128,.073,.073,.024), (.148,.094,.085,.022),
    (.175,.117,.102,.016), (.199,.132,.108,.008), (.218,.143,.115,.004),
    (.241,.151,.123,.002), (.262,.154,.126,0), (.278,.156,.131,-.002),
    (.297,.155,.129,-.003), (.317,.154,.131,-.004), (.336,.153,.135,-.009),
    (.357,.157,.139,-.014), (.380,.160,.144,-.019), (.403,.155,.142,-.026),
    (.428,.141,.129,-.034), (.450,.111,.110,-.042), (.472,.075,.080,-.048),
    (.483,.026,.033,-.049),
]


def male_face(x, y, z, angle, _row):
    return human_face(x, y, z, angle, False)


def female_face(x, y, z, angle, _row):
    narrow = 1 - .153 * math.exp(-((y - .174) / .079) ** 2)
    return human_face(x*narrow, y, z-.006, angle, True)


profile_mesh("pilgrimFace", FACE_PROFILE, 36, male_face)
profile_mesh("pilgrimWomanFace", FACE_PROFILE, 32, female_face)


def pilgrim_head(x, y, z, angle, feminine):
    front = max(0, math.cos(angle))
    chin_taper = (.115 if feminine else .045) * math.exp(-((y - .165) / .068) ** 2)
    x *= 1 - chin_taper
    # Keep the older faces' jaw and cheek structure, with a rounded nose bridge
    # that widens at the tip and meets the cheek instead of creating a sharp ridge.
    bridge = (.035 if feminine else .043) * math.exp(-((y - .285) / .057) ** 2) * front ** 21
    tip = .020 * math.exp(-((y - .261) / .022) ** 2 - (x / .029) ** 2)
    sockets = .014 * math.exp(-((abs(x) - .070) / .044) ** 2 - ((y - .318) / .023) ** 2)
    cheeks = (.027 if feminine else .022) * math.exp(-((abs(x) - .100) / .047) ** 2 - ((y - .277) / .053) ** 2)
    lips = .010 * math.exp(-((y - .204) / .019) ** 2 - (x / .046) ** 2)
    chin = (.020 if feminine else .026) * math.exp(-((y - .153) / .031) ** 2 - (x / .070) ** 2)
    return x, y, z + bridge + (tip - sockets + cheeks + lips + chin) * front


def fit_face_details(prefix, feminine):
    mesh = BAKED[prefix + "Head"]
    positions = mesh["positions"]
    indices = mesh["indices"]
    surface = BVHTree.FromPolygons([Vector(positions[i:i+3]) for i in range(0, len(positions), 3)],
                                   [indices[i:i+3] for i in range(0, len(indices), 3)], all_triangles=True)

    def project(x, y, lift):
        hit, *_ = surface.ray_cast(Vector((x, y, 1)), Vector((0, 0, -1)))
        if hit is None:
            raise ValueError(f"{prefix} detail outside head projection at ({x}, {y})")
        return x, y, hit.z + lift

    def strip(name, profile, lift, paired=False):
        points, faces = [], []
        for side in ([1, -1] if paired else [1]):
            start = len(points)
            for i in range(17):
                x, low, high = profile(i / 8 - 1)
                for j in range(3):
                    points.append(project(side*x, low + (high-low)*j/2, lift))
                if not i:
                    continue
                for j in range(2):
                    a = start + (i-1)*3+j
                    face = (a, a+3, a+4, a+1)
                    faces.append(face if side == 1 else face[::-1])
        bake_surface(prefix + name, points, faces)

    width = .036 if feminine else .035
    center = .073 if feminine else .071

    def eye(u):
        rise = max(0, 1-u*u) ** .72
        y = .318 + .004*u
        return y - .009*rise, y + (.015 if feminine else .013)*rise

    def sclera(u):
        return center + width*u, *eye(u)

    def lid(u):
        _, y = eye(u)
        weight = max(0, 1-u*u) ** .7
        return center + width*u, y - .0012*weight, y + (.0036 if feminine else .0032)*weight

    def closed(u):
        y = .316 + .004*u - .004*(1-u*u)
        return center + width*u, y, y + .0026*(1-u*u)

    def brow(u):
        y = .350 + (.007 if feminine else .004)*(1-u*u) - .003*u
        w = .035 if feminine else .036
        return center + w*u, y, y + (.005 if feminine else .0065)*(1-u*u)

    def iris(u, radius, height):
        x = radius*u
        eye_low, eye_high = eye(x/width)
        spread = height*math.sqrt(max(0, 1-u*u))
        return center + x, max(eye_low, .321-spread), min(eye_high, .321+spread)

    def mouth(u):
        x = (.032 if feminine else .037)*u
        y = .202 + .003*u*u - .0014*math.cos(u*math.pi*2)
        return x, y, y + .0028*(1-u*u)

    strip("Sclera", sclera, .0020, paired=True)
    strip("Iris", lambda u: iris(u, .014 if feminine else .013, .016), .0034, paired=True)
    strip("Pupil", lambda u: iris(u, .007, .010), .0040, paired=True)
    strip("Lid", lid, .0046, paired=True)
    strip("ClosedLid", closed, .0022, paired=True)
    strip("Brow", brow, .0021, paired=True)
    strip("Mouth", mouth, .0020)


for label, feminine in (("brother", False), ("sister", True)):
    profile = [(y, width, depth, center - (.005 if feminine else 0))
               for y, width, depth, center in FACE_PROFILE]
    profile_mesh(label + "Head", profile, 32,
                 lambda x, y, z, angle, _row: pilgrim_head(x, y, z, angle, feminine),
                 subdivide=True, field_ratio=.23)
    fit_face_details(label, feminine)


# Rings are retained for the game's shoulder-to-hem cloth deformation.
CLOAK_SIDES = 20
CLOAK_PROFILE = [
    (-.66, .326, .019, -.36), (-.61, .337, .023, -.35), (-.51, .341, .027, -.336),
    (-.39, .352, .034, -.309), (-.25, .355, .040, -.280), (-.08, .359, .044, -.250),
    (.09, .365, .045, -.222), (.26, .364, .050, -.192), (.40, .357, .055, -.147),
    (.49, .333, .053, -.115), (.545, .298, .037, -.093), (.585, .257, .022, -.083),
]


def cloak_contour(x, y, z, angle, row):
    fall = 1 - row / (len(CLOAK_PROFILE) - 1)
    fold = math.cos(angle * 3 + row * .28) + .34 * math.cos(angle * 5 - row * .25)
    hem = .121 * math.sin(angle - .27) + .036 * math.cos(angle * 3 - .48)
    y += hem * fall ** 2
    z += .045 * fold * (.31 + .69 * fall)
    return x * (1 + .088 * fall) + .038 * fall ** 2, y, z


profile_mesh("pilgrimMantle", CLOAK_PROFILE, CLOAK_SIDES, cloak_contour, closed=False)


def helmet_contour(x, y, z, angle, row):
    front = max(0, math.cos(angle))
    dome = .012 * math.cos(angle * 6) * math.sin((row + 1) / 12 * math.pi)
    jaw = .05 * front ** 2 if row <= 3 else 0
    y -= jaw * (1 - front ** 7)
    z += .027 * front ** 9 + dome
    if row in (5, 6):
        z -= .038 * front ** 2
    return x + dome * math.sin(angle), y, z


profile_mesh("guardianVisor", [
    (.016, .103, .100, -.007), (.039, .169, .141, -.019), (.084, .192, .165, -.009),
    (.127, .209, .182, -.008), (.173, .223, .187, -.009), (.207, .222, .172, -.015),
    (.232, .219, .176, -.014), (.263, .224, .201, -.020), (.301, .219, .193, -.022),
    (.339, .206, .172, -.022), (.382, .180, .149, -.028), (.421, .123, .115, -.030),
    (.451, .055, .063, -.032), (.456, .018, .022, -.032)
], 16, helmet_contour, subdivide=True, field_ratio=.24)


def plate_contour(x, y, z, angle, row):
    front = max(0, math.cos(angle))
    ridge = .029 * front ** 14 + .022 * math.cos(angle * 5) * front ** 2
    return x, y + .025 * math.sin(angle) ** 2 * row / 11, z + ridge


profile_mesh("guardianPlate", [
    (.151, .014, .009, .268), (.175, .048, .020, .275), (.204, .113, .036, .282),
    (.235, .188, .035, .281), (.27, .244, .049, .271), (.319, .307, .047, .26),
    (.38, .353, .060, .24), (.436, .393, .076, .22), (.495, .404, .070, .211),
    (.548, .378, .062, .207), (.588, .262, .041, .20), (.612, .120, .018, .193),
    (.621, .052, .010, .190)
], 16, plate_contour, subdivide=True, field_ratio=.24)

HAIR_PROFILE = [
    (.260,.135,.139,-.054), (.285,.156,.151,-.042), (.320,.166,.162,-.035),
    (.362,.172,.164,-.026), (.413,.173,.163,-.025), (.457,.157,.151,-.027),
    (.491,.122,.125,-.035), (.511,.081,.089,-.046), (.517,.027,.039,-.050),
]


def hair_contour(x, y, z, angle, row):
    front = max(0, math.cos(angle))
    fringe = (.116,.106,.096,.067,.035,.018,0,0,0)[row]
    curl = (.009*math.sin(angle*7-row*.51)+.003*math.sin(angle*14+row*.57))*math.sin(math.pi*(row+1)/10)
    return x-.014*front, y+fringe*front**1.95+.021*front*math.sin(angle*3+.51)+curl*.52, z+curl


def swept_hair(x, y, z, angle, row):
    front = max(0, math.cos(angle))
    fringe = (.126,.103,.09,.067,.029,.015,0,0,0)[row]
    strand = (.008*math.cos(angle*8+row*.34)+.003*math.sin(angle*17-row*.8))*math.sin(math.pi*(row+1)/10)
    return x+.009*front, y+fringe*front**1.45+.027*front*math.sin(angle*3+.14), z+strand


profile_mesh("pilgrimHair", HAIR_PROFILE, 24, hair_contour, subdivide=True)
profile_mesh("pilgrimTiedHair", HAIR_PROFILE, 24, swept_hair)


def hair_knot(x, y, z, angle, row):
    strand = 1 + .067*math.sin(angle*7+row*.63)
    return x*strand,y,-.181+(z+.181)*strand


profile_mesh("pilgrimHairKnot", [
    (.185,.016,.013,-.181), (.200,.049,.044,-.188), (.229,.071,.067,-.198),
    (.260,.078,.071,-.206), (.289,.071,.061,-.208), (.315,.048,.039,-.206), (.331,.017,.012,-.196),
], 20, hair_knot)


def bake_fringe(name, locks):
    points, faces = [], []
    sides = 8
    for root,middle,tip,width,depth in locks:
        start = len(points)
        for i in range(8):
            t=i/7
            pt=tuple((1-t)**2*a+2*t*(1-t)*b+t*t*c for a,b,c in zip(root,middle,tip))
            vx=2*((1-t)*(middle[0]-root[0])+t*(tip[0]-middle[0]))
            vy=2*((1-t)*(middle[1]-root[1])+t*(tip[1]-middle[1]))
            norm=math.hypot(vx,vy) or 1
            scale=.03+.97*math.sin(math.pi*(.16+.84*t))**.65
            for j in range(sides):
                turn=j*TAU/sides
                offset=width*scale*math.sin(turn)
                points.append((pt[0]+offset*vy/norm,pt[1]-offset*vx/norm,
                               pt[2]+depth*scale*math.cos(turn)))
        for i in range(7):
            for j in range(sides):
                a=start+i*sides+j
                b=start+i*sides+(j+1)%sides
                faces.append((a,b,b+sides,a+sides))
        faces.append(tuple(reversed(range(start,start+sides))))
        faces.append(tuple(range(start+7*sides,start+8*sides)))
    bake_surface(name,points,faces)


bake_fringe("courierFringe", [
    ((-.042,.486,.042),(-.061,.481,.137),(-.159,.362,.105),.042,.024),
    ((-.020,.501,.033),(-.030,.468,.139),(-.082,.367,.147),.046,.027),
    ((.022,.501,.017),(.046,.474,.132),(-.009,.370,.151),.055,.027),
    ((.045,.495,.011),(.099,.465,.123),(.087,.358,.131),.041,.024),
    ((.110,.458,-.023),(.149,.439,.077),(.166,.354,.061),.040,.025),
])


bake_fringe("scholarFringe", [
    ((-.052,.488,.037),(-.107,.439,.133),(-.146,.331,.080),.037,.020),
    ((-.055,.486,.047),(.034,.471,.143),(.095,.354,.123),.053,.024),
    ((-.035,.502,.019),(.077,.493,.121),(.166,.325,.047),.046,.024),
    ((.101,.468,-.040),(.166,.408,.022),(.149,.266,.031),.032,.022),
])


bake_fringe("scholarBraid", [
    ((.005,0,0),(.008,-.073,-.060),(-.018,-.321,-.021),.054,.042),
    ((.025,-.061,-.017),(.077,-.127,-.048),(.041,-.266,-.047),.040,.030),
])


def crown_contour(x, y, z, angle, row):
    fold = .095 * math.sin(angle * 5 + row * .4) + .04 * math.cos(angle * 8 - row * .6)
    return x * (1 + fold), y + fold * .81, z * (1 + fold)


profile_mesh("oliveCrown", [
    (-.57, .047, .050, -.06), (-.52, .40, .389, -.04), (-.39, .69, .62, -.02),
    (-.19, .88, .78, 0), (.03, .99, .88, .018), (.26, .88, .821, .026),
    (.45, .739, .634, .011), (.57, .51, .442, 0), (.65, .261, .25, -.03),
    (.67, .055, .058, -.039)
], 22, crown_contour)


# Narrow ripples near the shoulder evoke wheel-thrown clay. The last rings
# turn down inside the mouth so there is a real opening in the lit silhouette.
def clay_contour(x, y, z, angle, _row):
    wobble = 1 + .012 * math.sin(angle * 3 + y * 12) + .008 * math.cos(y * 104)
    return x * wobble, y, z * wobble


ceramics = {
    "waterAmphora": [
        (.015,.121),(.042,.155),(.125,.183),(.217,.227),(.315,.251),(.40,.237),
        (.48,.199),(.548,.145),(.602,.101),(.653,.081),(.724,.083),(.747,.102),
        (.768,.101),(.767,.069),(.723,.064),(.675,.068),(.650,.037)
    ],
    "dyersVat": [
        (.006,.214),(.032,.233),(.087,.258),(.195,.302),(.305,.332),(.425,.349),
        (.486,.352),(.505,.368),(.529,.363),(.54,.329),(.506,.320),(.411,.293),
        (.35,.260),(.338,.041)
    ],
    "saltUrn": [
        (.02,.125),(.048,.148),(.100,.179),(.184,.229),(.294,.276),(.383,.282),
        (.469,.250),(.539,.194),(.588,.137),(.625,.102),(.666,.105),(.687,.114),
        (.709,.100),(.708,.075),(.665,.072),(.635,.046)
    ],
    "clayJar": [
        (.015,.162),(.048,.190),(.106,.219),(.181,.261),(.278,.298),(.372,.311),
        (.464,.287),(.539,.237),(.597,.192),(.647,.151),(.695,.154),(.719,.177),
        (.742,.164),(.747,.132),(.713,.112),(.673,.111),(.625,.052)
    ],
}
for name, profile in ceramics.items():
    profile_mesh(name, [(y, r, r, 0) for y, r in profile], 20, clay_contour)


def bake_parts(name, parts):
    """Bake a material group. Parts are beveled timbers in game coordinates."""
    positions, normals, triangles = [], [], []
    for (x, y, z), (w, h, d), bevel, angle in parts:
        bpy.ops.mesh.primitive_cube_add()
        obj = bpy.context.object
        obj.dimensions = (w, d, h)
        bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
        modifier = obj.modifiers.new("Rounded tooling", "BEVEL")
        modifier.width = bevel
        modifier.segments = 3
        modifier.harden_normals = True
        evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        mesh = evaluated.to_mesh()
        mesh.calc_loop_triangles()
        offset = len(positions) // 3
        cos, sin = math.cos(angle), math.sin(angle)
        for vertex in mesh.vertices:
            px, pz, py = vertex.co.x, -vertex.co.y, vertex.co.z
            nx, nz, ny = vertex.normal.x, -vertex.normal.y, vertex.normal.z
            positions.extend(round(n, 5) for n in (x + px, y + py * cos - pz * sin, z + py * sin + pz * cos))
            normals.extend(round(n, 5) for n in (nx, ny * cos - nz * sin, ny * sin + nz * cos))
        triangles.extend(offset + vertex for tri in mesh.loop_triangles for vertex in tri.vertices)
        evaluated.to_mesh_clear()
        bpy.data.objects.remove(obj, do_unlink=True)
    BAKED[name] = {"positions": positions, "normals": normals, "indices": triangles}


def timber(x, y, z, w, h, d, bevel=.013, angle=0):
    return (x, y, z), (w, h, d), bevel, angle


# Hollow cedar chest. The vaulted lid and its straps share the rear hinge.
bake_parts("cedarChest", [
    timber(0,.063,0,1.13,.126,.76,.026),
    *[timber(0,y,z,1.14,.107,.078,.013) for y in (.143,.257,.371) for z in (-.333,.333)],
    *[timber(x,y,0,.082,.107,.65,.013) for y in (.143,.257,.371) for x in (-.525,.525)],
])
bake_parts("chestBrass", [
    *[timber(0,.423,z,1.17,.064,.075,.015) for z in (-.345,.345)],
    *[timber(x,.423,0,.075,.064,.64,.015) for x in (-.55,.55)],
    *[timber(x,.22,z,.061,.376,.084,.012) for x in (-.484,.484) for z in (-.345,.345)],
    *[timber(x,.054,z,.183,.105,.136,.025) for x in (-.48,.48) for z in (-.284,.284)],
])
bake_parts("vaultedLid", [
    timber(0,.037,.36,1.15,.078,.738,.020),
    *[timber(0,.092 + .103*math.sin(math.pi*(i+.5)/7),.045+i*.105,1.12,.063,.125,.013,
             -.37*math.cos(math.pi*(i+.5)/7)) for i in range(7)],
])
bake_parts("lidBrass", [
    *[timber(x,.118+.106*math.sin(math.pi*(i+.5)/7),.045+i*.105,.073,.044,.129,.010,
             -.37*math.cos(math.pi*(i+.5)/7)) for x in (-.408,.408) for i in range(7)],
    timber(0,.003,.737,.181,.162,.055,.034),
    timber(0,.041,.766,.082,.051,.019,.010),
])
bake_parts("carvedChestStand", [
    timber(0,.073,0,1.86,.146,1.42,.057), timber(0,.177,0,1.66,.076,1.24,.029),
    timber(0,.228,0,1.47,.073,1.10,.036),
])

# Rounded flutes on intact columns catch the temple's lighting as the camera moves.
def stone_flute(x, y, z, angle, _row):
    groove = 1 - .085 * (.5 - .5 * math.cos(10 * angle)) ** 2
    return x * groove, y, z * groove


profile_mesh("templeColumnShaft", [
    (0,.39,.39,0), (.019,.39,.39,0), (.047,.366,.366,0),
    (.20,.361,.361,0), (.49,.346,.346,0), (.78,.316,.316,0),
    (.949,.290,.290,0), (.978,.290,.290,0), (1,.310,.310,0),
], 60, stone_flute)
bake_parts("templeColumnCapital", [
    timber(0,.057,0,.86,.111,.86,.036),
    timber(0,.141,0,.992,.083,.992,.026),
    timber(0,.225,0,1.07,.104,1.07,.026),
])


def armor_contour(x, y, z, angle, row):
    front = max(0, math.cos(angle))
    ridge = .033 * front ** 12
    return x, y + .025 * math.sin(angle) ** 2, z + ridge


profile_mesh("pilgrimCuirass", [
    (.142,.087,.018,.144), (.16,.122,.024,.151), (.235,.165,.032,.163),
    (.322,.209,.048,.150), (.407,.237,.066,.132), (.47,.235,.068,.107),
    (.517,.198,.059,.084), (.547,.133,.035,.078), (.556,.078,.015,.069),
], 16, armor_contour, subdivide=True)


def shoulder_contour(x, y, z, angle, row):
    return x * (1 + .12 * math.sin(angle) ** 2), y + .022 * math.cos(angle * 2), z


profile_mesh("forgedShoulder", [
    (-.089,.096,.089,-.011), (-.079,.143,.120,-.007), (-.056,.170,.141,0),
    (-.021,.172,.145,0), (.028,.150,.139,0), (.087,.122,.115,-.012),
    (.124,.071,.068,-.022), (.130,.028,.026,-.022),
], 12, shoulder_contour, subdivide=True)


def pilgrim_tunic_contour(x, y, z, angle, _row):
    # The belt gathers the linen at the waist. Shallower folds fall from
    # either clavicle without turning the whole upper body into a hard shell.
    gathered = .015 * math.exp(-((y - .035) / .22) ** 2)
    fold = gathered * (math.sin(angle * 9 + y * 9) + .30 * math.sin(angle * 13))
    front = max(0, math.cos(angle))
    z += .011 * front * math.sin(angle * 6 - y * 18)
    return x + fold * math.sin(angle), y + .009 * math.sin(angle + y * 6), z + fold * math.cos(angle)


profile_mesh("travelTunic", [
    (-.203, .168, .120, .010), (-.184, .192, .141, .006),
    (-.104, .209, .145, .012), (-.020, .190, .146, .012),
    (.088, .192, .150, .009), (.198, .207, .160, .006),
    (.318, .239, .180, .010), (.438, .268, .184, .007),
    (.534, .291, .171, -.002), (.582, .292, .151, -.009),
    (.633, .228, .124, -.003), (.669, .126, .092, .010),
    (.708, .079, .073, .011),
], 20, pilgrim_tunic_contour)


def jerkin_contour(x, y, z, angle, row):
    # Higher cloth-covered shoulders frame the dropped front of the leather vest.
    front = max(0, math.cos(angle))
    edge = min(1, max(0, (row - 4) / 4))
    shoulder = .137 * edge * front ** 4
    wrinkle = .006 * math.sin(angle * 5 + y * 17)
    return x + wrinkle * math.sin(angle), y - shoulder, z + .023 * front + wrinkle * math.cos(angle)


profile_mesh("travelJerkin", [
    (.084, .198, .147, .016), (.106, .206, .156, .018),
    (.154, .204, .157, .018), (.234, .221, .164, .015),
    (.334, .254, .176, .014), (.430, .282, .179, .015),
    (.501, .300, .173, .013), (.562, .302, .155, .003),
    (.601, .282, .144, .004),
], 18, jerkin_contour, closed=False)


def skirt_contour(x, y, z, angle, _row):
    weight = min(1, max(0, -y / .53))
    hanging = .017 * math.sin(angle * 4 + y * 8) * weight
    hem = (.037 * math.sin(angle - .24) + .008 * math.sin(angle * 3)) * weight
    return x + .039 * weight + hanging * math.sin(angle), y + hem, z + hanging


profile_mesh("splitLinenPanel", [
    (-.566, .083, .013, .029), (-.539, .117, .018, .034),
    (-.498, .129, .024, .051), (-.388, .143, .032, .042),
    (-.266, .145, .035, .032), (-.144, .138, .037, .023),
    (-.026, .121, .035, .010), (.072, .104, .026, .010),
], 12, skirt_contour)


def skirt_border():
    # Two rows of points trace the curved fabric with a chevron in the centre.
    strip = ((-.095, -.467, .059), (-.062, -.483, .064), (-.021, -.468, .080),
             (.033, -.429, .085), (.078, -.468, .073), (.123, -.483, .061),
             (.153, -.470, .060))
    points = [(x, y + edge, z) for x, y, z in strip for edge in (-.021, .006)]
    faces = [(i, i + 2, i + 3, i + 1) for i in range(0, len(points) - 2, 2)]
    bake_surface("linenHemBorder", points, faces)


skirt_border()


def travel_strap():
    # Front-only leather panel through the left shoulder and ending at the
    # opposite hip. A shallow roll down its center catches the side light.
    path = [
        (-.215, .624, .105, .029), (-.180, .559, .141, .037),
        (-.124, .478, .174, .038), (-.062, .401, .192, .039),
        (.008, .320, .209, .037), (.079, .239, .205, .036),
        (.143, .161, .178, .033), (.186, .082, .148, .028),
    ]
    points = []
    for x, y, z, width in path:
        for edge in (-1, -.72, 0, .72, 1):
            points.append((x + .77 * edge * width, y + .63 * edge * width,
                           z + .018 + .010 * (1 - abs(edge))))
    faces = []
    for row in range(len(path) - 1):
        for column in range(4):
            i = row * 5 + column
            faces.append((i, i + 5, i + 6, i + 1))
    bake_surface("travelHarness", points, faces)


travel_strap()


def travel_shoulder_wrap():
    # Two compressed folds share a continuous drape across the shoulders.
    path = [
        (-.278, .558, .067), (-.241, .615, .110), (-.174, .601, .146),
        (-.088, .575, .178), (.002, .558, .192), (.087, .550, .184),
        (.159, .552, .163), (.220, .567, .127), (.264, .574, .079),
    ]
    folds = ((-.040, .000), (-.031, .020), (-.013, .030), (-.001, .018),
             (.014, .027), (.039, .014), (.047, -.002))
    points = [(x, y + dy, z + dz) for x, y, z in path for dy, dz in folds]
    columns = len(folds)
    faces = []
    for row in range(len(path) - 1):
        for column in range(columns - 1):
            i = row * columns + column
            faces.append((i, i + columns, i + columns + 1, i + 1))
    bake_surface("travelShoulderWrap", points, faces)


travel_shoulder_wrap()


def vest_binding():
    # The dyed vest facing turns into two angled tabs around the belt clasp.
    path = [(-.213, .481, .151), (-.172, .420, .178), (-.121, .358, .196),
            (-.071, .306, .207), (-.019, .276, .211), (.032, .262, .210),
            (.085, .295, .206), (.136, .349, .192), (.181, .409, .172)]
    points = [(x, y + inset, z) for x, y, z in path for inset in (-.015, .009)]
    faces = [(i, i + 2, i + 3, i + 1) for i in range(0, len(points) - 2, 2)]
    bake_surface("vestBinding", points, faces)


vest_binding()


def wool_contour(x, y, z, angle, row):
    folds = 1 + .075 * math.cos(angle * 7 + y * .80) * (1 - min(1, row / 6))
    return x * folds, y + .019 * math.cos(angle * 5) * max(0, 1 - row / 4), z * folds


profile_mesh("linenRobe", [
    (0,.368,.251,0), (.034,.373,.255,0), (.13,.353,.244,0),
    (.37,.295,.196,0), (.72,.238,.163,0), (.90,.235,.161,0),
    (1.07,.273,.179,0), (1.32,.336,.201,0), (1.45,.192,.138,0),
], 20, wool_contour)


def drake_contour(x, y, z, angle, row):
    # Rotate the loft axis into the length of the skull; keep a ridge above each jaw.
    cheek = .029 * math.cos(3 * angle) * math.sin(math.pi * row / 8)
    return -x * (1 + .12 * math.sin(angle) ** 2), z + cheek, y


profile_mesh("drakeSkull", [
    (-.35,.073,.095,.039), (-.295,.185,.174,.030), (-.16,.257,.229,.025),
    (.013,.279,.238,.007), (.18,.202,.174,-.025), (.323,.151,.108,-.058),
    (.462,.127,.073,-.076), (.568,.094,.055,-.080), (.612,.034,.025,-.083),
], 16, drake_contour, subdivide=True)


def drake_body_contour(x, y, z, _angle, _row):
    return -x, z, y


profile_mesh("drakeBody", [
    (-1.16,.045,.085,-.05), (-.99,.26,.26,-.05), (-.64,.55,.52,-.035),
    (-.21,.68,.65,.02), (.28,.68,.72,.11), (.625,.58,.665,.19),
    (.94,.40,.43,.20), (1.16,.22,.26,.23), (1.24,.060,.087,.245),
], 18, drake_body_contour, subdivide=True)


def drake_tail_contour(x, y, z, _angle, _row):
    distance = -y
    return -x + .33 * math.sin(distance * 2.35) * distance / 1.80, z, y


profile_mesh("drakeTail", [
    (-1.79,.004,.004,.49), (-1.70,.03,.032,.43), (-1.46,.054,.053,.29),
    (-1.20,.082,.079,.16), (-.95,.106,.101,.045), (-.68,.14,.131,-.04),
    (-.39,.176,.159,-.07), (-.12,.203,.184,-.04), (0,.224,.214,0),
], 12, drake_tail_contour, subdivide=True)


def straight_contour(x, y, z, _angle, _row):
    return x, y, z


profile_mesh("drakeLimb", [
    (-.071,.37,.40,0), (-.02,.84,.79,0), (.12,1,1,0),
    (.41,.89,.92,0), (.68,.71,.795,0), (.92,.69,.716,0),
    (1.06,.38,.43,0),
], 9, straight_contour, subdivide=True)


def horn_contour(x, y, z, angle, row):
    grain=1 + .08 * math.cos(angle * 5)
    return x*grain + .085*(y/.36)**1.5, y, z*grain - .19*(y/.36)**1.6


profile_mesh("drakeHorn", [
    (0,.062,.064,0), (.043,.063,.066,0), (.103,.052,.051,0),
    (.17,.043,.040,0), (.24,.028,.025,0), (.30,.016,.016,0), (.36,.003,.003,0),
], 8, horn_contour, subdivide=True)


VAULT_ROWS = [
    (-.109,.127,.255,0), (-.102,.149,.296,0), (-.075,.154,.306,0),
    (.073,.154,.306,0), (.102,.149,.296,0), (.109,.127,.255,0),
]


def arch_contour(_x, angle, _z, turn, row):
    # Bend a rounded rectangular cross-section around the centre of the vault.
    _, thickness, depth, _ = VAULT_ROWS[row]
    sine, cosine = math.sin(turn), math.cos(turn)
    radius = 1.182 + thickness * math.copysign(abs(sine) ** .46, sine)
    return radius * math.cos(angle), radius * math.sin(angle), depth * math.copysign(abs(cosine) ** .46, cosine)


profile_mesh("vaultStone", VAULT_ROWS, 16, arch_contour)


bake_parts("roofCourse", [
    timber(i*.251, .0, 0, .244,.064,1.02,.020) for i in (-1.5,-.5,.5,1.5)
])

def octagon_contour(x,y,z,angle,_row):
    flat = math.cos(math.pi/8)/math.cos(angle % (math.pi/4) - math.pi/8)
    return x*flat,y,z*flat


profile_mesh("brazierPlinth", [
    (.018,.310,.310,0), (.042,.329,.329,0), (.092,.328,.328,0),
    (.12,.309,.309,0), (.145,.284,.284,0), (.184,.281,.281,0),
    (.206,.250,.250,0), (.218,.203,.203,0),
], 16, octagon_contour)


def cast_bowl_contour(x,y,z,angle,_row):
    flute = 1 + .036*math.cos(12*angle)*math.sin(math.pi*max(0,min(1,(y-.26)/.49)))**2
    return x*flute,y,z*flute


profile_mesh("castOilBowl", [
    (.197,.132,.132,0), (.223,.194,.194,0), (.250,.196,.196,0),
    (.285,.147,.147,0), (.322,.117,.117,0), (.387,.127,.127,0),
    (.435,.180,.180,0), (.480,.248,.248,0), (.535,.314,.314,0),
    (.599,.380,.380,0), (.664,.443,.443,0), (.711,.478,.478,0),
    (.728,.496,.496,0), (.751,.495,.495,0), (.763,.477,.477,0),
    (.756,.449,.449,0), (.734,.442,.442,0), (.700,.415,.415,0),
    (.639,.355,.355,0), (.584,.291,.291,0), (.556,.180,.180,0),
    (.552,.020,.020,0),
], 24, cast_bowl_contour)


def forge_brazier_handle():
    points = []
    segments, ring = 22, 8
    for i in range(segments):
        turn = TAU*i/segments
        uy,uz = math.sin(turn),math.cos(turn)
        cy,cz = .634+.119*uy,.442+.113*uz
        thickness = .018+.007*max(0,-uy)
        for j in range(ring):
            across = TAU*j/ring
            radius = math.sin(across)*thickness
            points.append((math.cos(across)*thickness,cy+uy*radius,cz+uz*radius))
    faces = []
    for i in range(segments):
        for j in range(ring):
            a,b = i*ring+j,i*ring+(j+1)%ring
            c,d = ((i+1)%segments)*ring+(j+1)%ring,((i+1)%segments)*ring+j
            faces.append((a,d,c,b))
    bake_surface("brazierHandle",points,faces)


forge_brazier_handle()


def bake_ivy():
    points, faces = [], []
    # Five lobes and a raised central vein make a shallow, curved leaf.
    perimeter = [(0,1),(-.27,.67),(-.60,.69),(-.50,.38),(-.84,.27),
                 (-.52,.04),(-.48,-.38),(-.18,-.42),(0,-.25),(.18,-.42),
                 (.48,-.38),(.52,.04),(.84,.27),(.50,.38),(.60,.69),(.27,.67)]
    for i in range(22):
        y = i*.061
        stem = -.21*math.sin(i*.20) + .063*math.sin(i*.71)
        x = stem + (.12+.029*(i%3))*(-1 if i%2 else 1)
        size = .092+(i%4)*.009
        direction = -.77 if i%2 else .69
        co, si = math.cos(direction),math.sin(direction)
        z = .009+.026*(i%3)
        first = len(points)
        points.append((x,y+.016,z+.031))
        for u,v in perimeter:
            points.append((x+size*(u*co-v*si),y+size*(u*si+v*co),z+.012*(1-abs(u))))
        for j in range(len(perimeter)):
            faces.append((first,first+1+j,first+1+(j+1)%len(perimeter)))
    bake_surface("chapelIvy",points,faces)


bake_ivy()


def cypress_contour(x, y, z, angle, row):
    bulges = 1 + .107 * math.cos(5 * angle + row * .53)
    return x*bulges+.086*y*y, y+.028*math.cos(angle*3+row*.21), z*bulges


profile_mesh("cypressCanopy", [
    (.21,.082,.078,0), (.25,.174,.146,0), (.35,.247,.201,0),
    (.46,.225,.197,0), (.56,.191,.193,0), (.68,.169,.154,0),
    (.80,.127,.111,0), (.91,.070,.069,0), (.99,.019,.018,0), (1.024,.003,.003,0),
], 16, cypress_contour)


def bake_drake_wing():
    # The hem bows inward between the wing fingers and bulges between the spars.
    # Wing X is stored at half scale to fit the common position encoding.
    elbow = (1.02, 1.02, -.25)
    hem = [
        (.01,.13,0), (.035,-.17,-.25), (.29,-.10,-.40), (.62,.11,-.55),
        (.80,.02,-.68), (1.25,.24,-.77), (1.41,.17,-.71), (1.76,.30,-.57),
        (1.81,.19,-.59), (2.19,.82,-.35),
    ]
    points = [(elbow[0] / 2, elbow[1], elbow[2])]
    folds = (0,.016,.090,0,.105,0,.102,0,.075,0)
    for part in (.23,.51,.77,1):
        for i,(x,y,z) in enumerate(hem):
            points.append(((elbow[0]+(x-elbow[0])*part)/2,
                           elbow[1]+(y-elbow[1])*part,
                           elbow[2]+(z-elbow[2])*part+folds[i]*math.sin(math.pi*part)))
    count = len(hem)
    faces = [(0,i+1,i+2) for i in range(count-1)]
    for row in range(3):
        for i in range(count-1):
            a = 1+row*count+i
            faces.append((a,a+count,a+count+1,a+1))
    bake_surface("drakeWing", points, faces, subdivide=True)


bake_drake_wing()


def boot_contour(x, y, z, angle, row):
    # The toe broadens before the ball of the foot, while the heel remains narrow.
    return x*(1+.085*math.cos(angle)),y,z


profile_mesh("pilgrimBootUpper", [
    (-.071,.068,.125,.055), (-.061,.090,.157,.064), (-.037,.096,.170,.061),
    (-.005,.092,.161,.049), (.025,.084,.135,.038), (.056,.068,.091,.014),
    (.090,.064,.075,.003), (.106,.060,.069,0),
], 20, boot_contour)

profile_mesh("pilgrimBootSole", [
    (-.098,.066,.129,.060),(-.091,.087,.162,.061),(-.083,.098,.175,.061),
    (-.071,.098,.173,.060),(-.065,.092,.163,.060),
], 20, boot_contour)


def rounded_satchel(x,y,z,angle,row):
    width,depth=SATCHEL_PROFILE[row][1:3]
    return (math.copysign(abs(math.sin(angle))**.57, x)*width,
            y, math.copysign(abs(math.cos(angle))**.65, z)*depth)


SATCHEL_PROFILE = [
    (-.139,.066,.027,0), (-.126,.092,.041,0), (-.089,.104,.053,0),
    (-.024,.106,.058,0), (.023,.102,.054,0), (.045,.085,.044,0),
]
profile_mesh("pilgrimSatchel", SATCHEL_PROFILE, 16, rounded_satchel)


def bake_forged_blade():
    points, body, edges = [], [], []
    cutting_section = [(0,.82),(.48,1),(.75,.81),(1,0),(.75,-.81),(.48,-1),
                       (0,-.82),(-.48,-1),(-.75,-.81),(-1,0),(-.75,.81),(-.48,1)]
    section_count = len(cutting_section)
    profile = [
        (.019,.026,.012,0),(.079,.065,.022,0),(.142,.112,.022,0),(.225,.109,.021,.001),
        (.447,.104,.019,.008),(.700,.077,.015,.017),(.827,.050,.012,.031),(.942,.002,.001,.047),
    ]
    for height,width,depth,offset in profile:
        points.extend((offset+x*width,height,z*depth) for x,z in cutting_section)
    for row in range(len(profile)-1):
        for j in range(section_count):
            a=row*section_count+j
            b=row*section_count+(j+1)%section_count
            target = edges if j in (2,3,8,9) else body
            target.append((a,b,b+section_count,a+section_count))
    body.append(tuple(reversed(range(section_count))))
    body.append(tuple(range(len(points)-section_count,len(points))))
    bake_surface("pilgrimBlade",points,body)
    bake_surface("pilgrimBladeBevel",points,edges)


bake_forged_blade()


def bake_hair_ridges(name, contour, part):
    points, faces = [], []
    for lock in range(7):
        start = len(points)
        for segment in range(7):
            u=segment/6
            row=min(6,segment)
            y,width,depth,z=HAIR_PROFILE[row]
            for across in (-1,0,1):
                angle = -1.28 + lock*.405 + part*(.55*u+.16*math.sin(TAU*u*.68)) + across*.18
                sine, cosine = math.sin(angle),math.cos(angle)
                x,py,pz=contour(width*sine,y,z+depth*cosine,angle,row)
                lift = (.004 if across else .013)*math.sin(math.pi*u)
                points.append((x+lift*sine,py+.01*u*lift,pz+lift*cosine))
        for segment in range(6):
            for across in range(2):
                a=start+segment*3+across
                faces.append((a,a+1,a+4,a+3))
    bake_surface(name,points,faces)


bake_hair_ridges("pilgrimHairRidges",hair_contour,-1)
bake_hair_ridges("pilgrimTiedHairRidges",swept_hair,1)


def encode_normals(normals):
    # Octahedral encoding stores a unit direction in two signed bytes.
    encoded = []
    for i in range(0, len(normals), 3):
        x, y, z = normals[i:i+3]
        length = abs(x) + abs(y) + abs(z)
        if length:
            x, y = x / length, y / length
        if z < 0:
            x, y = math.copysign(1 - abs(y), x), math.copysign(1 - abs(x), y)
        encoded.extend((round(127*x),round(127*y)))
    return encoded


def pack_mesh(mesh):
    positions = [round(value * 16384) for value in mesh["positions"]]
    normals = encode_normals(mesh["normals"])
    # Neighboring triangles tend to reuse nearby vertices. A signed delta
    # usually fits in one byte and keeps the offline game bundle small.
    data = bytearray(struct.pack(f"<{len(positions)}h{len(normals)}b", *positions, *normals))
    previous = 0
    for index in mesh["indices"]:
        delta = index - previous
        previous = index
        value = 2*delta if delta >= 0 else -2*delta-1
        while value >= 128:
            data.append((value & 127) | 128)
            value >>= 7
        data.append(value)
    return base64.b64encode(data).decode("ascii")


output = ROOT / "visual-meshes.js"
with output.open("w", encoding="utf-8") as file:
    file.write("""// Baked by tools/build_visual_meshes.py. Edit the Blender generator to change the meshes.
function meshBytes(payload){
  if(Uint8Array.fromBase64)return Uint8Array.fromBase64(payload);
  const binary=atob(payload),bytes=new Uint8Array(binary.length);
  for(let i=0;i<binary.length;i++)bytes[i]=binary.charCodeAt(i);
  return bytes;
}
function mesh(componentCount, indexCount, payload){
  const bytes=meshBytes(payload);
  const data=new DataView(bytes.buffer);
  const positions=new Float32Array(componentCount),normals=new Float32Array(componentCount);
  const normalStart=componentCount*2,indexStart=normalStart+(componentCount/3)*2;
  const indices=new Uint16Array(indexCount);
  for(let i=0;i<componentCount;i++)positions[i]=data.getInt16(i*2,true)/16384;
  for(let i=0,j=normalStart;i<componentCount;i+=3,j+=2){
    let x=data.getInt8(j)/127,y=data.getInt8(j+1)/127;
    const z=1-Math.abs(x)-Math.abs(y);
    if(z<0){
      const previous=x;
      x=(1-Math.abs(y))*(x<0?-1:1);
      y=(1-Math.abs(previous))*(y<0?-1:1);
    }
    const length=Math.hypot(x,y,z);
    normals[i]=x/length;normals[i+1]=y/length;normals[i+2]=z/length;
  }
  let cursor=indexStart,previous=0;
  for(let i=0;i<indices.length;i++){
    let byte=bytes[cursor++],delta=byte&127,shift=7;
    while(byte&128){
      byte=bytes[cursor++];delta|=(byte&127)<<shift;shift+=7;
    }
    previous+=(delta>>>1)^-(delta&1);
    indices[i]=previous;
  }
  return {positions,normals,indices};
}
""")
    file.write(f"export const mantleGrid={{sides:{CLOAK_SIDES},rings:{len(CLOAK_PROFILE)}}};\n")
    for name, mesh in BAKED.items():
        file.write(f'export const {name}=mesh({len(mesh["positions"])},{len(mesh["indices"])},"{pack_mesh(mesh)}");\n')
    file.write("export const pilgrimHeads={\n")
    for gender, label in (("male", "brother"), ("female", "sister")):
        parts = ("Head", "HeadField", "Sclera", "Iris", "Pupil", "Lid", "ClosedLid", "Brow", "Mouth")
        file.write(f"  {gender}:{{" + ",".join(f"{part[0].lower() + part[1:]}:{label}{part}" for part in parts) + "},\n")
    file.write("};\n")
print(f"Baked {output}")
