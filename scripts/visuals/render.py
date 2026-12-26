"""Renders the MAKE IT BIG studio visuals with Blender Cycles (bpy).

    pip install bpy scikit-image numpy
    python render.py <scene> <out.png> [--scale 1.0] [--samples 96] [--hdri studio.hdr] [--wire]

Every object is generated here, so no third-party models are involved. The HDRI is
"Studio Small 08" from Poly Haven (CC0). The images illustrate services; they are not client work.
"""
import argparse
import math
import random
import bpy
import numpy as np
from mathutils import Matrix, Vector

p = argparse.ArgumentParser()
p.add_argument('scene'); p.add_argument('out')
p.add_argument('--scale', type=float, default=1); p.add_argument('--samples', type=int, default=96)
p.add_argument('--hdri', default=''); p.add_argument('--wire', action='store_true')
a = p.parse_args()

bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
S.render.engine = 'CYCLES'
S.cycles.device = 'CPU'; S.cycles.samples = a.samples; S.cycles.use_denoising = True
S.cycles.max_bounces = 6; S.cycles.adaptive_threshold = .02
S.view_settings.view_transform = 'Standard' if a.wire else 'Khronos PBR Neutral'
S.render.resolution_percentage = int(a.scale * 100)
S.render.filepath = a.out
TAU = math.tau


def lin(h):
    return tuple(((c / 12.92) if c <= .04045 else ((c + .055) / 1.055) ** 2.4)
                 for c in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))) + (1,)


