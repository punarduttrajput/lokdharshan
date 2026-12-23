# Paundraka, the black buffalo Yama rides (js/life/questSavitri.js): modelled from sweeps melted into one skin (a voxel remesh),
# with great ridged horns, a red saddle cloth edged in gold, bells and a jewel on the brow; a skeleton of his own, and his
# clips. Real size (1.6 m at the shoulder), facing -Y (glTF +Z). rigInfo: seat (where Yama sits, at rest; it moves with
# 'barrel'), stride (metres to one 'walk').
#   idle 4 s      walk 1.1 s (hind left, fore left, hind right, fore right)
# blender --background --python mahisha.py -- <work folder>        then shrink.mjs <work>/mahisha.glb models/mahisha.glb
import os, sys, json; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
HERE = os.path.dirname(os.path.abspath(__file__))
from kit import *
import mathutils
S = OUT; random.seed(3)
MAT.update({'hide': ((1, 1, 1), 0, .58, None), 'horn': ((1, 1, 1), 0, .42, None), 'cloth': ((.56, .07, .10), 0, .85, None), 'trim': ((.85, .62, .18), .5, .4, None), 'eye': ((1, 1, 1), 0, .18, None), 'gem': ((.70, .13, .16), .1, .12, None)})
def at(vals, t): q = max(0, min(1, t)) * (len(vals) - 1); i = min(int(q), len(vals) - 2); u = q - i; u = u * u * (3 - 2 * u); a, b = vals[i], vals[i + 1]; return tuple(x + (y - x) * u for x, y in zip(a, b)) if isinstance(a, tuple) else a + (b - a) * u
UPZ = (0, 0, 1)
# ---- the flesh, in pieces that run into each other ----
SW = lambda pts, rad, n=26, seg=20, up=UPZ, shape=None: sweep(spl(pts, n), lambda t: at(rad, t), seg, up=up, shape=shape)
flesh = [SW([(0, -.90, 1.10), (0, -.62, 1.13), (0, -.25, 1.08), (0, .20, 1.06), (0, .60, 1.12), (0, .86, 1.12), (0, .98, 1.08)], [(.15, .20), (.31, .42), (.39, .47), (.42, .47), (.36, .42), (.26, .33), (.10, .16)], 34, 26),
         SW([(0, -.40, 1.36), (0, -.62, 1.44), (0, -.90, 1.38)], [(.10, .10), (.17, .17), (.12, .14)]),  # the hump of the shoulder
         SW([(0, -.62, 1.20), (0, -.98, 1.27), (0, -1.28, 1.35), (0, -1.42, 1.38)], [(.24, .37), (.20, .30), (.155, .22), (.12, .17)]),
         SW([(0, -.85, .98), (0, -1.05, 1.02), (0, -1.22, 1.14)], [(.05, .12), (.035, .11), (.03, .06)]),  # the dewlap
         SW([(0, -1.30, 1.43), (0, -1.46, 1.41), (0, -1.62, 1.25), (0, -1.77, 1.06), (0, -1.86, .95), (0, -1.885, .92)], [(.10, .10), (.150, .150), (.128, .140), (.108, .108), (.128, .100), (.088, .066)], 30, 22, up=(0, -1, .8)),
         SW([(0, -1.42, 1.27), (0, -1.58, 1.10), (0, -1.74, .96), (0, -1.80, .93)], [(.085, .07), (.080, .058), (.086, .050), (.060, .035)], up=(0, -1, .8))]
for s in (1, -1):
    flesh += [SW([(s * .20, -.50, 1.26), (s * .25, -.60, 1.02), (s * .225, -.57, .78), (s * .205, -.57, .60)], [(.11, .16), (.155, .205), (.125, .150), (.092, .108)], up=(0, -1, 0)),
              SW([(s * .205, -.565, .66), (s * .20, -.580, .50), (s * .20, -.590, .43), (s * .20, -.575, .34), (s * .20, -.575, .18), (s * .20, -.590, .115), (s * .20, -.615, .075)], [(.098, .115), (.078, .087), (.082, .090), (.060, .067), (.055, .061), (.062, .068), (.066, .076)], up=(0, -1, 0)),
              SW([(s * .19, .72, 1.28), (s * .245, .62, 1.04), (s * .245, .50, .84), (s * .225, .56, .68)], [(.12, .16), (.165, .25), (.140, .190), (.096, .120)], up=(0, -1, 0)),
              SW([(s * .225, .55, .72), (s * .21, .68, .55), (s * .205, .745, .46), (s * .205, .725, .34), (s * .205, .69, .18), (s * .205, .665, .115), (s * .205, .64, .075)], [(.096, .115), (.070, .084), (.073, .085), (.057, .067), (.054, .061), (.062, .068), (.066, .076)], up=(0, -1, 0)),
              ball(.055, (s * .115, -1.44, 1.47), 10, 8), ball(.036, (s * .066, -1.862, .980), 9, 7), ball(.10, (s * .20, .78, 1.24), 10, 8, (1, 1.2, .8))]
