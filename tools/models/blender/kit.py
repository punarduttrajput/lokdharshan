# What the buildings, the serpent and the vehicles are made with (kshira.py, vaikuntha.py, rides.py): shapes given as
# points and faces, gathered into named parts, smoothed, shaded where they stand close together (worked out here by
# casting rays, and kept in the colour of each point), and written as one GLB.
# Z up, metres, facing -Y (glTF: Y up, facing +Z), as the Sculta files before them.
#   blender --background --python <kit>.py -- <work folder>        then shrink.mjs <work>/<kit>.glb models/arch/<kit>.glb
import bpy, bmesh, sys, math, os, random
from mathutils import Vector, Matrix, Quaternion
from mathutils.bvhtree import BVHTree
OUT = sys.argv[sys.argv.index('--') + 1]; ONLY = sys.argv[sys.argv.index('--') + 2:]
bpy.ops.wm.read_factory_settings(use_empty=True)
V, pi = Vector, math.pi
sd = lambda a: math.sin(math.radians(a)); cd = lambda a: math.cos(math.radians(a))
mix = lambda a, b, t: tuple(x + (y - x) * max(0, min(1, t)) for x, y in zip(a, b))
lin = lambda c: tuple((x / 12.92 if x <= .04045 else ((x + .055) / 1.055) ** 2.4) for x in c)
WHITE = (1, 1, 1)
MAT = {  # name: colour (sRGB), metallic, roughness, emission; the game knows some of these names (js/scene/arch.js)
    'marble': ((.94, .92, .88), 0, .4, None), 'ivory': ((.95, .93, .9), 0, .34, None), 'pearl': ((.88, .91, .97), 0, .3, None),
    'gold': ((.96, .71, .29), 1, .29, None), 'lapis': ((.11, .25, .62), 0, .24, None), 'crystal': ((.6, .79, .95), .2, .12, None),
    'cloth_red': ((.44, .04, .06), 0, .8, None), 'cloth_saffron': ((.92, .52, .14), 0, .9, None), 'cloth_sail': ((.93, .58, .22), 0, .95, None),
    'lotus': ((1, 1, 1), 0, .5, None), 'lotus_gold': ((1, .74, .36), .35, .33, None), 'leaf': ((.3, .55, .24), 0, .6, None), 'emerald_leaf': ((.13, .55, .33), 0, .95, None),
    'gold_bark': ((.86, .6, .26), .75, .42, None), 'coral': ((.92, .38, .32), 0, .35, None),
    'bloom_gem': ((1, .28, .25), 0, .2, (.85, .16, .12)), 'bloom_blue': ((.4, .85, 1), 0, .2, (.2, .55, .8)), 'bloom_eye': ((1, .75, .3), 0, .3, (.8, .45, .1)), 'bloom_flame': ((1, .9, .65), 0, .5, (1, .7, .3)),
    'bloom_fruit': ((1, .55, .2), 0, .25, (.8, .32, .06)), 'bloom_flower': ((1, .76, .86), 0, .5, (.3, .12, .2)),
    'wood': ((.60, .38, .21), 0, .7, None), 'wood_pale': ((.64, .46, .27), 0, .78, None), 'wood_red': ((.68, .17, .10), 0, .5, None), 'cloth_lac': ((.72, .10, .08), 0, .45, None), 'iron': ((.2, .18, .17), 1, .5, None), 'husk': ((.86, .43, .13), 0, .5, None),
}
ROSE, BLUSH, CREAM = lin((.93, .42, .58)), lin((.98, .74, .82)), lin((1, .96, .9))

class Geo:
    """points, faces, and (if it has them) a colour for each point and a place on its skin for each corner"""
    def __init__(s, v, f, c=None, uv=None, sheet=False): s.v, s.f, s.c, s.uv, s.sheet = [V(p) for p in v], [tuple(q) for q in f], c, uv, sheet
    def map(s, fn, flip=False): return Geo([fn(p) for p in s.v], [q[::-1] for q in s.f] if flip else s.f, s.c, [q[::-1] for q in s.uv] if s.uv and flip else s.uv, s.sheet)
    def move(s, x=0, y=0, z=0): d = V((x, y, z)); return s.map(lambda p: p + d)
    def scale(s, x, y=None, z=None): y = x if y is None else y; z = x if z is None else z; return s.map(lambda p: V((p.x * x, p.y * y, p.z * z)), x * y * z < 0)
    def rot(s, x=0, y=0, z=0): m = Matrix.Rotation(math.radians(z), 3, 'Z') @ Matrix.Rotation(math.radians(y), 3, 'Y') @ Matrix.Rotation(math.radians(x), 3, 'X'); return s.map(lambda p: m @ p)
    def round(s, n, r=0, a0=0, skip=lambda k: False): return join([s.move(r).rot(z=a0 + k * 360 / n) for k in range(n) if not skip(k)])
    def tint(s, fn): s = Geo(s.v, s.f, [fn(p) for p in s.v] if callable(fn) else [fn] * len(s.v), s.uv, s.sheet); return s
