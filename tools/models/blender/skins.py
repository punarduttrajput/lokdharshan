# The surfaces laid on what is built (img/stone/, read by js/scene/arch.js) and on Meru (js/scene/realWorlds.js):
#   thatch, thatch_n   straw laid down a roof, course over course        mud, mud_n   a wall plastered by hand with clay and chaff
#   carving, carving_n one bay of a temple tower's wall: a niche with its figure between pilasters, mouldings and lotus petals
#   straw              one tuft of straw on a clear ground (thatch.py lays a few hundred on each roof)
# The first two are drawn straw by straw here; the last two are modelled and photographed.
#   blender --background --python skins.py -- <work folder> [thatch] [mud] [carving] [straw]
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import numpy as np
DO = ONLY or ['thatch', 'mud', 'carving', 'straw']; sc = bpy.context.scene
def write(name, A, alpha=False, q=86):
    h, w = A.shape[:2]; A = np.dstack([A, np.ones((h, w))]) if A.shape[2] == 3 else A; im = bpy.data.images.new(name, w, h, alpha=alpha); im.alpha_mode = 'CHANNEL_PACKED'; im.pixels.foreach_set(A.astype(np.float32).ravel()); s = sc.render.image_settings; s.file_format = 'WEBP'; s.color_mode = 'RGBA' if alpha else 'RGB'; s.quality = q; sc.view_settings.view_transform = 'Standard'; im.save_render(f'{OUT}/{name}.webp', scene=sc)
    s.file_format = 'PNG'; im.save_render(f'{OUT}/{name}.png', scene=sc); c = np.where(A[..., :3] <= .04045, A[..., :3] / 12.92, ((A[..., :3] + .055) / 1.055) ** 2.4); print('RESULT', name, w, h, 'mean (linear)', [round(float(x), 4) for x in c.reshape(-1, 3).mean(0)])
def relief(H, k): gy, gx = np.roll(H, -1, 0) - np.roll(H, 1, 0), np.roll(H, -1, 1) - np.roll(H, 1, 1); n = np.dstack([-gx * k, -gy * k, np.ones_like(H)]); return n / np.linalg.norm(n, axis=2, keepdims=True) * .5 + .5
def noise(w, h, fx, fy, rs):
    g = rs.rand(fy, fx); y, x = np.meshgrid(np.arange(h) / h * fy, np.arange(w) / w * fx, indexing='ij'); xi, yi = x.astype(int), y.astype(int); u, v = x - xi, y - yi; u, v = u * u * (3 - 2 * u), v * v * (3 - 2 * v); a = lambda i, j: g[(yi + j) % fy, (xi + i) % fx]; return (a(0, 0) * (1 - u) + a(1, 0) * u) * (1 - v) + (a(0, 1) * (1 - u) + a(1, 1) * u) * v
def soft(A, n=1):
    for _ in range(n): A = (A * 2 + np.roll(A, 1, 0) + np.roll(A, -1, 0) + np.roll(A, 1, 1) + np.roll(A, -1, 1)) / 6
    return A
def strands(K, H, rs, x0, y0, L, slant, wide, col, lift):
    """one straw drawn over what lies there, from y0 down L rows"""
    h, w = H.shape; n = int(L); t = np.arange(n) / n; ys = (int(y0) - np.arange(n)) % h; xs = x0 + slant * t * n + math.sin(x0) * 2 * t * t
    for d in range(wide): xi = (np.floor(xs).astype(int) + d) % w; e = 1 - abs((d + .5) / wide * 2 - 1) * .5; K[ys, xi] = col * (.72 + .28 * e) * (.86 + .22 * t)[:, None]; H[ys, xi] = lift + .10 * e