def mat(name, color, metal=0., rough=.5, emit=0., coat=0., trans=0., layers=0., noise=0., aniso=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True
    n, l = m.node_tree.nodes, m.node_tree.links
    b = next(x for x in n if x.type == 'BSDF_PRINCIPLED')
    b.inputs['Base Color'].default_value = lin(color); b.inputs['Metallic'].default_value = metal
    b.inputs['Roughness'].default_value = rough; b.inputs['Coat Weight'].default_value = coat
    b.inputs['Transmission Weight'].default_value = trans; b.inputs['Anisotropic'].default_value = aniso
    if emit:
        b.inputs['Emission Color'].default_value = lin(color); b.inputs['Emission Strength'].default_value = emit
    if layers or noise:
        t = n.new('ShaderNodeTexCoord'); bump = n.new('ShaderNodeBump')
        if layers:
            w = n.new('ShaderNodeTexWave'); w.bands_direction = 'Z'; w.inputs['Scale'].default_value = layers
            l.new(t.outputs['Object'], w.inputs['Vector']); out = w.outputs['Fac']; bump.inputs['Distance'].default_value = .006
        else:
            w = n.new('ShaderNodeTexNoise'); w.inputs['Scale'].default_value = noise; w.inputs['Detail'].default_value = 8
            l.new(t.outputs['Object'], w.inputs['Vector']); out = w.outputs[0]; bump.inputs['Distance'].default_value = .012
        bump.inputs['Strength'].default_value = .5
        l.new(out, bump.inputs['Height']); l.new(bump.outputs['Normal'], b.inputs['Normal'])
    return m


ORANGE = mat('orange', '#e94a08', rough=.36, coat=.25)
STEEL = mat('steel', '#c9cbcc', metal=1, rough=.24)
DARK = mat('dark', '#34363a', metal=1, rough=.32)
WHITE = mat('white', '#eeeeec', rough=.55)
PLASTER = mat('plaster', '#ecebe8', rough=.85, noise=18)
INK = mat('ink', '#17181a', rough=.45)


def mesh(name, verts, faces, material=None, smooth=True):
    m = bpy.data.meshes.new(name); m.from_pydata([tuple(map(float, v)) for v in verts], [], faces); m.validate()
    o = bpy.data.objects.new(name, m); S.collection.objects.link(o)
    if material: m.materials.append(material)
    if smooth: m.polygons.foreach_set('use_smooth', [True] * len(m.polygons))
    return o


def grid(name, P, material, wrap_u=False, wrap_v=False, smooth=True):
    nu, nv = P.shape[:2]; F = []
    for i in range(nu if wrap_u else nu - 1):
        for j in range(nv if wrap_v else nv - 1):
            F.append((i * nv + j, ((i + 1) % nu) * nv + j, ((i + 1) % nu) * nv + (j + 1) % nv, i * nv + (j + 1) % nv))
    return mesh(name, P.reshape(-1, 3), F, material, smooth)


def revolve(name, profile, material, n=160):
    """Surface of revolution; sharp profile corners stay sharp through an angle split."""
    pr = np.array(profile, float); th = np.linspace(0, TAU, n, endpoint=False)
    P = np.stack([np.outer(np.cos(th), pr[:, 0]), np.outer(np.sin(th), pr[:, 0]), np.tile(pr[:, 1], (n, 1))], -1)
    return sharp(grid(name, P, material, wrap_u=True))


def mod(o, kind, **kw):
    m = o.modifiers.new(kind, kind)
    for k, v in kw.items(): setattr(m, k, v)
    return o


def sharp(o, angle=32):
    return mod(o, 'EDGE_SPLIT', split_angle=math.radians(angle))


def bevel(o, w=.012, seg=3):
    mod(o, 'BEVEL', width=w, segments=seg, limit_method='ANGLE', angle_limit=math.radians(35), harden_normals=False)
    return o


def prism(name, poly, z0, z1, material, hole=None, w=.01):
    """Extrudes a polygon; `hole` is a second loop with the same number of points."""
    k = len(poly); V = [(x, y, z) for z in (z0, z1) for x, y in poly]
    F = [(i, (i + 1) % k, k + (i + 1) % k, k + i) for i in range(k)]
    if hole is None: F += [tuple(range(k))[::-1], tuple(range(k, 2 * k))]
    else:
        V += [(x, y, z) for z in (z0, z1) for x, y in hole]
        for i in range(k):
            j = (i + 1) % k
            F += [(2 * k + j, 2 * k + i, 3 * k + i, 3 * k + j), (k + i, k + j, 3 * k + j, 3 * k + i), (j, i, 2 * k + i, 2 * k + j)]
    return sharp(bevel(mesh(name, V, F, material), w), 28)


def circle(r, k, ph=0):
    return [(r * math.cos(TAU * i / k + ph), r * math.sin(TAU * i / k + ph)) for i in range(k)]


def box(x, y, z, sx, sy, sz, material, w=.01):
    return prism('box', [(x - sx / 2, y - sy / 2), (x + sx / 2, y - sy / 2), (x + sx / 2, y + sy / 2), (x - sx / 2, y + sy / 2)], z, z + sz, material, w=w)


def ball(x, y, z, r, material, seg=32):
    th = np.linspace(0, math.pi, seg // 2 + 1)
    return place(revolve('ball', [(r * math.sin(t) + 1e-5, -r * math.cos(t)) for t in th], material, seg), loc=(x, y, z))


def place(o, loc=(0, 0, 0), rot=(0, 0, 0), scale=1):
    o.location = loc; o.rotation_euler = rot; o.scale = (scale,) * 3; return o


def group(objs, matrix):
    e = bpy.data.objects.new('g', None); S.collection.objects.link(e)
    for o in objs: o.parent = e
    e.matrix_world = matrix; return e


def studio(color='#d6d6d3', key=900, fill=260, env=.35, depth=9, rough=.7, ev=-.55):
    """Seamless cyclorama, large key from the upper left, soft fill from the right."""
    S.view_settings.exposure = 0 if a.wire else ev
    g = mat('cyc', color, rough=rough); R = 3.; pts = [(-14, 0), (depth - R, 0)]
    pts += [(depth - R + R * math.sin(t), R - R * math.cos(t)) for t in np.linspace(.1, math.pi / 2, 20)] + [(depth, 30)]
    P = np.array([[(x, y, z) for y, z in pts] for x in (-40, 40)], float); grid('cyc', P, g)
    light((-6, -4, 8), 5, key); light((7, -5, 4), 6, fill); light((1, 5, 9), 4, key * .45)
    w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links
    bg = next(x for x in n if x.type == 'BACKGROUND'); bg.inputs['Strength'].default_value = env
    if a.hdri:
        t = n.new('ShaderNodeTexEnvironment'); t.image = bpy.data.images.load(a.hdri); l.new(t.outputs[0], bg.inputs[0])


def light(loc, size, power, color=(1, 1, 1), target=(0, 0, 1)):
    d = bpy.data.lights.new('a', 'AREA'); d.size = size; d.energy = power; d.color = color
    o = bpy.data.objects.new('a', d); S.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False


def camera(loc, target, lens=60, size=(1600, 1200), shift=(0, 0), fstop=0):
    S.render.resolution_x, S.render.resolution_y = size
    c = bpy.data.cameras.new('c'); c.lens = lens; c.shift_x, c.shift_y = shift
    o = bpy.data.objects.new('c', c); S.collection.objects.link(o); o.location = loc
    o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); S.camera = o
    if fstop:
        c.dof.use_dof = True; c.dof.aperture_fstop = fstop; c.dof.focus_distance = (Vector(target) - Vector(loc)).length


# --- objects -------------------------------------------------------------------------------------

def impeller(metal=STEEL, blades=9, nu=40):
    s = np.linspace(0, 1, nu)
    hub = np.stack([.34 + 1.16 * (1 - np.cos(s * math.pi / 2)) ** .92, .1 + 1.1 * (1 - np.sin(s * math.pi / 2)) ** 1.0], -1)
    shroud = np.stack([.93 + .57 * (1 - np.cos(s * math.pi / 2)), .4 + .8 * (1 - np.sin(s * math.pi / 2))], -1)
    prof = [(.16, -.12), (.62, -.12), (.66, -.04), (1.5, -.02)] + [tuple(q) for q in hub[::-1]] + [(.3, 1.26), (.16, 1.26), (.16, -.12)]
    out = [revolve('hub', prof, metal, 72 if a.wire else 200)]
    for k in range(blades * 2):
        s0 = .34 if k % 2 else 0.
        u = np.linspace(s0, 1, nu if not a.wire else 14); t = np.linspace(0, 1, 14 if not a.wire else 5)
        H = np.stack([np.interp(u, s, hub[:, i]) for i in (0, 1)], -1); C = np.stack([np.interp(u, s, shroud[:, i]) for i in (0, 1)], -1)
        Q = H[:, None] * (1 - t[None, :, None]) + C[:, None] * t[None, :, None]
        Q[:, 0] -= np.array([.02, .02])
        th = TAU * k / (blades * 2) + (1.05 * u - .1 * u ** 3)[:, None] - .42 * t[None] * (1 - u[:, None]) ** 1.6
        P = np.stack([Q[..., 0] * np.cos(th), Q[..., 0] * np.sin(th), Q[..., 1]], -1)
        b = grid('blade', P, metal); mod(b, 'SOLIDIFY', thickness=.034, offset=0)
        if not a.wire: bevel(b, .009, 2)
        out.append(b)
    return out


def bearing(R=.62, r=.3, h=.3, n=11):
    m = (R + r) / 2; g = .36 * (R - r) / 2
    def ring(r0, r1): return revolve('ring', [(r0, -h / 2), (r1, -h / 2), (r1, h / 2), (r0, h / 2), (r0, -h / 2)], STEEL, 48 if a.wire else 160)
    out = [bevel(ring(r, m - g), .014), bevel(ring(m + g, R), .014)]
    out += [ball(m * math.cos(TAU * i / n), m * math.sin(TAU * i / n), 0, (R - r) * .29, STEEL, 14 if a.wire else 32) for i in range(n)]
    out.append(revolve('cage', [(m - .03, -.05), (m + .03, -.05), (m + .03, .05), (m - .03, .05), (m - .03, -.05)], ORANGE, 48 if a.wire else 120))
    return out


def loop(material, turns=3, nu=360, nv=64, R=1.35, w=.62, tall=1.15):
    """A closed band with a rounded square section making `turns` quarter twists."""
    u = np.linspace(0, TAU, nu, endpoint=False); v = np.linspace(0, TAU, nv, endpoint=False)
    c, s = np.cos(v), np.sin(v); q = .3
    X = np.sign(c) * np.abs(c) ** q * w * (.62); Y = np.sign(s) * np.abs(s) ** q * w * .3
    P = np.zeros((nu, nv, 3))
    for i, t in enumerate(u):
        ang = t * turns / 2 / 1. ; k = .82 + .28 * math.sin(t + .6)
        x = (X * math.cos(ang) - Y * math.sin(ang)) * k; y = (X * math.sin(ang) + Y * math.cos(ang)) * k
        P[i, :, 0] = (R + x) * math.cos(t); P[i, :, 2] = (R + x) * math.sin(t) * tall; P[i, :, 1] = y + .28 * math.sin(2 * t)
    F = []
    half = (turns * nv // 2) % nv
    for i in range(nu):
        for j in range(nv):
            if i < nu - 1: F.append((i * nv + j, (i + 1) * nv + j, (i + 1) * nv + (j + 1) % nv, i * nv + (j + 1) % nv))
            else: F.append((i * nv + j, (j + half) % nv, (j + 1 + half) % nv, i * nv + (j + 1) % nv))
    return mesh('loop', P.reshape(-1, 3), F, material)


def gear(N, m, z0, z1, material, bore, rot=0, internal=False, rim=.3):
    r = m * N / 2; pts = []
    for i in range(N):
        for f, rr in ((-.27, -1.15), (-.235, -.6), (-.16, .35), (-.1, .92), (.1, .92), (.16, .35), (.235, -.6), (.27, -1.15)):
            t = TAU * (i + f) / N + rot; R = r - rr * m if internal else r + rr * m
            pts.append((R * math.cos(t), R * math.sin(t)))
    other = [((r + rim if internal else bore) * math.cos(math.atan2(y, x)), (r + rim if internal else bore) * math.sin(math.atan2(y, x))) for x, y in pts]
    return prism('gear', other if internal else pts, z0, z1, material, pts if internal else other, .007)


def person(x, y, h=1.0, material=INK, turn=0):
    """Abstract architectural scale figure."""
    body = revolve('body', [(.001, 0), (.05, 0), (.062, .1), (.075, .42), (.1, .6), (.122, .76), (.1, .82), (.04, .85), (.001, .855)][::-1], material, 40)
    mod(body, 'SUBSURF', levels=2, render_levels=2); body.scale = (1, .6, 1)
    return group([ball(0, 0, .925, .064, material, 32), body], Matrix.Translation((x, y, 0)) @ Matrix.Rotation(turn, 4, 'Z') @ Matrix.Scale(h, 4))


# --- scenes --------------------------------------------------------------------------------------

def hero():
    axis = Matrix.Translation((2.0, 0, 2.35)) @ Vector((.86, -.36, .5)).to_track_quat('Z', 'Y').to_matrix().to_4x4()
    at = lambda z: axis @ Matrix.Translation((0, 0, z))
    group(impeller(), at(-.55))
    n = 48 if a.wire else 160
    cone = [(.29 * math.sin(t) + .001, .64 * math.cos(t)) for t in np.linspace(0, math.pi / 2, 14 if a.wire else 60)] + [(.29, -.1), (.14, -.1), (.14, -.02), (.001, -.02)]
    group([revolve('cone', cone[::-1], ORANGE, n)], at(1.28))
    group([sharp(bevel(revolve('washer', [(.17, -.03), (.36, -.03), (.36, .03), (.17, .03), (.17, -.03)], DARK, n), .008))], at(.98))
    group(bearing(), at(-1.35))
    shaft = [(.001, -3.2), (.2, -3.2), (.23, -3.17), (.23, -2.75), (.29, -2.72), (.29, -2.1), (.75, -2.08), (.78, -2.05), (.78, -1.92), (.75, -1.89), (.42, -1.87), (.4, -1.72), (.155, -1.7), (.155, -1.62), (.001, -1.6)]
    group([bevel(revolve('shaft', shaft, DARK, n), .01, 2)], at(0))
    for i in range(6):
        t = TAU * i / 6
        group([prism('bolt', circle(.075, 6), 0, .07, STEEL, w=.008), revolve('b', [(.001, -.2), (.035, -.2), (.035, 0), (.001, 0)], STEEL, 20)], at(-1.82) @ Matrix.Translation((.6 * math.cos(t), .6 * math.sin(t), 0)))
    studio('#dededb', 1000, 300, .5, 8)
    camera((-.1, -10.5, 3.3), (.66, 0, 2.12), 50, (2400, 1350), shift=(-.062, 0))


def cad():
    ink = mat('gunmetal', '#4a4d52', metal=1, rough=.3)
    m = .06; gear(54, m, 0, .36, ink, 0, internal=True, rim=.34)
    for i in range(12):
        t = TAU * (i + .5) / 12; r = 1.83
        prism('bolt', circle(.055, 6), 0, .43, STEEL, w=.006).location = (r * math.cos(t), r * math.sin(t), 0)
    gear(18, m, 0, .42, ORANGE, .2)
    revolve('shaft', [(.001, 1.0), (.17, 1.0), (.19, .97), (.19, -.2), (.001, -.2)][::-1], STEEL)
    for i in range(3):
        f = TAU * i / 3 + math.pi / 2
        # The sun has a tooth every 20 degrees; quarter turns fall on a gap, so shift by phase.
        ph = (f * 18 / TAU) % 1
        rot = f + math.pi + TAU * (.5 - ph) / 18
        g = gear(18, m, .02, .38, STEEL, .16, rot); g.location = (1.08 * math.cos(f), 1.08 * math.sin(f), 0)
        for z in (.38,):
            place(revolve('pin', [(.001, .16), (.12, .16), (.14, .14), (.14, -.3), (.001, -.3)][::-1], DARK), (1.08 * math.cos(f), 1.08 * math.sin(f), z))
            c = place(revolve('hub', [(.17, .0), (.27, 0), (.27, .035), (.17, .035), (.17, 0)], DARK), (1.08 * math.cos(f), 1.08 * math.sin(f), z))
    prism('plate', circle(2.25, 160), -.22, -.01, mat('base', '#2a2c2f', metal=.6, rough=.4), w=.02)
    studio('#c4c5c4', 900, 260, .5, 9)
    camera((-1.5, -4.6, 4.3), (.05, -.05, .1), 58, fstop=2.2)


def housing(material):
    parts = [revolve('body', [(.5, 0), (1.35, 0), (1.35, .2), (.86, .24), (.78, .34), (.74, 1.3), (.8, 1.38), (1.05, 1.42), (1.05, 1.62), (.5, 1.62), (.5, 0)], material, 180)]
    for i in range(6):
        t = TAU * i / 6; c, s = math.cos(t), math.sin(t)
        poly = [(.7, .18), (1.24, .18), (1.2, .3), (.9, .9), (.72, 1.2)]
        V = [(r * c - w * s, r * s + w * c, z) for w in (-.05, .05) for r, z in poly]
        k = 5; F = [tuple(range(k)), tuple(range(k, 2 * k))[::-1]] + [(j, i2, k + i2, k + j) for i2 in range(k) for j in [(i2 + 1) % k]]
        parts.append(sharp(bevel(mesh('rib', V, F, material), .02)))
        t += TAU / 12
        parts.append(place(prism('boss', circle(.13, 40), .15, .27, material, circle(.06, 40), w=.008), (1.18 * math.cos(t), 1.18 * math.sin(t), 0)))
    return parts


def reverse():
    solid = mat('cast', '#b9bbbb', metal=1, rough=.38)
    objs = housing(solid); dg = bpy.context.evaluated_depsgraph_get(); rng = np.random.default_rng(4); pts = []
    for o in objs:
        e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); M = np.array(o.matrix_world)
        co = np.array([v.co[:] for v in me.vertices]) @ M[:3, :3].T + np.array(o.location)
        T = np.array([t.vertices[:] for t in me.loop_triangles]); A, B, C = co[T[:, 0]], co[T[:, 1]], co[T[:, 2]]
        area = np.linalg.norm(np.cross(B - A, C - A), axis=1); k = int(area.sum() / 2 * 1500)
        i = rng.choice(len(T), k, p=area / area.sum()); r = np.sqrt(rng.random(k))[:, None]; q = rng.random(k)[:, None]
        pts.append(A[i] * (1 - r) + B[i] * r * (1 - q) + C[i] * r * q)
    Q = np.concatenate(pts); cut = .12
    fade = (Q[:, 0] - cut) / 1.4; Q = Q[(Q[:, 0] > cut) & (rng.random(len(Q)) > fade * .55)]
    Q += rng.normal(0, .004, Q.shape) + np.clip(rng.normal(0, 1, Q.shape), -2, 2) * .03 * np.clip((Q[:, :1] - .6), 0, 1)
    cloud = mesh('cloud', Q, [], None, False)
    dot = ball(0, 0, 0, .0105, mat('pt', '#f05a18', rough=.5, emit=.25), 8); dot.parent = cloud; cloud.instance_type = 'VERTS'
    dot.modifiers.clear()
    c = box(-3 + cut, 0, -1, 6, 6, 5, None, 0); c.modifiers.clear(); c.hide_render = True
    for o in objs:
        b = o.modifiers.new('cut', 'BOOLEAN'); b.object = c; b.operation = 'INTERSECT'; b.solver = 'EXACT'
    studio('#ececea', 850, 330, .5, 9)
    camera((-1.0, -6.2, 3.7), (.08, 0, .66), 62)


def modelling():
    clay = mat('clay', '#dcdad6', rough=.62); o = loop(clay)
    o2 = loop(INK, nu=96, nv=32); mod(o2, 'WIREFRAME', thickness=.011, use_replace=True)
    # Keep the cage on one side of the form, so the render reads as construction turning into surface.
    keep = o2.data.copy(); import bmesh
    bm = bmesh.new(); bm.from_mesh(keep)
    bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.calc_center_median().x < .05], context='FACES'); bm.to_mesh(keep); o2.data = keep
    dots = mesh('d', [v.co[:] for v in keep.vertices], [], None, False); dots.instance_type = 'VERTS'
    d = ball(0, 0, 0, .017, ORANGE, 12); d.modifiers.clear(); d.parent = dots
    for q in (o, o2, dots): q.location.z = 2.02; q.rotation_euler.z = .35
    studio('#d2d3d1', 950, 220, .4, 9)
    camera((.0, -9.6, 2.7), (.0, 0, 1.98), 54)


