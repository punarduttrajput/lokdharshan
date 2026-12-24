# The grasses of Bharata, each a clump standing on z = 0, its size in metres as it grows; one part each, so that a bed can
# plant hundreds of one kind as instances:
#   durva       low creeping lawn grass with its three-fingered heads (offered to Ganesha)       .28
#   kusha       the sacred grass of the yajna: stiff, upright, needle-pointed, blue-green         .75
#   munja       a great fountain of arching leaves with buff plumes (the brahmachari's girdle)    2.2
#   kasha       tall river grass with silver-white silk plumes, that flowers in Sharad            2.1
#   ushira      vetiver: dense and straight, with thin purple-brown panicles                      1.5
#   meadow      soft mixed meadow blades with seed heads                                          .60
#   straw       the dry west's burnt tussock                                                      .55
#   frost       short stiff alpine tufts, grey with rime at the tips                              .26
#   reeds       nala: broad-leaved reeds of the water's edge, with dark brown plumes              2.6
#   barnyard    bent seeding grass for field edges, with drooping green-gold ears                 .95
# Each is made three times over, for the game to draw by how near it is (js/scene/grasses.js): <name>_0 close to, in
# grass_near.glb, that a phone never loads; <name>_1 a few steps off and <name>_2 beyond that, in grass_kit.glb.
#   blender --background --python grass_kit.py -- <work folder> [nopic]
#   then shrink.mjs <work>/grass_kit.glb models/arch/grass_kit.glb, and the same for grass_near.glb
# Every blade is a folded strip, darker at its foot and lighter at its tip; plumes are crossed cards of fine strands.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
MAT.update({'leaf_grass': ((1, 1, 1), 0, .62, None), 'leaf_plume': ((1, 1, 1), 0, .85, None)})
LV = 0  # which of the three is being made: fewer blades, of fewer pieces, each a little broader
FEW, BROAD_ = (.62, .27, .10), (1.12, 1.75, 3.3)
U = random.uniform; c_ = lambda *c: lin(c)
def blade(L, W, a0, bend, foot, tip, n=5, fold=.32, twist=0., droop=1.6):
    """a blade along +x from the origin: it sets out at a0 degrees over the level and has bent `bend` degrees by its tip"""
    if LV: return flat_blade(L, W, a0, bend, foot, tip, 3 if LV == 1 else 2, twist, droop)
    W *= BROAD_[0]; v, c, f = [], [], []; p = V((0, 0, 0))
    for k in range(n + 1):
        t = k / n; a = a0 - bend * t ** droop; up = V((-sd(a), 0, cd(a))); w = W / 2 * (min(1, .55 + t * 2.2) * max(0, 1 - t ** 2.6)); tw = math.radians(twist * t); side = V((0, math.cos(tw), 0)) + up * math.sin(tw)
        col = mix(mix(foot, tip, t ** .8), tip, 0); col = tuple(x * (.50 + .50 * min(1, t * 2.6)) for x in col)
        if k == n: v.append(p.copy()); c.append(tip); break
        v += [p - side * w, p - up * (w * fold), p + side * w]; c += [tuple(x * 1.08 for x in col), tuple(x * .82 for x in col), col]
        am = a0 - bend * ((t + .5 / n)) ** droop; p = p + V((cd(am), 0, sd(am))) * (L / n)
    for k in range(n - 1):
        i = k * 3; f += [(i, i + 3, i + 4, i + 1), (i + 1, i + 4, i + 5, i + 2)]
    i = (n - 1) * 3; f += [(i, n * 3, i + 1), (i + 1, n * 3, i + 2)]
    return Geo(v, f, c, sheet=True)
