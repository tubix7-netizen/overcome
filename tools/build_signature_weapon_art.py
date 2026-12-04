"""Render the promoted signature weapon icons with Blender and Pillow.

Run with: blender -b -t 4 --python-exit-code 1 -P tools/build_signature_weapon_art.py
Rows follow the set, final trophy, lamp and split-light finishes. Columns
follow greatsword, bow, wand and scales in the game's icon registry.
"""

from math import cos, pi, sin
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy
from mathutils import Vector
from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
TILE = 152
RENDER_SIZE = 192
FINISHES = {
    'set': ('#b48137', '#f8e0a2', '#e5bc64', '#55361d'),
    'sin': ('#405e86', '#c9e9f5', '#68bafa', '#252d43'),
    'lamp': ('#a15a32', '#faba74', '#ff8a39', '#552d28'),
    'split': ('#836d4d', '#f7e4b8', '#fff0a8', '#5b4b36'),
}


def rgb(code):
    srgb = [int(code[i:i + 2], 16) / 255 for i in (1, 3, 5)]
    return tuple(v / 12.92 if v < .04045 else ((v + .055) / 1.055) ** 2.4 for v in srgb)


def material(name, tint, metal, roughness, glow=0):
    mat = bpy.data.materials.new(name)
    mat.use_nodes = True
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    shader = nodes.get('Principled BSDF')
    color = rgb(tint)
    shader.inputs['Base Color'].default_value = (*color, 1)
    shader.inputs['Metallic'].default_value = metal
    shader.inputs['Roughness'].default_value = roughness
    if glow:
        shader.inputs['Emission Color'].default_value = (*color, 1)
        shader.inputs['Emission Strength'].default_value = glow
    if metal:
        grain = nodes.new('ShaderNodeTexNoise')
        grain.inputs['Scale'].default_value = 42 if metal > .3 else 58
        grain.inputs['Detail'].default_value = 2.4
        rough = nodes.new('ShaderNodeMapRange')
        rough.inputs['To Min'].default_value = roughness * .66
        rough.inputs['To Max'].default_value = min(.90, roughness * 1.26)
        links.new(grain.outputs['Fac'], rough.inputs[0])
        links.new(rough.outputs[0], shader.inputs['Roughness'])
        bump = nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = .19
        bump.inputs['Distance'].default_value = .019
        links.new(grain.outputs['Fac'], bump.inputs['Height'])
        links.new(bump.outputs['Normal'], shader.inputs['Normal'])
    return mat