g = join(flesh); me = bpy.data.meshes.new('skin'); me.from_pydata(g.v, [], g.f); sk = bpy.data.objects.new('skin', me); bpy.context.scene.collection.objects.link(sk)
def mod(o, kind, **k):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; m = o.modifiers.new('m', kind)
    for a, b in k.items(): setattr(m, a, b)
    bpy.ops.object.modifier_apply(modifier='m')
mod(sk, 'REMESH', mode='VOXEL', voxel_size=.016, use_smooth_shade=True); mod(sk, 'SMOOTH', factor=.6, iterations=9)
for v in sk.data.vertices:  # nostrils, the line of the mouth, folds of the neck
    p = v.co; a = V((abs(p.x), p.y, p.z)); d = (a - V((.062, -1.905, .970))).length; v.co += V((0, .020, 0)) * math.exp(-(d / .014) ** 2)
    if p.y < -.72 and p.y > -1.28 and .95 < p.z < 1.55: v.co += V((p.x, 0, 0)).normalized() * .006 * math.sin((p.y + p.z * .5) * 60) if abs(p.x) > .05 else V()
mod(sk, 'DECIMATE', ratio=min(1, 11500 / sum(len(p.vertices) - 2 for p in sk.data.polygons)))
BLACK, ASH, PINK, DUST = lin((.085, .076, .085)), lin((.235, .215, .225)), lin((.36, .29, .29)), lin((.34, .28, .23))
sk.data.update(); sv = [v.co.copy() for v in sk.data.vertices]; sn = [v.normal.copy() for v in sk.data.vertices]
def hidec(p, n):
    c = mix(BLACK, ASH, .10 + .35 * max(0, n.z) ** 2 + .25 * (.5 + .5 * math.sin(p.y * 9 + p.z * 13 + math.sin(p.x * 17)))); c = mix(c, PINK, .8 * math.exp(-((p - V((0, -1.90, .95))).length / .075) ** 2)); c = mix(c, DUST, .75 * max(0, 1 - p.z / .30))
    return mix(c, BLACK, max(math.exp(-((V((abs(p.x), p.y, p.z)) - V((.062, -1.890, .970))).length / .016) ** 2), .8 * math.exp(-((V((abs(p.x), p.y, p.z)) - V((.125, -1.50, 1.365))).length / .04) ** 2)))
SKIN = Geo(sv, [tuple(p.vertices) for p in sk.data.polygons], [hidec(p, n) for p, n in zip(sv, sn)]); tree = BVHTree.FromPolygons(sv, SKIN.f); bpy.data.objects.remove(sk)

# ---- the bones ----
B = {'barrel': (None, (0, .25, 1.10), (0, -.35, 1.12)), 'chest': ('barrel', (0, -.35, 1.12), (0, -.75, 1.20)), 'neck': ('chest', (0, -.75, 1.22), (0, -1.36, 1.37)), 'head': ('neck', (0, -1.36, 1.38), (0, -1.88, .95)), 'hips': ('barrel', (0, .35, 1.14), (0, .95, 1.16)),
     'tail1': ('hips', (0, 1.00, 1.18), (0, 1.09, .92)), 'tail2': ('tail1', (0, 1.09, .92), (0, 1.10, .66)), 'tail3': ('tail2', (0, 1.10, .66), (0, 1.09, .34))}
