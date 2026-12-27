"""Second set of scenes for render.py: one giant object in a room of one colour, with one small visitor.

render.py runs this file with its own helpers in scope, so start these scenes through render.py.
"""
import json
import os

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
TALL = bool(a.size) and int(a.size.split('x')[0]) < int(a.size.split('x')[1])
BLAZE, BONE, NIGHT = '#ff5210', '#efe9e1', '#0e0e10'
ease = lambda x: (lambda q: q * q * (3 - 2 * q))(np.clip(x, 0, 1))


def room(wall, floor=None, back=8., gloss=.16, env=.4, wall_rough=.6, ev=0.):
    """Floor and back wall in one colour; the HDRI only fills the shadows and gives lacquer something to reflect."""
    S.view_settings.exposure = ev
    box(0, 0, -.2, 200, 200, .2, mat('pool', floor or wall, rough=gloss, coat=.5), 0)
    if back is not None: box(0, back + .2, 0, 200, .4, 90, mat('wall', wall, rough=wall_rough), 0).name = 'wall'
    v = bpy.data.worlds.new('w'); S.world = v; v.use_nodes = True
    bg = next(x for x in v.node_tree.nodes if x.type == 'BACKGROUND'); bg.inputs['Strength'].default_value = env
    if a.hdri:
        t = v.node_tree.nodes.new('ShaderNodeTexEnvironment'); t.image = bpy.data.images.load(a.hdri); v.node_tree.links.new(t.outputs[0], bg.inputs[0])


def nodes_of(m):
    n, l = m.node_tree.nodes, m.node_tree.links; return n, l, next(x for x in n if x.type == 'BSDF_PRINCIPLED')


def height(m, socket, strength, dist):
    """Adds one more bump layer on top of whatever normal the material already has."""
    n, l, b = nodes_of(m); q = n.new('ShaderNodeBump'); q.inputs['Strength'].default_value = strength; q.inputs['Distance'].default_value = dist
    old = b.inputs['Normal'].links
    if old: l.new(old[0].from_socket, q.inputs['Normal'])
    l.new(socket, q.inputs['Height']); l.new(q.outputs[0], b.inputs['Normal'])
    if b.inputs['Coat Weight'].default_value: l.new(q.outputs[0], b.inputs['Coat Normal'])


def worn(m, lo, hi, scale=1.5, peel=0., peel_scale=40, dist=.004):
    """Hand-finished surface: roughness wanders between lo and hi, plus optional orange peel."""
    n, l, b = nodes_of(m); c = n.new('ShaderNodeTexCoord')
    t = n.new('ShaderNodeTexNoise'); t.inputs['Scale'].default_value = scale; t.inputs['Detail'].default_value = 9; t.inputs['Roughness'].default_value = .65
    r = n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = .35; r.inputs['From Max'].default_value = .65; r.inputs['To Min'].default_value = lo; r.inputs['To Max'].default_value = hi
    l.new(c.outputs['Object'], t.inputs['Vector']); l.new(t.outputs[0], r.inputs['Value']); l.new(r.outputs[0], b.inputs['Roughness'])
    if b.inputs['Coat Weight'].default_value: l.new(r.outputs[0], b.inputs['Coat Roughness'])
    if peel:
        k = n.new('ShaderNodeTexNoise'); k.inputs['Scale'].default_value = peel_scale; k.inputs['Detail'].default_value = 2
        l.new(c.outputs['Object'], k.inputs['Vector']); height(m, k.outputs[0], peel, dist)
    return m


def seams(m, pitch, width=.02, dist=.02, strength=.6):
    """Joints between moulded panels: a groove every pitch[i] units along object axis i (0 = none)."""
    n, l, b = nodes_of(m); c = n.new('ShaderNodeTexCoord'); x = n.new('ShaderNodeSeparateXYZ'); l.new(c.outputs['Object'], x.inputs[0]); last = None
    def math_(op, u, v=None, w=None):
        q = n.new('ShaderNodeMath'); q.operation = op
        for i, k in enumerate((u, v, w)):
            if k is None: continue
            if isinstance(k, (int, float)): q.inputs[i].default_value = k
            else: l.new(k, q.inputs[i])
        return q.outputs[0]
    for i, step in enumerate(pitch):
        if not step: continue
        d = math_('PINGPONG', math_('ADD', x.outputs[i], step * .37), step / 2)
        g = math_('MINIMUM', math_('DIVIDE', d, width), 1.); last = g if last is None else math_('MINIMUM', last, g)
    height(m, last, strength, dist); return m


