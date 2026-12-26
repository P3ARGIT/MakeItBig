"""Renders the MAKE IT BIG studio visuals with Blender Cycles (bpy).

    pip install bpy scikit-image numpy
    python render.py <scene> <out.png> [--scale 1.0] [--samples 96] [--hdri studio.hdr] [--wire]

Technical objects are generated here. The figurative scenes start from CC0 scans by Poly Haven
(marble_bust_01, concrete_cat_statue, lion_head, horse_statue_01, bronze_ray_statue): put the 2k glTF
folders in --models. The HDRI is "Studio Small 08" from Poly Haven (CC0). The images illustrate
services; they are not client work.
"""
import argparse
import glob
import math
import random
import bpy
import numpy as np
from mathutils import Matrix, Vector

p = argparse.ArgumentParser()
p.add_argument('scene'); p.add_argument('out')
p.add_argument('--scale', type=float, default=1); p.add_argument('--samples', type=int, default=96)
p.add_argument('--hdri', default=''); p.add_argument('--wire', action='store_true')
p.add_argument('--models', default='models')
# Reframing for the website tiles: another format, a wider lens and space above for a headline.
p.add_argument('--size', default=''); p.add_argument('--zoom', type=float, default=1); p.add_argument('--rise', type=float, default=0); p.add_argument('--pan', type=float, default=0)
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
    if a.size: size = tuple(map(int, a.size.split('x'))); shift = (a.pan, a.rise); lens *= a.zoom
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


def person(x, y, h=1.0, material=INK, turn=0, stride=.09):
    """Standing scale figure, built from rounded limbs that are fused into one body."""
    parts = []
    def limb(p, q, r0, r1):
        p, q = Vector(p), Vector(q); L = (q - p).length; t = np.linspace(0, math.pi / 2, 7)
        prof = [(r0 * math.sin(k) + 1e-4, -r0 * math.cos(k)) for k in t] + [(r1 * math.cos(k) + 1e-4, L + r1 * math.sin(k)) for k in t]
        o = revolve('limb', prof, material, 20); o.modifiers.clear(); o.data.transform(Matrix.Translation(p) @ (q - p).to_track_quat('Z', 'Y').to_matrix().to_4x4()); parts.append(o)
    for k in (-1, 1):
        f = k * stride
        limb((k * .055, f, .03), (k * .05, f * .3 - .01, .27), .024, .036); limb((k * .05, f * .3 - .01, .27), (k * .045, 0, .5), .036, .052)
        limb((k * .057, f - .055, .022), (k * .055, f + .01, .028), .02, .024)
        limb((k * .1, 0, .79), (k * .135, .01, .62), .03, .024); limb((k * .135, .01, .62), (k * .125, -.045, .47), .023, .017)
    limb((-.035, 0, .52), (.035, 0, .52), .062, .062); limb((0, 0, .54), (0, .005, .76), .072, .07)
    limb((-.075, 0, .785), (.075, 0, .785), .04, .04); limb((0, 0, .8), (0, -.008, .87), .03, .028); limb((0, -.012, .905), (0, -.006, .94), .043, .05)
    m = bpy.data.meshes.new('person'); import bmesh; bm = bmesh.new()
    for o in parts: bm.from_mesh(o.data); bpy.data.objects.remove(o)
    bm.to_mesh(m); o = bpy.data.objects.new('person', m); S.collection.objects.link(o); m.materials.append(material)
    mod(o, 'REMESH', mode='VOXEL', voxel_size=.0075, use_smooth_shade=True); mod(o, 'SMOOTH', factor=.6, iterations=7)
    return group([o], Matrix.Translation((x, y, 0)) @ Matrix.Rotation(turn, 4, 'Z') @ Matrix.Scale(h, 4))


# --- figures -------------------------------------------------------------------------------------