def join(gs):
    v, f, c, uv = [], [], [], []; hc, hu = any(g.c for g in gs), any(g.uv for g in gs)
    for g in gs: n = len(v); v += g.v; f += [tuple(i + n for i in q) for q in g.f]; c += g.c or [WHITE] * len(g.v); uv += g.uv or [[(0, 0)] * len(q) for q in g.f]
    return Geo(v, f, c if hc else None, uv if hu else None, any(g.sheet for g in gs))
def of_bm(bm): bm.verts.index_update(); g = Geo([v.co.copy() for v in bm.verts], [tuple(v.index for v in f.verts) for f in bm.faces]); bm.free(); return g

def box(w, d, h, at=(0, 0, 0), b=.04, z0=None, top=False):
    """a block with its edges taken off by b (top: only its upper ones); z0: its foot, instead of its middle"""
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1)
    for v in bm.verts: v.co = V((v.co.x * w, v.co.y * d, v.co.z * h))
    if b: bmesh.ops.bevel(bm, geom=[e for e in bm.edges if not top or all(v.co.z > 0 for v in e.verts)], offset=min(b, w * .45, d * .45, h * .45), segments=1, affect='EDGES', profile=.5)
    return of_bm(bm).move(at[0], at[1], (z0 + h / 2) if z0 is not None else at[2])
def rev(prof, seg=24, wave=None, a0=0):
    """a profile [(r, z)] turned round the upright axis; wave(angle in degrees, k) scales the radius (flutes, ribs, petals)"""
    v, f, rows = [], [], []
    for k, (r, z) in enumerate(prof):
        if r < 1e-6: rows.append([len(v)]); v.append(V((0, 0, z))); continue
        rows.append(list(range(len(v), len(v) + seg)))
        for q in range(seg): a = a0 + q * 360 / seg; m = wave(a, k) if wave else 1; v.append(V((r * m * cd(a), r * m * sd(a), z)))
    for A, B in zip(rows, rows[1:]):
        for q in range(seg):
            n = (q + 1) % seg
            if len(A) == 1 and len(B) == 1: break
            f.append((A[0], B[n], B[q]) if len(A) == 1 else (A[q], A[n], B[0]) if len(B) == 1 else (A[q], A[n], B[n], B[q]))
    return Geo(v, f)
def ring(r1, r0, h, seg=32, b=.02, z=0):
    """a flat hoop between two radii, h thick about z, its corners eased"""
    p = [(r0, -h / 2 + b), (r0 + b, -h / 2), (r1 - b, -h / 2), (r1, -h / 2 + b), (r1, h / 2 - b), (r1 - b, h / 2), (r0 + b, h / 2), (r0, h / 2 - b)] if b else [(r0, -h / 2), (r1, -h / 2), (r1, h / 2), (r0, h / 2)]
    g = rev(p + [p[0]], seg); n = (len(p)) * seg; return Geo(g.v[:n], [tuple(i % n for i in q) for q in g.f]).move(0, 0, z)
def spl(pts, n):
    """a smooth curve through the points: n places along it"""
    P = [V(p) if len(p) == 3 else V((*p, 0)) for p in pts]; out = []
    for k in range(n):
        t = k / (n - 1) * (len(P) - 1); i = min(int(t), len(P) - 2); t -= i; a, b, c, d = P[max(0, i - 1)], P[i], P[i + 1], P[min(len(P) - 1, i + 2)]
        out.append(.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3))
    return out