def knob(kind, x, y):
    n = 240; H = .82; o = []
    m = [mat('fdm', '#e9e8e4', rough=.6, layers=26), mat('grey', '#8d9092', rough=.55, layers=60), mat('alu', '#cfd1d2', metal=1, rough=.26), ORANGE][kind]
    fl = [0, 12, 40, 40][kind]; amp = [0, .045, .014, .014][kind]
    th = np.linspace(0, TAU, n, endpoint=False)
    prof = [(.001, 0), (.7, 0), (.72, .02), (.72, .14), (.6, .17), (.56, .2), (.54, H - .05), (.5, H), (.42, H + .005), (.4, H - .02), (.001, H - .035)]
    if kind == 0: prof = [(.001, 0), (.62, 0), (.62, H), (.001, H)]
    P = np.array([[(r * math.cos(t) * (1 - (amp * (.5 + .5 * math.cos(fl * t)) / .55 if .17 < z < H - .02 and r > .45 else 0)),
                    r * math.sin(t) * (1 - (amp * (.5 + .5 * math.cos(fl * t)) / .55 if .17 < z < H - .02 and r > .45 else 0)), z) for r, z in prof] for t in th])
    o = sharp(bevel(grid('knob', P, m, wrap_u=True), .006 if kind else .003, 2), 40); place(o, (x, y, 0), (0, 0, .5))
    if kind: box(0, .3, H - .03, .035, .2, .022, WHITE if kind == 3 else ORANGE, .004).matrix_world = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(.5, 4, 'Z')