if 'thatch' in DO:
    # four courses to the picture, each laid from the lowest up, so that each hangs over the one beneath
    rs = np.random.RandomState(4); w = h = 512; K = np.zeros((h, w, 3)) + (.13, .10, .06); H = np.zeros((h, w)); tones = [np.array(c) for c in ((.74, .62, .40), (.62, .51, .33), (.52, .45, .33), (.80, .70, .48), (.44, .36, .24), (.58, .54, .45))]
    for c in range(5):
        for k in range(1500): col = tones[rs.randint(6)] * rs.uniform(.72, 1.08); y = c * 128 + 150 + rs.uniform(-10, 26); L = rs.uniform(110, 172); strands(K, H, rs, rs.uniform(0, w), y, L, rs.normal(0, .07), rs.randint(1, 4), col, .30 + .45 * (k / 1500) + 0)
    # the ends of each course throw a shade on the next
    y = np.arange(h)[:, None]; g = np.clip(((-(y - 40)) % 128) / 128, 0, 1); K *= (.62 + .38 * np.clip(g * 5, 0, 1))[..., None]; K *= (.84 + .32 * noise(w, h, 4, 4, rs))[..., None]; write('thatch', np.clip(K, 0, 1)); write('thatch_n', relief(soft(H, 1), 2.2))
if 'mud' in DO:
    rs = np.random.RandomState(9); w = h = 512; H = .5 * noise(w, h, 5, 5, rs) + .28 * noise(w, h, 13, 11, rs) + .10 * noise(w, h, 40, 40, rs) + .08 * noise(w, h, 128, 128, rs); K = np.zeros((h, w, 3)) + (.66, .52, .39)
    for k in range(70):  # the sweeps of the hand that spread it: broad shallow arcs
        cx, cy, r, a0 = rs.uniform(0, w), rs.uniform(0, h), rs.uniform(60, 130), rs.uniform(0, 6.28)
        for f in range(4):
            a = a0 + np.arange(0, 1.1, .008); X = (cx + (r + f * 9) * np.cos(a)).astype(int) % w; Y = (cy + (r + f * 9) * np.sin(a)).astype(int) % h; e = np.sin(np.pi * np.arange(len(a)) / len(a))
            for d in range(-3, 4): H[(Y + d) % h, X] -= .012 * e * (1 - abs(d) / 4)
    for k in range(700):  # chaff in it
        x, y, a, L = rs.uniform(0, w), rs.uniform(0, h), rs.uniform(0, 3.14), rs.uniform(5, 16); n = int(L); X = (x + np.cos(a) * np.arange(n)).astype(int) % w; Y = (y + np.sin(a) * np.arange(n)).astype(int) % h; K[Y, X] = np.array((.80, .69, .48)) * rs.uniform(.7, 1.05); H[Y, X] += .05
    # cracks where it dried: between cells of scattered points
    P = rs.rand(46, 2); yy, xx = np.meshgrid(np.arange(h) / h, np.arange(w) / w, indexing='ij'); xx = xx + (noise(w, h, 9, 9, rs) - .5) * .05; yy = yy + (noise(w, h, 9, 9, rs) - .5) * .05; D = np.stack([np.hypot((xx - p[0] + .5) % 1 - .5, (yy - p[1] + .5) % 1 - .5) for p in P]); D.sort(0); cr = np.clip(1 - (D[1] - D[0]) / .006, 0, 1) * np.clip((noise(w, h, 5, 5, rs) - .50) * 5, 0, 1); H -= cr * .16; K *= (1 - cr * .55)[..., None]
    K *= (.78 + .40 * noise(w, h, 4, 4, rs) * .6 + .16 * noise(w, h, 24, 24, rs))[..., None]; write('mud', np.clip(K, 0, 1)); write('mud_n', relief(soft(H, 1), 5))
# ---- what is modelled: photographed straight on, its colour and then its relief ----
sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; sc.cycles.use_denoising = True
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.type = 'ORTHO'; wd = sc.world = bpy.data.worlds.new('w'); wd.use_nodes = True; bg = next(n for n in wd.node_tree.nodes if n.type == 'BACKGROUND')
def solid(g, name):
    me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in g.v], [], g.f); me.validate(); ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', [x for c in (g.c or [WHITE] * len(g.v)) for x in (*c, 1)]); o = bpy.data.objects.new(name, me); sc.collection.objects.link(o)
    bm = bmesh.new(); bm.from_mesh(me)
    if not g.sheet: bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(me); bm.free(); me.polygons.foreach_set('use_smooth', [True] * len(me.polygons)); me.set_sharp_from_angle(angle=.7); return o