def strip(loc, target, w, h, watts, color=(1, 1, 1), roll=0., soft=.5, diffuse=True):
    """A lamp behind cloth: bright core, soft ends, no hard rectangle in the reflections."""
    m = bpy.data.materials.new('lamp'); m.use_nodes = True; n, l = m.node_tree.nodes, m.node_tree.links; n.clear()
    c = n.new('ShaderNodeTexCoord'); x = n.new('ShaderNodeSeparateXYZ'); l.new(c.outputs['Generated'], x.inputs[0]); f = None
    for i in (0, 1):
        q = n.new('ShaderNodeMath'); q.operation = 'PINGPONG'; q.inputs[1].default_value = .5; l.new(x.outputs[i], q.inputs[0])
        r = n.new('ShaderNodeMapRange'); r.interpolation_type = 'SMOOTHERSTEP'; r.inputs['From Max'].default_value = soft; l.new(q.outputs[0], r.inputs['Value'])
        if f is None: f = r.outputs[0]
        else: k = n.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; l.new(f, k.inputs[0]); l.new(r.outputs[0], k.inputs[1]); f = k.outputs[0]
    g = n.new('ShaderNodeNewGeometry'); z = n.new('ShaderNodeMath'); z.operation = 'SUBTRACT'; z.inputs[0].default_value = 1; l.new(g.outputs['Backfacing'], z.inputs[1])
    k = n.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; l.new(f, k.inputs[0]); l.new(z.outputs[0], k.inputs[1])
    s_ = n.new('ShaderNodeMath'); s_.operation = 'MULTIPLY'; s_.inputs[1].default_value = watts / (w * h * math.pi) / .3; l.new(k.outputs[0], s_.inputs[0])
    e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = (*color, 1); l.new(s_.outputs[0], e.inputs[1]); o_ = n.new('ShaderNodeOutputMaterial'); l.new(e.outputs[0], o_.inputs[0])
    o = mesh('strip', [(-w / 2, -h / 2, 0), (w / 2, -h / 2, 0), (w / 2, h / 2, 0), (-w / 2, h / 2, 0)], [(3, 2, 1, 0)], m, False)
    o.matrix_world = Matrix.Translation(loc) @ (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_matrix().to_4x4() @ Matrix.Rotation(roll, 4, 'Z')
    o.visible_camera = False; o.visible_shadow = False; o.visible_diffuse = diffuse; return o


def grain(m, scale, dark, lo, hi, cells=False):
    """Material that is not one flat colour: noise (or crystal cells) stretched by `scale` runs between `dark` and the base colour."""
    n, l, b = nodes_of(m); c = n.new('ShaderNodeTexCoord'); p = n.new('ShaderNodeMapping'); p.inputs['Scale'].default_value = scale; l.new(c.outputs['Object'], p.inputs[0])
    t = n.new('ShaderNodeTexVoronoi' if cells else 'ShaderNodeTexNoise'); l.new(p.outputs[0], t.inputs['Vector']); r = n.new('ShaderNodeMapRange'); q = n.new('ShaderNodeMapRange'); k = n.new('ShaderNodeMix'); k.data_type = 'RGBA'
    if cells: s = n.new('ShaderNodeSeparateColor'); l.new(t.outputs['Color'], s.inputs[0]); f = s.outputs[0]
    else: t.inputs['Detail'].default_value = 5; r.inputs['From Min'].default_value, r.inputs['From Max'].default_value = .32, .62; l.new(t.outputs[0], r.inputs[0]); f = r.outputs[0]
    q.inputs['To Min'].default_value, q.inputs['To Max'].default_value = lo, hi; l.new(f, q.inputs[0]); l.new(q.outputs[0], b.inputs['Roughness'])
    k.inputs[6].default_value = lin(dark); k.inputs[7].default_value = b.inputs['Base Color'].default_value; l.new(f, k.inputs[0]); l.new(k.outputs[2], b.inputs['Base Color']); return m


def layered(m, pitch, glue):
    """Plywood: dark veneers along object y, only on the sawn edges."""
    n, l, b = nodes_of(m); old = b.inputs['Base Color'].links[0].from_socket; f = None
    for node, out, axis, rule in (('ShaderNodeTexCoord', 'Object', 1, lambda q: (setattr(q, 'operation', 'PINGPONG'), setattr(q.inputs[1], 'default_value', pitch / 2))), ('ShaderNodeNewGeometry', 'Normal', 1, lambda q: setattr(q, 'operation', 'ABSOLUTE'))):
        c = n.new(node); x = n.new('ShaderNodeSeparateXYZ'); l.new(c.outputs[out], x.inputs[0]); q = n.new('ShaderNodeMath'); rule(q); l.new(x.outputs[axis], q.inputs[0])
        g = n.new('ShaderNodeMath'); g.operation = 'LESS_THAN'; g.inputs[1].default_value = pitch * .2 if f is None else .5; l.new(q.outputs[0], g.inputs[0])
        if f is None: f = g.outputs[0]
        else: k = n.new('ShaderNodeMath'); k.operation = 'MULTIPLY'; l.new(f, k.inputs[0]); l.new(g.outputs[0], k.inputs[1]); f = k.outputs[0]
    k = n.new('ShaderNodeMix'); k.data_type = 'RGBA'; l.new(f, k.inputs[0]); l.new(old, k.inputs[6]); k.inputs[7].default_value = lin(glue); l.new(k.outputs[2], b.inputs['Base Color']); return m


# --- opening scene -------------------------------------------------------------------------------
# The page draws the irises itself, so that they can follow the visitor. It needs three layers of the
# same view: white eyeballs, black eyeballs (only reflections) and closed lids. lib/eyes.json holds the
# position, size and lid angles of every eye for both this file and components/eye-wall.tsx.

def matt_in_reflections(m):
    """The floor shines for the camera, but is dark matt paint in anything that mirrors it: pupils stay black."""
    n, l, b = nodes_of(m); out = next(x for x in n if x.type == 'OUTPUT_MATERIAL')
    path, dull, mix = n.new('ShaderNodeLightPath'), n.new('ShaderNodeBsdfDiffuse'), n.new('ShaderNodeMixShader')
    dull.inputs['Color'].default_value = [c * .3 for c in b.inputs['Base Color'].default_value[:3]] + [1]
    l.new(path.outputs['Is Glossy Ray'], mix.inputs[0]); l.new(b.outputs[0], mix.inputs[1]); l.new(dull.outputs[0], mix.inputs[2]); l.new(mix.outputs[0], out.inputs['Surface'])


def eyes(mode='open'):
    room(BONE, back=.35, env=.26, wall_rough=.55); matt_in_reflections(bpy.data.materials['pool'])
    ball_ = mat('eyeball', '#050505' if mode == 'black' else '#f8f4ee', rough=.04, coat=1); lid = mat('lid', BONE, rough=.3, coat=.45)
    iris = mat('iris', BLAZE, rough=.04, coat=1); pupil = mat('pupil', '#040404', rough=.03, coat=1)
    arc = lambda t0, t1, r: [(r * math.sin(t) + 1e-4, r * math.cos(t)) for t in np.linspace(t0, t1, 64)][::-1]
    for x, z, r, up, low in json.load(open(os.path.join(ROOT, 'lib', 'eyes.json')))['tall' if TALL else 'wide']:
        c = Vector((x, .3, z)); parts = [revolve('ball', arc(.55 if mode == 'full' else 0, math.pi, r), ball_, 128)]
        if mode == 'full': parts += [revolve('iris', arc(.25, .55, r), iris, 128), revolve('pupil', arc(0, .25, r), pupil, 96)]
        q = (Vector((.2, -7, 1.1)) - c).normalized().to_track_quat('Z', 'Y').to_matrix().to_4x4(); group(parts, Matrix.Translation(c) @ q)
        if mode in ('shut', 'figure'): up = -low + .02
        for turn in (-up, math.pi + low):
            o = revolve('lid', arc(0, math.pi / 2, r * 1.05), lid, 128); mod(o, 'SOLIDIFY', thickness=.05 * r, offset=1); mod(o, 'BEVEL', width=.018 * r, segments=3, limit_method='ANGLE')
            o.matrix_world = Matrix.Translation(c) @ Matrix.Rotation(turn, 4, 'X')
    # The one light in the eyes is the round lamp that lib/eye-wall.ts draws live. No lamp shows in these reflections.
    light((-11, -7, 12), 2.2, 2300, target=(0, 0, 2.5)); light((9, -10, 4), 5, 240, target=(0, 0, 3)); S.world.cycles_visibility.glossy = False
    for lamp in S.collection.objects:
        if lamp.type == 'LIGHT': lamp.visible_glossy = False
    if mode != 'shut': visitor(.2 if TALL else -2.4, -4.2, 1.2, INK, 2.85)
    camera((.2, -19, 1.7), (.2, 0, 1.7), 32, (3000, 1250), shift=(0, .108))


def eyes_white(): eyes()
def eyes_black(): eyes('black')
def eyes_figure(): eyes('figure')  # Closed lids with the visitor: next to eyes_shut this gives the visitor's outline.
def eyes_shut(): eyes('shut')
def eyes_full(): eyes('full')


# --- services ------------------------------------------------------------------------------------

def step_out(o, length):
    """One calm stride for the elephant scan, which has no rig: T moves the body, every foot stands still until its turn.

    The scan looks along -x. A leg is a line from the sole to the height of the elbow; its pull fades out towards the hip.
    The body lowers a little at the start, so that the back clears the top of the shop window.
    """
    if not T: return
    legs = (((3.15, .08), (2.89, 0), 0), ((.44, .06), (.21, 0), .24), ((-1.77, .54), (-1.39, .63), .48), ((1.72, 1.13), (1.57, 1.13), .72))
    V = np.array([v.co[:] for v in o.data.vertices]); z = V[:, 2]; h = np.clip((z - .3) / 1.2, 0, 1.6)[:, None]
    near = np.stack([np.linalg.norm(V[:, :2] - (np.array(p) * (1 - h) + np.array(q) * h), axis=1) for p, q, _ in legs])
    near = np.exp((near.min(0) - near) / .06); near /= near.sum(0); hold = 1 - ease((z - .35) / 2.35); move = np.zeros_like(V)
    for w, (_, _, start) in zip(near, legs):
        u = np.clip((T - start) / .28, 0, 1); up = math.sin(math.pi * u)
        move[:, 0] += w * (hold * (T - ease(u)) * length - .22 * up * np.sin(np.clip(z / 2.4, 0, 1) * math.pi)); move[:, 2] += w * hold * .3 * up
    move[:, 2] -= .34 * ease(T / .4) * (1 - hold)
    o.data.vertices.foreach_set('co', (V + move).ravel()); o.data.update(); o.location += o.rotation_euler.to_matrix() @ Vector((-length * T, 0, 0))


def elephant():
    """RETAIL. An elephant far too big for its shop: the trunk is already outside. T: it takes one step into the street."""
    room(BONE, '#dcd2c4', back=None, env=.12, gloss=.14); wall = mat('facade', BONE, rough=.6); shop = mat('shop', BLAZE, rough=.7); W, H, D = 8.4, 5.2, 6.4
    for x in (-1, 1): box(x * (W / 2 + 30), .25, 0, 60, .5, 40, wall, 0); box(x * (W / 2 + .4), D / 2 + .5, 0, .8, D, H + .3, shop, 0)
    box(0, .25, H, W, .5, 40, wall, 0); box(0, D + .4, 0, W + .4, .2, H + .4, shop, 0); box(0, D / 2 + .5, H + .1, W + 1, D, .2, shop, 0); box(0, D / 2 + .5, 0, W, D, .02, shop, 0)
    o = figure('carved_wooden_elephant', seams(worn(mat('gelcoat', '#f1ebe1', rough=.36, coat=.3), .28, .46, .8, .1, 22, .008), (2.1, 0, 1.9), .014, .012), 6.1); mod(o, 'SMOOTH', factor=.5, iterations=5); mod(o, 'SUBSURF', levels=2, render_levels=2)
    place(o, (.1, 1.35, -.1), (0, 0, 2.12)); step_out(o, 1.3)
    S.world.cycles_visibility.glossy = False; worn(bpy.data.materials['pool'], .3, .55, .5); seams(bpy.data.materials['pool'], (3, 3, 0), .012, .01); worn(wall, .6, .8, 1, .25, 6, .02)
    for x in (-2.4, 0, 2.4): strip((x, 3.4, H - .06), (x, 3.4, 0), .12, 5.2, 14, (1, .93, .84), soft=.06)
    d = bpy.data.lights.new('sun', 'SUN'); d.energy = 4.2; d.angle = math.radians(1.6); d.color = (1, .95, .88); q = bpy.data.objects.new('sun', d); S.collection.objects.link(q); q.rotation_euler = Vector((.78, .34, -.5)).to_track_quat('-Z', 'Y').to_euler()
    # The visitor walks up to it. On the tall crop he starts outside the frame and comes in.
    way, steps = 2.16, 7; far = min(T / .85, 1); swing = 1 - 2 * abs((far * steps + 1) % 2 - 1)
    person(-5.6 + way * far * math.sin(2.2), -2.4 - way * far * math.cos(2.2), 1.2, INK, 2.2, swing * (.09 + (way / steps / 2.4 - .09) * ease(far * 6)))
    camera((-3.2, -17, 1.6), (-.2, 0, 1.6), 36, (2400, 1350), shift=(0, .11))


def sleeper():
    """CREATIVE. A face lies in the floor like a mountain range. T lifts it, as if it hears someone."""
    room(BLAZE, '#ff4a08', back=16, env=.16, gloss=.12)
    h, sink, roll = 23., .128, 18
    S.world.cycles_visibility.glossy = False; pool = worn(bpy.data.materials['pool'], .34, .44, .6); pool.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = 0; pool.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0
    skin = seams(worn(mat('satin', '#ff4c08', rough=.4, coat=.12), .36, .52, .5, .12, 9, .02), (0, 3.4, 2.6), .03, .03)
    o = figure('marble_bust_01', skin, h * .57, .43, .35, refine=True); mod(o, 'SMOOTH', factor=.5, iterations=3)
    R = Matrix.Rotation(math.radians(roll), 4, 'X') @ Matrix.Rotation(math.radians(90), 4, 'Z') @ Matrix.Rotation(math.radians(-90), 4, 'X')
    top = max((R @ v.co).z for v in o.data.vertices); lie = Matrix.Translation((1.4 + h * .32, 0, (.258 - sink) * h - top)) @ R
    # The neck stays under the floor and is the hinge. The light stays where it is, so it travels along the profile as the head comes up.
    neck = Matrix.Translation((6.8, 0, 0)); o.matrix_world = neck @ Matrix.Rotation(math.radians(14) * T, 4, 'Y') @ neck.inverted() @ lie
    strip((1, 8.5, 14), (1, -4, 0), 26, 2.2, 4800, (1, .95, .88)); light((-13, -1, 9), 2.5, 1350, target=(-3, 16, 3)); wash = S.collection.objects[-1]; wash.visible_glossy = False; wash.data.spread = math.radians(110); strip((-15, -9, 5), (1, 0, 1), 3, 9, 500, (1, .95, .88))
    person(-4.6, -3.4, .85, INK, 1.3)
    camera((0, -21, 1.6), (0, 0, 1.6), 40, (2400, 1350), shift=(0, .1))


def lion():
    """CNC. Half a lion, still caught in the terraces of its roughing pass. T: the finishing pass comes down, layer by layer."""
    import trimesh, bmesh
    foam = mat('foam', '#ece5da', rough=.7); o = figure('lion_head', foam, 3.0, 0, .6, whole=True); t = solid(o); step, x0, layers = .05, .1, []
    front = round(3.0 * (1 - T) / step) * step
    for z in np.arange(step / 2, 3.0, step):
        if z > front: break
        s = t.section(plane_origin=(0, 0, z), plane_normal=(0, 0, 1))
        if not s: continue
        f, M = s.to_2D()
        for q in [q.buffer(.035).simplify(.003) for q in f.polygons_full]:
            for part in getattr(q, 'geoms', [q]):
                e = trimesh.creation.extrude_polygon(part, step); e.apply_transform(M); e.apply_translation((0, 0, z - step / 2 - e.bounds[0, 2])); layers.append(e)
    both = [(o, 1)]
    if layers: m = trimesh.util.concatenate(layers); both.append((mesh('rough', m.vertices, [tuple(map(int, q)) for q in m.faces], foam, False), -1))
    for q, side in both:
        bm = bmesh.new(); bm.from_mesh(q.data); cut = lambda co, no, **k: bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=co, plane_no=no, **k)
        cut((x0 + side * .02, 0, 0), (side, 0, 0), clear_outer=not (T and side > 0))
        if T and side > 0:
            cut((0, 0, front), (0, 0, 1)); gone = [k for k in bm.faces if (c := k.calc_center_median()).x > x0 + .02 and c.z < front]
            bmesh.ops.delete(bm, geom=gone, context='FACES')
        bm.to_mesh(q.data)
    if T: cutter(t, front, x0, 2.6 * (1 - ease(T / .07) + ease((T - .9) / .1)))
    room('#ddd4c7', back=3.4, env=.14); light((6.5, -1.6, 4.2), .8, 900, (1, .96, .9), target=(0, 0, 1.6)); light((-6, -7, 3), 4, 170, target=(0, 0, 1.6))
    camera((-1.0, -9.4, 1.9), (.2, 0, 1.62), 98, (1200, 1500))