def prototyping():
    for i in range(4): knob(i, -2.55 + i * 1.72, .75 - i * .5)
    studio('#dcdcd9', 900, 260, .5, 8)
    camera((.9, -8.6, 3.7), (.3, 0, .36), 50, fstop=2.8)


def printing():
    from skimage.measure import marching_cubes
    n = 150; L = 1.18; g = np.linspace(-L, L, n); x, y, z = np.meshgrid(g, g, g, indexing='ij'); k = 5.6
    f = np.sin(k * x) * np.cos(k * y) + np.sin(k * y) * np.cos(k * z) + np.sin(k * z) * np.cos(k * x)
    wall = (np.abs(f) - .34) / k; r = np.sqrt(x ** 2 + y ** 2 + z ** 2); d = np.maximum(wall, r - 1.08)
    d = np.maximum(d, -(z + .98))
    v, fc, _, _ = marching_cubes(d, 0, spacing=(g[1] - g[0],) * 3); v = v - L
    m = mat('pla', '#f1f0ed', rough=.48, layers=17)
    o = mesh('gyroid', v, [tuple(map(int, t)) for t in fc], m); mod(o, 'SMOOTH', iterations=2, factor=.4); o.location.z = 1.07; o.rotation_euler.z = .4
    box(0, 0, -.02, 3.1, 3.1, .09, mat('plate', '#1d1e20', rough=.5, noise=60), .05).rotation_euler.z = .35
    studio('#e8480a', 850, 200, .4, 9, ev=-.35)
    camera((-.9, -7.2, 3.6), (0, 0, .92), 66)