class Prop:
    def __init__(self, finish):
        alloy, edge, inset, binding = FINISHES[finish]
        self.finish = finish
        self.metal = material('Hammered ' + finish, alloy, .66, .34)
        self.edge = material('Polished edge', edge, .58, .24)
        self.inset = material('Inlaid stone', inset, .36, .29, .45 if finish == 'lamp' else .15)
        self.wrap = material('Waxed binding', binding, .05, .68)
        self.knot = material('Binding ridge', alloy, .22, .48)
        self.root = bpy.data.objects.new('Weapon', None)
        bpy.context.collection.objects.link(self.root)

    def mount(self, obj, mat):
        obj.parent = self.root
        obj.data.materials.append(mat)
        return obj

    def mesh(self, label, vertices, faces, mat):
        mesh = bpy.data.meshes.new(label)
        mesh.from_pydata(vertices, [], faces)
        mesh.update()
        obj = bpy.data.objects.new(label, mesh)
        bpy.context.collection.objects.link(obj)
        return self.mount(obj, mat)

    def wire(self, points, width, mat, radii=None):
        curve = bpy.data.curves.new('Hand-forged contour', 'CURVE')
        curve.dimensions = '3D'
        curve.resolution_u = 8
        curve.bevel_depth = width
        curve.bevel_resolution = 3
        curve.use_fill_caps = True
        spline = curve.splines.new('BEZIER')
        spline.bezier_points.add(len(points) - 1)
        for i, (point, pos) in enumerate(zip(spline.bezier_points, points)):
            point.co = pos
            point.handle_left_type = point.handle_right_type = 'AUTO'
            if radii:
                point.radius = radii[i]
        obj = bpy.data.objects.new('Contour', curve)
        bpy.context.collection.objects.link(obj)
        return self.mount(obj, mat)

    def jewel(self, xyz, scales, mat=None, smooth=False):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2 if smooth else 1, radius=1, location=xyz)
        obj = self.mount(bpy.context.object, mat or self.inset)
        obj.scale = scales
        if smooth:
            for face in obj.data.polygons:
                face.use_smooth = True
        return obj

    def turning(self, xyz, profile, mat, segments=36):
        vertices = [(xyz[0] + r * cos(2*pi*k/segments), xyz[1] + r * sin(2*pi*k/segments), xyz[2] + z)
                    for z, r in profile for k in range(segments)]
        faces = [(i*segments+k, i*segments+(k+1)%segments,
                  (i+1)*segments+(k+1)%segments, (i+1)*segments+k)
                 for i in range(len(profile)-1) for k in range(segments)]
        obj = self.mesh('Turned metal', vertices, faces, mat)
        for face in obj.data.polygons:
            face.use_smooth = True
        return obj

    def wrapped(self, z, length, radius, x=0):
        self.turning((x, 0, z), [(0, .001), (0, radius*.82), (.055, radius),
                      (length-.055, radius), (length, radius*.82), (length, .001)], self.wrap)
        turns = max(5, round(length * 12))
        rings = turns * 7
        points = [(x + radius*cos(2*pi*turns*k/rings), radius*sin(2*pi*turns*k/rings), z+.03+(length-.06)*k/rings)
                  for k in range(rings+1)]
        self.wire(points, radius*.17, self.knot)
        for offset in (0, length):
            self.turning((x, 0, z+offset), [(-.04, radius*.8), (-.023, radius*1.23), (.022, radius*1.23), (.04, radius*.8)], self.edge)

    def blade(self, data, y=0):
        offsets = [(-1, 0), (-.69, -.74), (0, -1), (.69, -.74), (1, 0), (.60, .71), (0, 1), (-.60, .71)]
        vertices = [(x+u*w, y+v*d, z) for z,x,w,d in data for u,v in offsets]
        faces = [(i*8+j, i*8+(j+1)%8, (i+1)*8+(j+1)%8, (i+1)*8+j)
                 for i in range(len(data)-1) for j in range(8)]
        obj = self.mesh('Beveled blade', vertices, faces, self.metal)
        obj.data.materials.append(self.edge)
        for index, face in enumerate(obj.data.polygons):
            face.material_index = int(index % 8 in (0, 3, 4, 7))

    def greatsword(self):
        f = self.finish
        self.root.rotation_euler.y = .66
        self.wrapped(-1.57, .60, .077)
        self.jewel((0, 0, -1.66), (.131, .105, .125), self.metal, True)
        sweep = {'set': .30, 'sin': .16, 'lamp': .40, 'split': -.17}[f]
        for side in (-1, 1):
            self.wire([(0, 0, -.94), (side*.28, -.01, -.92), (side*.46, .02, -.88+sweep*.48),
                       (side*.50, -.025, -.88+sweep)], .071, self.edge, [1.03, .95, .69, .27])
        self.jewel((0, -.095, -.92), (.112, .066, .146), self.inset)
        if f == 'split':
            for side in (-1, 1):
                self.blade([(-.89,side*.055,.074,.079),(-.61,side*.145,.131,.079),(.67,side*.153,.119,.060),
                            (1.15,side*.104,.090,.044),(1.63,side*.071,.003,.003)])
                self.wire([(side*.12, -.083, -.59),(side*.17, -.068, .31),(side*.12, -.053, .98)], .018,self.inset)
            return
        bend = .58 if f == 'lamp' else .02
        self.blade([(-.86,0,.152,.086),(-.63,.04 if f=='lamp' else 0,.249,.109),
                    (-.28,bend*.18,.217,.080),(.87,bend*.51,.207 if f=='set' else .159,.069),
                    (1.24,bend*.78,.161,.049),(1.62,bend,.003,.003)])
        for side in (-1, 1):
            self.wire([(side*.05, -.095, -.63),(bend*.14+side*.056, -.081, -.31),
                       (bend*.51+side*.025, -.074, .86),(bend*.69, -.051, 1.18)], .026, self.inset, [.87, 1, .75, .18])
        for z, x in [(-.49, bend*.11), (-.31, bend*.17), (-.13, bend*.26)]:
            self.jewel((x, -.09, z), (.037, .016, .049), self.edge)

    def bow(self):
        f = self.finish
        self.root.rotation_euler.y = .33
        bend, horn = {'set': (.51,.13), 'sin': (.61,.22), 'lamp': (.46,.30), 'split': (.48,.23)}[f]
        for side in (-1, 1):
            curve = [(bend,0,0), (bend-.04,0,side*.35), (bend-.31,0,side*.79),
                     (-.20,0,side*1.17),(-.22,0,side*1.35),(-.21+horn,0,side*1.52)]
            self.wire(curve, .114, self.metal, [1.14,1.09,1,.84,.52,.22])
            for shift in (-1, 1) if f=='split' else (0,):
                trim = [(x+shift*.073,-.090,z) for x,_,z in curve]
                self.wire(trim,.037,self.edge,[1,.85,.9,.67,.465,.22])
            self.wire([(x-.070,-.103,z) for x,_,z in curve[1:] ],.041,self.inset,[1,.93,.80,.48,.20])
            for i in (1, 2, 3):
                x,_,z=curve[i]
                self.jewel((x,-.097,z),(.082,.068,.091), self.inset if i==2 else self.edge)
            if f in ('lamp','set'):
                self.wire([(curve[1][0],-.016,side*.43),(curve[2][0]+.16,-.013,side*.68),
                           (curve[3][0]+.22,0,side*1.05)],.048,self.edge,[.88,.62,.08])
        tip = -.21+horn
        self.wire([(tip,0,-1.49), (tip-.013,-.006,1.49)],.019,self.edge)
        self.wrapped(-.24,.48,.132,bend)
        self.jewel((bend,-.131,0),(.104,.069,.151))

    def wand(self):
        f = self.finish
        self.root.rotation_euler.y = .65
        stem = [(-1.45,.005),(-1.39,.073),(-.8,.097),(-.16,.105),(.50,.073),(.86,.10)]
        self.turning((0,0,0),stem,self.metal)
        self.wrapped(-1.22,.87,.108)
        for z in [-1.42,-.10,.17,.43,.72]:
            w=.109 if z<.1 else .085
            self.turning((0,0,z),[(-.045,w),(-.020,w*1.28),(.017,w*1.37),(.045,w)],self.edge)
        if f == 'sin':
            head = [(0,0,.78),(.28,0,1.02),(.27,0,1.31),(0,0,1.51),(-.29,0,1.32),(-.28,0,1.02),(0,0,.78)]
            self.wire(head,.067,self.edge)
            self.jewel((0,-.015,1.15),(.128,.101,.234))
        else:
            lean = .12 if f == 'lamp' else 0
            for s in [-1, 1]:
                spread = .29 if f == 'split' else .245
                self.wire([(0,0,.75), (s*.14,0,.98), (s*spread+lean,-.006,1.23),
                           (s*.14+lean,.006,1.57 if f=='split' else 1.43)],.078,self.edge,[.97,1,.84,.17])
                self.wire([(0,-.08,.69),(s*.14,-.079,.97),(s*.14+lean,-.057,1.19)],.039,self.inset,[.76,.87,.21])
                if f == 'split':
                    self.jewel((s*.168,-.020,1.32),(.117,.093,.259))
            if f != 'split':
                self.jewel((lean,-.013,1.23),(.164,.111,.279))
        self.jewel((0,-.095,.47),(.073,.056,.110),self.inset)

    def scales(self):
        f = self.finish
        self.turning((0,0,-1.05), [(-.029,.001),(-.029,.34),(.020,.39),(.082,.38),(.138,.26),
                                  (.182,.25),(.243,.14),(.274,.09)],self.metal)
        for level, radius in [(-1.00,.35),(-.866,.251),(.481,.105),(.611,.118)]:
            self.turning((0,0,level),[(-.027,radius*.84),(-.020,radius),(.018,radius),(.030,radius*.85)],self.edge)
        self.turning((0,0,0),[(-.82,.132),(-.69,.112),(-.47,.085),(.44,.072),(.64,.135),(.71,.083)],self.metal)
        if f=='sin':
            self.wire([(-.22,0,.78),(-.13,0,.97),(0,0,1.03),(.13,0,.97),(.22,0,.78)],.039,self.edge)
            self.jewel((0,-.065,.895),(.084,.051,.162),self.inset)
        else:
            self.jewel((0,-.02,.78),(.107,.092,.164),self.inset)
        x = 1.04 if f=='split' else .93
        slope = -.12 if f=='sin' else .076
        for side in (-1, 1):
            bowl = side*x
            lift = side*slope
            self.wire([(0,0,.63),(side*.34,-.005,.68),(side*.68,-.007,.61+lift),
                       (bowl,0,.54+lift),(bowl+side*.09,0,.61+lift)],.076,self.edge,[1,1,.8,.65,.28])
            self.jewel((bowl,0,.528+lift),(.085,.080,.080),self.metal,True)
            y = -.14 if side<0 else .08
            for k in range(3):
                a=k*2*pi/3+.52
                end=(bowl+.293*cos(a),y+.293*sin(a),-.50+lift)
                self.wire([(bowl,0,.493+lift),end],.019,self.edge)
                for i in (2, 4, 6):
                    t=i/8
                    self.jewel((bowl+(end[0]-bowl)*t,end[1]*t,.495-t*.995+lift),(.023,.023,.038),self.metal)
            self.turning((bowl,y,-.68+lift),[(0,.001),(.011,.15),(.055,.24),(.127,.30),(.168,.325),
                        (.187,.314),(.185,.286),(.138,.259),(.079,.18),(.059,.001)],self.metal)
            self.turning((bowl,y,-.52+lift),[(-.022,.301),(-.005,.330),(.025,.321),(.031,.287)],self.edge)
            if f=='lamp':
                for dx,r,h in [(-.105,.056,.16),(.016,.082,.28),(.117,.044,.122)]:
                    self.jewel((bowl+dx,y,-.46+lift+h*.23),(r,r,h),self.inset)
                self.wire([(bowl-.16,y,-.50+lift),(bowl,y-.111,-.43+lift),(bowl+.16,y,-.50+lift)],.033,self.edge)
            elif f=='split':
                for dx in (-.087,.087):
                    self.jewel((bowl+dx,y,-.44+lift),(.064,.075,.142),self.inset)
                self.wire([(bowl-.40,y,-.05+lift),(bowl-.30,y,.04+lift),(bowl-.27,y,.22+lift)],.032,self.edge)
                self.wire([(bowl+.40,y,-.05+lift),(bowl+.30,y,.04+lift),(bowl+.27,y,.22+lift)],.032,self.edge)
            else:
                self.jewel((bowl,y,-.56+lift),(.134,.134,.079),self.inset)
                if f=='set':
                    self.wire([(bowl-side*.25,0,.60+lift),(bowl-side*.11,0,.79+lift),(bowl+side*.16,0,.83+lift)],
                              .048,self.edge,[.87,.65,.19])
        self.jewel((0,-.098,.57),(.144,.067,.133),self.edge)
        self.jewel((0,-.129,.578),(.067,.035,.075),self.inset)


