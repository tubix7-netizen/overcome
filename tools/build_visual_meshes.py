"""Bake WAO's authored meshes with Blender. Run blender -b -t 2 -P tools/build_visual_meshes.py."""
import json
import math
from pathlib import Path

import bpy

ROOT = Path(__file__).resolve().parents[1]
TAU = math.tau
BAKED = {}


def profile_mesh(name, profile, segments, contour, closed=True):
    """Build in game coordinates, then bake Blender's smooth vertex normals."""
    points = []
    for row, (height, width, depth, center) in enumerate(profile):
        for segment in range(segments):
            angle = TAU * segment / segments
            x, y, z = contour(width * math.sin(angle), height,
                              center + depth * math.cos(angle), angle, row)
            points.append((x, -z, y))
    faces = []
    for row in range(len(profile) - 1):
        for i in range(segments):
            a = row * segments + i
            b = row * segments + (i + 1) % segments
            faces.append((a, b, b + segments, a + segments))
    if closed:
        faces.extend([tuple(reversed(range(segments))),
                      tuple(range(len(points) - segments, len(points)))])
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(points, [], faces)
    mesh.update()
    for polygon in mesh.polygons:
        polygon.use_smooth = True
    mesh.calc_loop_triangles()

    def convert(vector):
        return [round(vector.x, 5), round(vector.z, 5), round(-vector.y, 5)]

    baked = {
        "positions": [value for vertex in mesh.vertices for value in convert(vertex.co)],
        "normals": [value for vertex in mesh.vertices for value in convert(vertex.normal)],
        "indices": [index for triangle in mesh.loop_triangles for index in triangle.vertices],
    }
    BAKED[name] = baked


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
], 24, helmet_contour)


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
], 24, plate_contour)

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
], 24, hair_contour)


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

output = ROOT / "visual-meshes.js"
with output.open("w", encoding="utf-8") as file:
    file.write("// Baked by tools/build_visual_meshes.py. Edit the Blender generator to change the meshes.\n")
    file.write("const mesh=(p,n,i)=>({positions:Float32Array.from(p),normals:Float32Array.from(n),indices:Uint16Array.from(i)});\n")
    file.write(f"export const mantleGrid={{sides:{CLOAK_SIDES},rings:{len(CLOAK_PROFILE)}}};\n")
    for name, mesh in BAKED.items():
        arrays = ",\n".join(json.dumps(mesh[key], separators=(",", ":")) for key in ("positions", "normals", "indices"))
        file.write(f"export const {name}=mesh(\n{arrays}\n);\n")
print("Baked", output)