def shot(path, w, h, raw=False, clear=False):
    sc.render.film_transparent = clear; sc.render.resolution_x, sc.render.resolution_y = w, h; s = sc.render.image_settings; s.file_format = 'PNG'; s.color_mode = 'RGBA'; sc.view_settings.view_transform = 'Raw' if raw else 'Standard'; sc.render.filepath = path; bpy.ops.render.render(write_still=True); im = bpy.data.images.load(path, check_existing=False); im.colorspace_settings.name = 'Non-Color'; A = np.empty(w * h * 4, np.float32); im.pixels.foreach_get(A); return A.reshape(h, w, 4).astype(np.float64)
if 'straw' in DO:
    rs = random.Random(5); out = [sweep(spl([(x, .98 - 1.0 * rs.random() ** 1.6, k * .0006), (x + rs.uniform(-.05, .05), -.1, k * .0006), (x + rs.uniform(-.16, .16), -rs.uniform(.35, 1.0), k * .0006)], 7), .011, 4, tint=lambda a, t, c=mix(lin((.80, .70, .46)), lin((.46, .38, .26)), rs.random()): mix(c, (0, 0, 0), .25 * (1 - t))) for k in range(230) for x in [rs.uniform(-.86, .86)]]
    o = solid(join(out), 'straw'); m = bpy.data.materials.new('s'); m.use_nodes = True; b = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); a = m.node_tree.nodes.new('ShaderNodeVertexColor'); a.layer_name = 'Color'; m.node_tree.links.new(a.outputs[0], b.inputs['Base Color']); o.data.materials.append(m); bg.inputs[0].default_value = (1, 1, 1, 1); bg.inputs[1].default_value = 1.1; cam.location = (0, 0, 4); cam.data.ortho_scale = 2.02
    A = shot(f'{OUT}/straw_shot.png', 256, 256, clear=True); on = A[..., 3] > .4; mean = A[on][:, :3].mean(0); A[..., :3] = np.where(on[..., None], A[..., :3], mean); write('straw', A, True); bpy.data.objects.remove(o)