def scene_for(shape):
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.render.film_transparent = True
    scene.render.resolution_x = scene.render.resolution_y = RENDER_SIZE
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGBA'
    scene.cycles.samples = 56
    scene.cycles.max_bounces = 5
    scene.cycles.use_denoising = False
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.world = bpy.data.worlds.new('Studio fill')
    scene.world.use_nodes = True
    scene.world.node_tree.nodes['Background'].inputs[0].default_value = (.40,.46,.53,1)
    scene.world.node_tree.nodes['Background'].inputs[1].default_value = .32
    camera = bpy.data.objects.new('Icon camera', bpy.data.cameras.new('Icon lens'))
    bpy.context.collection.objects.link(camera)
    camera.location = (2.5,-8.8,3.05) if shape=='scales' else (1.8,-9.0,2.0)
    camera.rotation_euler = (Vector((0,0,-.17 if shape=='scales' else -.035))-camera.location).to_track_quat('-Z','Y').to_euler()
    camera.data.type = 'ORTHO'
    camera.data.ortho_scale = 3.12 if shape=='scales' else 3.78
    scene.camera = camera
    for at, energy, size, color in [((-3.5,-4.9,5.5),570,5.0,(1,.86,.72)),
                                     ((4.8,-3.3,2.2),450,4.0,(.68,.83,1)),
                                     ((-1.0,2.7,4.4),670,3.8,(1,.82,.63))]:
        lamp = bpy.data.lights.new('Softbox', 'AREA')
        lamp.color, lamp.energy, lamp.size = color, energy, size
        light = bpy.data.objects.new('Softbox', lamp)
        bpy.context.collection.objects.link(light)
        light.location = at
        light.rotation_euler = (-light.location).to_track_quat('-Z','Y').to_euler()
    return scene


