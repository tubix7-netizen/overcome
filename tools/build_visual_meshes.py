"""Bake WAO's authored meshes with Blender. Run blender -b -t 2 -P tools/build_visual_meshes.py."""
import base64
import math
import struct
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[1]
TAU = math.tau
BAKED = {}


def profile_mesh(name, profile, segments, contour, closed=True, subdivide=False):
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
    bake_surface(name, points, faces, subdivide)


def bake_surface(name, points, faces, subdivide=False):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata([(x, -z, y) for x,y,z in points], [], faces)
    mesh.update()
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    if subdivide:
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        modifier = obj.modifiers.new("Round the sculpted surface", 'SUBSURF')
        modifier.levels = 1
        evaluated = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
        surface = evaluated.to_mesh()
    else:
        surface = mesh
    surface.calc_loop_triangles()

    def convert(vector):
        return [round(vector.x, 5), round(vector.z, 5), round(-vector.y, 5)]

    baked = {
        "positions": [value for vertex in surface.vertices for value in convert(vertex.co)],
        "normals": [value for vertex in surface.vertices for value in convert(vertex.normal)],
        "indices": [index for triangle in surface.loop_triangles for index in triangle.vertices],
    }
    BAKED[name] = baked
    if subdivide:
        evaluated.to_mesh_clear()
        bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.meshes.remove(mesh)


def face_contour(x, y, z, angle, _row):
    front = max(0, math.cos(angle))
    nose = 0.057 * math.exp(-((y - .286) / .043) ** 2) + .013 * math.exp(-((y - .33) / .06) ** 2)
    cheeks = .031 * math.exp(-((abs(x) - .101) / .038) ** 2 - ((y - .263) / .059) ** 2)
    socket = .013 * math.exp(-((abs(x) - .073) / .028) ** 2 - ((y - .322) / .020) ** 2)
    philtrum = .010 * math.exp(-((y - .201) / .023) ** 2)
    return x, y, z + nose * front ** 15 + (cheeks - socket) * front + philtrum * front ** 5


profile_mesh("pilgrimFace", [
    (.117, .041, .047, .032), (.132, .079, .078, .030), (.153, .101, .098, .029),
    (.174, .120, .110, .026), (.197, .136, .121, .020), (.220, .148, .132, .013),
    (.249, .159, .139, .009), (.275, .163, .143, .003), (.293, .163, .139, -.001),
    (.317, .161, .136, -.003), (.339, .158, .136, -.003), (.364, .158, .138, -.005),
    (.391, .151, .130, -.008), (.422, .137, .117, -.012), (.454, .107, .097, -.015),
    (.473, .066, .073, -.016), (.482, .025, .032, -.014)
], 28, face_contour)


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
    fold = math.cos(angle * 5 + row * .35) + .38 * math.cos(angle * 8 - row * .27)
    y += (.075 * math.cos(angle * 2 - .55) + .023 * math.sin(angle * 5)) * fall ** 3
    z += .043 * fold * (.35 + .65 * fall)
    return x + .035 * fall ** 2, y, z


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
], 16, helmet_contour, subdivide=True)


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
], 16, plate_contour, subdivide=True)

def brazier_contour(x, y, z, angle, _row):
    # Broad flutes disappear at the plain rings around the rim and foot.
    fluting = 1 + .05 * math.cos(angle * 12) * math.sin(math.pi * min(1, y / .72)) ** 2
    return x * fluting, y, z * fluting


profile_mesh("templeBrazier", [
    (.018, .411, .411, 0), (.054, .472, .472, 0), (.085, .457, .457, 0),
    (.107, .401, .401, 0), (.143, .346, .346, 0), (.186, .255, .255, 0),
    (.245, .179, .179, 0), (.317, .147, .147, 0), (.385, .156, .156, 0),
    (.436, .207, .207, 0), (.474, .274, .274, 0), (.530, .312, .312, 0),
    (.595, .360, .360, 0), (.655, .442, .442, 0), (.688, .498, .498, 0),
    (.722, .502, .502, 0), (.748, .476, .476, 0), (.752, .423, .423, 0),
    (.710, .391, .391, 0), (.617, .294, .294, 0), (.575, .198, .198, 0),
    (.570, .028, .028, 0)
], 28, brazier_contour)

def hair_contour(x, y, z, angle, row):
    front = max(0, math.cos(angle))
    fringe = (.24, .22, .17, .11, .064, .026, 0, 0, 0, 0, 0, 0)[row]
    strand = .011 * math.sin(angle * 5 + row * .43) + .007 * math.sin(angle * 9 - row * .55)
    band = math.sin(math.pi * row / 11)
    return x * (1 + strand * 3 * band) - .019 * front * row / 11, y + fringe * front, z + strand * band


profile_mesh("pilgrimHair", [
    (.145, .072, .100, -.045), (.167, .102, .121, -.041), (.212, .136, .139, -.032),
    (.266, .156, .150, -.024), (.319, .175, .160, -.017), (.365, .182, .165, -.011),
    (.402, .179, .161, -.011), (.439, .166, .151, -.014), (.469, .144, .123, -.020),
    (.493, .112, .099, -.029), (.510, .073, .074, -.039), (.519, .022, .025, -.045)
], 20, hair_contour, subdivide=True)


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


def pack_mesh(mesh):
    positions = [round(value * 16384) for value in mesh["positions"]]
    normals = [round(value * 32767) for value in mesh["normals"]]
    indices = mesh["indices"]
    data = struct.pack(f"<{len(positions) + len(normals)}h{len(indices)}H",
                       *positions, *normals, *indices)
    return base64.b64encode(data).decode("ascii")


output = ROOT / "visual-meshes.js"
with output.open("w", encoding="utf-8") as file:
    file.write("""// Baked by tools/build_visual_meshes.py. Edit the Blender generator to change the meshes.
function mesh(componentCount, payload){
  const bytes=Uint8Array.from(atob(payload), character=>character.charCodeAt(0));
  const data=new DataView(bytes.buffer);
  const positions=new Float32Array(componentCount),normals=new Float32Array(componentCount);
  const indices=new Uint16Array(bytes.length/2-componentCount*2);
  for(let i=0;i<componentCount;i++){
    positions[i]=data.getInt16(i*2,true)/16384;
    normals[i]=data.getInt16((componentCount+i)*2,true)/32767;
  }
  for(let i=0;i<indices.length;i++)indices[i]=data.getUint16((componentCount*2+i)*2,true);
  return {positions,normals,indices};
}
""")
    file.write(f"export const mantleGrid={{sides:{CLOAK_SIDES},rings:{len(CLOAK_PROFILE)}}};\n")
    for name, mesh in BAKED.items():
        file.write(f'export const {name}=mesh({len(mesh["positions"])},"{pack_mesh(mesh)}");\n')
print(f"Baked {output}")
