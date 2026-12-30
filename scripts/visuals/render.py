"""Renders the MAKE IT BIG studio visuals with Blender Cycles (bpy).

    pip install bpy scikit-image numpy trimesh shapely mapbox-earcut
    python render.py <scene> <out.png> [--scale 1.0] [--samples 96] [--hdri studio.hdr] [--wire]

Technical objects are generated here, the sculptures in giants.py. `framings.txt` lists the size, zoom
and position of every image on the site. The sculptures start from CC0 scans by Poly Haven
(marble_bust_01, concrete_cat_statue, lion_head, horse_statue_01, carved_wooden_elephant): put the 2k
glTF folders in --models. The HDRIs are "Studio Small 08" and, for `square`, "Dresden Square", both
from Poly Haven (CC0). The images illustrate services; they are not client work.
"""
import argparse
import glob
import math
import os
import random
import sys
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
p.add_argument('--tone', default='', help='background colour of the technical scenes')
p.add_argument('--region', default='', help='render only this part, as left,top,right,bottom from 0 to 1: the moving part of a scroll frame, laid over the still')
p.add_argument('--gpu', action='store_true', help='render on the graphics card'); p.add_argument('--noise', type=float, default=.02, help='stop sampling a pixel below this noise')
# Also runs inside an installed Blender: blender -b --factory-startup -P render.py -- <scene> <out.png> ...
a = p.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else None)
sys.path += filter(None, [os.environ.get('MIB_LIBS')])

bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene
S.render.engine = 'CYCLES'
S.cycles.device = 'CPU'; S.cycles.samples = a.samples; S.cycles.use_denoising = True
S.cycles.max_bounces = 6; S.cycles.adaptive_threshold = a.noise
if a.gpu:
    card = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA', 'HIP', 'ONEAPI', 'METAL'):
        try: card.compute_device_type = kind
        except TypeError: continue
        card.refresh_devices(); found = [d for d in card.devices if d.type == kind]
        if found:
            for d in card.devices: d.use = d.type == kind
            S.cycles.device = 'GPU'; print('GPU', kind, found[0].name, flush=True); break
    else: raise SystemExit('No graphics card that Cycles can use')
S.view_settings.view_transform = 'Standard' if a.wire else 'Khronos PBR Neutral'
S.render.resolution_percentage = int(a.scale * 100)
S.render.filepath = a.out
if a.region:
    x0, y0, x1, y1 = map(float, a.region.split(',')); R = S.render; R.use_border = R.use_crop_to_border = True
    R.border_min_x, R.border_max_x, R.border_min_y, R.border_max_y = x0, x1, 1 - y1, 1 - y0
TAU = math.tau
# How far the visitor has scrolled through the scene, 0 to 1. At 0 every scene is its own still.
T = min(1., max(0., float(os.environ.get('T') or 0)))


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
    return mod(sharp(bevel(mesh(name, V, F, material), w), 28), 'WEIGHTED_NORMAL', keep_sharp=True, weight=100)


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
    color = a.tone or color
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
    fstop = float(os.environ.get('FSTOP') or fstop)  # another zoom needs another stop for the same blur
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