def figure(name, material, height=2., cut=0., detail=0., whole=False, refine=False):
    """Loads a Poly Haven scan, drops everything below `cut` (share of its height) and stands it on z=0.

    `detail` mixes the scan's normal map into the material; `whole` keeps only the largest loose part,
    which drops separate plinths and rods; `refine` subdivides once, for close views.
    """
    import bmesh
    before = set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=glob.glob(f'{a.models}/{name}/*.gltf')[0])
    src = [o for o in bpy.data.objects if o not in before]; bpy.context.view_layer.update()
    bm = bmesh.new()
    for o in src:
        if o.type == 'MESH':
            m = o.data.copy(); m.transform(o.matrix_world); bm.from_mesh(m)
    image = next((n.image for o in src if o.type == 'MESH' for n in o.active_material.node_tree.nodes if n.type == 'TEX_IMAGE' and '_nor' in n.image.name), None)
    for o in src: bpy.data.objects.remove(o)
    if whole:
        bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6); seen = set(); best = []
        for v in bm.verts:
            if v in seen: continue
            todo = [v]; seen.add(v); part = []
            while todo:
                q = todo.pop(); part.append(q)
                for e in q.link_edges:
                    r = e.other_vert(q)
                    if r not in seen: seen.add(r); todo.append(r)
            if len(part) > len(best): best = part
        keep = set(best); bmesh.ops.delete(bm, geom=[v for v in bm.verts if v not in keep], context='VERTS')
    z = [v.co.z for v in bm.verts]; lo, hi = min(z), max(z); base = lo + (hi - lo) * cut
    if cut: bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, 0, base), plane_no=(0, 0, 1), clear_inner=True)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=1e-6)
    k = height / (hi - base); c = [(min(v.co[i] for v in bm.verts) + max(v.co[i] for v in bm.verts)) / 2 for i in (0, 1)]
    for v in bm.verts: v.co = ((v.co.x - c[0]) * k, (v.co.y - c[1]) * k, (v.co.z - base) * k)
    m = bpy.data.meshes.new(name); bm.to_mesh(m); o = bpy.data.objects.new(name, m); S.collection.objects.link(o)
    m.polygons.foreach_set('use_smooth', [True] * len(m.polygons)); m.materials.clear()
    if detail and image:
        material = material.copy(); n, l = material.node_tree.nodes, material.node_tree.links
        t = n.new('ShaderNodeTexImage'); t.image = image; q = n.new('ShaderNodeNormalMap'); q.inputs['Strength'].default_value = detail
        l.new(t.outputs[0], q.inputs['Color']); l.new(q.outputs[0], next(x for x in n if x.type == 'BSDF_PRINCIPLED').inputs['Normal'])
    m.materials.append(material)
    if refine:
        mod(o, 'SUBSURF', levels=1); bpy.context.view_layer.update(); o.data = bpy.data.meshes.new_from_object(o.evaluated_get(bpy.context.evaluated_depsgraph_get())); o.modifiers.clear()
    return o


def tubes(name, lines, radius, material):
    """Round bars through lists of points; a line that ends where it starts is closed."""
    c = bpy.data.curves.new(name, 'CURVE'); c.dimensions = '3D'; c.bevel_depth = radius; c.bevel_resolution = 3; c.materials.append(material)
    for q in lines:
        shut = bool(len(q) > 3 and np.linalg.norm(np.subtract(q[0], q[-1])) < 1e-5); q = q[:-1] if shut else q
        sp = c.splines.new('POLY'); sp.points.add(len(q) - 1); sp.use_cyclic_u = shut
        sp.points.foreach_set('co', np.c_[np.array(q, float), np.ones(len(q))].ravel()); sp.use_smooth = True
    o = bpy.data.objects.new(name, c); S.collection.objects.link(o); return o


def solid(o):
    import trimesh
    m = o.data; m.calc_loop_triangles()
    t = trimesh.Trimesh([v.co[:] for v in m.vertices], [t.vertices[:] for t in m.loop_triangles], process=False); t.merge_vertices(); return t


def ribs(t, axis, step, inset=0., least=.25, spacing=.03):
    """Contours of a mesh at a regular pitch, evened out so they read as bent steel."""
    n = np.eye(3)[axis]; lo, hi = t.bounds[:, axis]; out = []
    for h in np.arange(lo + step * .5, hi, step):
        s = t.section(plane_origin=n * h, plane_normal=n)
        for q in (s.discrete if s else []):
            seg = np.linalg.norm(np.diff(q, axis=0), axis=1); size = seg.sum()
            if size < least: continue
            at = np.r_[0, np.cumsum(seg)]; k = max(8, int(size / spacing)); r = np.stack([np.interp(np.linspace(0, size, k), at, q[:, i]) for i in range(3)], -1)
            if np.linalg.norm(q[0] - q[-1]) < 1e-5:
                r = r[:-1]
                for _ in range(3): r = (np.roll(r, 1, 0) + 2 * r + np.roll(r, -1, 0)) / 4
                r = np.r_[r, r[:1]]
            c = r.mean(0); out.append(c + (r - c) * (1 - inset))
    return out