def flat_blade(L, W, a0, bend, foot, tip, n, twist, droop):
    W *= BROAD_[LV]; v, c, f = [], [], []; p = V((0, 0, 0)); tw = math.radians(twist * .6);
    for k in range(n + 1):
        t = k / n; a = a0 - bend * t ** droop; up = V((-sd(a), 0, cd(a))); w = W / 2 * (.7 if k == 0 else 1); side = V((0, math.cos(tw), 0)) + up * math.sin(tw); col = tuple(x * (.50 + .50 * min(1, t * 2.6)) for x in mix(foot, tip, t ** .8))
        if k == n: v.append(p.copy()); c.append(tip); break
        v += [p - side * w, p + side * w]; c += [col, col]; am = a0 - bend * ((t + .5 / n)) ** droop; p = p + V((cd(am), 0, sd(am))) * (L / n)
    for k in range(n - 1): f.append((k * 2, k * 2 + 2, k * 2 + 3, k * 2 + 1))
    f.append(((n - 1) * 2, n * 2, (n - 1) * 2 + 1)); return Geo(v, f, c, sheet=True)
def spot(r): a = U(0, 360); q = r * math.sqrt(U(0, 1)); return a, q * cd(a), q * sd(a)
def tuft(p, num, r, L, W, a0, bend, foot, tip, n=5, lean=True, vary=.16, **k):
    """num blades from a round of radius r, each leaning outward from the middle; L, W, a0, bend: (least, most)"""
    out = []; num = max(3, round(num * FEW[LV]))
    for i in range(num):
        a, x, y = spot(r); s = 1 + U(-vary, vary); fc = tuple(q * s for q in mix(foot[0], foot[1], U(0, 1))); tc = tuple(q * s for q in mix(tip[0], tip[1], U(0, 1)))
        out.append(blade(U(*L), U(*W), U(*a0), U(*bend), fc, tc, n, twist=U(-50, 50), **k).rot(z=a + U(-35, 35) if lean else U(0, 360)).move(x, y, -.01))
    p.add(out, 'leaf_grass', 80)
def stalk(L, a0, bend, r, col, col1, n=7):
    n = (n, 3, 2)[LV]; P = [V((0, 0, 0))]
    for k in range(n): a = a0 - bend * ((k + .5) / n) ** 1.8; P.append(P[-1] + V((cd(a), 0, sd(a))) * (L / n))
    if LV: w = V((0, r * (1.6, 1.5, 1.7)[LV], 0)); return Geo([q + w * s for q in P for s in (-1, 1)], [(k * 2, k * 2 + 2, k * 2 + 3, k * 2 + 1) for k in range(n)], [mix(col, col1, k / n) for k in range(n + 1) for s in (-1, 1)], sheet=True), P[-1], a0 - bend
    return sweep(P, lambda t: r * (1 - .6 * t), 4, tint=lambda a, t: mix(col, col1, t), caps=False), P[-1], a0 - bend
def plume(L, W, a, c0, c1, num=26, fan=34, seg=3, thick=.010):
    """a flower head from the origin, along the stalk's own direction (a degrees over the level): strands that part from its spine"""
    out = []; d = V((cd(a), 0, sd(a))); x = V((-sd(a), 0, cd(a))); y = V((0, 1, 0))
    if LV == 2: return join([Geo([d * 0, d * (L * .42) - q * (W * .5), d * L * 1.06, d * (L * .42) + q * (W * .5)], [(0, 1, 2, 3)], [c0, mix(c0, c1, .6), c1, mix(c0, c1, .6)], sheet=True) for q in (x, y)])
    num, seg, thick = ((max(12, round(num * .6)), 2, thick * 1.35), (max(8, round(num * .22)), 1, thick * 2.6))[LV]
    for i in range(num):
        t = (i + .5) / num; b = i * 137.5; l = W * (.35 + 1.25 * math.sin(pi * min(1, .10 + t * .86))) * U(.8, 1.15); o = d * (L * t * .86); q = (x * cd(b) + y * sd(b)); go = (d * cd(fan) + q * sd(fan)).normalized(); s = go.cross(d).normalized() if abs(go.dot(d)) < .999 else y
        v, c = [], []
        for k in range(seg + 1): u = k / seg; w = thick * math.sin(pi * (.18 + .80 * u)); m = o + go * (l * u) - V((0, 0, 1)) * (l * .22 * u * u); v += [m - s * w, m + s * w]; c += [mix(c0, c1, u ** .7)] * 2
        out.append(Geo(v, [(k * 2, k * 2 + 2, k * 2 + 3, k * 2 + 1) for k in range(seg)], c, sheet=True))
    return join(out)
