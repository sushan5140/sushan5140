"""Pochi's miniature study. Run in Blender 4.3+
blender -b -t 4 -P study.py -- day
blender -b -t 4 -P study.py -- night
Append 'draft' after the theme for a lower-resolution preview.
"""
from pathlib import Path
import sys, math, random
from math import sin, cos, pi
import bpy
from mathutils import Vector, Matrix

random.seed(35)
R = random.uniform
pick = random.choice
night = 'night' in sys.argv
draft = 'draft' in sys.argv
key = 'night' if night else 'day'
name = key + ('-draft' if draft else '')
out = Path(__file__).resolve().parent
bpy.ops.wm.read_factory_settings(use_empty=True)
sc = bpy.context.scene
sc.render.engine = 'CYCLES'
sc.cycles.samples = 5 if draft else 19
sc.cycles.use_denoising = False
sc.cycles.max_bounces = 4
sc.cycles.sample_clamp_indirect = 1.65
sc.cycles.sample_clamp_direct = 4.8
sc.cycles.diffuse_bounces = 2
sc.cycles.use_adaptive_sampling = True
sc.cycles.adaptive_threshold = 0.06

# Tiny lens blur combines samples without depending on any external denoiser.
sc.use_nodes = True
nodes = sc.node_tree.nodes
render = next(n for n in nodes if n.type=='R_LAYERS')
composite = next(n for n in nodes if n.type=='COMPOSITE')
blur = nodes.new('CompositorNodeBlur')
blur.filter_type = 'GAUSS'
blur.size_x = blur.size_y = 2 if draft else 3
glare = nodes.new('CompositorNodeGlare')
glare.glare_type = 'FOG_GLOW'
glare.quality = 'HIGH'
glare.size = 7 if draft else 8
glare.mix = -0.52 if night else -0.85
glare.threshold = 1.7
sc.node_tree.links.new(render.outputs[0], blur.inputs[0])
sc.node_tree.links.new(blur.outputs[0], glare.inputs[0])
sc.node_tree.links.new(glare.outputs[0], composite.inputs[0])

sc.render.resolution_x, sc.render.resolution_y = 1800, 640
sc.render.resolution_percentage = 50 if draft else 100
sc.render.image_settings.file_format = 'PNG'
sc.render.image_settings.color_mode = 'RGB'
sc.render.filepath = str(out / (name+'.png'))
sc.view_settings.view_transform = 'AgX'
sc.view_settings.look = 'AgX - Medium High Contrast'
sc.view_settings.exposure = 0.06 if night else -0.69
sc.render.threads_mode = 'FIXED'
sc.render.threads = 4
sc.world = bpy.data.worlds.new('Dusk' if night else 'Midmorning')
sc.world.color = (0.11, 0.14, 0.28) if night else (0.28, 0.29, 0.4)


def at(x, y, z):
    return Vector((x/100, y/100, z/100))


def col(h):
    return tuple(((int(h[i:i+2], 16)/255+0.055)/1.055)**2.4 for i in (0, 2, 4))+(1,)


def dual(d, n):
    return n if night else d


def mat(h, texture='', roughness=0.59, glow=0):
    """The wood grain and woven nap come from local material coordinates."""
    m = bpy.data.materials.new(h+' '+texture)
    m.use_nodes = True
    nodes = m.node_tree.nodes
    link = m.node_tree.links.new
    b = nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = col(h)
    b.inputs['Roughness'].default_value = roughness
    if glow:
        b.inputs['Emission Color'].default_value = col(h)
        b.inputs['Emission Strength'].default_value = glow
    if texture=='gold':
        b.inputs['Metallic'].default_value = 0.7
    if texture in ('cloth', 'wood', 'floor'):
        wood = texture!='cloth'
        coord = nodes.new('ShaderNodeTexCoord')
        v = nodes.new('ShaderNodeVectorMath')
        v.operation = 'MULTIPLY'
        link(coord.outputs['Object'], v.inputs[0])
        v.inputs[1].default_value = (0.15, 2, 2.8) if wood else (1, 1, 1)
        noise = nodes.new('ShaderNodeTexNoise')
        link(v.outputs[0], noise.inputs[0])
        noise.inputs['Scale'].default_value = 9 if wood else 128
        noise.inputs['Detail'].default_value = 4 if wood else 1.6
        noise.inputs['Distortion'].default_value = 0.6 if wood else 0.15
        ramp = nodes.new('ShaderNodeValToRGB')
        for e, value, pos in zip(ramp.color_ramp.elements, (0.63, 1.19), (0.24, 0.76)):
            e.position = pos
            e.color = tuple(a*value for a in col(h)[:3])+(1,)
        link(noise.outputs[0], ramp.inputs[0])
        link(ramp.outputs[0], b.inputs['Base Color'])
        bump = nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = 0.19 if wood else 0.49
        bump.inputs['Distance'].default_value = 0.013 if wood else 0.005
        link(noise.outputs[0], bump.inputs['Height'])
        link(bump.outputs[0], b.inputs['Normal'])
        if not wood:
            b.inputs['Sheen Weight'].default_value = 0.23
    return m