def ram(p, q, r=.05):
    """An actuator between two points: dark cylinder, bright rod, orange collar."""
    p, q = Vector(p), Vector(q); d = q - p; L = d.length; M = Matrix.Translation(p) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    group([revolve('barrel', [(.001, 0), (r, 0), (r, L * .55), (r * .45, L * .56), (.001, L * .56)][::-1], DARK, 32),
           revolve('rod', [(.001, L * .5), (r * .42, L * .5), (r * .42, L), (.001, L)][::-1], STEEL, 24),
           revolve('collar', [(r * .6, L * .54), (r * 1.18, L * .54), (r * 1.18, L * .6), (r * .6, L * .6), (r * .6, L * .54)], ORANGE, 32),
           ball(0, 0, 0, r * 1.1, STEEL, 24), ball(0, 0, L, r * .9, STEEL, 24)], M)


def hall(floor='#bdbcb8', wall='#d3d2ce', back=7., ev=-.35, sun=1500):
    """A raw shop interior: polished concrete floor, plaster back wall, daylight from the left."""
    S.view_settings.exposure = ev
    f = mat('floor', floor, rough=.32, noise=3); w = mat('wall', wall, rough=.85, noise=9)
    box(0, 0, -.2, 60, 60, .2, f, 0); box(0, back + .2, 0, 60, .4, 40 if a.size and int(a.size.split('x')[0]) < int(a.size.split('x')[1]) else 14, w, 0)
    light((-9, -5, 7), 6, sun, target=(1, 0, 1)); light((6, -9, 7), 7, sun * .22); light((3, 3, 11), 6, sun * .4, target=(3, 1, 0))
    v = bpy.data.worlds.new('w'); S.world = v; v.use_nodes = True; bg = next(x for x in v.node_tree.nodes if x.type == 'BACKGROUND'); bg.inputs['Strength'].default_value = .38
    if a.hdri:
        t = v.node_tree.nodes.new('ShaderNodeTexEnvironment'); t.image = bpy.data.images.load(a.hdri); v.node_tree.links.new(t.outputs[0], bg.inputs[0])


SKIN = mat('skin', '#e64607', rough=.62)


def rest(objs, t, turn, at):
    """Turns a figure, then lays it down so that it touches the floor at `at`."""
    R = turn.to_4x4(); P = t.vertices @ np.array(turn).T; lo = P.min(0); mid = (P.min(0) + P.max(0)) / 2
    group(objs, Matrix.Translation((at[0] - mid[0], at[1] - mid[1], -lo[2] - .02)) @ R)


def table(x, y, w=1.7, turn=0.):
    """Steel display table with a few objects for sale."""
    m = mat('inox', '#cfd1d2', metal=1, rough=.28); o = [box(0, 0, .5, w, .55, .03, m, .004)]
    o += [box(sx * (w / 2 - .1), 0, 0, .03, .5, .5, m, .004) for sx in (-1, 1)]
    glass = mat('jar', '#22252a', rough=.15, coat=.4); rng = random.Random(int(x * 10))
    for k in range(5):
        px = (k - 2) * w / 5.6; r = rng.uniform(.045, .075); h = rng.uniform(.12, .26)
        o.append(place(revolve('jar', [(.001, 0), (r, 0), (r, h), (r * .45, h + .02), (r * .45, h + .08), (.001, h + .08)][::-1], [glass, WHITE, ORANGE][k % 3], 40), (px, 0, .53)))
    group(o, Matrix.Translation((x, y, 0)) @ Matrix.Rotation(turn, 4, 'Z'))