for s, sg in (('l', 1), ('r', -1)):
    B.update({f'fa_{s}': ('chest', (sg * .22, -.50, 1.16), (sg * .215, -.565, .74)), f'fb_{s}': (f'fa_{s}', (sg * .215, -.565, .74), (sg * .20, -.590, .43)), f'fc_{s}': (f'fb_{s}', (sg * .20, -.590, .43), (sg * .20, -.590, .115)), f'fd_{s}': (f'fc_{s}', (sg * .20, -.590, .115), (sg * .20, -.67, .02)),
              f'ha_{s}': ('hips', (sg * .20, .70, 1.12), (sg * .235, .50, .80)), f'hb_{s}': (f'ha_{s}', (sg * .235, .50, .80), (sg * .205, .745, .46)), f'hc_{s}': (f'hb_{s}', (sg * .205, .745, .46), (sg * .205, .665, .115)), f'hd_{s}': (f'hc_{s}', (sg * .205, .665, .115), (sg * .205, .585, .02)),
              f'ear_{s}': ('head', (sg * .125, -1.40, 1.46), (sg * .33, -1.38, 1.40))})
B = {k: (p, V(h), V(t)) for k, (p, h, t) in B.items()}
WIDE = {'barrel': .42, 'chest': .36, 'hips': .36, 'neck': .24, 'head': .20, 'fa': .13, 'ha': .15, 'fb': .085, 'hb': .09}
def seg(p, a, b): d = b - a; t = max(0, min(1, (p - a).dot(d) / d.length_squared)); return (p - a - d * t).length
def weigh(p):
    w = {}
    for k, (_, a, b) in B.items():
        if k.startswith(('ear', 'tail')): continue
        q = k.split('_')
        if len(q) > 1:
            if (p.x > 0) != (q[1] == 'l') or p.z > (1.30 if q[0][1] == 'a' else 1.0): continue
            if (q[0][0] == 'f') != (p.y < .05): continue
        elif p.z < .72 and k in ('barrel', 'chest', 'hips') : continue
        if k == 'head' and p.y > -1.22 or k == 'neck' and p.y > -.55: continue
        r = WIDE.get(q[0], .06); w[k] = (max(.02, seg(p, a, b)) / r) ** -5
    t = sum(w.values()); return {k: x / t for k, x in w.items() if x / t > .01}

# ---- the parts: (shape, material, what moves it: a bone, or None for the skin's own weights, smoothing angle) ----
items = [(SKIN, 'hide', None, 180)]; add = lambda g, m, w, ang=70: items.append((g if isinstance(g, Geo) else join(g), m, w, ang))
HN0, HN1, HN2 = lin((.13, .11, .10)), lin((.34, .30, .27)), lin((.10, .085, .08))
for s, k in ((1, 'l'), (-1, 'r')):
    add(sweep(spl([(s * .085, -1.42, 1.500), (s * .26, -1.36, 1.545), (s * .50, -1.20, 1.55), (s * .66, -.98, 1.62), (s * .67, -.80, 1.80), (s * .56, -.72, 1.98), (s * .47, -.72, 2.05)], 54), lambda t: (at([.074, .070, .062, .050, .036, .020, .004], t) * (1 + .055 * math.sin(t * 190) * (1 - t)), at([.060, .055, .047, .038, .028, .017, .004], t) * (1 + .055 * math.sin(t * 190) * (1 - t))), 12, up=UPZ, tint=lambda a, t: mix(mix(HN0, HN1, .5 + .5 * math.sin(t * 190)), HN2, t * 1.1)), 'horn', 'head', 60)
    add(sweep([V((s * x, y, z)) for x, y, z in ((.565, -.725, 1.972), (.53, -.718, 2.005), (.49, -.72, 2.035), (.455, -.722, 2.062))], [.021, .019, .013, .004], 9), 'trim', 'head')
    ear = petal(.27, .16, -4, -26, .75, 8, 6, BLACK, BLACK, .45, .45).tint(lambda p: mix(PINK, BLACK, abs(p.y) * 16)); add((ear if s > 0 else ear.scale(-1, 1, 1)).rot(x=-28, z=s * -4).move(s * .125, -1.405, 1.455), 'hide', f'ear_{k}')
    h = tree.ray_cast(V((s * .5, -1.535, 1.365)), V((-s, 0, 0))); e = (h[0] or V((s * .13, -1.535, 1.365))) - V((s * .010, 0, 0)); add(ball(.0285, e, 14, 10).tint(lambda p, e=e: lin((.05, .01, .01)) if (V((0, p.y, p.z)) - V((0, e.y - .004, e.z))).length < .0125 else lin((.95, .30, .08))), 'eye', 'head')
    add(sweep(spl([tuple(e + V((s * .012, -.036, -.004))), tuple(e + V((s * .019, -.012, .024))), tuple(e + V((s * .019, .016, .022))), tuple(e + V((s * .010, .038, -.002)))], 10), lambda t: .0115 * math.sin(pi * (.15 + .7 * t)), 6).tint(BLACK), 'hide', 'head')
    for f_, x, y in (('fd', .20, -.60), ('hd', .205, .655)):  # hooves, cloven
        for q in (1, -1): add(sweep([V((s * x + q * .030, y - .012, .085)), V((s * x + q * .032, y - .030, .045)), V((s * x + q * .033, y - .044, .002))], [(.034, .056), (.036, .066), (.038, .074)], 12, up=(0, -1, 0)).tint(HN2), 'horn', f'{f_}_{k}')
        add(sweep([V((s * x + .078 * cd(a), (-.578 if f_ == 'fd' else .712) + .084 * sd(a), .235 if f_ == 'fd' else .27)) for a in range(0, 361, 24)], .013, 7, caps=False), 'trim', f'{f_[0]}c_{k}'); add([ball(.014, (s * x + .086 * cd(a), (-.578 if f_ == 'fd' else .712) + .092 * sd(a), .212 if f_ == 'fd' else .247), 6, 5) for a in range(0, 360, 40)], 'trim', f'{f_[0]}c_{k}')
