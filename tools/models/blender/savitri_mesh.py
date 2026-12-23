# Savitri (js/life/folk.js, questSavitri.js): the hero's modeller (hero_mesh.py) on a woman's body, in a sari and her wedding
# gold: a pleated skirt to the feet, a choli, the pallu over the left shoulder and down her back, her hair in a knot with
# jasmine. One mesh; the materials are named, so the game can give her other clothes (the sick man's wife wears them too).
# The body is brought to the hero's height, so that every measure in his scripts holds. Faces -Y (glTF +Z), metres.
# blender --background --python savitri_mesh.py -- <work folder holding savitri_body.blend>
import os
HERE = os.path.dirname(os.path.abspath(__file__)); src = open(HERE + '/hero_mesh.py', encoding='utf8').read(); NAME = 'savitri'
cut = lambda a, b: src[src.index(a):src.index(b)]
base = src[:src.index('# ---- the skin: one mesh')].replace("'/body.blend'", f"'/{NAME}_body.blend'")
base = base.replace("for v in em.vertices]\n", "for v in em.vertices]\nbd = {g.index for g in ob.vertex_groups if g.name == 'body'}; KH = 1.71 / max(co[v.index].z for v in ob.data.vertices if any(g.group in bd for g in v.groups)); co = [p * KH for p in co]\n").replace("for b in rig.data.bones}\n", "for b in rig.data.bones}\nSB = {b: (h * KH, t * KH) for b, (h, t) in SB.items()}\n", 1)
exec(base)
MATS.update({'choli': ('#7a1626', .8, 0), 'cloth': ('#b8283a', .78, 0), 'trim': ('#e2ae44', .5, .35), 'jasmine': ('#fbf6e6', .8, 0), 'red': ('#a3141c', .6, 0), 'kohl': ('#120c0a', .7, 0)})
skirtT = max(co[i].z for i in skirt); WAIST = skirtT; NECK = B['neck'][1].z; print('RESULT waist', round(WAIST, 3), 'neck', round(NECK, 3), 'chest', [round(x, 3) for x in B['chest'][1]], 'hips', [round(x, 3) for x in B['thigh_l'][1]])

# ---- her skin: only what shows (the face and neck, the arms below the sleeve, the middle, the feet) ----
SLEEVE = .46; CHOLI = WAIST + .115
def shown(p):
    c = cen(p); a = sum(arm_w(i) for i in p) / len(p)
    return arm_t(c) > SLEEVE - .10 if a > .5 else c.z > NECK - .135 or WAIST - .05 < c.z < CHOLI + .02 or c.z < .16
s0 = cut('# ---- the skin: one mesh', '# ---- tubes').replace('WAIST = 1.045\n', '').replace('bf = faces_of(body);', 'bf = [p for p in faces_of(body) if shown(p)];').replace("lambda i: co[i], region, skin_col", "lambda i: co[i], 'skin', skin_col").replace("'#74402f'", "'#8c3a34'").replace("'#8a5a3c'", "'#9a6844'").replace("'#a87a60'", "'#b04038'").replace('h = .0032', 'h = .0021').replace('.0215 + .0055', '.0205 + .0065')
lipc = mean([co[i] for i in part('lips')])
for i in range(len(co)):  # (a finer mouth, at rest)
    q = co[i] - lipc; k = math.exp(-((q.x / .034) ** 4 + (q.z / .020) ** 4 + (q.y / .045) ** 4)); co[i] = co[i] + Vector((-q.x * .10, q.y * 0 + .0022, -q.z * .24)) * k
exec(s0)
kohl = []
for s in 'lr':
    ids = part(f'helper-{s}-eyelashes-2'); kohl.append(surface('lash', ids, faces_of(ids), lambda i: co[i] + Vector((0, -.0005, 0)), 'kohl'))

