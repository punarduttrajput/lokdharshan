# The trees, bushes and rocks of the walking worlds (js/scene/realWorlds.js modelBeds), in place of the cartoon-leaved ones:
#   tree1 mango: a low round dome        tree2 sal: tall, straight, narrow       tree3 neem: spreading, feathery
#   tree4 peepal: broad and heavy        pine1, pine2 deodar, old and young      bush, bush2
#   tree_kadamba: Krishna's tree at Kaliya's pool (its climbing bough along +z, its top at 4.75)      tree_banyan: the village's
#   rock1..4
# First the leaves: sprays of eight kinds are modelled and photographed from above into one picture (leaves_india.webp,
# four by two); a tree's crown is a few hundred folded cards that carry them, their normals turned out from the crown's
# middle so that it is lit as one soft mass. The bark's picture and its relief are made here too. Then each tree is
# photographed from the side and from above, for the stand-ins drawn far off (trees_far.webp).
#   blender --background --python forest.py -- <work folder> [leaves] [bark] [trees] [far] [look]
#   then node forest.mjs <work folder>     (shrinks them, names their pictures, and puts all in models/)
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import numpy as np
DO = [o for o in ONLY if '=' not in o] or ['leaves', 'bark', 'trees', 'far', 'look']; U = random.uniform
C = lambda *c: lin(c)
sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 48; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'Standard'
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 2.4; sun.data.angle = .2; sc.collection.objects.link(sun)
wd = sc.world = bpy.data.worlds.new('w'); wd.use_nodes = True; bg = next(n for n in wd.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = .75
def flat(name, rough=.6):
    m = bpy.data.materials.new(name); m.use_nodes = True; nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = rough; a = nt.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Color'; nt.links.new(a.outputs[0], b.inputs['Base Color']); return m
def thing(name, g, mats, mi=None, normals=None):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in g.v], [], g.f); [me.materials.append(m) for m in mats]; me.polygons.foreach_set('use_smooth', [True] * len(g.f))
    if mi: me.polygons.foreach_set('material_index', mi)
    if g.uv:
        ul = me.uv_layers.new(name='UV'); ul.data.foreach_set('uv', [x for q in g.uv for u in q for x in u])
    ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', [x for c in (g.c or [WHITE] * len(g.v)) for x in (*c, 1)]); me.color_attributes.active_color = ca; me.update()
    if normals: me.normals_split_custom_set_from_vertices([tuple(n) for n in normals])
    o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); return o
def photo(path, a, look, wide, w, h, up='Y'):
    cam.data.type = 'ORTHO'; cam.data.ortho_scale = wide; cam.location = a; cam.rotation_euler = (V(look) - V(a)).to_track_quat('-Z', up).to_euler(); sc.render.film_transparent = True; sc.render.resolution_x, sc.render.resolution_y = w, h; sc.render.image_settings.file_format = 'PNG'; sc.render.image_settings.color_mode = 'RGBA'; sc.render.filepath = path; bpy.ops.render.render(write_still=True)
    im = bpy.data.images.load(path, check_existing=False); A = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(A); bpy.data.images.remove(im); return A.reshape(h, w, 4)
def bleed(A, n=24):
    """the colour of the leaves carried out into the clear round them, so that no dark line shows at their edges"""
    a = A[..., 3:4].copy(); rgb = A[..., :3] * (a > .35); w = (a > .35).astype(np.float32)
    for _ in range(n):
        r = rgb.copy(); k = w.copy()
        for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0)): r += np.roll(rgb, (dy, dx), (0, 1)); k += np.roll(w, (dy, dx), (0, 1))
        new = (w == 0) & (k > 0); rgb = np.where(new, r / np.maximum(k, 1e-6), rgb); w = np.maximum(w, new.astype(np.float32))
    mean = (A[..., :3] * (a > .5)).sum((0, 1)) / max(1, (a > .5).sum()); return np.concatenate([np.where(w > 0, rgb, mean), np.maximum(a, 3 / 255)], -1)
def write(name, A, alpha=True, q=88):
    h, w = A.shape[:2]; im = bpy.data.images.new(name, w, h, alpha=alpha); im.alpha_mode = 'CHANNEL_PACKED'; im.pixels.foreach_set(A.astype(np.float32).ravel()); im.filepath_raw = f'{OUT}/{name}.png'; im.file_format = 'PNG'; im.save(); s = sc.render.image_settings; s.file_format = 'WEBP'; s.color_mode = 'RGBA' if alpha else 'RGB'; s.quality = q; im.save_render(f'{OUT}/{name}.webp', scene=sc); print('RESULT picture', name, w, h)