# the poll's rough hair, the tail and its tuft
add([sweep(spl([(x, -1.42 - .02 * abs(x) * 9, 1.525), (x * 1.3 + U_, -1.50, 1.53), (x * 1.5 + U_ * 2, -1.56, 1.47 - .02)], 6), lambda t: .012 * (1 - t) + .001, 4).tint(HN2) for x in (-.06, -.04, -.02, 0, .02, .04, .06) for U_ in (-.012, .010)], 'hide', 'head')
TL = [V((0, .97, 1.20)), V((0, 1.06, 1.10)), V((0, 1.09, .92)), V((0, 1.10, .66)), V((0, 1.09, .46))]; add(sweep(spl(TL, 26), lambda t: .040 * (1 - t) ** .7 + .014, 9).tint(BLACK), 'hide', 'tail')
add([sweep(spl([(0, 1.09, .52), (.035 * cd(a), 1.09 + .035 * sd(a), .40), (.028 * cd(a), 1.09 + .028 * sd(a), .28), (0, 1.09, .19 + .02 * (a % 3))], 8), lambda t: .015 * math.sin(pi * (.15 + .8 * t)) + .001, 5).tint(HN2) for a in range(0, 360, 40)], 'hide', 'tail')
# ---- the saddle cloth: laid on his back by rays, its edge gold; a seat, a girth, a breast band with bells ----
def onback(x_, y, off): a = x_; o = V((0, y, 1.05)); d = V((math.sin(a), 0, math.cos(a))); h = tree.ray_cast(o + d * 1.0, -d, 1.0); return (h[0] if h[0] else o + d * .45) + d * off
def cloth(y0, y1, a1, off, nu, nv, m, edge, hang=0.):
    pts = [[onback(-a1 + 2 * a1 * i / nu, y0 + (y1 - y0) * j / nv, off + .004 * math.sin(i * 1.7) * (j % 2)) for j in range(nv + 1)] for i in range(nu + 1)]
    for i in range(nu + 1):
        u = abs(2 * i / nu - 1)
        for j in range(nv + 1): pts[i][j] = pts[i][j] + V((0, 0, 0))
    v = [p for r in pts for p in r]; f = [(i * (nv + 1) + j, i * (nv + 1) + j + 1, (i + 1) * (nv + 1) + j + 1, (i + 1) * (nv + 1) + j) for i in range(nu) for j in range(nv)]
    isedge = lambda q: (q // nv in (0, nu - 1) or q % nv in (0, nv - 1)); body_ = [x for q, x in enumerate(f) if not (edge and isedge(q))]; rim = [x for q, x in enumerate(f) if edge and isedge(q)]
    return Geo(v, body_, None, None, True), Geo(v, rim, None, None, True), pts
c0, c1, P0 = cloth(-.34, .52, 1.62, .016, 28, 14, 'cloth', True); add(c0, 'cloth', None); add(c1, 'trim', None)
for i in (0, 28): add([ball(.019, P0[i][j] + V((0, 0, -.026)), 7, 6, (1, 1, 1.4)) for j in range(0, 15, 1)], 'trim', None)
c0, c1, _ = cloth(-.20, .34, .80, .042, 14, 8, 'cloth', True); add(c1, 'trim', None); add(c0, 'gem', None)
seat = onback(0, .06, .055); print('RESULT seat', [round(x, 3) for x in seat])
add([sweep([onback(a / 57.3, y, .024) for a in range(-180, 181, 9)], (.030, .010), 6, up=(0, 1, 0), caps=False) for y in (-.22,)], 'trim', None)
def band(yf, zf, tilt, n=40, off=.018):  # a loop round the neck, slanting forward and down
    out = []
    for k in range(n + 1):
        a = 2 * pi * k / n; c = V((0, yf, zf)); d = V((math.sin(a), -math.cos(a) * -sd(tilt), math.cos(a) * cd(tilt))); h = tree.ray_cast(c + d * .9, -d, .9); out.append((h[0] if h[0] else c + d * .25) + d * off)
    return out
b1 = band(-.98, 1.24, 34); add(sweep(b1, .017, 7, caps=False), 'trim', None); low = min(b1, key=lambda p: p.z)
for k in range(len(b1) - 1):
    if b1[k].z < 1.30 and k % 2 == 0: add(ball(.024, b1[k] + V((0, 0, -.034)), 8, 6, (1, 1, 1.15)), 'trim', None)
add(rev([(0, .0), (.018, 0), (.034, -.03), (.044, -.075), (.052, -.085), (0, -.085)], 12).move(*(low + V((0, 0, -.015)))), 'trim', None); add(ball(.015, low + V((0, 0, -.11)), 7, 6), 'trim', None)
# the brow: a gold leaf with a red stone, straps to the horns and round the muzzle
br = tree.ray_cast(V((0, -2.2, 1.44)), V((0, 1, 0)))[0]; n_ = V((0, -.86, .5)); add(ball(.043, br + n_ * .004, 12, 8, (1, .42, 1.25)), 'trim', 'head'); add(ball(.021, br + n_ * .020, 9, 7, (1, .6, 1.2)), 'gem', 'head')
for s in (1, -1): add([ball(.0125, (tree.ray_cast(V((s * .022 * k, -2.2, 1.455 + .006 * k)), V((0, 1, 0)))[0] or br) + n_ * .006, 6, 5) for k in range(2, 6)], 'trim', 'head')
mz = []; c = V((0, -1.70, 1.10)); ax = V((0, -.58, -.80)).normalized(); e1 = V((1, 0, 0)); e2 = ax.cross(e1)
for k in range(25): a = 2 * pi * k / 24; d = e1 * math.cos(a) + e2 * math.sin(a); h = tree.ray_cast(c + d * .5, -d, .5); mz.append((h[0] if h[0] else c + d * .1) + d * .008)
add(sweep(mz, .010, 6, caps=False), 'trim', 'head')

# ---- one mesh of them all: shade in the colours, weights, the skeleton ----
v, f, mi, col, wts, sharp, names = [], [], [], [], [], [], []
for g, m, w, ang in items:
    if m not in names: names.append(m)
    n = len(v); v += g.v; f += [tuple(i + n for i in q) for q in g.f]; mi += [names.index(m)] * len(g.f); col += g.c or [WHITE] * len(g.v); sharp += [ang] * len(g.f)
    for p in g.v:
        if w is None: wts.append(weigh(p))
        elif w == 'tail': t = (1.10 - p.z) / .26; wts.append({'hips': 1} if t < -.3 else {'tail1': 1} if t < .5 else {'tail1': 1 - (t - .5), 'tail2': t - .5} if t < 1.5 else {'tail2': max(0, 2.5 - t), 'tail3': min(1, t - 1.5)})
        else: wts.append({w: 1})
me = bpy.data.meshes.new('mahisha'); me.from_pydata(v, [], f); ob = bpy.data.objects.new('mahisha', me); bpy.context.scene.collection.objects.link(ob)
for m in names: me.materials.append(make(m)); bpy.data.materials[m].use_backface_culling = False
me.polygons.foreach_set('material_index', mi); me.polygons.foreach_set('use_smooth', [True] * len(f)); me.update(); bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
for e in bm.edges:
    if len(e.link_faces) == 2: e.smooth = e.calc_face_angle(0) < math.radians(sharp[e.link_faces[0].index])
bm.to_mesh(me); bm.free(); N = [x.normal.copy() for x in me.vertices]; whole = BVHTree.FromPolygons(v, f); ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = ca
dirs = [V((math.sqrt(u) * math.cos(a), math.sqrt(u) * math.sin(a), math.sqrt(1 - u))) for u, a in (((k + .5) / 26, k * 2.39996) for k in range(26))]
for i, p in enumerate(v):
    m = N[i].to_track_quat('Z', 'Y').to_matrix(); s = sum(1 if h[0] is None else (h[3] / .45) * .6 for h in (whole.ray_cast(p + N[i] * .012, m @ d, .45) for d in dirs)) / 26; ca.data[i].color = (*[x * (1 - .7 * (1 - s)) for x in col[i]], 1)
ad = bpy.data.armatures.new('mahisha_rig'); arm = bpy.data.objects.new('mahisha_rig', ad); bpy.context.scene.collection.objects.link(arm); bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for k, (p, h, t) in B.items():
    e = ad.edit_bones.new(k); e.head, e.tail = h, t
    if p: e.parent = ad.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')
for b in B: ob.vertex_groups.new(name=b)
for i, w in enumerate(wts):
    for b, x in w.items(): ob.vertex_groups[b].add([i], x, 'REPLACE')
bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob; bpy.ops.object.vertex_group_limit_total(limit=4); bpy.ops.object.vertex_group_normalize_all(lock_active=False); ob.parent = arm; ob.modifiers.new('Armature', 'ARMATURE').object = arm
print('RESULT tris', sum(len(p.vertices) - 2 for p in me.polygons), 'verts', len(v), names)

# ---- his walk: each foot planted and carried back under him, then lifted and brought forward; the legs solved in their own plane ----
FPS = 30; bpy.context.scene.render.fps = FPS; T_, STRIDE, STANCE = 1.1, 1.28, .66
Rx = lambda a: Matrix.Rotation(a, 4, 'X'); about = lambda p, M: Matrix.Translation(p) @ M @ Matrix.Translation(-p); ang = lambda d: math.atan2(d.z, d.y)
def leg(D, s, k, foot, pitch, swing):
    """k: 'f' or 'h'; foot: where the fetlock is to be; swing: how far the upper bone turns (it follows the foot)"""
    a, b, c, d = (f'{k}{x}_{s}' for x in 'abcd'); D[a] = D[B[a][0]] @ about(B[a][1], Rx(swing)); st = D[a] @ B[b][1]; l1, l2 = (B[b][2] - B[b][1]).length, (B[c][2] - B[c][1]).length
    v = V((0, foot.y - st.y, foot.z - st.z)); L = max(abs(l1 - l2) + .01, min((l1 + l2) * .9995, v.length)); v = v.normalized() * L; ca_ = math.acos(max(-1, min(1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L)))); side = -1 if k == 'f' else 1  # (the knee bends forward, the hock back)
    base = ang(v); best = None
    for sg in (1, -1):
        u = V((0, math.cos(base + sg * ca_), math.sin(base + sg * ca_))) * l1
        if best is None or u.y * side > best.y * side: best = u
    mid = st + best; end = st + v; r1, r2 = B[b][2] - B[b][1], B[c][2] - B[c][1]
    D[b] = Matrix.Translation(st) @ Rx(ang(best) - ang(r1)) @ Matrix.Translation(-B[b][1]); D[c] = Matrix.Translation(mid) @ Rx(ang(end - mid) - ang(r2)) @ Matrix.Translation(-B[c][1]); D[d] = Matrix.Translation(end) @ Rx(pitch) @ Matrix.Translation(-B[d][1])