def paint(o, m):
    o.data.materials.append(m)
    for f in o.data.polygons:
        f.use_smooth = True
    return o


def roundoff(o, r):
    if r:
        b = o.modifiers.new('Soft edge', 'BEVEL')
        b.width = r/100
        b.segments = 5
        b.harden_normals = True
        o.modifiers.new('Face normals', 'WEIGHTED_NORMAL')
    return o


def box(m, x, y, z, w, d, h, r=1, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=at(x, y, z))
    o = paint(bpy.context.object, m)
    o.data.transform(Matrix.Diagonal((w/100, d/100, h/100, 1)))
    o.rotation_euler = rot
    return roundoff(o, r)


def egg(m, x, y, z, a, b, c, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=36, ring_count=20, location=at(x, y, z))
    o = paint(bpy.context.object, m)
    o.scale = at(a, b, c)
    o.rotation_euler = rot
    return o


def tube(m, x, y, z, r, h, b=1, top=None, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_cone_add(vertices=64, radius1=r/100, radius2=(top or r)/100, depth=h/100, location=at(x, y, z))
    o = paint(bpy.context.object, m)
    o.rotation_euler = rot
    return roundoff(o, b)


def hoop(m, x, y, z, r, b, rot=(0, 0, 0)):
    bpy.ops.mesh.primitive_torus_add(major_radius=r/100, minor_radius=b/100, location=at(x, y, z), major_segments=64, minor_segments=10, rotation=rot)
    return paint(bpy.context.object, m)


def wire(m, r, pts, closed=False):
    cv = bpy.data.curves.new('Thread', 'CURVE')
    cv.dimensions = '3D'
    cv.bevel_depth = r/100
    cv.bevel_resolution = 3
    s = cv.splines.new('POLY')
    s.points.add(len(pts)-1)
    for p, v in zip(s.points, pts):
        p.co = tuple(at(*v))+(1,)
    s.use_cyclic_u = closed
    ob = bpy.data.objects.new('Thread', cv)
    sc.collection.objects.link(ob)
    ob.data.materials.append(m)


def light(p, c, power, r, target=None):
    l = bpy.data.lights.new('Glow', 'AREA' if target else 'POINT')
    o = bpy.data.objects.new('Lamp', l)
    sc.collection.objects.link(o)
    o.location = at(*p)
    l.energy = power
    l.color = col(c)[:3]
    if target:
        l.shape = 'DISK'
        l.size = r/100
        o.rotation_euler = (at(*target)-o.location).to_track_quat('-Z', 'Y').to_euler()
    else:
        l.shadow_soft_size = r/100
    return o


# Projection in design units, 900 x 320. Ground level at the doll is row 282.
bpy.ops.object.camera_add(location=at(450, -2500, 125+2500*math.tan(0.235)))
cam = sc.camera = bpy.context.object
cam.rotation_euler = (pi/2-0.235, 0, 0)
cam.data.type = 'ORTHO'
cam.data.ortho_scale = 9
cam.data.dof.use_dof = True
cam.data.dof.focus_distance = 25/math.cos(0.235)
cam.data.dof.aperture_fstop = 3.2
cam.data.dof.aperture_blades = 7

oak = mat('c5854e', 'wood')
lightoak = mat('edbb86', 'wood')
walnut = mat('884532', 'wood')
cream = mat('fff0cf')
jade = mat('79977c', 'cloth')
gold = mat('efac4b', 'gold', 0.32)
wool = mat('f6d9ab', 'cloth')
linen = mat('fff1d0', 'cloth')
amber = mat('f79f32', 'cloth')
peach = mat('df7450', 'cloth')
slate = mat('4a6674', 'cloth')
teal = mat('35786d', 'cloth')
honey = mat('ffc058', glow=dual(2.4, 6))
hot = mat('ffe2a5', glow=dual(5, 7))
books = [peach, jade, slate, teal, amber, linen]
leaves = [mat(h, 'cloth') for h in ['559358', '82b162', '92af62', '408266']]


def hanging_star(x, y, z, r):
    wire(gold, 0.85, [(x, y, z), (x, y, 305)])
    corners = []
    for i in range(10):
        a = i*pi/5
        d = r if i%2==0 else r*0.58
        corners.append(at(x+d*sin(a), y, z+d*cos(a)))
    mesh = bpy.data.meshes.new('Five points')
    mesh.from_pydata(corners, [], [list(range(10))])
    o = bpy.data.objects.new('Charm', mesh)
    sc.collection.objects.link(o)
    paint(o, mat('ffb030', glow=dual(0.15, 0.42)))
    o.modifiers.new('Thickness', 'SOLIDIFY').thickness = 0.06
    roundoff(o, 1.7)


for x, z, r in [(281, 141, 15), (535, 138, 12), (566, 153, 8)]:
    hanging_star(x, 296, z, r)


# Wide boards, inset back wall, and woven oat rug.
for j in range(-5, 9):
    box(lightoak, 450, j*48, -4, 1160, 47.9, 8, 0.6)
wall = mat(dual('f5d5ac', '546489'), 'cloth')
panel = mat(dual('8ca682', '415577'), 'wood')
box(wall, 301, 360, 162, 620, 15, 335)
box(wall, 931, 360, 162, 158, 15, 335)
for i in range(-2, 20):
    box(panel, 14+50*i, 348, 38, 50, 12, 78, 1.4)
box(oak, 450, 339, 79, 1080, 16, 7, 2)
box(lightoak, 450, 336, 83, 1060, 19, 4, 1)
box(oak, 450, 338, 8, 1060, 21, 16, 2)
egg(wool, 450, 8, 1, 273, 146, 3)
for i in range(75):
    a = i*0.04*pi
    for j in [-1, 0, 1]:
        b = a+j*0.012
        wire(linen, 1.1, [(450+268*cos(b), 8+141*sin(b), 1.35),
                       (450+282*cos(b+0.005), 8+157*sin(b+0.005), 1.1)])
for i in range(12):
    wire([wool, linen, wool, jade][i%4] if i<8 else wool, 1.55,
         [(450+(271-3*i)*cos(a*0.01*pi), 8+(146-2.8*i)*sin(a*0.01*pi), 1.6+i*0.12) for a in range(200)], True)


def book(x, y, z, w, d, h, m, a=0):
    for side in (-1, 1):
        box(m, x, y, z+h/2+side*(h/2-1), w, d, 2, 1, (0, 0, a))
    box(cream, x, y, z+h/2, w-5, d-5, h-2, 1, (0, 0, a))
    box(m, x+sin(a)*d/2, y-cos(a)*d/2, z+h/2, w, 5, h, 2, (0, 0, a))
    for dx in [-w*0.4, -w*0.35, w*0.39]:
        box(gold, x+cos(a)*dx+sin(a)*d/2, y+sin(a)*dx-cos(a)*d/2, z+h/2, 2, 5.6, h-0.9, 0.8, (0, 0, a))


def pot(x, y, z, s):
    ceramic = mat('df7954', roughness=0.38)
    tube(ceramic, x, y, z+19*s, 21*s, 38*s, 3*s, 30*s)
    tube(ceramic, x, y, z+36*s, 32*s, 10*s, 3*s)
    tube(walnut, x, y, z+41*s, 26*s, 2*s, 0.5)
    hoop(cream, x, y, z+26*s, 27*s, 1.2*s)
    for i in range(16):
        a = i*2.399
        tilt = 0.4+1.05*i/15
        d = R(28, 55)*s
        h = R(80, 112)*s-i*s*3
        u = cos(a)*d*sin(tilt)
        v = sin(a)*d*sin(tilt)
        wire(leaves[0], 1.4*s, [(x, y, z+40*s), (x+u*0.3, y+v*0.3, z+h*0.78), (x+u, y+v, z+h)])
        egg(pick(leaves), x+u, y+v, z+h, 14*s, 4*s, 25*s, (tilt, 0, a+pi/2))

# Rounded desk, clothbound books, ceramic cup, brass mushroom lamp.
for dx in [-8, 222]:
    for dy in [120, 252]:
        tube(oak, dx, dy, 54, 10, 108, 4, 14)
box(oak, 98, 185, 101, 282, 157, 25, 8)
box(lightoak, 100, 185, 117, 293, 167, 15, 6)
book(145, 168, 125, 79, 61, 15, teal, -0.16)
book(143, 163, 140, 73, 59, 16, peach, 0.065)
book(149, 168, 156, 80, 62, 13, amber, -0.05)
pot(176, 212, 125, 0.82)
mug = mat('fff5d5', roughness=0.23)
tube(mug, 211, 142, 142, 15, 35, 4, 18)
hoop(mug, 211, 142, 159, 16.7, 1.7)
hoop(mug, 229, 142, 143, 10, 3, (pi/2, 0, 0))
tube(walnut, 211, 142, 159, 15.8, 1, 0.3)
for i in [-1, 1]:
    egg(jade, 211+i*3, 125.5, 144, 3.4, 1.3, 6, (0, i*0.7, 0))

tube(gold, 49, 175, 129, 28, 9, 4)
tube(gold, 49, 175, 160, 5, 62, 2)
egg(hot, 49, 175, 183, 32, 32, 8)
tube(mat('ffae4c', roughness=0.38, glow=dual(0.1, 1.32)), 49, 175, 206, 47, 45, 7, 27)
hoop(cream, 49, 175, 186, 44, 2)
egg(gold, 49, 175, 230, 6, 6, 6)
light((49, 175, 171), 'ffd688', dual(16, 26), 22, (49, 175, 100))
light((45, 213, 179), 'ffb45f', dual(13, 33), 35)

# Well-used books mostly in the shade of the desk.
box(oak, 104, 194, 14, 220, 99, 10, 4)
for j in range(6):
    ht = R(47, 70)
    x = 15+18*j
    box(pick(books), x, 191, 19+ht/2, 16.8, 63, ht, 2)
    for z in (26, 30):
        box(gold, x, 159, z, 16, 1.7, 1.6, 0.5)
book(155, 177, 19, 70, 61, 17, slate, 0.08)
book(158, 178, 36, 75, 63, 12, teal, -0.06)

# Window and sky, layered fabric curtains and a toy-scale window seat.
sky = mat(dual('87d6ef', '364c95'), glow=dual(1.98, 0.45))
box(sky, 733, 450, 224, 275, 10, 355)
for x in [609, 730, 850]:
    box(oak, x, 350, 209, 12, 38, 260, 3)
for z in [87, 143]:
    box(lightoak, 730, 348, z, 248, 40, 10, 3)
box(lightoak, 728, 324, 87, 278, 75, 12, 3)
if night:
    egg(hot, 773, 422, 161, 17, 3, 17)
    egg(mat('354891', glow=0.53), 780, 414, 166, 15, 3, 15)
    for i in range(24):
        x = R(610, 849)
        z = R(75, 195)
        r = R(0.5, 1.55)
        egg(hot, x, 439, z, r, 1, r)
else:
    for x, z in [(670, 153), (791, 101), (837, 163)]:
        for j in [-1, 0, 1]:
            egg(mat('fffcde', glow=2.65), x+19*j, 438, z, 21, 5, 16-6*abs(j))
    egg(hot, 773, 430, 161, 18, 4, 18)
random.seed(507)
for sign in [-1, 1]:
    for i in range(7):
        pts = []
        for j in range(25):
            t = j/24
            pts.append((730+sign*(113+(i-3)*(5+45*(t-0.27)**2)+27*t*(1-t)), 304+7*cos(pi*i), 94+192*t))
        wire(jade, 9, pts)
    box(amber, 730+sign*120, 299, 146, 54, 39, 11, 5)
box(oak, 747, 258, 24, 254, 117, 48, 7)
box(wool, 747, 253, 57, 254, 121, 24, 10)
box(amber, 691, 265, 92, 72, 34, 65, 15, (-0.2, 0.1, -0.22))
box(teal, 790, 268, 99, 90, 35, 71, 16, (-0.2, -0.11, 0.1))
for i in range(7):
    a = i*2*pi/7
    egg(linen, 791+13*sin(a), 249+3*cos(a), 100+13*cos(a), 6, 3, 10, (0, a, 0))
egg(amber, 791, 246, 100, 9, 5, 9)
pot(871, 127, 0, 1.29)
book(709, 102, 1, 95, 73, 19, peach, 0.13)
book(703, 101, 20, 104, 72, 17, jade, -0.1)

# A string of warm lights above the reading nook.
for a, b in [(189, 431), (431, 622)]:
    def pos(t):
        return (a+(b-a)*t, 302, 240-56*4*t*(1-t))
    wire(walnut, 1.35, [pos(i/50) for i in range(51)])
    for j in range(1, 8):
        x, y, z = pos(j/8)
        tube(gold, x, y, z-4, 3, 8, 0.5)
        egg(hot, x, y, z-11, 4.1, 4.1, 5)
        if night:
            light((x, y, z-11), 'ffad4d', 1.55, 14)

# Broad key and reflected window light.
light((165, -205, 473), dual('ffe4c1', 'ffcb98'), dual(690, 150), 375, (420, 124, 80))
light((717, 210, 300), dual('fff2d5', '889cff'), dual(275, 126), 174, (461, 1, 33))
light((785, -165, 261), dual('f8f3ff', '729aff'), dual(140, 84), 285, (410, 245, 86))
bpy.ops.render.render(write_still=True)