def render_atlas():
    atlas = Image.new('RGBA',(TILE*4,TILE*4))
    with TemporaryDirectory(prefix='wao-signatures-') as tmp:
        for row, finish in enumerate(FINISHES):
            for col, shape in enumerate(('greatsword','bow','wand','scales')):
                bpy.ops.wm.read_factory_settings(use_empty=True)
                prop=Prop(finish)
                getattr(prop,shape)()
                scene = scene_for(shape)
                scene.render.filepath = str(Path(tmp) / (finish+'-'+shape+'.png'))
                bpy.ops.render.render(write_still=True)
                with Image.open(scene.render.filepath) as image:
                    sprite = image.convert('RGBA')
                    sprite = sprite.crop(sprite.getchannel('A').getbbox())
                    sprite.thumbnail((TILE-14,TILE-14),Image.Resampling.LANCZOS)
                    offset = ((TILE-sprite.width)//2,(TILE-sprite.height)//2)
                    atlas.paste(sprite,(TILE*col+offset[0],TILE*row+offset[1]))
    output = ROOT/'art'/'signature-weapon-atlas.webp'
    pending = output.with_suffix('.tmp')
    atlas.save(pending,format='WEBP',quality=86,alpha_quality=100,method=6)
    pending.replace(output)


if __name__ == '__main__':
    render_atlas()