def cutter(t, front, x0, away):
    """A ball-nose cutter in an orange spindle. Its tip follows the outline of mesh t at height `front`, on the side that faces the tool.

    It leans towards the key light, so that its shadow stays small and does not sweep over the face."""
    a_ = Vector((.74, -.64, .2)).normalized(); out = np.array([a_.x, a_.y]) / math.hypot(a_.x, a_.y); side = np.array([-out[1], out[0]]); rows = []
    for z in np.arange(.1, 2.95, .05):
        s = t.section(plane_origin=(0, 0, z), plane_normal=(0, 0, 1)); p = np.concatenate([even(q[:, :2]) for q in s.discrete]); p = p[(p[:, 0] > x0 + .1) & (p[:, 0] < .8)]
        if len(p): rows.append((z, p, (p @ side)[(p @ out).argmax()]))
    zs = np.array([r[0] for r in rows]); w = np.exp(-((zs - front) / .3) ** 2 / 2); u = (w * [r[2] for r in rows]).sum() / w.sum()
    p = rows[abs(zs - front).argmin()][1]; d = abs(p @ side - u); tip = (p[d < d.min() + .04] @ out).max() + .03; q = out * tip + side * u
    steel, black = mat('tool', '#c9cbcc', metal=1, rough=.22), mat('collet', '#17181a', rough=.35, coat=.3); r = .042
    parts = [revolve('mill', [(r * math.sin(k) + 1e-4, r - r * math.cos(k)) for k in np.linspace(0, math.pi / 2, 12)] + [(r, .3), (.001, .3)], steel, 48),
             revolve('collet', [(.001, .2), (.07, .2), (.08, .21), (.11, .36), (.11, .42), (.001, .42)], black, 64),
             revolve('spindle', [(.001, .4), (.12, .4), (.142, .422), (.142, 2.6), (.001, 2.6)], mat('spindle', BLAZE, rough=.35, coat=.4), 96)]
    group(parts, Matrix.Translation(Vector((*q, max(front, .06))) + a_ * away) @ a_.to_track_quat('Z', 'Y').to_matrix().to_4x4())


def even(q, pitch=.01):
    """Points at a regular pitch along a polyline."""
    at = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]; k = np.arange(0, at[-1], pitch); return np.c_[np.interp(k, at, q[:, 0]), np.interp(k, at, q[:, 1])]


def contour():
    """MODELLING. A horse that only exists as glowing contour lines."""
    room(NIGHT, '#0b0b0d', back=7, env=.05, gloss=.12)
    o = figure('horse_statue_01', mat('solid', BLAZE, rough=.3, coat=.6), 4.2, 0, 0); t = solid(o); bpy.data.objects.remove(o)
    lines = ribs(t, 2, .052, least=.06, spacing=.012)
    if T:
        # The horse turns towards the visitor, slice by slice: the head leads, the plinth follows last.
        lo, hi = t.bounds[:, 2]; base = np.concatenate([q for q in lines if q[0, 2] < lo + .3]); c = (base.min(0) + base.max(0))[:2] / 2; lag = .45
        for q in lines:
            u = min(1., max(0., T * (1 + lag) - lag * (hi - q[0, 2]) / (hi - lo))); w = math.radians(42) * u * u * (3 - 2 * u)
            x, y = (q[:, :2] - c).T; q[:, 0] = c[0] + x * math.cos(w) - y * math.sin(w); q[:, 1] = c[1] + x * math.sin(w) + y * math.cos(w)
    tubes('lines', lines, .0085, mat('neon', '#ff4a08', emit=1.05))
    light((-5, -5, 7), 2, 120, target=(0, 0, 2)); person(-2.35, -.7, 1.0, mat('dusk', '#55555c', rough=.4), 1.0)
    camera((-.3, -12, 1.4), (-.15, 0, 1.4), 58, (1200, 1500), shift=(0, .11))