def visitor(x, y, h=1.0, material=INK, turn=0):
    """Someone who looks up at something big: a long coat, hands in the pockets, the weight on one leg, the head back."""
    import bmesh
    def loft(rows, n=40):
        """Rows of (z, half width, half depth, sideways, forward), joined into one closed skin with soft shoulders."""
        v = [(cx + w * math.copysign(abs(math.cos(t)) ** .85, math.cos(t)), cy + d * math.copysign(abs(math.sin(t)) ** .9, math.sin(t)), z) for z, w, d, cx, cy in rows for t in np.linspace(0, TAU, n, endpoint=False)]
        f = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(rows) - 1) for k in range(n)] + [tuple(range(n))[::-1], tuple(range((len(rows) - 1) * n, len(rows) * n))]
        return mesh('skin', v, f, material)
    parts = [
        # Coat, from the hem below the knee up to the collar.
        loft([(.235, .118, .088, .006, .012), (.245, .124, .092, .006, .012), (.36, .114, .084, .004, .006), (.5, .104, .076, .002, 0), (.6, .096, .068, -.004, 0), (.7, .108, .072, -.004, .004), (.76, .12, .07, -.002, .006), (.8, .112, .062, 0, .008), (.822, .074, .05, 0, .008), (.838, .044, .042, 0, .004), (.862, .038, .038, 0, .002), (.87, .034, .034, 0, .002)]),
        # Head, leaning back.
        loft([(.858, .02, .022, 0, .004), (.875, .031, .036, 0, .004), (.9, .042, .05, 0, .008), (.93, .0465, .056, 0, .014), (.958, .042, .05, 0, .02), (.98, .026, .032, 0, .024), (.988, .01, .013, 0, .025)])]
    for side, lean, foot in ((-1, .0, 0), (1, .022, -.035)):
        # Legs: one straight, one a little to the side and in front.
        parts.append(loft([(.02, .021, .026, side * .05 + lean, foot), (.07, .022, .025, side * .05 + lean, foot + .004), (.16, .033, .036, side * .05 + lean * .7, foot * .6 + .008), (.3, .036, .038, side * .045, 0)], 24))
        parts.append(loft([(0, .024, .056, side * .05 + lean * 1.3, foot - .034), (.018, .026, .06, side * .05 + lean * 1.3, foot - .034), (.034, .021, .04, side * .05 + lean * 1.2, foot - .02), (.045, .018, .024, side * .05 + lean, foot - .004)], 24))
        # Sleeves: shoulder, elbow out, hand in the pocket.
        for (a, b, r0, r1) in (((side * .1, .008, .775), (side * .148, .03, .62), .036, .031), ((side * .148, .03, .62), (side * .104, -.03, .5), .031, .027)):
            a, b = Vector(a), Vector(b); o = revolve('sleeve', [(1e-4, -r0)] + [(r0 * math.sin(k), -r0 * math.cos(k)) for k in np.linspace(.2, math.pi / 2, 6)] + [(r1 * math.cos(k) + 1e-4, (b - a).length + r1 * math.sin(k)) for k in np.linspace(0, math.pi / 2, 7)], material, 24)
            o.modifiers.clear(); o.data.transform(Matrix.Translation(a) @ (b - a).to_track_quat('Z', 'Y').to_matrix().to_4x4()); parts.append(o)
    m = bpy.data.meshes.new('visitor'); bm = bmesh.new()
    for o in parts: bm.from_mesh(o.data); bpy.data.objects.remove(o)
    bm.to_mesh(m); o = bpy.data.objects.new('visitor', m); S.collection.objects.link(o); m.materials.append(material)
    mod(o, 'REMESH', mode='VOXEL', voxel_size=.005, use_smooth_shade=True); mod(o, 'SMOOTH', factor=.5, iterations=6)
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


SKIN = mat('skin', '#e64607', rough=.62)


# --- scenes --------------------------------------------------------------------------------------


