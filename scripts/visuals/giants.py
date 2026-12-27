"""Second set of scenes for render.py: one giant object in a room of one colour, with one small visitor.

render.py runs this file with its own helpers in scope, so start these scenes through render.py.
"""
import json
import os

ROOT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '..')
TALL = bool(a.size) and int(a.size.split('x')[0]) < int(a.size.split('x')[1])
BLAZE, BONE, NIGHT = '#ff5210', '#efe9e1', '#0e0e10'


def room(wall, floor=None, back=8., gloss=.16, env=.4, wall_rough=.6, ev=0.):
    """Floor and back wall in one colour; the HDRI only fills the shadows and gives lacquer something to reflect."""
    S.view_settings.exposure = ev
    box(0, 0, -.2, 200, 200, .2, mat('pool', floor or wall, rough=gloss, coat=.5), 0)
    if back is not None: box(0, back + .2, 0, 200, .4, 90, mat('wall', wall, rough=wall_rough), 0)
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
        if mode == 'shut': up = -low + .02
        for turn in (-up, math.pi + low):
            o = revolve('lid', arc(0, math.pi / 2, r * 1.05), lid, 128); mod(o, 'SOLIDIFY', thickness=.05 * r, offset=1); mod(o, 'BEVEL', width=.018 * r, segments=3, limit_method='ANGLE')
            o.matrix_world = Matrix.Translation(c) @ Matrix.Rotation(turn, 4, 'X')
    # The one light in the eyes is the doorway that lib/eye-wall.ts draws live. No lamp shows in these reflections.
    light((-11, -7, 12), 2.2, 2300, target=(0, 0, 2.5)); light((9, -10, 4), 5, 240, target=(0, 0, 3)); S.world.cycles_visibility.glossy = False
    for lamp in S.collection.objects:
        if lamp.type == 'LIGHT': lamp.visible_glossy = False
    person(.2 if TALL else -2.4, -4.2, 1.15, INK, 2.9)
    camera((.2, -19, 1.7), (.2, 0, 1.7), 32, (3000, 1250), shift=(0, .108))


def eyes_white(): eyes()
def eyes_black(): eyes('black')
def eyes_shut(): eyes('shut')
def eyes_full(): eyes('full')


# --- services ------------------------------------------------------------------------------------

def elephant():
    """RETAIL. An elephant far too big for its shop: the trunk is already outside."""
    room(BONE, '#dcd2c4', back=None, env=.12, gloss=.14); wall = mat('facade', BONE, rough=.6); shop = mat('shop', BLAZE, rough=.7); W, H, D = 8.4, 5.2, 6.4
    for x in (-1, 1): box(x * (W / 2 + 30), .25, 0, 60, .5, 40, wall, 0); box(x * (W / 2 + .4), D / 2 + .5, 0, .8, D, H + .3, shop, 0)
    box(0, .25, H, W, .5, 40, wall, 0); box(0, D + .4, 0, W + .4, .2, H + .4, shop, 0); box(0, D / 2 + .5, H + .1, W + 1, D, .2, shop, 0); box(0, D / 2 + .5, 0, W, D, .02, shop, 0)
    o = figure('carved_wooden_elephant', seams(worn(mat('gelcoat', '#f1ebe1', rough=.36, coat=.3), .28, .46, .8, .1, 22, .008), (2.1, 0, 1.9), .014, .012), 6.1); mod(o, 'SMOOTH', factor=.5, iterations=5); mod(o, 'SUBSURF', levels=2, render_levels=2)
    place(o, (.1, 1.35, -.1), (0, 0, 2.12))
    S.world.cycles_visibility.glossy = False; worn(bpy.data.materials['pool'], .3, .55, .5); seams(bpy.data.materials['pool'], (3, 3, 0), .012, .01); worn(wall, .6, .8, 1, .25, 6, .02)
    for x in (-2.4, 0, 2.4): strip((x, 3.4, H - .06), (x, 3.4, 0), .12, 5.2, 14, (1, .93, .84), soft=.06)
    d = bpy.data.lights.new('sun', 'SUN'); d.energy = 4.2; d.angle = math.radians(1.6); d.color = (1, .95, .88); q = bpy.data.objects.new('sun', d); S.collection.objects.link(q); q.rotation_euler = Vector((.78, .34, -.5)).to_track_quat('-Z', 'Y').to_euler()
    person(-5.6, -2.4, 1.2, INK, 2.2)
    camera((-3.2, -17, 1.6), (-.2, 0, 1.6), 36, (2400, 1350), shift=(0, .11))