def cnc():
    n = 520; W, D = 3.4, 2.5; X, Y = np.meshgrid(np.linspace(0, 1, n), np.linspace(0, 1, n), indexing='ij')
    r = np.hypot((X - .3) * 1.35, Y - .62)
    h = .42 + .2 * np.sin(9.5 * X + 3.2 * np.sin(3.1 * Y + .6)) * np.exp(-((Y - .5) * 1.1) ** 2) + .3 * np.exp(-(r / .24) ** 2) - .1 * np.exp(-((X - .75) ** 2 + (Y - .25) ** 2) / .02)
    fine = h - .0055 * np.abs(np.sin(math.pi * 58 * Y)); step = np.ceil(h / .075) * .075 + .03
    cutx = .66 + .05 * np.sin(5 * Y)
    Z = np.where(X < cutx, fine, step) ; P = np.stack([(X - .5) * W, (Y - .5) * D, Z + .55], -1)
    foam = mat('foam', '#e9e8e4', rough=.8, noise=90)
    grid('top', P, foam)
    for e in (P[0], P[-1], P[:, 0], P[:, -1]):
        b = e.copy(); b[:, 2] = 0; grid('side', np.stack([b, e]), foam, smooth=False)
    ix, iy = int(.655 * n), int(.36 * n); tip = P[ix - 8, iy]
    t = [revolve('shank', [(.001, .55), (.085, .55), (.085, 1.05), (.17, 1.07), (.19, 1.12), (.19, 1.5), (.33, 1.55), (.33, 1.72), (.3, 1.75), (.3, 1.82), (.42, 1.85), (.42, 2.7), (.001, 2.7)][::-1], DARK),
         revolve('ring', [(.425, 1.9), (.44, 1.9), (.44, 2.0), (.425, 2.0), (.425, 1.9)], ORANGE)]
    zz = np.linspace(0, .6, 90); th = np.linspace(0, TAU, 72, endpoint=False); B = np.zeros((90, 72, 3))
    for i, q in enumerate(zz):
        rr = .085 * (math.sqrt(max(1 - (1 - min(q / .085, 1)) ** 2, 1e-6))); f = .72 + .28 * np.abs(np.cos((th - q * 9) * 1.)) ** .5
        B[i] = np.stack([rr * f * np.cos(th), rr * f * np.sin(th), np.full(72, q)], -1)
    t.append(grid('mill', B, STEEL, wrap_v=True)); group(t, Matrix.Translation(tuple(tip)) @ Matrix.Rotation(-.22, 4, 'Y') @ Matrix.Rotation(-.1, 4, 'X'))
    rng = random.Random(3)
    for _ in range(170):
        x, y = rng.uniform(-2.4, 2.6), rng.uniform(-2, -1.3); s = rng.uniform(.008, .03)
        box(0, 0, 0, s * 2, s, s, foam, .001).matrix_world = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(rng.random() * 6, 4, 'Z')
    studio('#b9bbb9', 900, 60, .2, 9, ev=-.15)
    camera((-2.2, -6.6, 4.1), (.12, -.05, .92), 58)