def lying_head(inside=False):
    """A giant head asleep on a shop floor. `inside` opens the near side and shows the frame that carries it."""
    eye = Vector((2.3, -12.5, 1.7)); at = (3.05, .9)
    turn = (Matrix.Rotation(math.radians(-10), 3, 'Z') @ Matrix.Rotation(math.radians(-98), 3, 'Y') @ Matrix.Rotation(math.radians(24), 3, 'Z'))
    o = figure('marble_bust_01', SKIN, 5.1, .555, .45, refine=True); t = solid(o)
    if not inside: rest([o], t, turn, at)
    else:
        import bmesh
        shell = mat('laminate', '#e2d9c4', rough=.6, noise=40); bar = mat('bar', '#2a2d31', metal=.7, rough=.38); o.data.materials.clear(); o.data.materials.append(shell)
        view = turn.inverted() @ (eye - Vector((at[0], at[1], 1.9))).normalized()
        bm = bmesh.new(); bm.from_mesh(o.data); bmesh.ops.delete(bm, geom=[f for f in bm.faces if f.normal.dot(view) > .12], context='FACES'); bm.to_mesh(o.data)
        P = t.vertices; front = lambda x, z: P[(abs(P[:, 0] - x) < .15) & (abs(P[:, 2] - z) < .15)][:, 1].min()
        c = t.bounds.mean(0); spine = c[1] + .5
        frame = [tubes('r', ribs(t, 2, .42, .03), .034, bar), tubes('l', ribs(t, 0, .8, .035), .026, bar), tubes('f', ribs(t, 1, .9, .035), .022, bar),
                 tubes('spine', [[(c[0] + dx, spine + dy, .1), (c[0] + dx, spine + dy, 4.7)] for dx in (-.22, .22) for dy in (-.2, .2)], .045, bar),
                 tubes('brace', [[(c[0] + (-.22 if (k + e) % 2 else .22), spine - .2, .1 + k * .46) for k in range(11)] for e in (0, 1)], .022, bar)]
        n = len(bpy.data.objects); before = set(bpy.data.objects)
        for x, z in ((-.72, 2.45), (.72, 2.45), (0, .75), (-.6, 1.5), (.6, 1.5)): ram((c[0] + x * .3, spine - .2, z), (c[0] + x, front(c[0] + x, z) + .1, z), .085)
        moved = [q for q in bpy.data.objects if q not in before and q.parent is None]
        rest([o] + frame + moved, t, turn, at)
    hall()
    person(.75, -2.3, 1.42, INK, 1.1); table(5.6, -1.9, 1.9, -.12)
    camera(eye, (3.0, 0, 1.9), 36, (2400, 1350), shift=(0, .055))