if 'carving' in DO:
    # one bay, 2 wide and 2 high (x, z), its face to -y; what passes its sides or its top comes in again at the other
    P = []; B = lambda w, d, h, x, z, b=.012: P.append(box(w, d, h, (x, 0, z), b)); band = lambda z, h, d: B(2.4, d, h, 0, z)
    P.append(box(2.6, .1, 2.6, (0, .12, 1), 0)); band(.05, .10, .56); band(.17, .06, .44); band(.38, .05, .46); band(1.60, .07, .46); band(1.71, .05, .56); band(1.94, .12, .62)
    for k in range(-1, 9): P.append(petal(.25, .24, 0, 0, -.35, 8, 6, WHITE, WHITE, .42, .5).rot(y=-90).rot(z=-90).scale(1, 1.6, 1).move(-1 + .25 * (k + .5), -.225, .19))  # (lotus petals standing at the foot)
    for k in range(-1, 14): B(.075, .52, .07, -1 + 2 / 13 * (k + .5), 1.655); 
    for k in range(-1, 11): P.append(ball(.052, (-1 + .2 * (k + .5), -.30, 1.825), 12, 8))
    for x in (-1, 1): B(.30, .40, 1.2, x, 1.0); B(.38, .46, .08, x, .48); B(.38, .46, .06, x, 1.50); B(.34, .44, .05, x, 1.36); P.append(rev([(.0, 0), (.13, 0), (.13, .02), (.0, .02)], 8).rot(x=90).move(x, -.20, .98)); P += [petal(.12, .09, 12, 12, .3, 5, 4, WHITE, WHITE).round(8).rot(x=90).move(x, -.21, .98)]
    for x in (-.56, .56): P.append(rev([(.055, .44), (.055, .5), (.040, .54), (.040, 1.12), (.052, 1.15), (.040, 1.18), (.075, 1.24), (.075, 1.27)], 14).move(x, -.17, 0))
    P.append(box(1.02, .10, .84, (0, .02, .82), 0)); B(1.30, .42, .06, 0, 1.30)
    for r, d in ((.50, .36), (.42, .30)): P.append(sweep([V((r * cd(a) * (1 + .06 * sd(a * 9)), -d / 2, 1.32 + .46 * r * sd(a))) for a in range(0, 181, 9)], .034, 6))
    P.append(ball(.07, (0, -.22, 1.52), 12, 8)); P += [petal(.13, .08, 20, 20, .3, 5, 4, WHITE, WHITE).round(7, .03).rot(x=90).move(0, -.2, 1.52)]
    # the figure in the niche, seated on a lotus
    P += [petal(.17, .13, 18, 46, .35, 6, 4, WHITE, WHITE).round(12, .16, j * 15).move(0, -.12, .47 + j * .03) for j in range(2)]; Bl = lambda r, at, sq: P.append(ball(r, at, 18, 12, sq))
    Bl(.13, (0, -.12, .80), (1, .8, 1.25)); Bl(.085, (0, -.15, 1.03), (.85, .9, 1.1)); P.append(rev([(.088, 0), (.092, .03), (.07, .07), (.074, .09), (.045, .14), (.05, .16), (0, .24)], 14).move(0, -.15, 1.07)); Bl(.12, (0, -.10, .62), (1.3, .9, .6))
    for s in (1, -1): P.append(sweep(spl([(s * .05, -.14, .60), (s * .30, -.18, .60), (s * .24, -.28, .57), (s * -.04, -.30, .57)], 14), .062, 8)); P.append(sweep(spl([(s * .13, -.12, .92), (s * .22, -.13, .80), (s * .20, -.22, .70), (s * .05, -.28, .70)], 14), lambda t: .042 - .012 * t, 8)); P.append(sweep(spl([(s * .12, -.10, .93), (s * .25, -.08, .92), (s * .29, -.12, 1.06)], 10), lambda t: .036 - .01 * t, 8)); P.append(ball(.045, (s * .295, -.13, 1.12), 10, 8)); P.append(ball(.028, (s * .09, -.15, 1.0), 8, 6))
    P.append(ring(.21, .17, .03, 28, .008).rot(x=90).move(0, -.03, 1.05)); P += [ball(.02, (.23 * cd(a), -.04, 1.05 + .23 * sd(a)), 8, 6) for a in range(-20, 201, 20)]
    G = join([Geo(g.v, g.f) for g in P]); o = solid(Geo(G.v, G.f), 'bay'); me = o.data
    stone = bpy.data.materials.new('st'); stone.use_nodes = True; b = next(n for n in stone.node_tree.nodes if n.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (.8, .8, .8, 1); b.inputs['Roughness'].default_value = 1; me.materials.append(stone); bg.inputs[1].default_value = 1.0
    cam.location = (0, -6, 1); cam.rotation_euler = (pi / 2, 0, 0); cam.data.ortho_scale = 2; A = shot(f'{OUT}/c1.png', 1024, 1024); K = A[..., :3]; K = K / np.percentile(K, 97); write('carving', np.clip(K, 0, 1), q=82)
    nm = bpy.data.materials.new('nm'); nm.use_nodes = True; nt = nm.node_tree; nt.nodes.clear(); ge = nt.nodes.new('ShaderNodeNewGeometry'); vm = nt.nodes.new('ShaderNodeVectorMath'); vm.operation = 'MULTIPLY_ADD'; vm.inputs[1].default_value = (.5, .5, .5); vm.inputs[2].default_value = (.5, .5, .5); em = nt.nodes.new('ShaderNodeEmission'); ou = nt.nodes.new('ShaderNodeOutputMaterial'); nt.links.new(ge.outputs['Normal'], vm.inputs[0]); nt.links.new(vm.outputs[0], em.inputs[0]); nt.links.new(em.outputs[0], ou.inputs[0]); me.materials[0] = nm; sc.cycles.use_denoising = False
    A = shot(f'{OUT}/c2.png', 1024, 1024, raw=True); N = np.dstack([A[..., 0], A[..., 2], 1 - A[..., 1]]); write('carving_n', np.clip(N, 0, 1), q=88)