def sleeper():
    """CREATIVE. A face rises from the floor like a mountain range."""
    room(BLAZE, '#ff4a08', back=16, env=.16, gloss=.12)
    h, sink, roll = 23., .128, 18
    S.world.cycles_visibility.glossy = False; pool = worn(bpy.data.materials['pool'], .34, .44, .6); pool.node_tree.nodes['Principled BSDF'].inputs['Coat Weight'].default_value = 0; pool.node_tree.nodes['Principled BSDF'].inputs['Specular IOR Level'].default_value = 0
    skin = seams(worn(mat('satin', '#ff4c08', rough=.4, coat=.12), .36, .52, .5, .12, 9, .02), (0, 3.4, 2.6), .03, .03)
    o = figure('marble_bust_01', skin, h * .57, .43, .35, refine=True); mod(o, 'SMOOTH', factor=.5, iterations=3)
    R = Matrix.Rotation(math.radians(roll), 4, 'X') @ Matrix.Rotation(math.radians(90), 4, 'Z') @ Matrix.Rotation(math.radians(-90), 4, 'X')
    top = max((R @ v.co).z for v in o.data.vertices); o.matrix_world = Matrix.Translation((1.4 + h * .32, 0, (.258 - sink) * h - top)) @ R
    strip((1, 8.5, 14), (1, -4, 0), 26, 2.2, 4800, (1, .95, .88)); light((-13, -1, 9), 2.5, 1350, target=(-3, 16, 3)); wash = S.collection.objects[-1]; wash.visible_glossy = False; wash.data.spread = math.radians(110); strip((-15, -9, 5), (1, 0, 1), 3, 9, 500, (1, .95, .88))
    person(-4.6, -3.4, .85, INK, 1.3)
    camera((0, -21, 1.6), (0, 0, 1.6), 40, (2400, 1350), shift=(0, .1))


def lion():
    """CNC. Half a lion, still caught in the terraces of its roughing pass."""
    import trimesh, bmesh
    foam = mat('foam', '#ece5da', rough=.7); o = figure('lion_head', foam, 3.0, 0, .6, whole=True); t = solid(o); step, x0, layers = .05, .1, []
    for z in np.arange(step / 2, 3.0, step):
        s = t.section(plane_origin=(0, 0, z), plane_normal=(0, 0, 1))
        if not s: continue
        f, T = s.to_2D()
        for q in [q.buffer(.035).simplify(.003) for q in f.polygons_full]:
            for part in getattr(q, 'geoms', [q]):
                e = trimesh.creation.extrude_polygon(part, step); e.apply_transform(T); e.apply_translation((0, 0, z - step / 2 - e.bounds[0, 2])); layers.append(e)
    m = trimesh.util.concatenate(layers); r = mesh('rough', m.vertices, [tuple(map(int, q)) for q in m.faces], foam, False)
    for q, side in ((o, 1), (r, -1)):
        bm = bmesh.new(); bm.from_mesh(q.data); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(x0 + side * .02, 0, 0), plane_no=(side, 0, 0), clear_outer=True); bm.to_mesh(q.data)
    room('#ddd4c7', back=3.4, env=.14); light((6.5, -1.6, 4.2), .8, 900, (1, .96, .9), target=(0, 0, 1.6)); light((-6, -7, 3), 4, 170, target=(0, 0, 1.6))
    camera((-1.0, -9.4, 1.9), (.2, 0, 1.62), 98, (1200, 1500))