# ======================================== the leaf sprays ========================================
def leaf(L, W, c0, c1, rib, tip=.55, sharp=1.6, droop=22, fold=.25, wave=0., nl=9, veins=9):
    """a leaf along +y from the origin, its face to +z"""
    v, c, f = [], [], []; p = V((0, 0, 0)); nw = 6
    for k in range(nl + 1):
        t = k / nl; a = -droop * t; w = W / 2 * (math.sin(pi / 2 * min(1, t / tip)) ** .8 if t < tip else max(0, 1 - ((t - tip) / (1 - tip)) ** sharp)); w = max(w, .004)
        for q in range(nw + 1):
            u = q / nw * 2 - 1; v.append(p + V((u * w, 0, fold * w * abs(u) + wave * W * math.sin(t * 15 + u) * abs(u)))); s = .5 + .5 * math.sin((t * veins - abs(u) * 1.5) * 2 * pi); c.append(mix(mix(c0, c1, .25 + .5 * t + .35 * s * (abs(u) > .1)), rib, .75 if abs(u) < .05 else 0))
        am = math.radians(-droop * (t + .5 / nl)); p = p + V((0, math.cos(am), math.sin(am))) * (L / nl)
    for k in range(nl):
        for q in range(nw): a = k * (nw + 1) + q; f.append((a, a + 1, a + nw + 2, a + nw + 1))
    return Geo(v, f, c, sheet=True)
G = dict(mango=(C(.10, .26, .07), C(.26, .47, .13), C(.55, .66, .30)), teak=(C(.17, .36, .10), C(.38, .57, .19), C(.66, .74, .38)), peepal=(C(.09, .27, .10), C(.24, .48, .17), C(.62, .72, .40)), neem=(C(.16, .34, .08), C(.40, .58, .18), C(.52, .60, .30)), kad=(C(.12, .30, .08), C(.31, .53, .16), C(.66, .74, .36)), bush=(C(.13, .30, .09), C(.36, .56, .19), C(.60, .68, .34)), creep=(C(.10, .28, .09), C(.29, .50, .18), C(.55, .66, .34)))
WOOD = C(.30, .24, .16)
def spray(kind):
    out = []; put = lambda g, x, y, a, tilt=0, z=0, roll=0: out.append(g.rot(y=roll).rot(x=tilt).rot(z=-a).move(x, y, z)); stem = lambda P, r: out.append(sweep(spl(P, 14), lambda t: r * (1 - .7 * t), 6, tint=lambda a, t: mix(WOOD, G.get(kind, G['mango'])[1], t)))
    if kind == 'mango':
        stem([(0, -1, 0), (.03, -.3, .05), (0, .35, .08)], .030)
        for k in range(20): t = k / 19; put(leaf(U(.62, .84), U(.15, .19), *G['mango'], .45, 1.5, 34, .3, .04), .02 * math.sin(k), -.72 + 1.0 * t ** .8, (1 if k % 2 else -1) * (96 - 78 * t) + U(-14, 14), U(-14, 18), .02 * k * .4, U(-30, 30))
    if kind == 'teak':
        for P in ([(0, -1, 0), (.02, -.2, .05), (0, .3, .05)], [(0, -.5, 0), (-.25, -.15, .05), (-.42, .1, .05)], [(0, -.3, 0), (.25, 0, .05), (.42, .3, .05)]): stem(P, .026)
        for (x, y, a) in ((-.05, -.62, -70), (.05, -.60, 72), (-.02, -.25, -58), (.03, -.18, 60), (-.42, .1, -80), (-.40, .12, -20), (-.30, -.1, -120), (.42, .30, 88), (.42, .32, 24), (.28, .02, 128), (0, .28, -36), (0, .30, 34), (0, .32, 0), (-.18, -.2, -10), (.2, .05, 6)): put(leaf(U(.50, .64), U(.30, .38), *G['teak'], .48, 2.4, 24, .22, .05, 10, 11), x, y, a + U(-8, 8), U(-12, 16), U(0, .12), U(-25, 25))
    if kind == 'peepal':
        for P in ([(0, -1, 0), (-.02, -.2, .05), (0, .42, .05)], [(0, -.55, 0), (.28, -.2, .05), (.5, 0, .05)], [(0, -.35, 0), (-.28, 0, .05), (-.48, .22, .05)]): stem(P, .026)
        for (x, y, a) in ((-.03, -.70, -84), (.02, -.72, 70), (-.02, -.40, -64), (.12, -.38, 20), (.30, -.18, 110), (.5, 0, 80), (.5, 0, 20), (.30, -.16, -4), (-.2, -.1, -110), (-.48, .22, -82), (-.48, .22, -18), (-.26, .04, 12), (0, .1, 58), (0, .16, -50), (0, .42, -30), (0, .42, 36), (0, .44, 2)): put(leaf(U(.44, .54), U(.30, .36), *G['peepal'], .34, 1.35, 16, .15, .02, 10, 8), x, y, a + U(-8, 8), U(-10, 14), U(0, .12), U(-22, 22))
    if kind in ('neem', 'creep_') :
        for (x, y, a, L) in ((0, -.95, -34, 1.05), (0, -.95, 30, 1.1), (0, -.7, -62, .9), (0, -.65, 64, .9), (0, -.55, -12, 1.35), (0, -.5, 14, 1.35), (0, -.3, -44, .95), (0, -.25, 42, .95)):
            fr = [sweep(spl([(0, 0, 0), (.02, L * .5, .05), (0, L, -.08)], 8), .010, 5, tint=lambda a, t: G['neem'][2])]; n = 9
            for k in range(n):
                t = .16 + .82 * k / (n - 1)
                for s in (1, -1): fr.append(leaf(.30 * (1.1 - .5 * t), .095, *G['neem'], .4, 1.4, 26, .2, 0, 6, 5).rot(z=-s * (68 - 26 * t) + U(-6, 6)).move(0, L * t, .04 * math.sin(pi * t)))
            fr.append(leaf(.2, .08, *G['neem'], .4, 1.4, 20, .2, 0, 6, 5).move(0, L * .98, -.05)); out += [g.rot(z=-a).move(x, y, U(0, .15)) for g in fr]
        stem([(0, -1, 0), (0, -.2, .02)], .022)
    if kind == 'pine':
        stem([(0, -1, 0), (.02, 0, .02), (0, .95, -.05)], .030); tw = [(0, -1 + 1.9 * k / 13, (1 if k % 2 else -1) * U(48, 64), (1 - (k / 13) ** 1.6) * .62 + .14) for k in range(14)] + [(0, .2, 0, .7)]
        for (x, y, a, L) in tw:
            fr = [sweep([V((0, L * q / 4, -.05 * (q / 4) ** 2)) for q in range(5)], .010, 4, tint=lambda a, t: WOOD)]
            for k in range(int(150 * L)): t = U(.04, 1); fr.append(petal(U(.13, .19), .021, 0, 0, 0, 2, 2, C(.09, .22, .13), mix(C(.20, .36, .20), C(.44, .56, .36), U(0, 1)), .5, .6).rot(z=90 + U(-62, 62)).rot(x=U(-25, 25)).move(0, L * t, U(-.02, .03)))
            out += [g.rot(z=-a).move(x, y, U(-.03, .06)) for g in fr]
    if kind == 'kad':
        stem([(0, -1, 0), (.02, -.2, .05), (0, .5, .06)], .028)
        for k in range(7):
            t = k / 6
            for s in (1, -1): put(leaf(U(.50, .62) * (1.05 - .3 * t), U(.27, .33) * (1.05 - .25 * t), *G['kad'], .5, 1.9, 24, .22, .03, 10, 12), .0, -.80 + 1.18 * t, s * (84 - 44 * t) + U(-9, 9), U(-10, 14), .02 * k, s * U(0, 24))
        for (x, y, r) in ((-.34, .30, .135), (.40, -.28, .125)): out.append(ball(r * .8, (x, y, .22), 18, 12).tint(C(.86, .46, .10))); out += [sweep([V((x, y, .22)) + d * r * .7, V((x, y, .22)) + d * r * 1.25], .008, 4, tint=lambda a, t: mix(C(.95, .60, .16), C(1, .88, .55), t)) for d in (V((math.cos(j * 2.4) * math.sqrt(1 - q * q), math.sin(j * 2.4) * math.sqrt(1 - q * q), q)) for j, q in ((j, 1 - 1.5 * j / 130) for j in range(130)))]
    if kind == 'bush':
        for q in range(7):
            a = -66 + 22 * q; L = U(1.1, 1.6) if abs(a) < 50 else U(.9, 1.15); P = [V((0, -.98, 0)), V((sd(a) * L * .5, -.98 + cd(a) * L * .55, .06)), V((sd(a * 1.1) * L * .95, -.98 + cd(a * 1.1) * L, .02))]; stem([tuple(p) for p in P], .016); S = spl(P, 15)
            for k in range(3, 15): put(leaf(U(.24, .32), U(.12, .16), *G['bush'], .5, 1.8, 24, .25, .02, 7, 7), S[k].x, S[k].y, a + (1 if k % 2 else -1) * U(38, 70) * (1 if k < 14 else .1), U(-20, 20), S[k].z + U(0, .08), U(-30, 30))
    if kind == 'creep':
        for q in range(9):
            x = -.86 + 1.72 * q / 8 + U(-.05, .05); L = U(1.0, 1.92); P = spl([(x, 1, 0), (x + U(-.08, .08), 1 - L * .5, .03), (x + U(-.12, .12), 1 - L, 0)], 22); out.append(sweep(P, .008, 4, tint=lambda a, t: mix(WOOD, G['creep'][1], .5)))
            for k in range(22):
                if k / 21 * L > U(.2, .1) or k < 14: put(leaf(U(.15, .22) * (1.1 - .4 * k / 21), U(.14, .19) * (1.1 - .4 * k / 21), *G['creep'], .26, 1.3, 20, .2, .02, 7, 6), P[k].x, P[k].y, 180 + (1 if k % 2 else -1) * U(22, 74), U(-20, 20), U(0, .1), U(-30, 30))
    return join(out)