def sweep(pts, rad, seg=8, up=None, shape=None, skin=None, caps=True, tint=None):
    """a tube along points. rad: one radius, a list, or f(t) giving r or (width, height); up: keeps its top that way (or
    f(t)); shape(angle, t): scales the section; skin: (times round, metres to one row) lays a place on it for its scales"""
    n = len(pts); v, f, uv, c, L = [], [], [], [], [0]
    for a, b in zip(pts, pts[1:]): L.append(L[-1] + (b - a).length)
    X = None
    for k, p in enumerate(pts):
        t = k / (n - 1); d = (pts[min(n - 1, k + 1)] - pts[max(0, k - 1)]).normalized(); r = rad(t) if callable(rad) else rad[k] if isinstance(rad, list) else rad; rw, rh = r if isinstance(r, tuple) else (r, r)
        if up is not None: u = V(up(t) if callable(up) else up); X = d.cross(u).normalized()
        elif X is None: X = d.cross(V((0, 0, 1)) if abs(d.z) < .9 else V((0, -1, 0))).normalized()
        else: X = (X - d * X.dot(d)).normalized()
        Y = X.cross(d)
        for q in range(seg): a = 2 * pi * q / seg; m = shape(math.degrees(a), t) if shape else 1; v.append(p + X * (rw * m * math.cos(a)) + Y * (rh * m * math.sin(a))); c.append(tint(math.degrees(a), t) if tint else WHITE)
    for k in range(n - 1):
        for q in range(seg):
            m = (q + 1) % seg; f.append((k * seg + q, k * seg + m, (k + 1) * seg + m, (k + 1) * seg + q))
            if skin: u0, u1, w0, w1 = q / seg * skin[0], (q + 1) / seg * skin[0], L[k] / skin[1], L[k + 1] / skin[1]; uv.append([(u0, w0), (u1, w0), (u1, w1), (u0, w1)])
    if caps:
        for k in (0, n - 1):
            q = tuple(k * seg + i for i in range(seg)); f.append(q[::-1] if k == 0 else q)
            if skin: uv.append([(0, L[k] / skin[1])] * seg)
    # (the tube is laid so that its faces look outward whichever way it runs)
    m = Geo(v, f, c if tint else None, uv if skin else None); a, b, cc = (m.v[i] for i in f[0][:3]); mid = sum((m.v[i] for i in range(seg)), V()) / seg
    return m if (b - a).cross(cc - b).dot((a + b) / 2 - mid) > 0 else m.map(lambda p: p, True)
def ball(r, at=(0, 0, 0), seg=10, rings=7, sq=(1, 1, 1)):
    return rev([(0, -1)] + [(math.sin(pi * k / rings), -math.cos(pi * k / rings)) for k in range(1, rings)] + [(0, 1)], seg).scale(r * sq[0], r * sq[1], r * sq[2]).move(*at)
def petal(L, W, a0, a1, cup=.25, nl=6, nw=4, c0=CREAM, c1=ROSE, tip=.62, foot=.35, vein=0.):
    """one petal from the origin out along +x: it sets out at a0 degrees over the level and ends at a1; cup: its sides
    lifted; tip: where it is widest; foot: how wide it begins; coloured c0 at its foot to c1 at its tip"""
    v, c, f = [], [], []; p, a = V((0, 0, 0)), a0
    for k in range(nl + 1):
        t = k / nl; w = W / 2 * (foot + (1 - foot) * math.sin(pi / 2 * min(1, t / tip)) if t < tip else max(0, 1 - ((t - tip) / (1 - tip)) ** 2.2)); a = math.radians(a0 + (a1 - a0) * t); n = V((-math.sin(a), 0, math.cos(a)))
        if k == nl: v.append(p.copy()); c.append(c1); break
        for q in range(nw + 1): u = q / nw * 2 - 1; v.append(p + V((0, u * w, 0)) + n * (cup * w * u * u)); c.append(mix(mix(c0, c1, t ** 1.3 * 1.05), c1, vein * abs(u)))
        am = math.radians(a0 + (a1 - a0) * (t + .5 / nl)); p = p + V((math.cos(am), 0, math.sin(am))) * (L / nl)
    m = nw + 1
    for k in range(nl - 1):
        for q in range(nw): f.append((k * m + q, (k + 1) * m + q, (k + 1) * m + q + 1, k * m + q + 1))
    for q in range(nw): f.append(((nl - 1) * m + q, nl * m, (nl - 1) * m + q + 1))
    return Geo(v, f, c, sheet=True)