def headed(p, num, r, L, a0, bend, rad, cs, cs1, head):
    num = max(2, round(num * (.8, .5, .3)[LV]))
    for i in range(num):
        a, x, y = spot(r); g, e, end = stalk(U(*L), U(*a0), U(*bend), rad, cs, cs1); z = a + U(-40, 40); p.add(g.rot(z=z).move(x, y, 0), 'leaf_grass', 80); p.add(head(end).move(*e).rot(z=z).move(x, y, 0), 'leaf_plume', 80)
def grass(name, seed, near=.3, dark=.55): random.seed(seed); return Part(f'{name}_{LV}', near=near, dark=dark)

G = dict(deep=c_(.13, .30, .10), green=c_(.27, .52, .16), fresh=c_(.52, .76, .24), blue=c_(.20, .40, .28), bluet=c_(.46, .64, .42), straw=c_(.80, .68, .36), pale=c_(.92, .84, .58), burnt=c_(.52, .38, .18), rust=c_(.60, .36, .18), rime=c_(.86, .92, .92), grey=c_(.40, .50, .40))
for LV in range(3):
    # ---- durva: runners along the ground, a tuft at each joint, and the thin-fingered heads ----
    p = grass('durva', 1, .12)
    for i in range((8, 6, 4)[LV]):
        a = i * (45, 60, 90)[LV] + U(-14, 14); x0 = U(.02, .10); L = U(.20, .36); pts = [(x0, 0, .012), (x0 + L * .5, U(-.03, .03), .020), (x0 + L, U(-.05, .05), .010)]; LV or p.add(sweep(spl(pts, 6), .004, 4, tint=lambda a, t: mix(G['rust'], G['green'], t), caps=False).rot(z=a), 'leaf_grass', 80)
        for t in (.35, .7, 1.): q = V((x0 + L * t, 0, .010)); p.add([blade(U(.07, .13), U(.007, .010), U(48, 80), U(20, 60), G['green'], G['fresh'], 3).rot(z=U(0, 360)).move(*q).rot(z=a) for _ in range((5, 3, 1)[LV])], 'leaf_grass', 80)
    tuft(p, 60, .16, (.10, .20), (.007, .011), (55, 86), (15, 60), (G['deep'], G['green']), (G['green'], G['fresh']), 3)
    def fingers(end): return Geo([V((0, 0, 0)), V((.01, 0, 0)), V((0, .01, 0))], [(0, 1, 2)], [G['fresh']] * 3, sheet=True) if LV == 2 else join([blade(.055, .006, 12, 20, G['fresh'], c_(.62, .58, .30), 3).rot(z=k * 120 + 30) for k in range(3)])
    headed(p, 7, .14, (.20, .27), (74, 88), (5, 20), .0032, G['green'], G['fresh'], fingers)
    # ---- kusha: stiff and straight, the points sharp ----
    p = grass('kusha', 2); tuft(p, 88, .13, (.48, .80), (.008, .013), (66, 89), (4, 24), (G['deep'], G['blue']), (G['blue'], G['bluet']), 4, fold=.6)
    tuft(p, 14, .15, (.30, .5), (.008, .012), (40, 65), (10, 40), (G['burnt'], G['straw']), (G['straw'], G['pale']), 4)
    headed(p, 6, .08, (.72, .86), (80, 89), (2, 9), .0045, G['green'], G['straw'], lambda e: plume(.17, .035, e, c_(.52, .34, .22), c_(.80, .62, .40), 26, 26, 2, .004))
    # ---- munja: the great fountain ----
    p = grass('munja', 3, .6); tuft(p, 120, .26, (1.2, 1.95), (.014, .024), (58, 88), (55, 125), (G['deep'], G['green']), (G['green'], c_(.62, .70, .34)), 7)
    tuft(p, 26, .30, (.7, 1.2), (.012, .020), (35, 60), (50, 100), (G['burnt'], G['straw']), (G['straw'], G['pale']), 5)
    headed(p, 9, .16, (1.75, 2.15), (78, 89), (6, 22), .010, G['green'], G['straw'], lambda e: plume(.42, .10, e, c_(.70, .56, .36), c_(.93, .84, .64), 60, 30, 3, .007))
    # ---- kasha: the silver of Sharad ----
    p = grass('kasha', 4, .5); tuft(p, 84, .24, (.8, 1.35), (.010, .016), (66, 89), (18, 70), (G['deep'], G['green']), (G['green'], G['fresh']), 6)
    headed(p, 15, .22, (1.45, 1.90), (76, 89), (5, 26), .008, G['green'], G['fresh'], lambda e: plume(.44, .105, e, c_(.86, .84, .82), c_(1, 1, 1), 74, 24, 3, .0075))
    # ---- ushira (vetiver) ----
    p = grass('ushira', 5, .45); tuft(p, 130, .17, (.85, 1.35), (.009, .014), (74, 90), (6, 34), (G['deep'], G['green']), (G['green'], c_(.60, .72, .30)), 5, fold=.5)
    headed(p, 9, .12, (1.25, 1.5), (82, 90), (2, 10), .006, G['green'], c_(.46, .30, .30), lambda e: plume(.30, .075, e, c_(.38, .20, .26), c_(.66, .42, .42), 30, 48, 2, .004))
    # ---- meadow ----
    p = grass('meadow', 6); tuft(p, 78, .20, (.28, .58), (.010, .017), (56, 88), (25, 95), (G['deep'], G['green']), (G['green'], G['fresh']), 5)
    headed(p, 9, .18, (.48, .66), (74, 89), (10, 36), .0036, G['green'], G['straw'], lambda e: plume(.10, .020, e, c_(.62, .60, .30), c_(.84, .76, .48), 24, 24, 2, .004))
    # ---- straw, the dry west ----
    p = grass('straw', 7); tuft(p, 92, .17, (.26, .56), (.007, .012), (42, 88), (10, 85), (G['burnt'], G['rust']), (G['straw'], G['pale']), 4); tuft(p, 12, .12, (.18, .34), (.008, .012), (60, 85), (10, 40), (G['grey'], G['green']), (c_(.58, .62, .30), G['straw']), 4)
    headed(p, 6, .12, (.45, .60), (70, 88), (8, 40), .0036, G['burnt'], G['straw'], lambda e: plume(.09, .024, e, G['straw'], G['pale'], 20, 30, 2, .004))
    # ---- frost, Himavan's ----
    def rimed(p, num, r, L):
        out = []; num = round(num * FEW[LV])
        for i in range(num): a, x, y = spot(r); out.append(blade(U(*L), U(.007, .011), U(48, 89), U(5, 40), mix(G['deep'], G['grey'], U(.2, 1)), mix(G['bluet'], G['rime'], U(.5, 1)), 4, fold=.55).rot(z=a + U(-30, 30)).move(x, y, -.01))
        p.add(out, 'leaf_grass', 80)
    p = grass('frost', 8, .15); rimed(p, 96, .13, (.12, .27)); tuft(p, 16, .15, (.10, .18), (.007, .010), (25, 55), (10, 50), (G['burnt'], G['grey']), (G['straw'], G['rime']), 3)
    # ---- reeds (nala) ----
    p = grass('reeds', 9, .7)
    for i in range((11, 8, 5)[LV]):
        a, x, y = spot(.26); g, e, end = stalk(U(1.9, 2.45), U(80, 90), U(2, 14), .014, G['green'], c_(.56, .62, .30), 9); z = a + U(-40, 40); put = lambda q: q.rot(z=z).move(x, y, 0); p.add(put(g), 'leaf_grass', 80)
        for k in range((7, 5, 4)[LV]):  # broad leaves in two ranks up the cane
            h = .28 + (.235, .33, .44)[LV] * k; p.add(put(blade(U(.50, .72) * (1 - .05 * k), U(.026, .038) * (1, .8, .62)[LV], U(52, 68), U(60, 110), mix(G['deep'], G['green'], U(.3, 1)), mix(G['green'], G['fresh'], U(.3, 1)), 6, fold=.22, twist=U(-25, 25)).rot(z=(k % 2) * 180 + U(-25, 25)).move(h * cd(86), 0, h)), 'leaf_grass', 80)
        if i % 3 != 2: p.add(put(plume(.38, .11, end, c_(.30, .20, .16), c_(.62, .48, .38), 54, 34, 3, .0075).move(*e)), 'leaf_plume', 80)
    # ---- barnyard: heavy ears that nod ----
    p = grass('barnyard', 10); tuft(p, 60, .17, (.40, .75), (.013, .022), (58, 88), (30, 95), (G['deep'], G['green']), (G['green'], G['fresh']), 5)
    def ear(end):
        if LV == 2: d = V((cd(end - 30), 0, sd(end - 30))); return Geo([d * 0, d * .11 + V((0, .022, 0)), d * .22 - V((0, 0, .06)), d * .11 - V((0, .022, 0))], [(0, 1, 2, 3)], [c_(.60, .62, .24), c_(.74, .66, .26), c_(.84, .68, .28), c_(.74, .66, .26)], sheet=True)
        out = []
        for k in range(9):
            t = k / 8; a = end - 62 * t; o = V((sum(cd(end - 62 * j / 8) for j in range(k)), 0, sum(sd(end - 62 * j / 8) for j in range(k)))) * .026
            if LV and k % 2: continue
            for s in (1, -1): out.append((ball(.0105 * (1.15 - .5 * t), (0, 0, 0), 4, 3, (2.1, 1, 1)) if not LV else Geo([V((-.034, 0, 0)), V((0, -.015, 0)), V((.034, 0, 0)), V((0, .015, 0))], [(0, 1, 2, 3)], sheet=True)).tint(mix(c_(.56, .62, .22), c_(.84, .68, .28), t)).rot(y=-(a - 20)).rot(z=s * 24).move(*(o + V((0, s * .008, 0)))))
            LV or out.append(blade(.05, .003, a + 14, 10, c_(.70, .66, .30), c_(.88, .78, .46), 2).rot(z=U(-30, 30)).move(*o))
        return join(out)
    headed(p, 11, .14, (.70, .92), (74, 88), (14, 44), .005, G['green'], c_(.62, .64, .28), ear)