# ---- the sari ----
exec(cut('# ---- tubes', "tube('lower_dhoti'").replace('reach(tB, a, z)', 'reach(tB, a, max(z, .20))')); nT = normals(tights); parts = [next(o for o in OUT if o.name == 'body')] + kohl
parts.append(tube('sk', szT - .002, .035, lambda r, k: 'trim' if r in (0, 13) else 'cloth', rows=14, cols=84, flare=.085, pleat=.017, gap=.014, lift=.004))
exec(cut('# ---- things that go round the trunk', 'hipR, shL ='))
cf = [p for p in faces_of(tights) if cen(p).z > CHOLI and ((sum(arm_w(i) for i in p) / len(p) <= .5 and cen(p).z < NECK + .01) or (sum(arm_w(i) for i in p) / len(p) > .5 and arm_t(cen(p)) < SLEEVE))]
lowc = min(cen(p).z for p in cf); ch = (surface('choli', tights, cf, lambda i: co[i] + nT[i] * .0065, lambda p: 'trim' if (sum(arm_w(i) for i in p) / len(p) > .5 and arm_t(cen(p)) > SLEEVE - .07) or cen(p).z < lowc + .018 else 'choli', smooth=1))
bm = bmesh.new(); bm.from_mesh(ch.data); near_ = [f for f in bm.faces if abs(f.calc_center_median().x) < .112 and f.calc_center_median().z > NECK - .16]  # the neckline, cut clean: low before, high behind
geo = list({e for f in near_ for e in f.edges} | {v for f in near_ for v in f.verts}) + near_
cutn = Vector((0, -.62, 1)).normalized(); r_ = bmesh.ops.bisect_plane(bm, geom=geo, plane_co=Vector((0, -.095, NECK - .058)), plane_no=cutn, clear_outer=True); bm.to_mesh(ch.data); bm.free(); parts.append(ch)
hipR, shL = Vector((-.155, 0, WAIST - .02)), Vector((.108, .015, NECK - .028))
parts.append(loop('sh', hipR, shL, .088, lambda r: 'trim' if r in (0, 7) else 'cloth', off=.017, ripple=.006, rows=8, cols=72))
v, w, f = [], [], []  # the pallu, falling from the left shoulder down her back to the knee
for r in range(18):
    t = r / 17; z = NECK - .02 - .86 * t
    for c in range(11):
        u = c / 5 - 1; x = .095 + u * (.070 + .050 * t) - .03 * t; h = tTr.ray_cast(Vector((x, .7, max(z, .98))), Vector((0, -1, 0)), .9); a = math.atan2(x, -.2); low_ = max(0, WAIST - z) / .5
        y = max((h[0].y if h[0] else .08), .05 + .05 * min(1, t * 4)) + .030 + .012 * math.sin(c * 1.9 + t * 3) + .055 * low_; p = Vector((x, y, z)); v.append(p); ww = near(kTr, Vector((x, y, max(z, .96))), 5)
        w.append(ww)
for r in range(17):
    for c in range(10): q = r * 11 + c; f.append((q, q + 1, q + 12, q + 11))