def contour():
    """MODELLING. A horse that only exists as glowing contour lines."""
    room(NIGHT, '#0b0b0d', back=7, env=.05, gloss=.12)
    o = figure('horse_statue_01', mat('solid', BLAZE, rough=.3, coat=.6), 4.2, 0, 0); t = solid(o); bpy.data.objects.remove(o)
    tubes('lines', ribs(t, 2, .052, least=.06, spacing=.012), .0085, mat('neon', '#ff4a08', emit=1.05))
    light((-5, -5, 7), 2, 120, target=(0, 0, 2)); person(-2.35, -.7, 1.0, mat('dusk', '#55555c', rough=.4), 1.0)
    camera((-.3, -12, 1.4), (-.15, 0, 1.4), 58, (1200, 1500), shift=(0, .11))


def square():
    """VISUALISATION. The cat, twelve metres tall, in a real square."""
    S.view_settings.exposure = 0
    v = bpy.data.worlds.new('w'); S.world = v; v.use_nodes = True; n, l = v.node_tree.nodes, v.node_tree.links; bg = next(x for x in n if x.type == 'BACKGROUND')
    t = n.new('ShaderNodeTexEnvironment'); t.image = bpy.data.images.load(a.hdri); q = n.new('ShaderNodeMapping'); k = n.new('ShaderNodeTexCoord'); q.inputs['Rotation'].default_value[2] = math.radians(float(os.environ.get('TURN', 176)))
    l.new(k.outputs['Generated'], q.inputs[0]); l.new(q.outputs[0], t.inputs[0]); l.new(t.outputs[0], bg.inputs[0]); bg.inputs[1].default_value = float(os.environ.get('SKY', .62))
    o = figure('concrete_cat_statue', mat('glaze', '#e04206', rough=.42, coat=.15), 11); mod(o, 'SUBSURF', levels=1, render_levels=1); place(o, (0, 18.5, 0), (0, 0, -.35))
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
            for f in range(k): box(x, y, f * .4, w, d, .3, m, .01); box(x, y, f * .4 + .3, w - .16, d - .16, .1, m, 0)
    for j in range(8): ball(-.95 + (j % 2) * 1.9, j * 2.7 - 1.5, .42, .3, white); box(-.95 + (j % 2) * 1.9, j * 2.7 - 1.5, 0, .05, .05, .3, white, 0)
    light((-26, -8, 13), 3, 10500, (1, .9, .78), target=(0, 8, 1)); person(-.15, -.6, .62, INK, .4)
    camera((-.25, -7.2, .75), (.25, 8, .75), 30, (1200, 1300), shift=(0, .2), fstop=0)


def rotor():
    """TECHNICAL. The impeller so close that the blades become architecture."""
    room(NIGHT, back=12, env=.55); S.world.cycles_visibility.glossy = False; blade = worn(mat('blade', '#c9cbce', metal=1, rough=.3, layers=9), .24, .4, 3); next(x for x in blade.node_tree.nodes if x.type == 'BUMP').inputs['Strength'].default_value = .14; parts = impeller(blade); cap = worn(mat('cone', '#f03a00', rough=.4, layers=30), .3, .42, 4); next(x for x in cap.node_tree.nodes if x.type == 'BUMP').inputs['Strength'].default_value = .07; cone = revolve('cone', [(.3 * math.sin(t) ** .8 + .001, 1.4 + .62 * math.cos(t)) for t in np.linspace(0, math.pi / 2, 90)] + [(.3, 1.27), (.001, 1.27)], cap, 128)
    group(parts + [cone], Matrix.Translation((.9, 0, .2)) @ Matrix.Rotation(-.35, 4, 'Y') @ Matrix.Rotation(.75, 4, 'X') @ Matrix.Scale(1.9, 4))
    strip((-4.5, 1, 7), (1, 0, 1), 9, 3.2, 1500, roll=.5); strip((-7, -7, 1.5), (1, 0, 1), 1.2, 8, 420); strip((7.5, 1.5, 3), (1, 0, 1), 1, 7, 260, (1, .78, .62))
    camera((-.6, -8.6, 2.5), (.9, 0, 1.5), 50, (2400, 1350), shift=(0, .06))