def grid(fn, nu, nv, tint=None): return Geo([fn(i / nu, j / nv) for i in range(nu + 1) for j in range(nv + 1)], [(i * (nv + 1) + j, (i + 1) * (nv + 1) + j, (i + 1) * (nv + 1) + j + 1, i * (nv + 1) + j + 1) for i in range(nu) for j in range(nv)], [tint(i / nu, j / nv) for i in range(nu + 1) for j in range(nv + 1)] if tint else None, sheet=True)
def slab(outline, y0, y1):
    """an outline [(x, z)] given thickness from y0 to y1 (it may be hollow of form; it is cut into triangles here)"""
    from mathutils.geometry import tessellate_polygon
    n = len(outline); area = sum(a[0] * b[1] - b[0] * a[1] for a, b in zip(outline, outline[1:] + outline[:1])); o = outline if area > 0 else outline[::-1]
    v = [V((x, y0, z)) for x, z in o] + [V((x, y1, z)) for x, z in o]; tri = []
    for t in tessellate_polygon([[V((x, z, 0)) for x, z in o]]):
        a, b, c = (V((*o[i], 0)) for i in t); tri.append(tuple(t) if (b - a).cross(c - a).z > 0 else tuple(t)[::-1])
    return Geo(v, tri + [tuple(i + n for i in t)[::-1] for t in tri] + [(i, i + n, (i + 1) % n + n, (i + 1) % n) for i in range(n)])
def onion(r, z, h, seg=24, ribs=0, deep=.05, rows=None):
    """a dome that swells over its own neck and draws up to a point"""
    P = [(.90, 0), (1.0, .10), (1.06, .22), (1.05, .34), (.97, .47), (.82, .60), (.62, .72), (.40, .83), (.21, .92), (.08, .98), (0, 1)]
    return rev([(0, z)] + [(a * r, z + b * h) for a, b in P], seg, (lambda a, k: 1 - deep * (1 - abs(math.sin(math.radians(a * ribs / 2)))) if 0 < k < len(P) else 1) if ribs else None)
def kalash(r, z, h, seg=12): return rev([(0, z)] + [(a * r, z + b * h) for a, b in [(.5, 0), (.95, .06), (.6, .13), (.42, .17), (.9, .25), (1.0, .34), (.72, .43), (.34, .49), (.5, .54), (.30, .59), (.38, .66), (.2, .74), (.07, .9), (0, 1)]], seg)

def disc(r1, r0=0, seg=32, z=0):
    """a flat round (or hoop) of no thickness, seen from above"""
    return rev([(r1, z), (r0, z)], seg)
PARTS = []
class Part:
    """a named part: add(shape, material[, smooth angle])"""
    def __init__(s, name, near=1.2, dark=.62): s.name, s.near, s.dark, s.items = name, near, dark, []; PARTS.append(s)
    def add(s, g, m, ang=35): s.items.append((g if isinstance(g, Geo) else join(g), m, ang)); return s

def make(m):
    if m in bpy.data.materials: return bpy.data.materials[m]
    c, k, r, e = MAT[m]; x = bpy.data.materials.new(m); x.use_nodes = True; nt = x.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*lin(c), 1); b.inputs['Metallic'].default_value = k; b.inputs['Roughness'].default_value = r
    if e: b.inputs['Emission Color'].default_value = (*lin(e), 1); b.inputs['Emission Strength'].default_value = 1
    return x