def head(): lying_head()
def head_inside(): lying_head(True)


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
    """A rearing horse: construction mesh on one side, clay on the other."""
    import bmesh
    clay = mat('clay', '#dcdad6', rough=.62); o = figure('horse_statue_01', clay, 3.7, 0, .4)
    cage = o.copy(); cage.data = o.data.copy(); S.collection.objects.link(cage); cage.data.materials.clear(); cage.data.materials.append(INK)
    mod(cage, 'DECIMATE', ratio=.16); bpy.context.view_layer.update(); keep = bpy.data.meshes.new_from_object(cage.evaluated_get(bpy.context.evaluated_depsgraph_get())); bpy.data.objects.remove(cage)
    cut_ = lambda q, side: (bmesh.ops.bisect_plane(q, geom=q.verts[:] + q.edges[:] + q.faces[:], plane_co=(0, 0, 1.95), plane_no=(.55 * side, 0, .84 * side), clear_outer=True))
    for m, side in ((o.data, 1), (keep, -1)):
        bm = bmesh.new(); bm.from_mesh(m); cut_(bm, side); bm.to_mesh(m)
    dots = mesh('d', [v.co[:] for v in keep.vertices], [], None, False); dots.instance_type = 'VERTS'
    d = ball(0, 0, 0, .014, ORANGE, 10); d.modifiers.clear(); d.parent = dots
    w = bpy.data.objects.new('cage', keep); S.collection.objects.link(w); mod(w, 'WIREFRAME', thickness=.009, use_replace=True)
    studio('#d2d3d1', 950, 220, .4, 9)
    camera((-1.2, -10.4, 2.3), (0, 0, 1.85), 62)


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
    """A lion coming out of foam: stepped roughing on one side, finished surface on the other."""
    import trimesh
    foam = mat('foam', '#efeeea', rough=.8, noise=70)
    o = figure('lion_head', foam, 3.0, 0, .5, whole=True); t = solid(o); step = .085; x0 = .12
    layers = []
    for z in np.arange(step / 2, 3.0, step):
        s = t.section(plane_origin=(0, 0, z), plane_normal=(0, 0, 1))
        if not s: continue
        f, T = s.to_2D(); shapes = [q.buffer(.045).simplify(.004) for q in f.polygons_full]
        for q in shapes:
            e = trimesh.creation.extrude_polygon(q, step); e.apply_transform(T); e.apply_translation((0, 0, z - step / 2 - e.bounds[0, 2])); layers.append(e)
    m = trimesh.util.concatenate(layers); r = mesh('rough', m.vertices, [tuple(map(int, q)) for q in m.faces], foam, False)
    import bmesh
    for q, side in ((o, 1), (r, -1)):
        bm = bmesh.new(); bm.from_mesh(q.data); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(x0 + side * .03, 0, 0), plane_no=(side, 0, 0), clear_outer=True); bm.to_mesh(q.data)
    P = t.vertices; near = P[(abs(P[:, 0] - x0) < .12) & (abs(P[:, 2] - 1.9) < .12)]; tip = Vector((x0 + .02, near[:, 1].min() - .03, 1.9))
    tool = [revolve('mill', [(.001, 0), (.05, .02), (.07, .07), (.07, .5), (.075, .52), (.075, .8), (.17, .83), (.2, .9), (.2, 1.25), (.36, 1.3), (.36, 1.5), (.33, 1.53), (.33, 1.6), (.46, 1.64), (.46, 3.2), (.001, 3.2)][::-1], DARK),
            revolve('ring', [(.465, 1.75), (.48, 1.75), (.48, 1.88), (.465, 1.88), (.465, 1.75)], ORANGE)]
    group(tool, Matrix.Translation(tip) @ Vector((.62, -.6, .5)).to_track_quat('Z', 'Y').to_matrix().to_4x4())
    rng = random.Random(3)
    for _ in range(160):
        q = rng.uniform(.012, .045); box(0, 0, 0, q * 2, q, q, foam, .001).matrix_world = Matrix.Translation((rng.gauss(.7, .9), rng.uniform(-1.9, -.5), 0)) @ Matrix.Rotation(rng.random() * 6, 4, 'Z')
    studio('#a9aba9', 1000, 70, .22, 9, ev=-.2)
    camera((-1.3, -9.4, 2.1), (.2, 0, 1.52), 62)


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
    """A face that moves: the front half slides away from the head on five actuators."""
    import bmesh
    skin = mat('pale', '#ecd3c6', rough=.55); bar = mat('bar', '#5a5e63', metal=.9, rough=.3)
    o = figure('marble_bust_01', skin, 3.5, .43, .5, refine=True); t = solid(o); c = t.bounds.mean(0); P = t.vertices; y0 = np.quantile(P[:, 1], .36); face = o.copy(); face.data = o.data.copy(); S.collection.objects.link(face); gap = 1.15
    for q, side in ((o, 1), (face, -1)):
        bm = bmesh.new(); bm.from_mesh(q.data); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, y0, 0), plane_no=(0, -side, 0), clear_outer=True); bm.to_mesh(q.data); mod(q, 'SOLIDIFY', thickness=.05, offset=-1)
    face.location.y -= gap
    s = t.section(plane_origin=(0, y0, 0), plane_normal=(0, 1, 0)); loop_ = max(s.discrete, key=len)
    for k, y in ((.93, y0 + .04), (.8, y0 - gap - .04)):
        m = loop_.mean(0); r = m + (loop_ - m) * k; r[:, 1] = y; tubes('ring', [r], .035, bar)
        lo, hi = r.min(0), r.max(0); tubes('grid', [[(x, y, lo[2] + .5), (x, y, hi[2] - .45)] for x in np.linspace(lo[0] + .55, hi[0] - .55, 3)] + [[(lo[0] + .38, y, z), (hi[0] - .38, y, z)] for z in (1.1, 1.75, 2.4)], .03, bar)
    x1, x2 = c[0] - .5, c[0] + .5
    for x, z in ((x1, 1.1), (x2, 1.1), (x1, 2.4), (x2, 2.4), (c[0], 1.75)): ram((x, y0 + .04, z), (x, y0 - gap - .04, z), .1)
    studio('#1d1e21', 900, 260, .3, 9, ev=.1); light((-3, -1, 1), 1.2, 60, (1, .5, .25), (0, -.6, 1.6))
    camera((-7.6, -5.8, 2.5), (.0, -.75, 1.72), 58)