def maquette():
    wood = mat('oak', '#c49a68', rough=.5); w = mat('board', '#f3f2ef', rough=.7); rng = random.Random(8)
    box(0, 0, -.16, 5, 3.6, .16, wood, .015); box(0, 0, 0, 4.7, 3.3, .04, w, .004)
    for k in range(6):
        th = np.linspace(0, TAU, 90, endpoint=False); r = (1.22 - k * .17) * (1 + .12 * np.sin(2 * th + .5) + .07 * np.sin(3 * th + k * .1))
        pts = [(max(-2.33, min(2.33, -1.35 + 1.05 * a1 * math.cos(b))), max(-1.63, min(1.63, .72 + .75 * a1 * math.sin(b)))) for a1, b in zip(r, th)]
        prism('contour', pts, .04 + k * .055, .04 + (k + 1) * .055, w, w=.002)
    def tower(x, y, sx, sy, fl, m=w, base=.04):
        z = base
        for i in range(fl): box(x, y, z, sx, sy, .088, m, .003); box(x, y, z + .088, sx - .05, sy - .05, .022, INK if m is ORANGE else w, .001); z += .11
        box(x, y, z, sx, sy, .02, m, .003)
    tower(.75, .75, .62, .5, 15, ORANGE); tower(1.62, .95, .5, .62, 8); tower(1.55, -.05, .72, .42, 4); tower(.62, -.02, .5, .42, 6)
    tower(-.25, -.95, 1.0, .38, 3); tower(1.0, -1.05, .9, .4, 5); tower(-1.55, -1.05, .75, .5, 4); tower(-1.5, .75, .5, .36, 2, w, .37)
    for _ in range(46):
        x, y = rng.uniform(-2.2, 2.2), rng.uniform(-1.55, 1.55)
        if any(abs(x - X) < sx and abs(y - Y) < sy for X, Y, sx, sy in ((.75, .75, .45, .4), (1.62, .95, .4, .45), (1.55, -.05, .5, .35), (.62, -.02, .4, .35), (-.25, -.95, .65, .33), (1, -1.05, .6, .35), (-1.55, -1.05, .5, .4), (-1.35, .72, 1.25, .95))): continue
        r = rng.uniform(.055, .1); ball(x, y, .1 + r, r, w, 20); revolve('t', [(.008, 0), (.008, .14)], wood, 8).location = (x, y, .03)
    for o in list(S.collection.objects): o.location.z += .165
    studio('#c9cac7', 850, 60, .22, 9, ev=-.2)
    camera((-3.1, -6.4, 4.0), (.12, -.05, .42), 58, fstop=2.4)