CELLS = ['mango', 'teak', 'peepal', 'neem', 'pine', 'kad', 'bush', 'creep']
if 'leaves' in DO:
    m = flat('spray', .5); A = np.zeros((1024, 2048, 4), np.float32); random.seed(3); sun.rotation_euler = V((.5, -.7, -1.4)).to_track_quat('-Z', 'Y').to_euler()
    for i, k in enumerate(CELLS): o = thing(k, spray(k), [m]); A[(i // 4) * 512:(i // 4) * 512 + 512, (i % 4) * 512:(i % 4) * 512 + 512] = bleed(photo(f'{OUT}/spray_{k}.png', (0, 0, 5), (0, 0, 0), 2.06, 512, 512)); bpy.data.objects.remove(o)
    write('leaves_india', A)

# ======================================== the bark ========================================
def noise(w, h, fx, fy, rs):
    """smooth noise that repeats, fx by fy cells"""
    g = rs.rand(fy, fx); y, x = np.meshgrid(np.arange(h) / h * fy, np.arange(w) / w * fx, indexing='ij'); xi, yi = x.astype(int), y.astype(int); u, v = x - xi, y - yi; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v); a = lambda i, j: g[(yi + j) % fy, (xi + i) % fx]; return (a(0, 0) * (1 - u) + a(1, 0) * u) * (1 - v) + (a(0, 1) * (1 - u) + a(1, 1) * u) * v
if 'bark' in DO:
    rs = np.random.RandomState(8); w, h = 512, 1024; warp = (noise(w, h, 5, 7, rs) - .5) * .10 + (noise(w, h, 14, 22, rs) - .5) * .03; x = np.arange(w)[None, :] / w + warp; H = np.zeros((h, w))
    for n, k, s in ((9, .55, 5), (17, .30, 9)):
        # plates: long ridges that split and join, cut across here and there
        off = noise(w, h, n, s, rs) * 1.6; r = np.abs(((x * n + off) % 1) - .5) * 2; cut = np.abs(((np.arange(h)[:, None] / h * s * 2.2 + noise(w, h, n, 3, rs) * 3) % 1) - .5) * 2; H += k * np.minimum(np.clip(r * 2.2, 0, 1), np.clip(cut * 5 + .25, 0, 1))
    H += .16 * noise(w, h, 64, 64, rs) + .10 * noise(w, h, 160, 160, rs); H = (H - H.min()) / (H.max() - H.min()); gy, gx = np.roll(H, -1, 0) - np.roll(H, 1, 0), np.roll(H, -1, 1) - np.roll(H, 1, 1); nz = np.dstack([-gx * 5.5, -gy * 5.5, np.ones_like(H)]); nz /= np.linalg.norm(nz, axis=2, keepdims=True)
    lo, hi = np.array([.15, .11, .085]), np.array([.56, .47, .38]); K = lo + (hi - lo) * (H ** 1.1)[..., None]; g = np.clip((noise(w, h, 6, 9, rs) - .52) * 3, 0, 1)[..., None] * H[..., None]; K = K * (1 - g * .45) + np.array([.46, .50, .40]) * g * .45; K *= (.86 + .28 * noise(w, h, 3, 4, rs))[..., None]  # (lichen in grey-green patches)
    one = np.ones((h, w, 1)); write('bark_india', np.concatenate([K, one], 2), False); write('bark_india_normal', np.concatenate([nz * .5 + .5, one], 2), False)

# ======================================== the trees ========================================
def limb(P, r0, r1, seg, tone, k=.8, flare=0.):
    n = len(P); return sweep(P, lambda t: (r0 + (r1 - r0) * t ** k) * (1 + flare * math.exp(-t * 14)), seg, skin=(max(1, round(r0 * 2 * pi / .9)), 1.8), caps=False, tint=lambda a, t: tuple(x * tone(t) for x in WHITE), shape=(lambda a, t: 1 + .22 * flare * math.exp(-t * 11) * sd(a * 5 + 40)) if flare else None)
class Tree:
    def __init__(s, cell, seed): s.cell = CELLS.index(cell); random.seed(seed); s.wood, s.cards, s.hang = [], [], []
    def branch(s, p, d, L, r0, r1, up=.35, seg=6, n=7, wob=.10, tone=.9):
        P = [V(p)]; q = V(d).normalized(); w = V((U(-1, 1), U(-1, 1), U(-1, 1)))
        for k in range(n): q = (q + V((0, 0, up / n)) + V((U(-1, 1), U(-1, 1), U(-.6, .6))) * wob + w * wob * .3).normalized(); P.append(P[-1] + q * (L / n))
        s.wood.append(limb(P, r0, r1, seg, lambda t: tone)); return P
    def card(s, p, d, size, shade=1., droop=.25, n=None):
        """a spray held out from p along d; n: which way its face looks (else about up)"""
        d = V(d).normalized(); n = V(n) if n else (V((U(-.9, .9), U(-.9, .9), 1.1))); x = d.cross(n).normalized(); n = x.cross(d).normalized(); w = size * .5; tip = V((0, 0, -droop * size)); hue = U(-1, 1)
        s.cards.append(([p - x * w + n * w * -.22, p + n * w * .10, p + x * w + n * w * -.22, p + d * size - x * w - n * w * .22 + tip, p + d * size + n * w * .10 + tip, p + d * size + x * w - n * w * .22 + tip], shade, hue))
    def foliage(s, P, t0, num, size, spread=.8, up=.25, droop=.25):
        n = len(P) - 1
        for k in range(num): t = t0 + (1 - t0) * (k + U(0, 1)) / num; q = t * n; i = min(int(q), n - 1); p = P[i].lerp(P[i + 1], q - i); d = (P[i + 1] - P[i]).normalized(); s.card(p, d * (.55 + .5 * t) + V((U(-1, 1), U(-1, 1), U(-.5, .8))) * spread + V((0, 0, up)), size * U(.8, 1.2), droop=droop)
    def build(s, name, bark, leaf_, mid=None, soft=.58):
        gs = [w for w in s.wood]; v, f, uv, c, nn, mi = [], [], [], [], [], []
        for g in gs: n = len(v); v += g.v; f += [tuple(i + n for i in q) for q in g.f]; uv += g.uv; c += g.c; mi += [0] * len(g.f)
        nb = len(v); me = bpy.data.meshes.new('t'); me.from_pydata([tuple(p) for p in v], [], f); nn = [x.normal.copy() for x in me.vertices]; bpy.data.meshes.remove(me)
        pts = [p for q, _, _ in s.cards for p in q]; lo, hi = [min(p[k] for p in pts) for k in range(3)], [max(p[k] for p in pts) for k in range(3)]; m = V(mid or ((lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, lo[2] + (hi[2] - lo[2]) * .38)); R = V([(b - a) / 2 for a, b in zip(lo, hi)]); cu, cv = (s.cell % 4) / 4, (s.cell // 4) / 2
        for q, sh, hue in s.cards:
            n = len(v); face = (q[2] - q[0]).cross(q[3] - q[0]).normalized(); mi_ = sum(q, V()) / 6; e = V([(mi_[k] - m[k]) / max(.3, R[k]) for k in range(3)]); depth = min(1, e.length); lit = (.30 + .70 * depth ** 1.5) * (.78 + .22 * max(-1, min(1, e.z))) * sh * (1 + .20 * random.uniform(-1, 1)); tint = tuple(max(0, min(1, lit * t)) for t in (1 + .10 * hue, 1, 1 - .14 * hue))
            for k, p in enumerate(q): o = V([(p[j] - m[j]) / max(.3, R[j]) for j in range(3)]); o = (o.normalized() if o.length > .01 else V((0, 0, 1))) + V((0, 0, .35)); f_ = face if face.dot(o) > 0 else -face; v.append(p); nn.append((o.normalized() * soft + f_ * (1 - soft)).normalized()); c.append(tint)
            for a in ((0, 1, 4, 3), (1, 2, 5, 4)): f.append(tuple(n + i for i in a)); mi.append(1); uv.append([(cu + (i % 3) / 2 / 4 * .996 + .0005, cv + (i // 3) / 2 * .994 + .0015) for i in a])
        o = thing(name, Geo(v, f, c, uv), [MATS[bark], MATS[leaf_]], mi, nn); print('RESULT', name, 'bark', sum(2 for g in gs for q in g.f), 'leaves', len(s.cards) * 4, 'box', [round(x, 1) for x in lo], [round(x, 1) for x in hi]); return o
MATS = {n: bpy.data.materials.new(n) for n in ('Bark_NormalTree', 'Leaves_NormalTree', 'Leaves_Pine', 'Leaves_Bush', 'Rocks', 'Kadamba_Flowers')}
az = lambda k, a=137.5: V((cd(k * a), sd(k * a), 0))
def broad(cell, seed, H, Ht, r, lims, env, sec, size, cards, up=.5, lean=.25, spread=.8, droop=.25, start=.42, wide=1.):
    """a leaf tree: trunk Ht of H high; lims great limbs, as long as env(share of the height) allows; sec boughs on each"""
    t = Tree(cell, seed); T = t.branch((0, 0, -.25), (U(-lean, lean) * .4, U(-lean, lean) * .4, 1), Ht + .25, r, r * .42, .5, 9, 8, .05, 1.); t.wood[0] = limb(T, r, r * .40, 10, lambda q: .62 + .38 * min(1, q * 5), .7, .75); n = len(T) - 1
    for k in range(lims):
        q = start + (1 - start) * (k + .5) / lims; i = min(int(q * n), n - 1); p = T[i].lerp(T[i + 1], q * n - i); a = k * 137.5 + U(-18, 18); el = 24 + 56 * ((k + .5) / lims) ** 1.1 + U(-7, 7); L = env((k + .5) / lims) * U(.86, 1.12); d = V((cd(a) * cd(el), sd(a) * cd(el), sd(el))); r1 = r * .40 * (1.15 - .45 * q); B = t.branch(p - d * .1, d, L, r1, r1 * .22, up, 6, 7, .13, .86); m = len(B) - 1; t.foliage(B, .55, max(2, cards // 2), size, spread, .25, droop)
        for j in range(sec):
            u = .30 + .66 * (j + U(.2, .8)) / sec; h = min(int(u * m), m - 1); e = (B[h + 1] - B[h]).normalized(); side = e.cross(V((0, 0, 1))).normalized() * (1 if j % 2 else -1); w = (e * U(.35, .8) + side * U(.6, 1.1) + V((0, 0, U(-.05, .55)))).normalized(); S = t.branch(B[h].lerp(B[h + 1], u * m - h), w, L * U(.36, .56) * (1.15 - .4 * u), r1 * .36, r1 * .10, up * .7, 4, 4, .16, .78); t.foliage(S, .22, cards, size, spread, .22, droop)
    return t
def deodar(seed, H, r, w, tiers, per, size):
    t = Tree('pine', seed); T = t.branch((0, 0, -.25), (0, 0, 1), H, r, .03, 0, 8, 12, .012, 1.); t.wood[0] = limb(T, r, .03, 9, lambda q: .6 + .3 * min(1, q * 4), .9, .5)
    for k in range(tiers):
        q = .20 + .78 * (k / (tiers - 1)) ** .92; z = H * q - .25; L = w * (1 - q) ** .78 * U(.86, 1.1) + .22; nb = per if q < .8 else per - 1
        for j in range(nb):
            a = k * 47 + j * 360 / nb + U(-14, 14); p = V((0, 0, z + U(-.12, .12))); d = V((cd(a), sd(a), U(.05, .22))); B = [p + V((cd(a), sd(a), 0)) * (L * s) + V((0, 0, .16 * L * s - .34 * L * s * s)) for s in (0, .25, .5, .75, 1)]; t.wood.append(limb(B, .055 * (1.1 - q), .012, 4, lambda s: .6)); m = max(2, round(L / size * 1.7))
            for i in range(m):
                s = (i + .6) / m; x = B[min(3, int(s * 4))].lerp(B[min(3, int(s * 4)) + 1], s * 4 - min(3, int(s * 4)))
                for g in ((1, -1) if i < m - 1 else (0,)): t.card(x, V((cd(a + g * 46), sd(a + g * 46), -.10)), size * U(.85, 1.1) * (1.1 - .35 * s), .92, .12, V((U(-.25, .25), U(-.25, .25), 1)))
    t.card(V((0, 0, H - .75)), (.05, 0, 1), size * .8, 1, 0, (1, .2, .1)); t.card(V((0, 0, H - .75)), (0, .05, 1), size * .8, 1, 0, (.1, 1, .1)); return t
dome = lambda R, k=1.: lambda q: R * k * (.74 + .62 * math.sin(pi * min(1, .10 + q * .72)) - .34 * q)
def grow():
    O_ = {}
    O_['tree1'] = broad('mango', 21, 7.6, 3.6, .34, 11, dome(2.55), 5, 1.2, 6, .6).build('tree1', 'Bark_NormalTree', 'Leaves_NormalTree')
    O_['tree2'] = broad('teak', 32, 10.4, 7.0, .30, 13, lambda q: 1.75 + .55 * math.sin(pi * (.15 + q * .7)), 4, 1.15, 6, .7, .12, start=.40).build('tree2', 'Bark_NormalTree', 'Leaves_NormalTree')
    O_['tree3'] = broad('neem', 43, 8.8, 4.3, .28, 11, dome(2.95), 5, 1.35, 5, .8, .35, .7, .34).build('tree3', 'Bark_NormalTree', 'Leaves_NormalTree')
    O_['tree4'] = broad('peepal', 54, 8.6, 3.5, .46, 12, dome(3.1), 5, 1.25, 6, .65, .2).build('tree4', 'Bark_NormalTree', 'Leaves_NormalTree')
    O_['pine1'] = deodar(65, 11.5, .30, 3.3, 17, 7, 1.45).build('pine1', 'Bark_NormalTree', 'Leaves_Pine', (0, 0, 4), .6)
    O_['pine2'] = deodar(76, 6.6, .17, 2.0, 12, 6, 1.15).build('pine2', 'Bark_NormalTree', 'Leaves_Pine', (0, 0, 2.2), .6)
    for n, seed, R, H, num in (('bush', 87, .95, 1.25, 46), ('bush2', 98, 1.25, .95, 50)):
        t = Tree('bush', seed)
        for k in range(num): a = k * 137.5; u = math.sqrt((k + .5) / num); el = 86 - 66 * u; t.card(V((cd(a) * R * .22 * u, sd(a) * R * .22 * u, -.06)), (cd(a) * cd(el), sd(a) * cd(el), sd(el)), (R * u + H * (1 - u)) * U(.85, 1.12), 1., .18, V((-cd(a) * sd(el), -sd(a) * sd(el), cd(el))) + V((U(-.5, .5), U(-.5, .5), .2)))
        t.wood.append(limb([V((0, 0, -.2)), V((.02, 0, .1)), V((0, .02, .3))], .05, .02, 5, lambda q: .5)); O_[n] = t.build(n, 'Bark_NormalTree', 'Leaves_Bush', (0, 0, .15))
    # ---- the kadamba: a trunk to lean on, two boughs lying level along +z (the game's; -y here) out over the water ----
    t = broad('kad', 109, 11, 7.0, .62, 11, dome(3.5), 5, 1.4, 6, .6, .10, start=.74)
    for s in (1, -1): B = [V((s * .30, -.2, 4.05)), V((s * .42, -1.2, 4.42)), V((s * .46, -2.6, 4.45)), V((s * .44, -4.0, 4.44)), V((s * .42, -5.4, 4.50)), V((s * .70, -6.6, 4.9))]; P = spl(B, 14); t.wood.append(limb(P, .40, .14, 8, lambda q: .9)); t.foliage(P, .86, 7, 1.1); [t.foliage(t.branch(P[i], (s * 1., U(-.4, .1), U(.1, .5)), U(1.1, 1.7), .07, .02, .3, 4, 4, .15, .8), .3, 5, 1.0) for i in (7, 10, 12)]
    O_['tree_kadamba'] = t.build('tree_kadamba', 'Bark_NormalTree', 'Leaves_NormalTree')
    # ---- the banyan: limbs spread flat, and roots let down from them to the ground ----
    t = broad('peepal', 120, 9.5, 3.2, .78, 11, lambda q: 6.0 - 2.4 * q ** 1.4, 6, 1.5, 8, .55, .12, start=.55)
    for k in range(5): a = k * 72 + 20; t.wood.append(limb(spl([(.62 * cd(a), .62 * sd(a), -.2), (.58 * cd(a), .58 * sd(a), .9), (.44 * cd(a + 8), .44 * sd(a + 8), 2.0), (.30 * cd(a + 14), .30 * sd(a + 14), 3.1)], 8), .24, .12, 6, lambda q: .75))
    lims = [w for w in t.wood[1:] if len(w.v) == 6 * 8][:11]
    for k, w in enumerate(lims):
        for j in (4, 6):
            if (k + j) % 3 == 0: continue
            p = sum((w.v[j * 6 + i] for i in range(6)), V()) / 6; z = 0 if k % 2 == 0 and j == 4 else U(1.8, 2.9); n_ = 2 if z else 1
            for i in range(n_): q = p + V((U(-.12, .12), U(-.12, .12), 0)); t.wood.append(limb(spl([tuple(q), (q.x + U(-.06, .06), q.y + U(-.06, .06), (q.z + z) / 2), (q.x + U(-.10, .10), q.y + U(-.10, .10), z - (.2 if not z else 0))], 7), .035 if z else .085, .015 if z else .11, 4 if z else 6, lambda q: .8))
    O_['tree_banyan'] = t.build('tree_banyan', 'Bark_NormalTree', 'Leaves_NormalTree')
    return O_
def rock(name, seed, size, cuts):
    """a boulder: a ball cut by planes, its faces worn and broken, laid with the photograph of rock from three sides"""
    from mathutils import noise as nz
    random.seed(seed); bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=4, radius=1); pl = [(V((U(-1, 1), U(-1, 1), U(-.5, 1))).normalized(), U(.55, .84)) for _ in range(cuts)]; off = V((seed, seed * 2, 0))
    for v in bm.verts:
        p = v.co.copy(); s = 1 / max([1.0] + [p.dot(n) / d for n, d in pl]); q = p * s; q += p * (.09 * nz.noise(p * 1.6 + off) + .05 * nz.noise(p * 4 + off) + .022 * nz.noise(p * 10 + off)); step = .035 * math.sin(q.z * 19 + 3 * nz.noise(p * 2 + off)); q += V((p.x, p.y, 0)) * step; v.co = V((q.x * size[0], q.y * size[1], (q.z + .62) * size[2]))
    bmesh.ops.triangulate(bm, faces=bm.faces); bm.normal_update(); me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o); bpy.context.view_layer.objects.active = o; d = o.modifiers.new('d', 'DECIMATE'); d.ratio = 900 / len(me.polygons); bpy.ops.object.modifier_apply(modifier='d'); me = o.data
    g = Geo([v.co.copy() for v in me.vertices], [tuple(p.vertices) for p in me.polygons]); N = [v.normal.copy() for v in me.vertices]; tree = BVHTree.FromPolygons(g.v, g.f); K = .34; uv, vv, ff, cc, nn = [], [], [], [], []
    for p in me.polygons:  # (each face is laid by the side it looks to most)
        a = [abs(x) for x in p.normal]; k = a.index(max(a)); uv.append([((q.y, q.z) if k == 0 else (q.x, q.z) if k == 1 else (q.x, q.y)) for q in (g.v[i] * K for i in p.vertices)])
    c = []
    for q, n in zip(g.v, N): ao = 1 - .55 * max(0, 1 - q.z / (.45 * size[2])) ** 1.5; dip = tree.ray_cast(q + n * .02, n, .5)[0]; h = .5 + .5 * math.sin(q.z * 9 + q.x * 2); c.append(tuple(x * ao * (.7 if dip else 1) for x in mix((.70, .72, .72), (.88, .93, .98), h)))
    bpy.data.objects.remove(o); o = thing(name, Geo(g.v, g.f, c, [[tuple(x) for x in q] for q in uv]), [MATS['Rocks']]); print('RESULT', name, len(g.f), 'tris'); return o
def paint():
    """the pictures laid on, for the photographs"""
    for n, f, a in (('Bark_NormalTree', 'bark_india', 0), ('Leaves_NormalTree', 'leaves_india', 1), ('Leaves_Pine', 'leaves_india', 1), ('Leaves_Bush', 'leaves_india', 1), ('Rocks', None, 0)):
        m = MATS[n]; m.use_nodes = True; nt = m.node_tree; b = next(q for q in nt.nodes if q.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = .85; k = nt.nodes.new('ShaderNodeVertexColor'); k.layer_name = 'Color'
        if not f: f = os.path.abspath(HERE_ + '/../../../img/terrain/rock_diff.webp') if os.path.exists(HERE_ + '/../../../img/terrain/rock_diff.webp') else None
        t = nt.nodes.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f if f and os.path.sep in f else f'{OUT}/{f}.png') if f else None; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; nt.links.new(t.outputs[0], mx.inputs[6]); nt.links.new(k.outputs[0], mx.inputs[7]); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
        if a: g = nt.nodes.new('ShaderNodeMath'); g.operation = 'GREATER_THAN'; g.inputs[1].default_value = .45; nt.links.new(t.outputs[1], g.inputs[0]); nt.links.new(g.outputs[0], b.inputs['Alpha']); tl = nt.nodes.new('ShaderNodeBsdfTranslucent'); nt.links.new(mx.outputs[2], tl.inputs[0]); tr = nt.nodes.new('ShaderNodeBsdfTransparent'); m1 = nt.nodes.new('ShaderNodeMixShader'); nt.links.new(g.outputs[0], m1.inputs[0]); nt.links.new(tr.outputs[0], m1.inputs[1]); nt.links.new(tl.outputs[0], m1.inputs[2]); m2 = nt.nodes.new('ShaderNodeMixShader'); m2.inputs[0].default_value = .5; nt.links.new(b.outputs[0], m2.inputs[1]); nt.links.new(m1.outputs[0], m2.inputs[2]); nt.links.new(m2.outputs[0], next(q for q in nt.nodes if q.type == 'OUTPUT_MATERIAL').inputs[0])
HERE_ = os.path.dirname(os.path.abspath(__file__))
if 'trees' in DO or 'far' in DO or 'look' in DO:
    T_ = grow(); T_.update({n: rock(n, s, z, c) for n, s, z, c in (('rock1', 5, (1.5, 1.2, 1.15), 7), ('rock2', 6, (1.25, 1.35, .85), 9), ('rock3', 7, (1.0, .95, 1.6), 6), ('rock4', 9, (1.9, 1.3, .7), 8))})
    if 'trees' in DO:
        for n, o in T_.items(): bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.ops.export_scene.gltf(filepath=f'{OUT}/{n}.glb', export_format='GLB', export_vertex_color='ACTIVE', export_animations=False, export_yup=True, use_selection=True)
    paint(); sun.data.energy = 3; bg.inputs[1].default_value = .8; [setattr(o, 'hide_render', True) for o in T_.values()]
    if 'far' in DO:
        for n in ('tree_banana', 'tree_bamboo'):  # (made before: kadali_venu.py; their colours are in their points)
            had = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.abspath(f'{HERE_}/../../../models/{n}.glb')); new = [o for o in bpy.data.objects if o not in had and o.type == 'MESH']; T_[n] = new
            for o in new:
                o.hide_render = True
                for m in o.data.materials: nt = m.node_tree; b = next(q for q in nt.nodes if q.type == 'BSDF_PRINCIPLED'); k = nt.nodes.new('ShaderNodeVertexColor'); k.layer_name = o.data.color_attributes[0].name; nt.links.new(k.outputs[0], b.inputs['Base Color'])
        A = np.zeros((512, 2048, 4), np.float32); sun.rotation_euler = V((.5, .8, -1.2)).to_track_quat('-Z', 'Y').to_euler(); sizes = {}
        for i, n in enumerate(('tree1', 'tree2', 'tree3', 'tree4', 'pine1', 'pine2', 'tree_banana', 'tree_bamboo')):
            L = T_[n] if isinstance(T_[n], list) else [T_[n]]; [setattr(o, 'hide_render', False) for o in L]; P = [o.matrix_world @ V(q) for o in L for q in o.bound_box]; top = max(p.z for p in P); wide = 2 * max(max(abs(p.x), abs(p.y)) for p in P); S = round(max(top + .1, wide) * 1.02, 2); sizes[n] = (S, round(top, 2)); sun.data.energy = 2.2
            A[256:, i * 256:i * 256 + 256] = bleed(photo(f'{OUT}/far_{n}.png', (0, -40, S / 2 - .05), (0, 0, S / 2 - .05), S, 256, 256), 12); A[:256, i * 256:i * 256 + 256] = bleed(photo(f'{OUT}/far_{n}_top.png', (0, 0, 60), (0, 0, 0), S, 256, 256), 12); [setattr(o, 'hide_render', True) for o in L]
        write('trees_far', A); print('RESULT sizes', sizes)
    if 'look' in DO:
        cam.data.type = 'PERSP'; sc.render.film_transparent = False; bg.inputs[0].default_value = (.62, .76, .92, 1); sun.rotation_euler = V((.8, .9, -1.1)).to_track_quat('-Z', 'Y').to_euler(); sun.data.energy = 3.4; soil = flat('soil', 1); gr = thing('ground', rev([(60, 0), (0, 0)], 32).tint(C(.36, .40, .22)), [soil])
        def view(n, d, h, lens=45, w=420, ht=460):
            T_[n].hide_render = False; cam.location = (d * .35, -d, h * .55 + 1.2); cam.data.lens = lens; cam.rotation_euler = (V((0, 0, h * .5)) - cam.location).to_track_quat('-Z', 'Y').to_euler(); sc.render.resolution_x, sc.render.resolution_y = w, ht; sc.render.image_settings.file_format = 'PNG'; sc.render.filepath = f'{OUT}/look_{n}.png'; bpy.ops.render.render(write_still=True); T_[n].hide_render = True
        for n, d, h in (('tree1', 13, 7.5), ('tree2', 17, 11), ('tree3', 15, 9), ('tree4', 15, 8.5), ('pine1', 17, 11.5), ('pine2', 11, 6.6), ('tree_kadamba', 18, 11), ('tree_banyan', 20, 9.5), ('bush', 3.4, 1.4), ('bush2', 3.4, 1.2), ('rock1', 5.5, 1.8), ('rock3', 5.5, 2.4)): view(n, d, h)