# ---- the pictures: one of each with a metre staff beside it, and all of them standing together ----
def write(name, keep):
    bpy.ops.object.select_all(action='DESELECT'); [bpy.data.objects[q.name].select_set(True) for q in PARTS if keep(q.name)]; bpy.ops.export_scene.gltf(filepath=f'{OUT}/{name}.glb', export_format='GLB', export_vertex_color='ACTIVE', export_texcoords=False, export_animations=False, export_yup=True, use_selection=True)
names = [q.name[:-2] for q in PARTS if q.name.endswith('_0')]; high = dict(durva=.28, kusha=.86, munja=2.3, kasha=2.2, ushira=1.75, meadow=.7, straw=.62, frost=.27, reeds=2.75, barnyard=.95)
pic = 'nopic' not in ONLY; ONLY.append('nopic'); finish('grass_all_', []); write('grass_near', lambda n: n.endswith('_0')); write('grass_kit', lambda n: not n.endswith('_0'))
if pic:
    P_ = next((o[4:] for o in ONLY if o.startswith('pic=')), '0')  # (pic=1, pic=2: the lighter ones drawn)
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 32; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'AgX'; sc.view_settings.exposure = .55
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    s = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); s.data.energy = 4.2; s.data.angle = .03; s.data.color = (1, .93, .80); s.rotation_euler = V((1.2, .9, -1.5)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(s)
    w = sc.world = bpy.data.worlds.new('w'); w.use_nodes = True; next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (.60, .74, .92, 1)
    for m in bpy.data.materials:
        nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED'); at_ = nt.nodes.new('ShaderNodeVertexColor'); at_.layer_name = 'Color'; nt.links.new(at_.outputs[0], b.inputs['Base Color']); tl = nt.nodes.new('ShaderNodeBsdfTranslucent'); nt.links.new(at_.outputs[0], tl.inputs[0]); mx = nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .32; o_ = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'); nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(tl.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], o_.inputs[0])
    def flat(n, c): m = bpy.data.materials.new(n); m.use_nodes = True; b = next(q for q in m.node_tree.nodes if q.type == 'BSDF_PRINCIPLED'); b.inputs['Base Color'].default_value = (*lin(c), 1); b.inputs['Roughness'].default_value = 1; return m
    def thing(n, g, m): me = bpy.data.meshes.new(n); me.from_pydata([tuple(q) for q in g.v], [], g.f); me.materials.append(m); o = bpy.data.objects.new(n, me); sc.collection.objects.link(o); return o
    [setattr(o, 'hide_render', True) for o in bpy.data.objects if o.type == 'MESH']; obs = {n: bpy.data.objects[f'{n}_{P_}'] for n in names}; thing('soil', rev([(30, 0), (0, 0)], 48), flat('soil', (.44, .37, .25)))
    dark_, light_ = flat('staff0', (.75, .16, .12)), flat('staff1', (.96, .94, .90)); staff = [thing(f's{k}', box(.022, .022, .25, (0, 0, .125 + .25 * k), 0), light_ if k % 2 else dark_) for k in range(4)]
    def shot(f, a, look, lens, wd, ht): cam.location = a; cam.data.lens = lens; cam.rotation_euler = (V(look) - V(a)).to_track_quat('-Z', 'Y').to_euler(); sc.render.resolution_x, sc.render.resolution_y = wd, ht; sc.render.filepath = f'{OUT}/{f}.png'; bpy.ops.render.render(write_still=True)
    for n in names:
        for q, o in obs.items(): o.hide_render = q != n
        h = max(high[n], .34); [setattr(o, 'location', (-h * .55, .05, 0)) for o in staff]; shot(f'grass{P_}_{n}', (0, -h * 2.9, h * .95), (0, 0, h * .47), 62, 420, 480)
    for o in staff: o.hide_render = True
    # a small landscape of all ten: the tall ones behind, the low before
    random.seed(5); put = dict(reeds=[(-3.3, 3.6), (-2.5, 4.0), (-3.9, 4.4), (-1.8, 4.6)], kasha=[(.1, 3.9), (.9, 3.5), (1.5, 4.3), (-.6, 4.5), (.5, 4.9)], munja=[(3.3, 3.6), (4.5, 4.3)], ushira=[(-1.55, 2.6), (-2.3, 2.5), (-.85, 2.9)], barnyard=[(1.6, 2.35), (2.2, 2.1), (1.1, 2.0), (2.8, 2.5)], kusha=[(-1.1, 1.35), (-.6, 1.6), (-1.6, 1.6), (-.3, 1.15)])
    put['meadow'] = [(U(.1, 1.7), U(.7, 1.7)) for _ in range(16)]; put['straw'] = [(U(2.0, 3.3), U(.6, 1.7)) for _ in range(12)]; put['frost'] = [(U(-2.9, -1.6), U(.25, 1.1)) for _ in range(20)]; put['durva'] = [(U(-1.1, 1.6), U(-.35, .55)) for _ in range(34)]
    for n, L in put.items():
        for x, y in L: o = obs[n].copy(); sc.collection.objects.link(o); o.hide_render = False; o.location = (x, y, 0); o.rotation_euler = (0, 0, U(0, 6.28)); k = U(.85, 1.12); o.scale = (k, k, k)
        obs[n].hide_render = True
    shot(f'grass{P_}_all', (0, -4.3, 1.75), (0, 1.9, .72), 34, 1400, 760)