def opening():
    """KINETIC. The face slides open and the light is on inside. FRAMES="0,10,63" renders frames 0 to 63 in steps of 10."""
    import bmesh
    S.render.film_transparent = True; S.view_settings.exposure = 0
    v = bpy.data.worlds.new('w'); S.world = v; v.use_nodes = True; bg = next(x for x in v.node_tree.nodes if x.type == 'BACKGROUND'); bg.inputs['Strength'].default_value = .1
    if a.hdri:
        t = v.node_tree.nodes.new('ShaderNodeTexEnvironment'); t.image = bpy.data.images.load(a.hdri); v.node_tree.links.new(t.outputs[0], bg.inputs[0])
    skin = mat('porcelain', '#efe6dc', rough=.24, coat=.5); bar = mat('bar', '#8a8e94', metal=1, rough=.22)
    o = figure('marble_bust_01', skin, 3.5, .43, .35, refine=True); t = solid(o); c = t.bounds.mean(0); y0 = np.quantile(t.vertices[:, 1], .36)
    face = o.copy(); face.data = o.data.copy(); S.collection.objects.link(face)
    for q, side in ((o, 1), (face, -1)):
        bm = bmesh.new(); bm.from_mesh(q.data); bmesh.ops.bisect_plane(bm, geom=bm.verts[:] + bm.edges[:] + bm.faces[:], plane_co=(0, y0, 0), plane_no=(0, -side, 0), clear_outer=True); bm.to_mesh(q.data); mod(q, 'SOLIDIFY', thickness=.05, offset=-1)
    loop_ = max(t.section(plane_origin=(0, y0, 0), plane_normal=(0, 1, 0)).discrete, key=len); m = loop_.mean(0)
    def frame(k, y):
        r = m + (loop_ - m) * k; r[:, 1] = y; lo, hi = r.min(0), r.max(0)
        return [tubes('ring', [r], .035, bar), tubes('grid', [[(x, y, lo[2] + .5), (x, y, hi[2] - .45)] for x in np.linspace(lo[0] + .55, hi[0] - .55, 3)] + [[(lo[0] + .38, y, z), (hi[0] - .38, y, z)] for z in (1.1, 1.75, 2.4)], .03, bar)]
    frame(.93, y0 + .04); front = frame(.8, y0 - .04)
    for q in ribs(t, 1, .16, .05, 1.5): 
        if q[0, 1] > y0 + .1: tubes('rib', [q], .018, bar)
    ball(m[0], y0 + .75, 1.75, .34, mat('lamp', '#ff5a14', emit=9)); S.collection.objects[-1].visible_camera = False; light((-5.5, -7, 6), 1.6, 620, target=(0, 0, 1.8)); light((-6, 5, 4), 1.6, 760, (1, .86, .76), target=(0, 0, 1.8)); light((6, -3, 2), 3, 60, target=(0, 0, 1.8))
    camera((-7.6, -5.8, 2.1), (.0, -.62, 2.2), 69, (1100, 1100), shift=(-.035, 0))
    first, step, last = map(int, os.environ.get('FRAMES', '63,1,63').split(',')); pins = ((c[0] - .5, 1.1), (c[0] + .5, 1.1), (c[0] - .5, 2.4), (c[0] + .5, 2.4), (c[0], 1.75))
    for k in range(first, last + 1, step):
        u = k / 63; gap = 1.3 * (u * u * (3 - 2 * u)); old = set(bpy.data.objects)
        face.location.y = -gap
        for q in front: q.location.y = -gap
        for x, z in pins: ram((x, y0 + .3 * (1 - u), z), (x, y0 - gap - .04, z), .1)
        S.render.filepath = a.out.replace('.png', f'-{k:02d}.png'); bpy.ops.render.render(write_still=True)
        for q in set(bpy.data.objects) - old: bpy.data.objects.remove(q)
    raise SystemExit
