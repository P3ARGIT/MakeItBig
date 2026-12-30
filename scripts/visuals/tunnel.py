"""The orange passage behind the pupil of the main eye: a film that scrolling turns (lib/tunnel.ts).

  python tunnel.py <wide|tall> <folder> [--gpu] [--scale 2] [--samples 256]

A smooth orange tube of 60 metres that bends to the right, with daylight from long slots, a floor and one visitor. s is the
place along its middle in metres: 0 in the pupil, 60 where the head stands. Both ends are transparent. Frames that are there
already are skipped, so the script can be stopped and started again. It also writes the place of the head in every frame to
<folder>/<layout>.json; publish.py --tunnel puts both in the site."""
import bpy, math, sys, os, json, argparse, numpy as np
from mathutils import Vector, Matrix
from bpy_extras.object_utils import world_to_camera_view
p = argparse.ArgumentParser(); p.add_argument('layout', choices=('wide', 'tall')); p.add_argument('out'); p.add_argument('--scale', type=float, default=1.); p.add_argument('--samples', type=int, default=64)
p.add_argument('--gpu', action='store_true'); p.add_argument('--noise', type=float, default=.02); p.add_argument('--only', default='', help='these frames, as 0,20,40')
a = p.parse_args(sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else sys.argv[1:]); tall = a.layout == 'tall'
bpy.ops.wm.read_factory_settings(use_empty=True)
S = bpy.context.scene; S.render.engine = 'CYCLES'; C = S.cycles; C.samples = a.samples; C.use_adaptive_sampling = True; C.adaptive_threshold = a.noise; C.use_denoising = True; C.denoiser = 'OPENIMAGEDENOISE'
if a.gpu:
    prefs = bpy.context.preferences.addons['cycles'].preferences
    for kind in ('OPTIX', 'CUDA', 'HIP', 'METAL', 'ONEAPI'):
        try: prefs.compute_device_type = kind
        except TypeError: continue
        prefs.get_devices()
        if any(d.type == kind for d in prefs.devices):
            for d in prefs.devices: d.use = d.type == kind
            C.device = 'GPU'; break
    else: sys.exit('no graphics card found')
C.max_bounces = 4; C.diffuse_bounces = 1; C.glossy_bounces = 3; C.sample_clamp_indirect = 4; C.caustics_reflective = C.caustics_refractive = False
W, H = (round(v * a.scale) for v in ((480, 1040) if tall else (960, 540)))
S.render.film_transparent = True; S.view_settings.view_transform = 'Standard'; S.render.resolution_x, S.render.resolution_y = W, H; S.render.image_settings.color_mode = 'RGBA'; S.render.use_persistent_data = True
w = bpy.data.worlds.new('w'); S.world = w; w.use_nodes = True; w.node_tree.nodes['Background'].inputs[1].default_value = 0
TAU = math.tau
def lin(h): return tuple(((c / 12.92) if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))) + (1,)

# --- the way: straight at the pupil, then a bend, straight again towards the head
L = 60.; ss = np.linspace(-20, L + 20, 2402)
def heading(s): t = np.clip((s - 8) / 40, 0, 1); return np.radians(66) * t * t * (3 - 2 * t)
X, Y = (np.cumsum(f(heading(ss))) * (ss[1] - ss[0]) for f in (np.sin, np.cos)); k0 = np.argmin(abs(ss)); X -= X[k0]; Y -= Y[k0]
def way(s): return np.array([np.interp(s, ss, X), np.interp(s, ss, Y), 0.])
def frame(s): h = float(heading(np.array(s))); return Vector((math.cos(h), -math.sin(h), 0)), Vector((0, 0, 1)), Vector((math.sin(h), math.cos(h), 0))  # right, up, on
def put(s, x, z): r, u, _ = frame(s); return Vector(way(s)) + r * x + u * z

def mesh(name, V, F, m, smooth=True):
    d = bpy.data.meshes.new(name); d.from_pydata([], [], []); V = np.asarray(V, float).reshape(-1, 3); F = np.asarray(F)
    d.clear_geometry(); d.vertices.add(len(V)); d.vertices.foreach_set('co', V.ravel()); d.loops.add(F.size); d.loops.foreach_set('vertex_index', F.ravel())
    d.polygons.add(len(F)); d.polygons.foreach_set('loop_start', np.arange(len(F)) * 4); d.update(calc_edges=True); d.polygons.foreach_set('use_smooth', [smooth] * len(F))
    o = bpy.data.objects.new(name, d); S.collection.objects.link(o); d.materials.append(m); return o