def cad():
    """Planetary reduction, 4 : 1. The ring (54 teeth) is bolted down, the sun (18) drives, the planets (18) walk round.

    Over the whole scroll the sun makes a quarter turn. With carrier angle c the sun turns c * (18 + 54) / 18 = 4c
    and every planet c * (1 - 54 / 18) = -2c, so teeth keep meeting gaps at all six contacts.
    """
    c = TAU / 16 * T
    ink = worn(mat('gunmetal', '#6a6d72', metal=1, rough=.4), .32, .5, 3, .08, 60, .003); steel = worn(mat('ground', '#c4c6c8', metal=1, rough=.32, aniso=.6), .24, .42, 5, .06, 90, .002); dark = worn(mat('oxide', '#4a4c50', metal=1, rough=.4), .32, .5, 5)
    worn(ORANGE, .34, .48, 4, .06, 50, .003)
    m = .06; gear(54, m, 0, .36, ink, 0, internal=True, rim=.34)
    for i in range(12):
        t = TAU * (i + .5) / 12; r = 1.83
        prism('bolt', circle(.055, 6), 0, .43, steel, w=.006).location = (r * math.cos(t), r * math.sin(t), 0)
    place(gear(18, m, 0, .42, ORANGE, .2), rot=(0, 0, 4 * c))
    place(revolve('shaft', [(.001, 1.0), (.17, 1.0), (.19, .97), (.19, -.2), (.001, -.2)][::-1], steel), rot=(0, 0, 4 * c))
    for i in range(3):
        f = TAU * i / 3 + math.pi / 2
        # The sun has a tooth every 20 degrees; quarter turns fall on a gap, so shift by phase.
        ph = (f * 18 / TAU) % 1
        rot = f + math.pi + TAU * (.5 - ph) / 18
        x, y = 1.08 * math.cos(f + c), 1.08 * math.sin(f + c)
        place(gear(18, m, .02, .38, steel, .16, rot), (x, y, 0), (0, 0, -2 * c))
        place(revolve('pin', [(.001, .16), (.12, .16), (.14, .14), (.14, -.3), (.001, -.3)][::-1], dark), (x, y, .38), (0, 0, c))
        place(revolve('hub', [(.141, .0), (.27, 0), (.27, .035), (.141, .035), (.141, 0)], dark), (x, y, .38), (0, 0, c))
    prism('plate', circle(2.25, 160), -.22, -.01, worn(mat('base', '#3a3c40', metal=.9, rough=.45), .36, .6, 2), w=.02)
    studio('#c4c5c4', 0, 0, .5, 9); S.world.cycles_visibility.glossy = False
    strip((-1.5, 5.5, 5.5), (0, 0, .3), 9, 2.4, 650); strip((-6.5, -1, 2.6), (0, 0, .2), 5, 1, 260, (1, .86, .74))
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


def scanline(m, x, power):
    """Laser light on a surface: a sharp edge at world position x with a short tail behind it. Only the camera sees it."""
    n, l = m.node_tree.nodes, m.node_tree.links; out = next(q for q in n if q.type == 'OUTPUT_MATERIAL'); base = out.inputs[0].links[0].from_socket
    g = n.new('ShaderNodeNewGeometry'); s = n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Position'], s.inputs[0])
    r = n.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHERSTEP'; r.inputs['From Min'].default_value = x - .06; r.inputs['From Max'].default_value = x - .02; r.inputs['To Max'].default_value = power; l.new(s.outputs[0], r.inputs['Value'])
    k = n.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; l.new(r.outputs[0], k.inputs[0]); l.new(n.new('ShaderNodeLightPath').outputs['Is Camera Ray'], k.inputs[1])
    e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = lin('#ff5210'); e.inputs[1].default_value = 1.5
    q = n.new('ShaderNodeMixShader'); l.new(k.outputs[0], q.inputs[0]); l.new(base, q.inputs[1]); l.new(e.outputs[0], q.inputs[2]); l.new(q.outputs[0], out.inputs[0])