def visualisation():
    marble = mat('stone', '#cbbfae', rough=.45, noise=7); brass = mat('brass', '#c98a4b', metal=1, rough=.22)
    glow = mat('glow', '#ffdfb8', rough=.4, emit=2.2)
    prism('plinth', circle(1.5, 200), 0, .42, marble, w=.03); box(2.35, .7, 0, 1.3, 1.3, 1.25, marble, .03)
    revolve('base', [(.001, .42), (.5, .42), (.52, .44), (.52, .5), (.48, .53), (.12, .58), (.1, .64), (.1, 1.75), (.001, 1.75)], brass, 200)
    dome = [(1.02 * math.cos(t) + .0001, 1.72 + .74 * math.sin(t)) for t in np.linspace(0, math.pi / 2, 40)]
    o = revolve('shade', dome, ORANGE, 220); mod(o, 'SOLIDIFY', thickness=.03, offset=-1)
    ball(0, 0, 1.78, .3, glow, 48); revolve('disc', [(.12, 1.74), (.94, 1.74)], mat('opal', '#fff0dc', rough=.6, emit=.7), 160)
    ball(2.25, .55, 1.25 + .3, .3, mat('chrome', '#e8e8e8', metal=1, rough=.05), 64)
    d = bpy.data.lights.new('p', 'POINT'); d.energy = 60; d.color = (1, .78, .55); d.shadow_soft_size = .3; q = bpy.data.objects.new('p', d); q.location = (0, 0, 1.5); S.collection.objects.link(q)
    studio('#3a3532', 420, 60, .22, 5, ev=0)
    camera((-1.6, -7.6, 2.5), (.42, 0, 1.2), 58)