def pose(walk, t):
    D = {}; ph = 2 * pi * t / (T_ if walk else 4.0); s1, s2 = math.sin(ph), math.sin(2 * ph); k = 1 if walk else 0
    bob = (.012 * math.sin(2 * ph + .6) if walk else .004 * s1); D['barrel'] = Matrix.Translation((.012 * s1 * k, 0, bob - .018 * k)) @ about(B['barrel'][1], Matrix.Rotation(.022 * s1 * k, 4, 'Y') @ Rx(.010 * s2 * k))
    D['chest'] = D['barrel'] @ about(B['chest'][1], Matrix.Rotation(.035 * s1 * k, 4, 'Z') @ Rx(-.012 * s2 * k)); D['hips'] = D['barrel'] @ about(B['hips'][1], Matrix.Rotation(.04 * s1 * k, 4, 'Z') @ Rx(.010 * s2 * k))
    nod = .055 * math.sin(2 * ph + 1.9) if walk else .03 * s1; D['neck'] = D['chest'] @ about(B['neck'][1], Rx(nod + (.03 if walk else 0)) @ Matrix.Rotation(-.03 * s1 * k + (0 if walk else .10 * math.sin(ph + 1)), 4, 'Z')); D['head'] = D['neck'] @ about(B['head'][1], Rx(-nod * .5) @ Matrix.Rotation(0 if walk else .10 * math.sin(ph + .8), 4, 'Z'))
    for n, a in (('tail1', .10), ('tail2', .16), ('tail3', .22)): i = int(n[-1]); D[n] = D[B[n][0]] @ about(B[n][1], Matrix.Rotation(a * (math.sin(ph - i * .7) if walk else math.sin(ph * 2 - i * .7) * (.4 + .6 * max(0, s1))), 4, 'Y'))
    for s, sg in (('l', 1), ('r', -1)):
        D[f'ear_{s}'] = D['head'] @ about(B[f'ear_{s}'][1], Matrix.Rotation(sg * (.10 * math.sin(2 * ph + sg) if walk else .30 * max(0, math.sin(ph * 3 + sg)) ** 6), 4, 'Y'))
        for q, off in (('h', 0 if s == 'l' else .5), ('f', .25 if s == 'l' else .75)):
            r = B[f'{q}d_{s}'][1]; u = (t / T_ - off) % 1
            if not walk: leg(D, s, q, r, 0, 0); continue
            if u < STANCE: x = u / STANCE; y = STANCE * STRIDE * (x - .5); z = .045 * max(0, (x - .82) / .18) ** 2; pit = .75 * max(0, (x - .80) / .20) ** 1.5
            else: x = (u - STANCE) / (1 - STANCE); e = x * x * (3 - 2 * x); y = STANCE * STRIDE * (.5 - e); z = .045 * (1 - x) ** 2 + .145 * math.sin(pi * x) ** 1.2; pit = .75 * (1 - x) ** .8 * (1 + .6 * math.sin(pi * x)) - .18 * math.sin(pi * max(0, x - .5) * 2)
            leg(D, s, q, r + V((0, y - .02, z)), pit, (y / (.95 if q == 'f' else .80)) * (.42 if q == 'f' else .48) + (.10 if q == 'f' else -.10) * math.sin(pi * max(0, (u - STANCE) / (1 - STANCE))))
    return D