def retail():
    """A shop window at dusk with a porcelain cat too big for the room."""
    glow = mat('room', '#e8480a', rough=.8); front = mat('facade', '#4b4d51', rough=.8, noise=6); glaze = mat('glaze', '#f3f2ee', rough=.18, coat=.6)
    W, H, D = 6.4, 4.1, 4.2
    box(0, D + .1, .25, W + .4, .2, H + .3, glow, 0); box(-W / 2 - .1, D / 2, .25, .2, D, H + .3, glow, 0); box(W / 2 + .1, D / 2, .25, .2, D, H + .3, glow, 0)
    box(0, D / 2, 0, W, D, .28, glow, 0); box(0, D / 2, H + .25, W, D, .1, glow, 0)
    box(-W / 2 - 10, 0, 0, 20, .5, 9, front, 0); box(W / 2 + 10, 0, 0, 20, .5, 9, front, 0); box(0, 0, H + .1, W, .5, 6, front, 0); box(0, 0, 0, W, .5, .28, front, 0)
    for x in (-W / 2, W / 2): box(x, -.27, .26, .06, .1, H - .12, DARK, .004)
    for z in (.26, H + .08): box(0, -.27, z, W, .1, .06, DARK, .004)
    o = figure('concrete_cat_statue', glaze, 3.7); mod(o, 'SUBSURF', levels=1, render_levels=1); place(o, (.75, 2.0, .28), (0, 0, -.25))
    g = table(-1.95, 1.3, 1.7, .1)
    box(0, -9, -.2, 60, 18, .2, mat('street', '#4a4b4e', rough=.22, noise=5), 0)
    person(-3.05, -1.7, 1.62, INK, 2.5); person(-2.35, -1.75, 1.5, mat('coat', '#8b857b', rough=.8), 3.5)
    for x in (-1.8, 1.8): light((x, 1.2, H + .1), 1.6, 62, (1, .97, .93), (x * .4, 2.2, 0))
    light((0, .35, 3.9), 2, 60, (1, .97, .94), (.7, 2.5, 1.5))
    v = bpy.data.worlds.new('w'); S.world = v; v.use_nodes = True; b = next(x for x in v.node_tree.nodes if x.type == 'BACKGROUND'); b.inputs[0].default_value = lin('#a9b4c4'); b.inputs[1].default_value = 1.5
    S.view_settings.exposure = .1
    camera((-2.6, -10.6, 1.75), (-.1, 0, 2.1), 47)


def big():
    """A manta ray of ten metres, hung in an atrium."""
    pearl = mat('pearl', '#f1ede6', rough=.3, coat=.5)
    o = figure('bronze_ray_statue', pearl, 3.3, whole=True); mod(o, 'SUBSURF', levels=2, render_levels=2); place(o, (.9, .5, 2.55), (.3, .12, -.5), 1.12)
    bpy.context.view_layer.update(); V = [o.matrix_world @ v.co for v in o.data.vertices]
    top = [max(V, key=f) for f in (lambda v: v.x + v.z * .2, lambda v: -v.x + v.z * .2, lambda v: v.z)]
    mid = [min(V, key=lambda v, x=x: (v.x - x) ** 2 + (v.y - .5) ** 2 - v.z * .3) for x in (-.6, .6, 1.8)]
    tubes('cable', [[tuple(v), (v.x, v.y, 14)] for v in top + mid], .008, INK)
    hall('#3b3c3f', '#4a4c50', 6.5, -.25, 1700)
    person(-3.3, -.6, 1.5, INK, .9); person(-2.75, -.5, 1.42, mat('coat', '#b9b0a2', rough=.8), -.6); person(4.6, .3, 1.5, mat('coat2', '#d9551f', rough=.8), 1.7, .13)
    camera((-.8, -13.5, 1.6), (.35, 0, 3.0), 40, (2400, 1350))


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