def interactive():
    n = 27; s = .235; on = mat('on', '#ff4a06', rough=.5, emit=1.5); mid = mat('mid', '#e94a08', rough=.4, emit=.35); body = mat('pin', '#85888c', metal=.6, rough=.35); cap = mat('cap', '#c4c6c8', metal=.5, rough=.3)
    for i in range(n):
        for j in range(n):
            x = (i - n / 2 + (j % 2) * .5) * s; y = (j - n / 2) * s * .866
            r = math.hypot(x - .35, y + .1); h = .5 + .62 * math.exp(-(r / .85) ** 2) + .2 * math.cos(r * 3.6) * math.exp(-r / 2.4)
            prism('pin', circle(s * .49, 6, math.pi / 6), 0, h, body, w=.012).location = (x, y, 0)
            prism('cap', circle(s * .36, 6, math.pi / 6), h, h + .018, on if r < .62 else mid if r < 1.0 else cap, w=.004).location = (x, y, 0)
    studio('#1f2022', 420, 140, .3, 9, ev=0)
    camera((-2.4, -6.2, 4.4), (.12, -.1, .42), 58, fstop=2)


def big():
    o = loop(ORANGE, nu=480, nv=96); place(o, (1.35, .4, 2.6), (0, 0, .4), 1.4)
    prism('slab', circle(2.6, 200), 0, .07, mat('slab', '#c9c8c4', rough=.8, noise=20), w=.01).location = (1.35, .4, 0)
    person(-1.75, -.9, 1.02, INK, .5); person(-2.2, -.72, .97, mat('coat', '#77736c', rough=.8), -.3); person(4.2, -.2, 1.0, mat('coat2', '#3b4046', rough=.8), 1.3)
    studio('#d9dad8', 1500, 300, .45, 11, .85)
    camera((-1.0, -14.5, 1.5), (.25, 0, 2.5), 47, (2400, 1350))


globals()[a.scene]()

if a.wire:
    # Blueprint twin of a scene: flat orange with white construction lines, same camera.
    face = mat('f', '#e2500f'); line = mat('l', '#ffffff')
    for m, c in ((face, '#e8541a'), (line, '#ffffff')):
        n, l = m.node_tree.nodes, m.node_tree.links; e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = lin(c)
        l.new(e.outputs[0], next(x for x in n if x.type == 'OUTPUT_MATERIAL').inputs[0])
    for o in list(S.collection.objects):
        if o.type == 'LIGHT': o.hide_render = True
        if o.type != 'MESH': continue
        o.data.materials.clear(); o.data.materials.append(face); o.data.materials.append(line)
        if o.name.startswith('cyc'): continue
        for m in list(o.modifiers):
            if m.type in ('EDGE_SPLIT', 'BEVEL'): o.modifiers.remove(m)
        mod(o, 'WIREFRAME', thickness=.011, use_replace=False, material_offset=1, use_even_offset=False, offset=1)
    S.world = None

bpy.ops.render.render(write_still=True)