def reverse():
    """A scan plane crosses the part from left to right: loose measuring points in front of it, a clean solid behind it."""
    start = .12; cut = start + 1.3 * T
    solid = mat('cast', '#b9bbbb', metal=1, rough=.38)
    if T: scanline(solid, cut, min(1, T / .08))
    objs = housing(solid); dg = bpy.context.evaluated_depsgraph_get(); rng = np.random.default_rng(4); pts = []
    for o in objs:
        e = o.evaluated_get(dg); me = e.to_mesh(); me.calc_loop_triangles(); M = np.array(o.matrix_world)
        co = np.array([v.co[:] for v in me.vertices]) @ M[:3, :3].T + np.array(o.location)
        F = np.array([t.vertices[:] for t in me.loop_triangles]); A, B, C = co[F[:, 0]], co[F[:, 1]], co[F[:, 2]]
        area = np.linalg.norm(np.cross(B - A, C - A), axis=1); k = int(area.sum() / 2 * 1500)
        i = rng.choice(len(F), k, p=area / area.sum()); r = np.sqrt(rng.random(k))[:, None]; q = rng.random(k)[:, None]
        pts.append(A[i] * (1 - r) + B[i] * r * (1 - q) + C[i] * r * q)
    Q = np.concatenate(pts); luck = rng.random(len(Q))
    def ahead(x): return (Q[:, 0] > x) & (luck > (Q[:, 0] - x) / 1.4 * .55)
    # Every point keeps its own measuring error in all frames. The error shrinks as the plane comes closer.
    first = ahead(start); near, far = np.zeros(Q.shape), np.zeros(Q.shape)
    for e in (near, far): e[first] = rng.normal(0, 1, (first.sum(), 3))
    for e in (near, far): e[~first] = rng.normal(0, 1, ((~first).sum(), 3))
    keep = ahead(cut); Q += near * .004 + np.clip(far, -2, 2) * .03 * np.clip(Q[:, :1] - .6 - (cut - start), 0, 1); Q = Q[keep]
    cloud = mesh('cloud', Q, [], None, False)
    dot = ball(0, 0, 0, .0105, mat('pt', '#f05a18', rough=.5, emit=.25), 8); dot.parent = cloud; cloud.instance_type = 'VERTS'
    dot.modifiers.clear()
    c = box(-3 + cut, 0, -1, 6, 6, 5, None, 0); c.modifiers.clear(); c.hide_render = True
    for o in objs:
        b = o.modifiers.new('cut', 'BOOLEAN'); b.object = c; b.operation = 'INTERSECT'; b.solver = 'EXACT'
    studio('#ececea', 850, 330, .5, 9)
    camera((-1.0, -6.2, 3.7), (.08, 0, .66), 62)


def knob(kind, x, y, turn=0.):
    """`turn` is clockwise, seen from above."""
    n = 240; H = .82; o = []
    m = [mat('fdm', '#e9e8e4', rough=.6, layers=26), mat('grey', '#8d9092', rough=.55, layers=60), mat('alu', '#cfd1d2', metal=1, rough=.26), ORANGE][kind]
    fl = [0, 12, 40, 40][kind]; amp = [0, .045, .014, .014][kind]
    th = np.linspace(0, TAU, n, endpoint=False)
    prof = [(.001, 0), (.7, 0), (.72, .02), (.72, .14), (.6, .17), (.56, .2), (.54, H - .05), (.5, H), (.42, H + .005), (.4, H - .02), (.001, H - .035)]
    if kind == 0: prof = [(.001, 0), (.62, 0), (.62, H), (.001, H)]
    P = np.array([[(r * math.cos(t) * (1 - (amp * (.5 + .5 * math.cos(fl * t)) / .55 if .17 < z < H - .02 and r > .45 else 0)),
                    r * math.sin(t) * (1 - (amp * (.5 + .5 * math.cos(fl * t)) / .55 if .17 < z < H - .02 and r > .45 else 0)), z) for r, z in prof] for t in th])
    o = sharp(bevel(grid('knob', P, m, wrap_u=True), .006 if kind else .003, 2), 40); place(o, (x, y, 0), (0, 0, .5 - turn))
    if kind: box(0, .3, H - .03, .035, .2, .022, WHITE if kind == 3 else ORANGE, .004).matrix_world = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(.5 - turn, 4, 'Z')