def build(p):
    me = bpy.data.meshes.new(p.name); names = []; v, f, mi, col, sharp, uvs, sheet = [], [], [], [], [], [], []
    for g, m, ang in p.items:
        if m not in names: names.append(m)
        n = len(v); v += g.v; f += [tuple(i + n for i in q) for q in g.f]; mi += [names.index(m)] * len(g.f); col += g.c or [WHITE] * len(g.v); sharp += [ang] * len(g.f); uvs += g.uv or [None] * len(g.f); sheet += [g.sheet] * len(g.v)
    me.from_pydata(v, [], f); me.materials.clear()
    for m in names: me.materials.append(make(m));
    if 'count' in ONLY:
        import traceback
        for g, m, _ in sorted(p.items, key=lambda i: -sum(len(q) - 2 for q in i[0].f))[:14]: print('RESULT  ', m, sum(len(q) - 2 for q in g.f), 'about', [round(sum(q[k] for q in g.v) / len(g.v), 1) for k in range(3)])
    dbl = {m for g, m, _ in p.items if g.sheet}
    for m in names: bpy.data.materials[m].use_backface_culling = bpy.data.materials[m].use_backface_culling if m in bpy.data.materials and m in getattr(make, 'dbl', set()) else m not in dbl
    make.dbl = getattr(make, 'dbl', set()) | dbl
    for m in make.dbl: bpy.data.materials[m].use_backface_culling = False
    me.polygons.foreach_set('material_index', mi); me.polygons.foreach_set('use_smooth', [True] * len(f)); me.update()
    if any(uvs):
        ul = me.uv_layers.new(name='UV')
        for q, u in zip(me.polygons, uvs):
            for li, x in zip(q.loop_indices, u or [(0, 0)] * len(q.loop_indices)): ul.data[li].uv = x
    # edges sharper than their own shape's angle are kept hard
    bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
    for e in bm.edges:
        if len(e.link_faces) == 2: e.smooth = e.calc_face_angle(0) < math.radians(sharp[e.link_faces[0].index])
    bm.to_mesh(me); bm.free()
    o = bpy.data.objects.new(p.name, me); bpy.context.scene.collection.objects.link(o)
    w = o.modifiers.new('w', 'WEIGHTED_NORMAL'); w.keep_sharp = True; w.weight = 60; bpy.context.view_layer.objects.active = o; bpy.ops.object.modifier_apply(modifier='w')
    # ---- the shade: from each point, how much of the sky over its own side is open within p.near metres ----
    tree = BVHTree.FromPolygons(v, f); N = [V() for _ in v]
    for q in me.polygons:
        for i in q.vertices: N[i] += q.normal * q.area
    dirs = [V((math.sqrt(u) * math.cos(a), math.sqrt(u) * math.sin(a), math.sqrt(1 - u))) for u, a in (((k + .5) / 26, k * 2.39996) for k in range(26))]
    ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = ca
    def open_(c, n):
        m = n.to_track_quat('Z', 'Y').to_matrix(); s = 0
        for d in dirs: h = tree.ray_cast(c + n * .012, m @ d, p.near); s += 1 if h[0] is None else (h[3] / p.near) * .6
        return s / len(dirs)
    for i, c in enumerate(v):
        n = N[i].normalized() if N[i].length > 1e-9 else V((0, 0, 1)); a = open_(c, n)
        if sheet[i]: a = max(a, open_(c, -n))
        a = 1 - p.dark * (1 - a) ** 1.1; ca.data[i].color = (*[min(1, max(0, x * a)) for x in col[i]], 1)
    tris = sum(len(q.vertices) - 2 for q in me.polygons); lo = [min(q[k] for q in v) for k in range(3)]; hi = [max(q[k] for q in v) for k in range(3)]
    print('RESULT', p.name, tris, 'tris; x %.2f..%.2f  y(up) %.2f..%.2f  z %.2f..%.2f' % (lo[0], hi[0], lo[2], hi[2], -hi[1], -lo[1]), ','.join(names)); return o
def finish(name, views, size=(620, 620), sun=(-1, -1.6, 2.2)):
    """builds every part, writes <name>.glb, and draws the views: (part, camera, looked at, lens)"""
    obs = {p.name: build(p) for p in PARTS}; bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=f'{OUT}/{name}.glb', export_format='GLB', export_vertex_color='ACTIVE', export_texcoords=any(o.data.uv_layers for o in obs.values()), export_animations=False, export_yup=True)
    if 'nopic' in ONLY: return
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 20; sc.cycles.use_denoising = True; sc.render.resolution_x, sc.render.resolution_y = size; sc.view_settings.view_transform = 'Standard'
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.clip_end = 500; s = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); s.data.energy = 3; s.rotation_euler = (-V(sun)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(s)
    w = sc.world = bpy.data.worlds.new('w'); w.use_nodes = True; next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (.55, .66, .8, 1)
    for m in bpy.data.materials:
        nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'Color'; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.inputs[6].default_value = b.inputs['Base Color'].default_value; nt.links.new(at.outputs[0], mx.inputs[7]); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
    for k, (part, a, look, lens) in enumerate(views):
        for n, o in obs.items(): o.hide_render = n not in part.split('+')
        cam.location = a; cam.data.lens = lens; cam.rotation_euler = (V(look) - V(a)).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{OUT}/{name}_{k}.png'; bpy.ops.render.render(write_still=True)