def sweep(name, prof, S_, m, closed=True, smooth=True):
    """prof(i, s) -> (n, 2) points across; swept along the way."""
    P = []
    for i, s in enumerate(S_):
        r, u, _ = frame(s); q = np.asarray(prof(i, s)); P.append(way(s) + np.outer(q[:, 0], r) + np.outer(q[:, 1], u))
    P = np.array(P); n, k = P.shape[:2]; j = np.arange(k if closed else k - 1); i = np.arange(n - 1); I, J = np.meshgrid(i, j, indexing='ij'); J2 = (J + 1) % k
    F = np.stack([I * k + J, I * k + J2, (I + 1) * k + J2, (I + 1) * k + J], -1).reshape(-1, 4); o = mesh(name, P, F, m, smooth)
    return o
def mat(name, color, rough=.4, coat=0., crough=.08, metal=0., emit=0., ecol=None, spec=.5, lift=0.):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED')
    for k, v in {'Base Color': lin(color), 'Roughness': rough, 'Coat Weight': coat, 'Coat Roughness': crough, 'Metallic': metal, 'Specular IOR Level': spec}.items(): b.inputs[k].default_value = v
    if emit: b.inputs['Emission Color'].default_value = lin(ecol or color); b.inputs['Emission Strength'].default_value = emit
    if lift: b.inputs['Emission Color'].default_value = lin('#ff6a14'); b.inputs['Emission Strength'].default_value = lift
    return m
def light(at, target, sx, sy, power, color='#ffffff', spread=180):
    d = bpy.data.lights.new('a', 'AREA'); d.shape = 'RECTANGLE'; d.size, d.size_y = sx, sy; d.energy = power; d.color = lin(color)[:3]; d.spread = math.radians(spread)
    o = bpy.data.objects.new('a', d); S.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector(target) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); o.visible_camera = False; return o
R = 3.6; fl = -2.3
m = mat('tube', '#ff7c30', rough=.6, coat=0, spec=.15, lift=.03); f = mat('floor', '#ff7c30', rough=.4, coat=.5, crough=.2, spec=.2, lift=.02)
a0 = math.asin(fl / R)  # the slot sits up left
c0, half = math.radians(112), .085
wall = lambda t0, t1, n: np.stack([np.cos(np.linspace(t0, t1, n)) * R, np.sin(np.linspace(t0, t1, n)) * R], -1)
S_ = np.linspace(0, L, 400); A = wall(a0, c0 - half, 110); B = wall(c0 + half, math.pi - a0, 60)
sweep('right', lambda i, s: A, S_, m, closed=False); sweep('left', lambda i, s: B, S_, m, closed=False)
xf = math.cos(a0) * R; cove = np.linspace(-xf, xf, 24); sweep('floor', lambda i, s: np.stack([cove, np.full(24, fl)], -1), S_, f, closed=False)
glow = mat('sky', '#fff4e8', emit=1.6, ecol='#fff1e2'); pitch, open_ = 6.4, 4.7; s = 1.2; last = 0
U = np.array([math.cos(c0), math.sin(c0)]); T_ = np.array([-U[1], U[0]]); wd = R * math.sin(half)
jamb = np.array([U * (R - .02) - T_ * wd, U * (R + .5) - T_ * wd]); jamb2 = np.array([U * (R - .02) + T_ * wd, U * (R + .5) + T_ * wd])
for j in (jamb, jamb2): sweep('jamb', lambda i, s, j=j: j, S_, m, closed=False)
bar = np.stack([np.cos(np.linspace(c0 - half, c0 + half, 14)) * R, np.sin(np.linspace(c0 - half, c0 + half, 14)) * R], -1)
while s < L:
    e = min(s + open_, L)
    if s > last: sweep('bridge', lambda i, _: bar, np.linspace(last, s, 12), m, closed=False)
    lid = np.array([U * (R + .5) - T_ * wd, U * (R + .5) + T_ * wd]); sweep('sky', lambda i, _: lid, np.linspace(s, e, 14), glow, closed=False)
    for q in (s, e): mesh('cap', [put(q, *(U * (R - .02) - T_ * wd)), put(q, *(U * (R + .5) - T_ * wd)), put(q, *(U * (R + .5) + T_ * wd)), put(q, *(U * (R - .02) + T_ * wd))], [(0, 1, 2, 3)], m, False)
    mid = (s + e) / 2; at = put(mid, *(U * (R + .42))); d = light(at, put(mid, 1.1, fl), wd * 1.8, open_ * .9, 165, '#ffeccf', 58)
    r, u, on = frame(mid); z = (Vector(at) - put(mid, 1.1, fl)).normalized(); y = (on - z * on.dot(z)).normalized(); d.rotation_euler = Matrix((y.cross(z), y, z)).transposed().to_euler()
    last = e; s += pitch