parts.append(raw('pallu', v, f, w, lambda n: 'trim' if n // 10 >= 15 or n % 10 in (0, 9) else 'cloth'))

# ---- gold: bangles, armlets, anklets, a belt, necklaces, earrings, the tika, the nose ring ----
exec(cut('def ring(name', 'orn = [ring')); shins = {s: bvh({i for i in body if W[i].get(f'shin_{s}', 0) + W[i].get(f'foot_{s}', 0) > .3}) for s in 'lr'}
for s in 'lr':
    for t, m in ((.93, 'gold'), (.885, 'red'), (.84, 'gold'), (.80, 'red'), (.755, 'gold')): parts.append(ring('r', f'forearm_{s}', t, .003, .006 if m == 'red' else .008, m, arms[s], cols=18))
    parts.append(ring('r', f'upperarm_{s}', .60, .003, .012, 'gold', arms[s])); parts.append(ring('r', f'shin_{s}', .955, .006, .010, 'gold', shins[s]))
parts.append(tube('belt', WAIST + .014, WAIST - .022, lambda r, k: 'gold', rows=2, cols=60, flare=0, pleat=0, gap=.016, lift=.006))
exec(cut('nape, breast =', "join('acc_gold'"))
tNeck = bvh({i for i in body if arm_w(i) < .5 and co[i].z > .9}); parts += [necklace('n1', .055, .0062, 46, 'gold', 1.6), necklace('n2', .115, .0068, 44, 'gold', 2.6), necklace('n3', .20, .0052, 60, 'bead', 1.5)]
exec(cut("sc = part('scalp')", "join('head_shikha'")); exec(cut('def torus(', 'def locks('))
HD = {'head': 1}
cp_ = cap('c', .012); parts.append(cp_); capB = BVHTree.FromPolygons([v.co.copy() for v in cp_.data.vertices], [tuple(p.vertices) for p in cp_.data.polygons])
bun = Vector((0, max(co[i].y for i in sc) + .030, hc.z - .010)); parts += [ball(bun, .050, (1.12, .95, 1), 'hair', 16, 11), torus(bun + Vector((0, -.018, 0)), .052, .016, math.pi / 2, 'hair', 22, 7, wob=.08)]
v, f, w = [], [], []  # jasmine round the knot
for ring_, (R_, dy, n) in enumerate(((.060, .000, 17), (.053, .018, 15))):
    for k in range(n): a = 2 * math.pi * (k + .5 * ring_) / n; parts.append(ball(bun + Vector((R_ * math.cos(a) * 1.08, dy, R_ * math.sin(a))), .0105, (1, 1, 1), 'jasmine', 6, 5))
line = [h[0] + (h[0] - hc).normalized() * .0012 for h in (capB.ray_cast(hc + Vector((0, -math.cos(a), math.sin(a))) * .4, -Vector((0, -math.cos(a), math.sin(a))), .5) for a in (math.radians(20 + 5 * k) for k in range(17))) if h[0]]
def rod(pts, r, m, seg=5):
    v, f = [], []
    for k, p in enumerate(pts):
        d = (pts[min(len(pts) - 1, k + 1)] - pts[max(0, k - 1)]).normalized(); x = d.orthogonal().normalized() if abs(d.x) > .9 else d.cross(Vector((1, 0, 0))).normalized(); y = d.cross(x)
        for q in range(seg): a = 2 * math.pi * q / seg; v.append(p + (x * math.cos(a) + y * math.sin(a)) * r)
    for k in range(len(pts) - 1):
        for q in range(seg): f.append((k * seg + q, k * seg + (q + 1) % seg, (k + 1) * seg + (q + 1) % seg, (k + 1) * seg + q))
    return raw('rod', v, f, [HD] * len(v), m)
parts.append(rod(line, .0030, 'red'))  # sindoor in the parting
face = bvh(body); fx = lambda x, z, off=.002: face.ray_cast(Vector((x, -.5, z)), Vector((0, 1, 0)))[0] + Vector((0, -off, 0)); ey = eyeC['l'].z
parts += [ball(fx(0, ey + .024), .0062, (1, .35, 1), 'red', 10, 7), ball(fx(0, ey + .060, .004), .0095, (1, .5, 1.25), 'gold', 10, 7), ball(fx(0, ey + .060, .009), .0048, (1, .5, 1.2), 'gem', 8, 6)]
parts.append(rod([fx(0, ey + .066, .003), line[0] if line else fx(0, ey + .08, .003)], .0016, 'gold', 4))
lipz = mean([co[i] for i in part('lips')]).z; nose = min((co[i] for i in body if abs(co[i].x) < .004 and lipz + .01 < co[i].z < ey), key=lambda p: p.y)
nr = max((co[i] for i in body if 0 < co[i].x < .022 and abs(co[i].z - nose.z) < .008 and co[i].y < nose.y + .022), key=lambda p: p.x); c0 = nr + Vector((.002, -.001, -.006))
parts.append(rod([c0 + Vector((.0015, .0105 * math.cos(a), .0105 * math.sin(a))) for a in (2 * math.pi * k / 16 for k in range(17))], .0010, 'gold', 4))
for s, sg in (('l', 1), ('r', -1)):
    ids = [i for i in part('ears') if co[i].x * sg > 0]; e = min((co[i] for i in ids), key=lambda p: p.z) + Vector((sg * .004, -.002, 0))
    parts += [ball(e, .0075, (1, 1, 1), 'gold', 8, 6), ball(e + Vector((0, 0, -.020)), .0125, (1, 1, .8), 'gold', 10, 7), ball(e + Vector((0, 0, -.033)), .005, (1, 1, 1.2), 'gem', 6, 5)]
rk = join(NAME, parts); [bpy.data.objects.remove(o) for o in list(OUT) if o is not rk]; OUT[:] = [rk]
exec(src[src.index('# ---- shade baked into'):].replace("'/hero_mesh.blend'", f"'/{NAME}_mesh.blend'").replace(".data.armatures.new('hero')", f".data.armatures.new('{NAME}')").replace(".50 if o.name == 'body' else .32", '.42').replace('distance = .22', 'distance = .14'))
# ---- a look at her ----
exec(open(HERE + '/look.py', encoding='utf8').read()); look(rk, 'sv')