def prototyping():
    # Every version turns further than the one before: 0, 23, 46 and 69 degrees. Over 24 frames the last one moves
    # 3 degrees a frame, a third of its flute pitch, so the flutes never seem to run backwards.
    for i in range(4): knob(i, -2.55 + i * 1.72, .75 - i * .5, math.radians(23 * i) * T)
    if T:
        # Only the last one works: a ring of light under its edge comes up with the turn.
        glow = mat('glow', '#ff5210', emit=1)
        # The ring itself stays orange instead of burning out; what it throws on the table is stronger.
        q, l = glow.node_tree.nodes, glow.node_tree.links; e = q.new('ShaderNodeLightPath'); c = q.new('ShaderNodeMath'); c.operation = 'MULTIPLY_ADD'
        c.inputs[1].default_value = 11 * T ** 1.4; c.inputs[2].default_value = 1.35 * T ** .6; l.new(e.outputs['Is Diffuse Ray'], c.inputs[0])
        l.new(c.outputs[0], next(b for b in q if b.type == 'BSDF_PRINCIPLED').inputs['Emission Strength'])
        place(revolve('ring', [(.7, .001), (.775, .001), (.775, .03), (.7, .03), (.7, .001)], glow), (2.61, -.75, 0))
    studio('#dcdcd9', 900, 260, .5, 8)
    camera((.9, -8.6, 3.7), (.3, 0, .36), 50, fstop=2.8)


def printing():
    from skimage.measure import marching_cubes
    # A lattice trimmed to a ball, on the printer: half of its layers are there, and T lays down the others.
    n = 150; L = 1.18; pitch = 2.06 / 122; level = -.98 + pitch * round(58 + 66 * T)
    g = np.linspace(-L, L, n); x, y, z = np.meshgrid(g, g, g, indexing='ij'); k = 5.6
    f = np.sin(k * x) * np.cos(k * y) + np.sin(k * y) * np.cos(k * z) + np.sin(k * z) * np.cos(k * x)
    d = np.maximum(np.maximum((np.abs(f) - .34) / k, np.sqrt(x ** 2 + y ** 2 + z ** 2) - 1.08), np.maximum(-(z + .98), z - level))
    v, fc, _, _ = marching_cubes(d, 0, spacing=(g[1] - g[0],) * 3); v = v - L
    m = mat('pla', '#f1f0ed', rough=.48, layers=17)
    o = mesh('gyroid', v, [tuple(map(int, t)) for t in fc], m); mod(o, 'SMOOTH', iterations=2, factor=.4); o.location.z = 1.07; o.rotation_euler.z = .4
    if T < 1:
        # The layers that were just laid down are still hot. They cool as the last ones go on.
        hot = np.clip(1 - (level - v[:, 2]) / .13, 0, 1) * min(1, (1 - T) * 6)
        o.data.attributes.new('hot', 'FLOAT', 'POINT').data.foreach_set('value', hot.astype(np.float32))
        q, l = m.node_tree.nodes, m.node_tree.links; b = next(e for e in q if e.type == 'BSDF_PRINCIPLED')
        t = q.new('ShaderNodeAttribute'); t.attribute_name = 'hot'; c = q.new('ShaderNodeMix'); c.data_type = 'RGBA'
        c.inputs['A'].default_value = lin('#f1f0ed'); c.inputs['B'].default_value = lin('#ff5210')
        l.new(t.outputs['Fac'], c.inputs['Factor']); l.new(c.outputs['Result'], b.inputs['Base Color'])
        b.inputs['Emission Color'].default_value = lin('#ff5210'); w = q.new('ShaderNodeMath'); w.operation = 'MULTIPLY'; w.inputs[1].default_value = .45
        l.new(t.outputs['Fac'], w.inputs[0]); l.new(w.outputs[0], b.inputs['Emission Strength'])
    box(0, 0, -.02, 3.1, 3.1, .09, mat('plate', '#1d1e20', rough=.5, noise=60), .05).rotation_euler.z = .35
    studio('#e8480a', 850, 200, .4, 9, ev=-.35)
    camera((-.9, -7.2, 3.6), (0, 0, .92), 66)


exec(compile(open(__file__.replace('render.py', 'giants.py')).read(), 'giants.py', 'exec'))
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