def peel(o, wire):
    """The glaze disappears from the ears down and leaves the wire model, with the real square behind it.

    T is the share that is gone. LAYER=height renders the height of the glazed surface as a linear grey
    (black is not the cat, white is the ear tips), so that the page can move the cut itself between T=0 and T=1.
    With Z = the height layer through a 5 pixel maximum filter, 0..1, the share of the T=1 picture in a pixel is
    Z > .01 ? clamp((Z - (1 - T) * 1.02) / .012 + 1, 0, 1) : T, and 0 everywhere at T=0. Save the height layer lossless.
    """
    def cut(m, below):
        """Hides a material above or below the cut; returns its nodes."""
        n, l = m.node_tree.nodes, m.node_tree.links; out = next(x for x in n if x.type == 'OUTPUT_MATERIAL'); old = out.inputs[0].links[0].from_socket
        g = n.new('ShaderNodeNewGeometry'); x = n.new('ShaderNodeSeparateXYZ'); l.new(g.outputs['Position'], x.inputs[0])
        q = n.new('ShaderNodeMath'); q.operation = 'LESS_THAN' if below else 'GREATER_THAN'; q.inputs[1].default_value = top * (1 - T); l.new(x.outputs[2], q.inputs[0])
        k = n.new('ShaderNodeMixShader'); l.new(q.outputs[0], k.inputs[0]); l.new(n.new('ShaderNodeBsdfTransparent').outputs[0], k.inputs[1]); l.new(old, k.inputs[2]); l.new(k.outputs[0], out.inputs[0]); return n, l, g, x
    top = max(v.co.z for v in o.data.vertices)
    if os.environ.get('LAYER') == 'height':
        S.view_settings.view_transform = 'Raw'; S.cycles.use_denoising = False; S.render.image_settings.color_mode = 'BW'; S.world.node_tree.nodes['Background'].inputs[1].default_value = 0
        m = o.data.materials[0]; n, l = m.node_tree.nodes, m.node_tree.links; g = n.new('ShaderNodeNewGeometry'); x = n.new('ShaderNodeSeparateXYZ'); r = n.new('ShaderNodeMapRange'); e = n.new('ShaderNodeEmission')
        r.inputs['From Max'].default_value = top; r.inputs['To Min'].default_value = .02; l.new(g.outputs['Position'], x.inputs[0]); l.new(x.outputs[2], r.inputs['Value']); l.new(r.outputs[0], e.inputs[1]); l.new(e.outputs[0], next(x for x in n if x.type == 'OUTPUT_MATERIAL').inputs[0]); o.visible_diffuse = o.visible_glossy = False; return
    cut(o.data.materials[0], True); S.cycles.transparent_max_bounces = 24
    # An even mesh of quads, drawn as a modeller sees it: only the lines on the near side, with hidden lines removed.
    from mathutils.bvhtree import BVHTree
    wire.data = o.data.copy(); wire.modifiers.clear(); S.collection.objects.link(wire); mod(wire, 'REMESH', mode='VOXEL', voxel_size=.06); bpy.context.view_layer.update()
    wire.data = bpy.data.meshes.new_from_object(wire.evaluated_get(bpy.context.evaluated_depsgraph_get())); wire.modifiers.clear()
    bpy.context.view_layer.objects.active = wire; wire.select_set(True); bpy.ops.object.quadriflow_remesh(target_faces=3400, seed=1); wire.select_set(False)
    mod(wire, 'SHRINKWRAP', target=o); wire.matrix_basis = o.matrix_basis; bpy.context.view_layer.update(); wire.data = bpy.data.meshes.new_from_object(wire.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    P = o.matrix_basis; m = wire.data; V = [P @ v.co for v in m.vertices]; F = [tuple(f.vertices) for f in m.polygons]; tree = BVHTree.FromPolygons(V, F); eye = Vector((0, 0, 1.6)); lines = []
    N = [P.to_3x3() @ v.normal for v in m.vertices]
    for e in m.edges:
        p, q = e.vertices; c = (V[p] + V[q]) / 2; k = (N[p] + N[q]).normalized(); d = (eye - c).normalized()
        if k.dot(d) > -.05 and tree.ray_cast(c + k * .06 + d * .06, d, 40)[0] is None: lines.append([V[p], V[q]])
    bpy.data.objects.remove(wire); m = mat('wire', BLAZE); n, l = m.node_tree.nodes, m.node_tree.links; e = n.new('ShaderNodeEmission'); e.inputs[0].default_value = lin(BLAZE); l.new(e.outputs[0], next(x for x in n if x.type == 'OUTPUT_MATERIAL').inputs[0])
    cut(m, False); tubes('wire', lines, .015, m).visible_shadow = False


def square():
    """VISUALISATION. The cat, twelve metres tall, in a real square."""
    S.view_settings.exposure = 0
    v = bpy.data.worlds.new('w'); S.world = v; v.use_nodes = True; n, l = v.node_tree.nodes, v.node_tree.links; bg = next(x for x in n if x.type == 'BACKGROUND')
    t = n.new('ShaderNodeTexEnvironment'); t.image = bpy.data.images.load(a.hdri); q = n.new('ShaderNodeMapping'); k = n.new('ShaderNodeTexCoord'); q.inputs['Rotation'].default_value[2] = math.radians(float(os.environ.get('TURN', 176)))
    l.new(k.outputs['Generated'], q.inputs[0]); l.new(q.outputs[0], t.inputs[0]); l.new(t.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = float(os.environ.get('SKY', .62))
    o = figure('concrete_cat_statue', mat('glaze', '#e04206', rough=.42, coat=.15), 11); wire = o.copy(); mod(o, 'SUBSURF', levels=1, render_levels=1); place(o, (0, 18.5, 0), (0, 0, -.35))
    if T or os.environ.get('LAYER'): peel(o, wire)
    g = box(0, 20, -.1, 120, 120, .1, WHITE, 0); g.is_shadow_catcher = True; person(-3.6, 12, 1.75, INK, 1.2)
    camera((0, 0, 1.6), (0, 20, 1.6), 26, (1200, 1500), shift=(0, .12))


def city():
    """INDUSTRY. The scale model seen from its own street."""
    room('#e6dfd4', back=60, env=.75, gloss=.5); white = mat('card', '#ece6dc', rough=.75); rng = random.Random(12)
    for i in range(-6, 7):
        for j in range(0, 9):
            if i == 0: continue
            x = i * 2.6 + (.5 if i > 0 else -.5); y = j * 3.1; h = rng.choice((1.6, 2.4, 3.2, 4.4)) * (1 + .04 * j); w, d = rng.uniform(1.7, 2.2), rng.uniform(1.8, 2.5)
            tower = (i, j) == (1, 2); m = mat('tower', BLAZE, rough=.35, coat=.4) if tower else white; h = 16 if tower else h; k = int(h / .4)
            for f in range(k):
                floor = box(x, y, f * .4, w, d, .3, m, .01), box(x, y, f * .4 + .3, w - .16, d - .16, .1, m, 0)
                # The tower is a stack of loose floors: every floor turns a little further than the one below.
                if tower and T:
                    for q in floor: q.matrix_world = Matrix.Translation((x, y, 0)) @ Matrix.Rotation(math.radians(3) * f * T, 4, 'Z') @ Matrix.Translation((-x, -y, 0))
    for j in range(8): ball(-.95 + (j % 2) * 1.9, j * 2.7 - 1.5, .42, .3, white); box(-.95 + (j % 2) * 1.9, j * 2.7 - 1.5, 0, .05, .05, .3, white, 0)
    light((-26, -8, 13), 3, 10500, (1, .9, .78), target=(0, 8, 1)); person(-.15, -.6, .62, INK, .4)
    camera((-.25, -7.2, .75), (.25, 8, .75), 30, (1200, 1300), shift=(0, .2), fstop=0)


def rotor():
    """TECHNICAL. The impeller so close that the blades become architecture. T turns it by one blade: 1 is the same picture as 0, so leave 1 out of a loop."""
    room(NIGHT, back=12, env=.55); S.world.cycles_visibility.glossy = False; blade = worn(mat('blade', '#c9cbce', metal=1, rough=.3, layers=9), .24, .4, 3); next(x for x in blade.node_tree.nodes if x.type == 'BUMP').inputs['Strength'].default_value = .14; parts = impeller(blade); cap = worn(mat('cone', '#f03a00', rough=.4, layers=30), .3, .42, 4); next(x for x in cap.node_tree.nodes if x.type == 'BUMP').inputs['Strength'].default_value = .07; cone = revolve('cone', [(.3 * math.sin(t) ** .8 + .001, 1.4 + .62 * math.cos(t)) for t in np.linspace(0, math.pi / 2, 90)] + [(.3, 1.27), (.001, 1.27)], cap, 128)
    group(parts + [cone], Matrix.Translation((.9, 0, .2)) @ Matrix.Rotation(-.35, 4, 'Y') @ Matrix.Rotation(.75, 4, 'X') @ Matrix.Scale(1.9, 4))
    # Hub and cone are round, so only the blades turn. The hand finish hangs in space instead of on the metal; that closes the loop.
    rest = parts[0].parent
    for m in (blade, cap):
        for x in m.node_tree.nodes:
            if x.type == 'TEX_COORD': x.object = rest
    for o in parts[1:]: o.rotation_euler.z = -TAU / 9 * T
    strip((-4.5, 1, 7), (1, 0, 1), 9, 3.2, 1500, roll=.5); strip((-7, -7, 1.5), (1, 0, 1), 1.2, 8, 420); strip((7.5, 1.5, 3), (1, 0, 1), 1, 7, 260, (1, .78, .62))
    camera((-.6, -8.6, 2.5), (.9, 0, 1.5), 50, (2400, 1350), shift=(0, .06))


# --- light, sound and electronics ----------------------------------------------------------------
# One giant octopus arm. Every sucker is a ring of 24 LEDs behind opal glass around a loudspeaker; large and low at the foot,
# small and high at the tip. As a service image it is half finished: the steel, the loom and the boards are still open, and T
# closes the arm from the arch to the tip. The homepage plays the lamps live and needs the finished arm in layers:
#   LAYER=off        the arm without its own light, ordinary colours
#   LAYER=lamps0..3  only the lamps on neutral grey, three groups in R, G and B, stored as the square root of linear light.
#                    A lamp at full power is .35 in linear light, so that nothing clips.
#   JSON=file        writes [x, y, radius, place along the arm, group, minor / major axis, angle of the minor axis] per lamp

def fuse(name, objs):
    """Many small parts become one mesh with all its materials, so that ninety copies cost nothing."""
    bpy.context.view_layer.update(); bpy.ops.object.select_all(action='DESELECT')
    for o in objs: o.select_set(True)
    bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.convert(target='MESH'); bpy.ops.object.join()
    o = bpy.context.view_layer.objects.active; o.name = name; o.select_set(False); return o


def arm():
    layer = os.environ.get('LAYER', ''); atlas = layer.startswith('lamps'); tall = TALL and bool(layer)
    tint = lambda c: c if not atlas else '#' + c[1:3] * 3  # the layers carry the red of every material: that is what orange light meets
    room(tint('#3b3430'), tint('#322e2c'), back=9, env=0 if atlas else .07, gloss=.2)
    worn(bpy.data.materials['pool'], .22, .38, .5); S.world.cycles_visibility.glossy = False
    if atlas: S.view_settings.view_transform = 'Raw'; S.view_settings.gamma = 2
    elif layer: S.view_settings.view_transform = 'Standard'
    skin = worn(mat('gelcoat', tint('#f0e8dd'), rough=.42, coat=.2), .34, .52, .9, .16, 16, .01)
    steel = mat('primer', '#d3d1cc', rough=.5, coat=.1); rail = mat('zinc', '#c3c6c8', metal=.85, rough=.42)
    rubber = mat('rubber', tint('#141415'), rough=.55); grey = mat('jacket', '#8b8d8f', rough=.5); orange = mat('data', BLAZE, rough=.45); tie = mat('tie', '#e9e6df', rough=.5)
    pulp = mat('pulp', tint('#a39d95'), rough=.9, noise=60); lens = mat('opal', tint('#756c63'), rough=.4, coat=.2)

    # Centre line: a heading that turns slowly and then ever faster, like a real arm that curls up.
    n, L = 900, 14.5; u = np.linspace(0, 1, n); s = u * L; h = np.radians(72 + 175 * u ** 1.15 + 400 * u ** 4.5); mid = (h[1:] + h[:-1]) / 2
    X = np.stack([(1.55 if tall else 2.75) + np.r_[0, np.cumsum(np.cos(mid) * L / (n - 1))], 1.1 - 1.1 * ease(u * 1.5) - .55 * np.clip(u - .62, 0, 1) / .38, -.6 + np.r_[0, np.cumsum(np.sin(mid) * L / (n - 1))]], -1)
    r = 1.05 - u ** .82; t = np.gradient(X, axis=0); t /= np.linalg.norm(t, axis=1)[:, None]
    inner = np.stack([-t[:, 2], 0 * h, t[:, 0]], -1); phi = np.radians(14 + 34 * ease(u * 1.6))[:, None]
    q = np.cos(phi) * np.array([0, -1, 0]) + np.sin(phi) * inner; q -= (q * t).sum(1)[:, None] * t; q /= np.linalg.norm(q, axis=1)[:, None]; side = np.cross(q, t)
    on = lambda A, at: np.array([np.interp(at, s, A[:, i]) for i in range(3)])  # any of these at a length along the arm
    spot = lambda at, a_, b_: on(X, at) + np.interp(at, s, r) * (a_ * on(q, at) + b_ * on(side, at))  # a: towards the suckers, b: sideways, in radii
    edge = L if layer else L * (.42 + .665 * T)  # so far reaches the skin

    # Skin: round at the back, flat where the suckers sit. Every 1.45 m a joint, because it travels in ten pieces.
    k = 128; a_ = np.linspace(0, TAU, k, endpoint=False); c, d = np.cos(a_), np.sin(a_); flat = np.where(c > 0, .74, 1.)
    joint = np.ones(n)
    for j in range(1, 10): joint[np.abs(s - 1.45 * j - .5).argmin()] = .982
    P = X[:, None] + (r * joint)[:, None, None] * ((c * flat)[None, :, None] * q[:, None] + d[None, :, None] * side[:, None])
    if edge < L: j = int((s < edge).sum()); f = (edge - s[j - 1]) / (s[j] - s[j - 1]); P = np.r_[P[:j], (P[j - 1] * (1 - f) + P[j] * f)[None]]
    o = grid('arm', P, skin, wrap_v=True)
    if edge < L: mod(o, 'SOLIDIFY', thickness=.05, offset=-1)
    else: ball(*X[-1], r[-1], skin, 24)

    # --- one sucker of radius 1 that looks along +z
    m, l, b = nodes_of(lens); info, led, mul, ray, power, hue = (m.new('ShaderNode' + w) for w in ('ObjectInfo', 'Attribute', 'VectorMath', 'LightPath', 'Math', 'Mix'))
    led.attribute_name = 'led'; mul.operation = 'SCALE'; l.new(info.outputs['Color'], mul.inputs[0]); l.new(led.outputs['Fac'], mul.inputs['Scale'])
    # The opal itself stays the orange of the brand. What it throws is stronger, and a little more yellow: on a white skin in white light pure #ff5210 turns pink.
    hue.data_type = 'RGBA'; hue.blend_type = 'ADD'; l.new(ray.outputs['Is Camera Ray'], hue.inputs[0]); hue.inputs[6].default_value = (1, 1, 1, 1) if atlas else (1, 1.55, 0, 1); hue.inputs[7].default_value = (0, 0, 0, 0) if atlas else (0, -.55, 1, 0)
    pair = m.new('ShaderNodeVectorMath'); pair.operation = 'MULTIPLY'; l.new(mul.outputs[0], pair.inputs[0]); l.new(hue.outputs[2], pair.inputs[1]); l.new(pair.outputs[0], b.inputs['Emission Color'])
    power.operation = 'MULTIPLY_ADD'; throw = 26 if atlas else 12; power.inputs[1].default_value = 1 - throw; power.inputs[2].default_value = throw; l.new(ray.outputs['Is Camera Ray'], power.inputs[0]); l.new(power.outputs[0], b.inputs['Emission Strength'])
    if not layer:  # A lamp that burns does not show the white of its own glass; the homepage does the same in its shader.
        dim = m.new('ShaderNodeMix'); dim.data_type = 'RGBA'; dim.inputs[6].default_value = b.inputs['Base Color'].default_value; dim.inputs[7].default_value = (0, 0, 0, 1)
        l.new(info.outputs['Alpha'], dim.inputs[0]); l.new(dim.outputs[2], b.inputs['Base Color'])
    lip = revolve('lip', [(.86, -.9), (.93, -.35), (1.02, .0), (1.05, .12), (1.02, .22), (.94, .27), (.86, .24), (.81, .14), (.8, .02)], skin, 144)
    bowl = revolve('bowl', [(.5 + .31 * v, -.1 + .13 * v ** 1.6) for v in np.linspace(0, 1, 26)], lens, 24 * 8)
    # A faint bright spot over each LED. That is what tells it from a neon tube.
    co = np.array([v.co[:] for v in bowl.data.vertices]); an, rr = np.arctan2(co[:, 1], co[:, 0]), np.hypot(co[:, 0], co[:, 1])
    bowl.data.attributes.new('led', 'FLOAT', 'POINT').data.foreach_set('value', (.5 + .5 * np.exp(-((rr - .66) / .09) ** 2) * (.55 + .45 * np.cos(24 * an))).astype(np.float32))
    cover = fuse('cover', [lip, bowl])
    # The loudspeaker: rubber roll, matt pulp cone with a wide cap, and behind it the pressed basket and the magnet.
    driver = [revolve('roll', [(.5, -.1), (.49, -.05), (.455, -.02), (.42, -.05), (.405, -.09)], rubber, 96),
              revolve('cone', [(.405 - .165 * v, -.09 - .1 * v + .005 * math.sin(v * 25)) for v in np.linspace(0, 1, 30)] + [(.24 * math.cos(v) + 1e-4, -.19 + .1 * math.sin(v)) for v in np.linspace(0, math.pi / 2, 14)], pulp, 96)]
    shut = [o.copy() for o in driver]
    for o in shut: S.collection.objects.link(o); o.data = o.data.copy()
    shut = fuse('shut', shut)  # behind a closed opal nobody sees the board, and its connectors would stick through the glass
    if not layer:
        board = mat('soldermask', '#0f1413', rough=.35, coat=.4); tin = mat('tin', '#d8d8d6', metal=1, rough=.3); pack = mat('package', '#f3efe6', rough=.5); chip = mat('chip', '#0a0a0b', rough=.5); nylon = mat('nylon', '#ece6d8', rough=.5)
        driver += [prism('board', circle(.8, 96), -.14, -.11, board, circle(.51, 96), w=.002), prism('carrier', circle(.84, 96), -.2, -.145, rail, circle(.5, 96), w=.006)]
        def put(turn, *parts):
            for o in parts: o.data.transform(Matrix.Rotation(turn, 4, 'Z')); driver.append(o)
        for i in range(24):
            # A 5050 package on four pads with its capacitor beside it, 15 degrees apart.
            put(TAU * i / 24, box(.68, 0, -.11, .062, .062, .018, pack, .003), prism('die', circle(.02, 12), -.092, -.09, nylon, w=0), box(.68, -.042, -.11, .056, .014, .004, tin, 0), box(.68, .042, -.11, .056, .014, .004, tin, 0), box(.68, .083, -.11, .016, .028, .012, nylon, 0)); driver[-4].location.x = 0
            driver[-4].data.transform(Matrix.Rotation(TAU * i / 24, 4, 'Z') @ Matrix.Translation((.68, 0, 0)) @ Matrix.Rotation(-TAU * i / 24, 4, 'Z'))
        put(1.24, box(.575, 0, -.11, .07, .1, .022, chip, .003)); put(5.6, box(.575, 0, -.11, .06, .06, .014, chip, .002)); put(1.44, box(.575, 0, -.11, .04, .03, .02, tin, .003))
        for w in (4.0, 4.32): put(w, box(.575, 0, -.11, .075, .15, .07, nylon, .005))  # data in and data out
        for i in range(4): put(TAU * (i + .5) / 4 + .13, revolve('screw', [(.75, -.09), (.751, -.09)], tin, 3), place(prism('screw', circle(.024, 6), -.11, -.075, tin, w=.004))); driver[-1].data.transform(Matrix.Translation((.76 * math.cos(TAU * (i + .5) / 4 + .13), .76 * math.sin(TAU * (i + .5) / 4 + .13), 0)))
        for i in range(6): put(TAU * i / 6, prism('leg', [(.24, -.035), (.46, -.05), (.46, .05), (.24, .035)], -.5, -.46, rail, w=.006), prism('leg', [(.44, -.05), (.47, -.05), (.47, .05), (.44, .05)], -.5, -.15, rail, w=.004))
        driver += [revolve('pot', [(.001, -.72), (.3, -.72), (.32, -.7), (.32, -.52), (.3, -.5), (.001, -.5)], chip, 64), revolve('ring', [(.27, -.5), (.27, -.46), (.1, -.46)], rail, 64)]
    driver = fuse('driver', driver)

    # --- two staggered rows, every one as large as the arm allows
    lamps, at, row = [], .98, 1
    while np.interp(at, s, r) >= .055 and at <= L * .992:
        R = np.interp(at, s, r); size = .455 * R; off = row * .47; n_ = on(q, at) * .93 + on(side, at) * row * .3
        lamps.append((at, spot(at, .74 * math.sqrt(1 - off ** 2) + .091, off), n_ / np.linalg.norm(n_), size, on(t, at), row)); at += .505 * R; row = -row
    group_of = np.linspace(0, 12, 13).searchsorted([12 * (e[0] - lamps[0][0]) / (lamps[-1][0] - lamps[0][0] + 1e-6) for e in lamps], 'right') - 1; full = np.array(lin(BLAZE)[:3])
    for j, (at, p, n_, size, along, row) in enumerate(lamps):
        z = Vector(n_); y = Vector(along); y = (y - z * y.dot(z)).normalized(); M = Matrix.Translation(Vector(p)) @ Matrix((y.cross(z), y, z)).transposed().to_4x4() @ Matrix.Scale(size, 4)
        done = 1. if layer else float(np.clip((edge - at) / 1.1 - .12, 0, 1))  # the ring goes on right behind the edge of the skin, then it lights
        o = (shut if done >= .6 else driver).copy(); S.collection.objects.link(o); o.matrix_world = M
        if not done: continue
        o = cover.copy(); S.collection.objects.link(o); o.matrix_world = M @ Matrix.Translation((0, 0, .8 * (1 - ease(done / .6)))) @ Matrix.Scale(.7 + .3 * ease(done / .35), 4)
        v = at / L; w = 0. if layer == 'off' else .74 * float(ease((done - .55) / .45)) if not layer else 0
        o.color = (*(np.eye(3)[group_of[j] % 3] * .35 * (group_of[j] // 3 == int(layer[-1])) if atlas else full * w), min(w * 1.35, 1))
    for o in (cover, driver, shut): bpy.data.objects.remove(o)
    if edge < L: skeleton(L, edge, s, r, spot, on, X, q, side, t, lamps, steel, rail, rubber, grey, orange, tie)

    # Mains, audio and data leave the foot in one bundle, as on any real job.
    g = np.linspace(0, 1, 40)
    for i, w in enumerate((0, .07, .14)): tubes('cable', [np.c_[(2.4 if tall else 3.6) + 9 * g, .1 + w - 1.1 * ease(g * 1.4) + .05 * np.sin(7 * g + i), np.full(40, .035)]], .032, rubber)

    # The curl looks down at the visitor: its last lamp is a real spot.
    man = -2. if tall else -1.2; warm = (1, .9, .78)
    def beam(watts, color, loc, target, angle, blur):
        e = bpy.data.lights.new('spot', 'SPOT'); e.energy = watts; e.spot_size = math.radians(angle); e.spot_blend = blur; e.shadow_soft_size = .1; e.color = color
        o = bpy.data.objects.new('spot', e); S.collection.objects.link(o); o.location = loc; o.rotation_euler = (Vector(target) - Vector(loc)).to_track_quat('-Z', 'Y').to_euler(); o.visible_glossy = False
    if not atlas:
        # Two soft lamps to read a white sculpture in a dark hall, a warm dusk on the wall behind it and a pool of light round the visitor.
        strip((-7, -2, 8.5), (1.5, 0, 2.4), 3, 6, 460, (1, .95, .9)); strip((8, 3, 6), (2, 0, 2.5), 2, 6, 420, (1, .95, .9)); S.collection.objects[-1].visible_glossy = False; strip((-3, -11, 8), (1.6, 0, 2.2), 6, 3, 230 if layer else 480, (1, .96, .92))
        light((man + 1.8, 3.4, 2.2), 4, 330, warm, target=(man + 1.8, 9, 1.9)); dusk = S.collection.objects[-1]; dusk.visible_glossy = False
        dusk.light_linking.receiver_collection = bpy.data.collections.new('wall'); dusk.light_linking.receiver_collection.objects.link(bpy.data.objects['wall'])
        beam(3600, warm, (man - 1.2, 2.4, 6.5), (man + .1, -1.3, 0), 30, .5)
    if atlas and layer[-1] == '3' or not layer and T > .84:
        beam(700 if atlas else 1900 * float(ease((T - .84) / .16)), (0, 0, 1) if atlas else tuple(full * (1, 1.6, 0)), (man + .4, -.3, 2.75), (man, -.9, 0), 58, .35)
    person(man, -1.5, 1.2, mat('dusk', '#101012', rough=.6), 1.95)
    if tall: camera((-.3, -17, 1.6), (-.3, 0, 1.6), 58, (1080, 1920), shift=(0, .2))
    else: camera((0, -17, 1.6), (0, 0, 1.6), 40, (2400, 1350), shift=(0, .11))
    if os.environ.get('JSON'):
        from bpy_extras.object_utils import world_to_camera_view as see
        bpy.context.view_layer.update(); W, H = S.render.resolution_x, S.render.resolution_y; eye = S.camera.location; out = []
        for j, (at, p, n_, size, along, row) in enumerate(lamps):
            p, z = Vector(p), Vector(n_); a0, a1, a2 = see(S, S.camera, p), see(S, S.camera, p + Vector((size, 0, 0))), see(S, S.camera, p + z * size)
            out.append([round(a0.x, 5), round(1 - a0.y, 5), round(a1.x - a0.x, 5), round(at / L, 4), int(group_of[j]), round(abs(z.dot((eye - p).normalized())), 3), round(math.atan2(-(a2.y - a0.y) * H, (a2.x - a0.x) * W), 3)])
        json.dump({'shape': round(H / W, 5), 'lamps': out}, open(os.environ['JSON'], 'w'))


def skeleton(L, edge, s, r, spot, on, X, q, side, t, lamps, steel, rail, rubber, grey, orange, tie):
    """What the skin of the arm hides: a welded spine with ribs, four stringers, a bracket for every loudspeaker and the loom."""
    run = np.arange(max(0, edge - 1.2), L * .995, .04); size = lambda at: float(np.interp(at, s, r))
    def tapered(name, a_, b_, thick, material):
        c = tubes(name, [[spot(at, a_, b_) for at in run]], .01, material)
        for z, at in zip(c.data.splines[0].points, run): z.radius = max(thick * size(at), .006) / .01
        return c
    tapered('spine', -.18, 0, .13, steel)
    for a_, b_ in ((.42, .74), (.42, -.74), (-.62, .62), (-.62, -.62)): tapered('stringer', a_, b_, .032, rail)
    def ring(at, w, ratio, depth, material):
        """A laser-cut rib with the outline of the arm."""
        k = 72; o = TAU * np.arange(k) / k; f = np.where(np.cos(o) > 0, .74, 1.); R = size(at); c, tan = on(X, at), on(t, at); V = []
        for z in (-depth / 2, depth / 2):
            for e in (w, w * ratio): V += [c + tan * z + R * e * (math.cos(i) * g * on(q, at) + math.sin(i) * on(side, at)) for i, g in zip(o, f)]
        F = [((a0 * k + i), a0 * k + (i + 1) % k, a1 * k + (i + 1) % k, a1 * k + i) for a0, a1 in ((0, 2), (3, 1), (1, 0), (2, 3)) for i in range(k)]
        bevel(sharp(mesh('rib', V, F, material)), .004, 2)
    ribs_ = [2.0]
    while ribs_[-1] < L * .985: ribs_.append(ribs_[-1] + max(.95 * size(ribs_[-1]), .07))
    for at in ribs_:
        if at < edge - .3: continue
        R = size(at); ring(at, .94, .8, max(.045 * R, .01), steel)
        for a_, b_ in ((.62, .5), (.62, -.5), (-.76, .0), (-.1, .78), (-.1, -.78)): tubes('spoke', [[spot(at, -.18, 0), spot(at, a_, b_)]], max(.03 * R, .005), steel)
        # The welded collar on the spine.
        w = [spot(at, -.18 + .17 * math.cos(i), .17 * math.sin(i)) for i in np.linspace(0, TAU, 25)]; tubes('weld', [w], max(.022 * R, .004), steel)
    # The loom: six cables beside the spine, a tie at every rib and one between, and a branch to every board.
    for i, m in enumerate((rubber, grey, rubber, orange, rubber, grey)):
        e = TAU * i / 6; tapered('loom', -.34 + .056 * math.cos(e), -.45 + .056 * math.sin(e), .031, m)
    for at in ribs_ + [(i + j) / 2 for i, j in zip(ribs_, ribs_[1:])]:
        if at > edge - .3 and at < L * .985: tubes('tie', [[spot(at, -.34 + .1 * math.cos(i), -.45 + .1 * math.sin(i)) for i in np.linspace(0, TAU, 17)]], max(.017 * size(at), .003), tie)
    for j, (at, p, n_, z, along, row) in enumerate(lamps):
        if at < edge - .5: continue
        back = p - n_ * z * .72; tubes('bracket', [[back, spot(at, -.12, 0)]], .085 * z, rail)
        for k, m in enumerate((rubber, orange) if j % 2 else (rubber, grey)):
            a0, a3 = spot(max(at - .35 * size(at), edge - .5), -.28, -.42), p - n_ * z * .16 + on(side, at) * z * (.5 + .08 * k) * (-1 if row > 0 else 1); a1, a2 = a0 + on(q, at) * z * .6, a3 - n_ * z * .9
            tubes('branch', [[(1 - v) ** 3 * a0 + 3 * v * (1 - v) ** 2 * a1 + 3 * v * v * (1 - v) * a2 + v ** 3 * a3 for v in np.linspace(0, 1, 16)]], max(.03 * z, .003), m)


def split(o, y0, inside):
    """Cuts a sculpture at y0 into a head and a face without a visible seam, and lines the head with a painted inner wall."""
    import bmesh
    from mathutils.bvhtree import BVHTree
    data = o.data; V = [v.co.copy() for v in data.vertices]; N = [v.normal.copy() for v in data.vertices]; T = [tuple(p.vertices) for p in data.polygons]
    fans = [(f[0], f[i], f[i + 1]) for f in T for i in range(1, len(f) - 1)]; tree = BVHTree.FromPolygons(V, fans); out = []
    def normal(p):
        q, _, i, _ = tree.find_nearest(p); A, B, C = (V[j] for j in fans[i]); c = (B - A).cross(C - A); d = max(c.length_squared, 1e-18)
        u = (C - B).cross(q - B).dot(c) / d; v = (A - C).cross(q - C).dot(c) / d; return (N[fans[i][0]] * u + N[fans[i][1]] * v + N[fans[i][2]] * (1 - u - v)).normalized()
    for side in (1, -1):
        q = o.copy(); q.data = data.copy(); S.collection.objects.link(q); bm = bmesh.new(); bm.from_mesh(q.data)
        bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, y0, 0), plane_no=(0, -side, 0), clear_outer=True); bm.to_mesh(q.data)
        q.data.normals_split_custom_set_from_vertices([normal(v.co) for v in q.data.vertices]); out.append(q)
    w = []  # The wall gets thinner where the sculpture itself is thin, as in the ears.
    for v in out[0].data.vertices:
        n = normal(v.co); hit = tree.ray_cast(v.co - n * .004, -n, .25)[3]; w.append(v.co - n * min(.05, .3 * hit if hit else .05))
    mesh('lining', w, [tuple(p.vertices)[::-1] for p in out[0].data.polygons if p.center.z > .22], inside); bpy.data.objects.remove(o); return out, tree


def opening():
    """KINETIC. The face rides out on telescopic slides, built the way a workshop would. FRAMES="0,10,63" renders frames 0 to 63 in steps of 10.

    1 unit is about 1.25 m, `d` is the depth behind the cut. Orange moves, grey stands still, black drives.
    """
    import trimesh
    from shapely.geometry import Point, Polygon
    from shapely.ops import unary_union
    S.render.film_transparent = True; S.render.use_persistent_data = True; S.cycles.max_bounces = 4; S.view_settings.exposure = 0
    v = bpy.data.worlds.new('w'); S.world = v; v.use_nodes = True; bg = next(x for x in v.node_tree.nodes if x.type == 'BACKGROUND'); bg.inputs['Strength'].default_value = .1
    if a.hdri:
        t = v.node_tree.nodes.new('ShaderNodeTexEnvironment'); t.image = bpy.data.images.load(a.hdri); v.node_tree.links.new(t.outputs[0], bg.inputs[0])
    skin = mat('porcelain', '#efe6dc', rough=.24, coat=.5); lining = worn(mat('topcoat', '#e2450c', rough=.6), .5, .72, 3, .2, 26, .006); foam = mat('foam', '#e3cf9a', rough=.9, noise=60); glass = mat('laminate', '#f3ece0', rough=.4)
    zincs = grain(mat('galvanised', '#bfc1bd', metal=.15), (24, 24, 24), '#a6aaa8', .38, .54, True); birch = layered(grain(mat('birch', '#d9bb8b'), (34, 34, 2.6), '#bd9560', .55, .75), .0062, '#7d5a34')
    paint = grain(worn(mat('powder', '#ff5210'), .3, .5, 3, .06, 70, .002), (3, 3, 3), '#f64b0e', .34, .5); black = worn(mat('black', '#1d1e20'), .34, .52, 4, .05, 70, .002); rail = grain(mat('rail', '#dcdfe1', metal=1), (160, 2, 160), '#aeb2b5', .2, .38); bolt_ = mat('bolt', '#d0d3d5', metal=.7, rough=.3); led = mat('led', '#ffe0bf', emit=3.4)
    o = figure('marble_bust_01', skin, 3.5, .43, .35, refine=True); t = solid(o); y0 = float(np.quantile(t.vertices[:, 1], .36))
    rim = Polygon(max(t.section(plane_origin=(0, y0, 0), plane_normal=(0, 1, 0)).discrete, key=len)[:, [0, 2]]).buffer(0); (head, face), tree = split(o, y0, lining)

    def plate(poly, d0, d1, m):
        for g in getattr(poly, 'geoms', [poly]):
            e = trimesh.creation.extrude_polygon(g.simplify(.0008), d1 - d0); q = np.c_[e.vertices[:, 0], y0 + d0 + e.vertices[:, 2], e.vertices[:, 1]]; mesh('plate', q, [tuple(map(int, f))[::-1] for f in e.faces], m, False)
    def block(x0, x1, d0, d1, z0, z1, m): return box((x0 + x1) / 2, y0 + (d0 + d1) / 2, z0, x1 - x0, d1 - d0, z1 - z0, m, .006)
    def aim(o, p, q):
        p, q = (Vector((k[0], y0 + k[1], k[2])) for k in (p, q)); o.matrix_world = Matrix.Translation(p) @ (q - p).to_track_quat('Z', 'X').to_matrix().to_4x4(); return o
    def tube(p, q, w, m): w /= 2; return aim(prism('tube', [(-w, -w), (w, -w), (w, w), (-w, w)], 0, math.dist(p, q), m, w=.006), p, q)
    def rod(p, q, r, m, n=32): return aim(revolve('rod', [(.0005, 0), (r, 0), (r, math.dist(p, q)), (.0005, math.dist(p, q))][::-1], m, n), p, q)
    def web(x, pts, m):
        k = len(pts); return mesh('web', [(s, y0 + d, z) for s in (x, x + .01) for d, z in pts], [tuple(range(k)), tuple(range(k, 2 * k))[::-1]] + [(i, i + k, (i + 1) % k + k, (i + 1) % k) for i in range(k)], m, False)
    kit = [rod((0, 0, 0), (0, 0, .005), 1.35, bolt_, 20), rod((0, 0, 0), (0, 0, .018), 1, bolt_, 6)]
    for q in kit: q.hide_render = True
    def bolt(x, d, z, to=(0, -1, 0), r=.015):
        out = []
        for q in kit:
            k = q.copy(); k.hide_render = False; S.collection.objects.link(k); out.append(aim(k, (x, d, z), (x + to[0], d + to[1], z + to[2]))); k.matrix_world = k.matrix_world @ Matrix.Diagonal((r, r, 1, 1))
        return out
    left = (-1, 0, 0); full, half = [face], []

    # Shell: laminate, foam core, laminate; the straight steel ring meets the free shape in a plywood plate.
    for k0, k1, d, m in ((-.002, -.011, 0, glass), (-.011, -.04, .002, foam), (-.04, -.053, 0, glass)): plate(rim.buffer(k0).difference(rim.buffer(k1)), d, .014, m)
    corners = [(-1.07, 1.15), (-1.07, 2.55), (-.88, 2.9), (-.6, 3.08), (-.24, 3.08), (.17, 2.85), (.24, 2.4), (.2, 1.55), (.08, 1.15), (-.2, .86), (-.9, .86)]
    ring = Polygon(corners); outer, inner = (ring.buffer(k, join_style=2) for k in (.032, -.032)); plate(outer.difference(inner), .008, .072, zincs)
    plate(rim.buffer(-.045).difference(inner).difference(unary_union([Point(q).buffer(.042, 32) for q in ((-.74, .72), (-.6, .66), (-.45, .72))])), .074, .096, birch)
    for p, q in zip(corners, corners[1:] + corners[:1]):
        k = max(1, int(math.dist(p, q) / .26))
        for i in range(k): u = (i + .5) / k; bolt(p[0] + (q[0] - p[0]) * u, .008, p[1] + (q[1] - p[1]) * u)
    edge = rim.buffer(-.078).exterior
    for i in range(28):
        q = edge.interpolate((i + .5) / 28, normalized=True)
        if not outer.contains(q): bolt(q.x, .074, q.y, r=.009)
    for d in (.42, .8, 1.18):
        c = Vector((-.45, y0 + d, 1.85)); far = [(tree.ray_cast(c, Vector((math.cos(u), 0, math.sin(u))))[3] or 1.7, u) for u in np.linspace(0, TAU, 160, endpoint=False)]
        k = Polygon([(c.x + min(r, 1.7) * math.cos(u), c.z + min(r, 1.7) * math.sin(u)) for r, u in far]).buffer(-.045); m = k.buffer(-.085).exterior; n = int(m.length / .2)
        plate(k.difference(k.buffer(-.17)).difference(unary_union([m.interpolate((i + .5) / n, normalized=True).buffer(.045, 16) for i in range(n)])), d, d + .022, birch)

    # Four two-stage slides: grey box on the frame, black box at half stroke, orange box on the face. Rails face the camera.
    for side in (1, -1):
        def beam(x0, x1, *r): return block(*((x0, x1) if side > 0 else (-1 - x1, -1 - x0)), *r)
        for z in (1.3, 2.4):
            beam(-1.09, -1.03, .3, 1.15, z - .048, z + .048, zincs); half += [beam(-.985, -.925, .3, 1.3, z - .048, z + .048, black), beam(-1.015, -.985, .305, 1.29, z - .018, z + .018, rail)]
            full += [beam(-.88, -.8, .285, 1.36, z - .048, z + .048, paint), beam(-.91, -.88, .3, 1.35, z - .018, z + .018, rail), beam(-.93, -.75, .275, .287, z - .09, z + .09, paint)]
            for d in (.31, .62): beam(-1.03, -.992, d, d + .112, z - .045, z + .045, bolt_)
            for d in (.303, .44): half.append(beam(-.925, -.886, d, d + .112, z - .045, z + .045, bolt_))
            if side > 0:
                for i in range(12): full += [rod((-.91, .34 + i * .084, z), (-.9112, .34 + i * .084, z), .0085, black, 16)]; half += [rod((-1.015, .34 + i * .084, z), (-1.0162, .34 + i * .084, z), .0085, black, 16)]
    for x in (-.965, -.035): full.append(block(x - .04, x + .04, .18, .275, 1.12, 2.58, paint))
    for z in (1.3, 1.78, 2.4): full.append(block(-.925, -.075, .18, .275, z - .04, z + .04, paint))
    for z, k in ((1.3, 1), (2.4, -1)):
        full.append(web(-.885, [(.27, z + k * .045), (.27, z + k * .23), (.45, z + k * .045)][::k], paint))
        for e in (-.055, .055): full += bolt(-1.005, .205, z + e, left, .011) + bolt(-1.005, .25, z + e, left, .011)

    # Truss on the far wall, seen square on through the opening.
    for d in (.128, .9): block(.158, .222, d - .032, d + .032, 1.2, 2.74, zincs)
    for z in (1.232, 2.708): block(.158, .222, .13, 1.15, z - .032, z + .032, zincs)
    tube((.19, .14, 1.27), (.19, .88, 1.87), .048, zincs); tube((.19, .88, 1.87), (.19, .14, 2.66), .048, zincs)
    x = .146; web(x, [(.925, 1.68), (.925, 2.06), (.74, 2.06), (.66, 1.94), (.66, 1.8), (.74, 1.68)], zincs)
    for d, z in ((.9, 1.74), (.9, 1.87), (.9, 2), (.74, 1.76), (.74, 1.98)): bolt(x, d, z, left)
    for z, k in ((1.2, 1), (2.74, -1)):
        web(x, [(.098, z), (.098, z + k * .3), (.2, z + k * .3), (.42, z + k * .1), (.42, z)][::k], zincs); web(x, [(.925, z), (.925, z + k * .18), (.74, z)][::k], zincs)
        for d, h in ((.125, .08), (.125, .22), (.26, .06), (.36, .03), (.9, .06)): bolt(x, d, z + k * h, left)
    for z in (1.3, 2.4): block(.09, .158, .6, .72, z - .06, z + .06, zincs)

    # One electric cylinder, the cable chain, centring dowels and the light.
    block(-1.03, .16, .36, .44, 1.6, 1.68, zincs); block(-.6, -.4, .335, .36, 1.6, 1.88, black); rod((-.5, .36, 1.78), (-.5, 1.75, 1.78), .065, black); rod((-.5, .335, 1.78), (-.5, .27, 1.78), .045, bolt_)
    full.append(rod((-.5, .275, 1.78), (-.5, 1.7, 1.78), .029, rail))
    for x in (-.57, -.43):
        for z in (1.71, 1.85): bolt(x, .335, z)
    links = [prism('link', [(-.043, -.028), (.043, -.028), (.043, .028), (-.043, .028)], 0, .038, black, w=.006) for _ in range(39)]
    for x, z in ((-1.07, 1.35), (-1.07, 2.2), (.215, 1.9), (-.42, 3.08), (-.55, .86)): rod((x, .008, z), (x, -.05, z), .022, bolt_); rod((x, -.05, z), (x, -.085, z), .012, bolt_)
    plate(inner.difference(inner.buffer(-.01)), .04, .055, led); strip((-.5, y0 + .6, 3.1), (-.2, y0 + .9, 1.4), .7, .6, 17, (1, .9, .78)); glow = S.collection.objects[-1].data.materials[0]
    strip((-5.5, -7, 6), (0, 0, 1.8), 2.6, 3.4, 620); strip((-6, 5, 4), (0, 0, 1.8), 2, 4, 760, (1, .86, .76)); strip((6, -3, 2), (0, 0, 1.8), 3, 4, 60)
    camera((-7.6, -5.8, 2.1), (.0, -.62, 2.2), 69, (1100, 1100), shift=(-.035, 0))
    full, half = group(full, Matrix()), group(half, Matrix()); glow = next(x for x in glow.node_tree.nodes if x.type == 'EMISSION').inputs[1].links[0].from_node.inputs[1]; led = nodes_of(led)[2].inputs['Emission Strength']; lit = glow.default_value, led.default_value
    first, step, last = map(int, os.environ.get('FRAMES', '63,1,63').split(','))
    for k in range(first, last + 1, step):
        u = k / 63; gap = 1.3 * (u * u * (3 - 2 * u)); full.location.y, half.location.y = -gap, -gap / 2; on = min(1, gap / .09)  # The light comes on as the face lets go.
        glow.default_value, led.default_value = lit[0] * on, lit[1] * on
        bend = 1.05 - gap / 2; way = np.array([(.28 - gap, 1.62)] + [(bend + .09 * math.sin(q), 1.53 + .09 * math.cos(q)) for q in np.linspace(0, math.pi, 17)] + [(.34, 1.44)]); at = np.r_[0, np.cumsum(np.hypot(*np.diff(way, axis=0).T))]
        for i, q in enumerate(links): aim(q, *((-.66, *(np.interp(.003 + i * .045 + e, at, way[:, j]) for j in (0, 1))) for e in (0, .038)))
        S.render.filepath = a.out.replace('.png', f'-{k:02d}.png'); bpy.ops.render.render(write_still=True)
    raise SystemExit