ORDER = []
def walkb(b): ORDER.append(b.name); [walkb(c) for c in b.children]
[walkb(b) for b in ad.bones if not b.parent]; R = {b.name: b.matrix_local.copy() for b in ad.bones}; arm.animation_data_create()
for name, dur, wk in (('idle', 4.0, False), ('walk', T_, True)):
    act = bpy.data.actions.new(name); arm.animation_data.action = act; prev = {}; n = round(dur * FPS)
    for fr in range(n + 1):
        D = pose(wk, dur * (fr % n) / n)
        for b in ORDER:
            Dp = D[B[b][0]] if B[b][0] else Matrix.Identity(4); M = R[b].inverted() @ Dp.inverted() @ D[b] @ R[b]; pb = arm.pose.bones[b]; q = M.to_quaternion()
            if b in prev and prev[b].dot(q) < 0: q.negate()
            prev[b] = q.copy(); pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=fr)
            if b == 'barrel': pb.location = M.to_translation(); pb.keyframe_insert('location', frame=fr)
arm.animation_data.action = None
for pb in arm.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
arm['rigInfo'] = json.dumps(dict(seat=[round(seat.x, 4), round(seat.z, 4), round(-seat.y, 4)], stride=STRIDE)); bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=S + '/mahisha.glb', export_format='GLB', export_animation_mode='ACTIONS', export_extras=True, export_vertex_color='ACTIVE', export_optimize_animation_size=True, export_texcoords=False, export_all_influences=False); bpy.ops.wm.save_as_mainfile(filepath=S + '/mahisha.blend')
exec(open(HERE + '/look.py', encoding='utf8').read()); poses(arm, [ob], [('idle', 0, 0), ('idle', 0, 1), ('idle', 0, 2), ('walk', 0, 1), ('walk', .275, 1), ('walk', .55, 1), ('walk', .825, 1), ('walk', .3, 0)], 'mh', 6.6, (0, -.35, .95), 44, 460, 400)