# the visitor, from the other scenes
src = open(os.path.join(os.path.dirname(os.path.abspath(__file__)), 'render.py')).read(); ns = dict(STEEL=None, ORANGE=None, DARK=None, WHITE=None, PLASTER=None, bpy=bpy, S=S, np=np, math=math, Vector=Vector, Matrix=Matrix, TAU=TAU, INK=mat('ink', '#121214', rough=.5), a=a)
exec(src[src.index('def mesh('):src.index('# --- figures')], ns)
who = 49.; o = ns['visitor'](0, 0, 1.75, ns['INK'], 0); o.matrix_world = Matrix.Translation(put(who, -2.2, fl)) @ Matrix.Rotation(math.pi - float(heading(who)), 4, 'Z') @ Matrix.Scale(1.75, 4)
# the studio light of the head comes in at the far end; the white of the eye behind us
end, on = Vector(way(L)), frame(L)[2]
light(end + on * 5 + Vector((0, 0, 1)), end - on * 8, 5, 5, 90, '#ffdcb0'); light(Vector((0, -7, 1)), Vector((0, 6, 0)), 5, 5, 120, '#fff4ea')

# --- the film. Up to the pupil the camera looks straight ahead, so that the opening stays in the middle and lib/tunnel.ts can fit it to the eye.
step, before = (1.2, 8) if tall else (.8, 12); count = round((L + before * step) / step) + 1
#            place, looks ahead, lens, to the right, up, picture moved sideways and up
keys = np.array([[-12, 8, 25, 0, 0, 0, 0], [0, 8, 25, 0, 0, 0, 0], [21, 9, 24, -.7, -.4, 0, 0], [36, 16, 25, -.3, -.4, 0, 0], [55, 9, 24, .2, -.3, 0, .1], [62, 9, 24, .2, -.3, 0, .12]]
    if tall else [[-12, 8, 21, 0, 0, 0, 0], [0, 8, 21, 0, 0, 0, 0], [21, 9, 19, -.9, -.5, 0, 0], [36, 16, 24, -.5, -.4, 0, 0], [55, 9, 20, .5, -.3, -.22, 0], [62, 9, 20, .6, -.3, -.25, 0]], float)
def curve(x, X, Y):
    """A smooth line through points that never overshoots them, flat at both ends."""
    h = np.diff(X); d = np.diff(Y) / h; m = np.zeros(len(X)); both = d[:-1] * d[1:] > 0; m[1:-1][both] = 2 * d[:-1][both] * d[1:][both] / (d[:-1][both] + d[1:][both])
    i = min(max(int(np.searchsorted(X, x)) - 1, 0), len(h) - 1); t = (x - X[i]) / h[i]
    return float((1 + 2 * t) * (1 - t) ** 2 * Y[i] + t * (1 - t) ** 2 * h[i] * m[i] + t * t * (3 - 2 * t) * Y[i + 1] - t * t * (1 - t) * h[i] * m[i + 1])
c = bpy.data.cameras.new('c'); c.sensor_fit = 'VERTICAL' if tall else 'HORIZONTAL'; c.clip_start = .02; o = bpy.data.objects.new('c', c); S.collection.objects.link(o); S.camera = o
os.makedirs(os.path.join(a.out, a.layout), exist_ok=True); places = []; only = [int(i) for i in a.only.split(',')] if a.only else range(count); head, sink = (9.2, -.55) if tall else (8.1, -.15)  # the height of the head's square picture in metres, and how low its middle hangs; it stands 2.04 m behind the end
def aim(i):
    s = (i - before) * step; look, c.lens, x, z, c.shift_x, c.shift_y = (curve(s, keys[:, 0], keys[:, k]) for k in range(1, 7)); eye, to = put(s, x, z), put(s + look, x * .4, z * .4)
    o.matrix_world = Matrix.Translation(eye) @ (to - eye).to_track_quat('-Z', 'Y').to_matrix().to_4x4(); bpy.context.view_layer.update(); return s
for i in range(count):
    aim(i); v = world_to_camera_view(S, o, put(L + 2.04, 0, sink)); places.append([round(v.x, 4), round(1 - v.y, 4), round(head * c.lens / 36 * (H / W if tall else 1) / max(v.z, .5), 4)] if v.z > 0 else [.5, .5, 0])
json.dump({'count': count, 'before': before, 'step': step, 'size': [960, 2080] if tall else [1920, 1080], 'lens': round(keys[0][2] / 36, 5), 'head': places}, open(os.path.join(a.out, a.layout + '.json'), 'w'))
for i in only:
    S.render.filepath = os.path.join(a.out, a.layout, '%03d.png' % i)
    if os.path.exists(S.render.filepath): continue
    aim(i); bpy.ops.render.render(write_still=True); print('FRAME', i, 'of', count, flush=True)
