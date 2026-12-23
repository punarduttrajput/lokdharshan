# The yaksha who keeps the lake (Mahabharata, the Yaksha Prashna), of Kubera's people, as the old stone yakshas stand:
# broad and round-bellied, golden, crowned, with heavy earrings, necklaces and a lotus garland, a silk dhoti and scarf, his
# mace planted beside him and his hand on it. On the rakshasa's modeller (rakshasa_mesh.py), but kindly: no fang or claw.
# blender --background --python yaksha_mesh.py -- <work folder holding yaksha_body.blend>
import os, sys, json, random
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(HERE + '/hero_mesh.py', encoding='utf8').read(); rak = open(HERE + '/rakshasa_mesh.py', encoding='utf8').read(); spi = open(HERE + '/spirit_mesh.py', encoding='utf8').read()
def grab(a, b=None, t=None): t = t or rak; i = t.index(a); return t[i:t.index(b, i)] if b else t[i:]
exec(src[:src.index('# ---- the skin: one mesh')].replace("'/body.blend'", "'/yaksha_body.blend'"))
random.seed(5)
exec(grab('# ---- the jaw:', '# ---- reshaping'))
# ---- reshaping: thicker limbs, a larger head, no hardness of muscle ----
sec = grab('# ---- reshaping', 'eyes = part('); a = sec.index('THICK = ')
sec = sec[:a] + "THICK = {'forearm': 1.14, 'upperarm': 1.12, 'shin': 1.16, 'thigh': 1.04, 'neck': 1.12, 'chest': 1.03}\n" + sec[sec.index('SH, HANDS', a):]
exec(sec.replace('SH, HANDS, FEET = .062, 1.48, 1.34', 'SH, HANDS, FEET = .018, 1.12, 1.08').replace('* .17 * hd', '* .13 * hd').replace('* 1.15 * max(0', '* .05 * max(0'))
eyes = part('helper-l-eye') | part('helper-r-eye')
for i in set(skinhead) | eyes:  # wide, calm eyes
    for s in 'lr':
        d = co[i] - eyeC[s]; k = 1 if i in eyes and d.length < .03 else math.exp(-(d.length / .025) ** 4); co[i] = co[i] + Vector((d.x * .24, d.y * .14, d.z * .20)) * k * (d.length < .06)
exec(grab('def brush(', 'brush(Vector((.018'))
brush(Vector((.052, lip.y + .040, lip.z + .022)), .026, (.007, -.008, .003)); brush(nose, .022, (0, -.003, .001), wide=.22); brush(Vector((0, chin.y, chin.z + .012)), .026, (0, -.007, -.003), wide=.15)
brush(Vector((.027, lip.y + .010, lip.z)), .013, (.004, .001, .0055), [i for i in headish if i not in eyes])  # the corners of a smile
for s, sg in (('l', 1), ('r', -1)):  # long ear lobes, as those who wear gold have
    ids = [i for i in part('ears') if co[i].x * sg > 0]; lo = min(co[i].z for i in ids); hi = max(co[i].z for i in ids)
    for i in ids: t = max(0, 1 - (co[i].z - lo) / ((hi - lo) * .45)); co[i] = co[i] + Vector((sg * .003 * t, 0, -.022 * t ** 1.3))
ec = {s: (mean([co[i] for i in part('ears') if co[i].x * sg > 0]), min(co[i].z for i in part('ears') if co[i].x * sg > 0)) for s, sg in (('l', 1), ('r', -1))}
for i in range(len(co)):  # the round belly, a full chest
    p = co[i]
    if W[i] and arm_w(i) < .6: k = math.exp(-((p.x / .19) ** 2 + ((p.z - 1.10) / .125) ** 2)) * max(0, min(1, (.06 - p.y) / .12)); co[i] = p + Vector((p.x * .16, -.105, -.016)) * k; q = math.exp(-((Vector((abs(p.x), p.y, p.z)) - Vector((.075, -.10, 1.30))).length / .075) ** 2); co[i] += Vector((0, -.016, -.006)) * q
B['jaw'] = ('head', Vector((0, (ec['l'][0].y + lip.y) / 2 + .030, ec['l'][0].z - .020)), Vector((0, chin.y, chin.z)))

MATS['rak'] = ('#ffffff', .55, 0)
C = {k: lin(v)[:3] for k, v in dict(skin='#c98a48', deep='#7a4620', belly='#dba765', lip='#b87350', nail='#e2b68a', fur='#17100e', fur2='#3b2418', root='#0c0807', silk='#e8a92e', silk2='#b8741a', border='#9c1f1c', scarf='#1d7382', scarf2='#0f4654', pearl='#f4eee2', pink='#f08aa8', blush='#fbd6de', leaf='#3f7a3a', gem='#b5121f', emer='#0f7a4a', lac='#6e1a14', mark='#c4201c').items()}
mix = lambda a, b, t: tuple(x * (1 - max(0, min(1, t))) + y * max(0, min(1, t)) for x, y in zip(a, b))
def skin_col(i):
    p = co[i]; g = G[i]
    if 'lips' in g: return C['lip'] + (1,)
    if 'fingernails' in g or 'toenails' in g: return C['nail'] + (1,)
    n = nB[i]; c = mix(C['skin'], C['deep'], .10 + .25 * max(0, n.y)); c = mix(c, C['belly'], max(0, -n.y) * .6 * math.exp(-((p.z - 1.15) / .22) ** 2) * (1 - arm_w(i)))
    e = min((p - eyeC[s]).length for s in 'lr'); c = mix(c, C['deep'], .55 * math.exp(-(e / .021) ** 2))
    if p.y < ey + .03 and abs(p.x) < .0055 and ez + .014 < p.z < ez + .050: c = C['mark']
    return tuple(c) + (1,)
nB = normals(body); bf = faces_of(body); parts = []
skin = surface('skin', body, bf, lambda i: co[i], 'rak', skin_col); g = skin.vertex_groups.new(name='_dec'); order = sorted({i for p in bf for i in p})
for k, i in enumerate(order): hw = W[i].get('head', 0) + W[i].get('jaw', 0); g.add([k], .30 if hw > .4 else 1, 'REPLACE')
mod(skin, 'DECIMATE', ratio=.34, vertex_group='_dec', use_symmetry=True, symmetry_axis='X'); skin.vertex_groups.remove(skin.vertex_groups['_dec']); parts.append(skin)
IRIS, EWHITE = lin('#24130a'), lin('#f0ebe0')
for s in 'lr':
    e = eyeC[s]; ids = part(f'helper-{s}-eye'); parts.append(surface('eye', ids, faces_of(ids), lambda i: co[i], 'eye', lambda i, e=e: IRIS if co[i].y < e.y and math.hypot(co[i].x - e.x, co[i].z - e.z) < .0078 else EWHITE))
exec(grab('def spike(', 'for sg in (1, -1):  # the horns'))
# ---- hair: black curls to the shoulders, a curled moustache, arched brows ----
exec(grab('bodyB = bvh({i for i in body', 'def lock('))
exec(grab('def lock(', 'for ring_, (el'))
for el, num, ln, r in ((34, 21, .20, .017), (20, 25, .23, .018), (6, 25, .23, .018), (-8, 21, .22, .017), (-20, 13, .18, .015)):
    for k in range(num):
        az = (k + .5 * (el % 4 == 0)) / (num - 1) * 218 - 109 + random.uniform(-4, 4); e, a = math.radians(el), math.radians(az); d = Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e))); p = onhead(d, -.003)
        if p.y < ey + .078: continue
        parts.append(lock(p, Vector((d.x * .42, d.y * .45 + .10, -.55)), ln * random.uniform(.85, 1.1), r, .62 * random.uniform(.85, 1.2), lambda t: {'head': 1 - .8 * max(0, min(1, t * 1.8 - .25)), 'neck': .2 * max(0, min(1, t * 1.8 - .25)), 'chest': .6 * max(0, min(1, t * 1.8 - .25))}, n=7))
for sg in (1, -1):
    X = lambda x, y, z: Vector((sg * x, y, z)); a = Vector((sg * .003, lip.y - .004, lip.z + .016)); parts.append(spike(bez(a, a + X(.026, -.012, -.003), a + X(.050, .010, -.018), a + X(.066, .010, .016), 10), .0085, HD, C['root'], C['fur2'], 6, .001, .8, 0, 2.2))
    br = []
    for k in range(7): u = k / 6; h = headB.ray_cast(Vector((sg * (.013 + .050 * u), ey - .3, ez + .026 + .010 * math.sin(math.pi * min(1, u * .8 + .12)) - .004 * u)), Vector((0, 1, 0)), .5)[0]; br.append(h + Vector((0, -.0005, 0)))
    parts.append(spike(br, .0042, HD, C['root'], C['fur'], 5, .0008, .8, 0, 2.5))

# ---- silk: a saffron dhoti with a red border, a sash, a teal scarf from the hip over the shoulder ----
legs = {i for i in body if arm_w(i) == 0}; skirt = part('helper-skirt'); tights = part('helper-tights')
exec(src[src.index('kS, kT = kd_of'):src.index("tube('lower_dhoti'")])
top = min(szT - .010, 1.00); hem = .115
def paint(o, fn):
    ca = o.data.color_attributes['Color'].data
    for v in o.data.vertices: ca[v.index].color = tuple(fn(v.co, v.index)) + (1,)
    return o
cl = tube('cloth', top, hem, lambda r, k: 'rak', rows=18, cols=80, flare=.055, pleat=.020, gap=.020); hemz = hem + .055
parts.append(paint(cl, lambda p, i: C['border'] if p.z < hemz else C['silk2'] if p.z < hemz + .03 else mix(C['silk'], C['silk2'], .30 + .5 * math.sin(math.atan2(p.x, -p.y) * 22) * max(0, -p.y * 3))))
v, w, f = [], [], []  # the sash's end, falling in front
for r in range(12):
    t = r / 11; z = top - .01 - t * .62; half = .040 + .040 * t ** .8; y0 = max(max(reach(tB, a, max(z, .72)), reach(tS, a, max(z, szB))) for a in (-.5, -.25, 0, .25, .5)) + .062
    for c in range(9): u = c / 4 - 1; v.append(Vector((u * half, -(y0 + .010 * math.cos(u * 14) + .012 * t), z))); l = .5 + .5 * u; g_ = .22 * t; w.append({'pelvis': 1 - g_, 'thigh_l': g_ * l, 'thigh_r': g_ * (1 - l)})
for r in range(11):
    for c in range(8): q = r * 9 + c; f.append((q, q + 9, q + 10, q + 1))
parts.append(raw('fall', v, f, w, 'rak', lambda i: (C['silk'] if i // 9 in (9, 10) or i % 9 in (0, 8) else mix(C['scarf'], C['scarf2'], .5 + .5 * math.cos((i % 9) * 3.5))) + (1,)))
exec(src[src.index('trunk = {i for i in tights'):src.index('hipR, shL =')])
sc_ = loop('sh', Vector((-.15, 0, 1.00)), Vector((.125, .01, 1.455)), .060, lambda r: 'rak', off=.020, ripple=.007, rows=8, cols=64)
parts.append(paint(sc_, lambda p, i: C['silk'] if i % 9 in (0, 8) else mix(C['scarf'], C['scarf2'], .35 + .35 * math.cos(i % 9 * 3.1))))

# ---- gold ----
def blob(c, r, sq, m, w, seg=10, rings=7, col=None):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=1); bm.verts.index_update(); v = [c + Vector((x.co.x * r * sq[0], x.co.y * r * sq[1], x.co.z * r * sq[2])) for x in bm.verts]; f = [tuple(x.index for x in q.verts) for q in bm.faces]; bm.free(); return raw('b', v, f, [w] * len(v), m, (lambda i: col + (1,)) if col else None)
PV, GL = {'pelvis': 1}, 'gold'
parts.append(tube('belt', top + .016, top - .036, lambda r, k: GL, rows=3, cols=56, flare=0, pleat=0, gap=.046))
rb = lambda a, z: max(reach(tS, a, min(z, szT - .02)), reach(tB, a, z)) + .062
fy = rb(0, top - .01); parts += [blob(Vector((0, -fy, top - .012)), .042, (1, .32, 1), GL, PV, 14, 9), blob(Vector((0, -fy - .012, top - .012)), .018, (1, .5, 1), 'rak', PV, 8, 6, C['gem'])]
for k in range(-6, 7):
    if k: a = k * .24; c = D(a) * rb(a, top - .03) + Vector((0, 0, top - .058)); parts.append(blob(c, .012, (1, 1, 1.5), GL, PV, 6, 5))  # small bells
exec(src[src.index('def ring(name'):src.index('orn = [ring')]); arms = {s: bvh({i for i in body if W[i].get(f'forearm_{s}', 0) + W[i].get(f'upperarm_{s}', 0) + W[i].get(f'hand_{s}', 0) > .3}) for s in 'lr'}; shins = {s: bvh({i for i in body if W[i].get(f'shin_{s}', 0) > .3}) for s in 'lr'}
for s, sg in (('l', 1), ('r', -1)):
    for b, t, wd, tr in [(b, t, wd, arms if b != 'shin' else shins) for b, t, wd in (('forearm', .90, .016), ('forearm', .79, .009), ('forearm', .71, .009), ('upperarm', .58, .020), ('shin', .88, .016))]: parts.append(ring('r', f'{b}_{s}', t, .004, wd, GL, tr[s], cols=20))
    # an armlet's crest, and the earrings: a wheel of gold with a red stone, resting by the jaw
    c = ec[s][0]; c = Vector((c.x + sg * .010, c.y - .004, ec[s][1] - .024)); v, f = [], []; R0 = .030
    for k in range(18):
        a = 2 * math.pi * k / 18
        for q in range(6): b = 2 * math.pi * q / 6; v.append(c + Vector((.0062 * math.cos(b) * sg, (R0 + .0062 * math.sin(b)) * math.cos(a), (R0 + .0062 * math.sin(b)) * math.sin(a))))
    for k in range(18):
        for q in range(6): n = (k + 1) % 18 * 6; f.append((k * 6 + q, n + q, n + (q + 1) % 6, k * 6 + (q + 1) % 6))
    parts += [raw('ear', v, f, [HD] * len(v), GL), blob(c, .015, (.7, 1, 1), 'rak', HD, 8, 6, C['gem']), blob(c + Vector((0, 0, -R0 - .012)), .010, (1, 1, 1.4), GL, HD, 7, 5)]
trunk2 = {i for i in body if arm_w(i) < .5 and co[i].z > .85 and W[i].get('head', 0) < .4}; tNeck, kTr = bvh(trunk2), kd_of(trunk2); zn = B['neck'][1].z
exec(grab('def garland(', 'if VET: garland', spi))
garland(.055, 26, .0115, GL, None, 1.8); garland(.13, 34, .0085, 'rak', C['pearl']); garland(.175, 34, .0125, GL, None, 2.6)
flower = [0]
def lotus(p, out, s):
    n = flower[0]; flower[0] += 1; w = near(kTr, p, 5); p = p + out * (.030 if p.y < 0 else .012)
    if n % 4 == 3: parts.append(blob(p, s * .8, (1, .8, 1.1), 'rak', w, 6, 4, C['leaf'])); return
    up = Vector((0, 0, 1)); side = out.cross(up).normalized(); up = side.cross(out).normalized(); v, f, cc = [p + out * s * .5], [], [C['silk']]
    for ring_, (R, lift, m) in enumerate(((1.35, .10, 7), (.85, .55, 7))):
        for q in range(m * 2): a = math.pi * (q + ring_ * .5) / m * 1.0; rr = s * R * (1 if q % 2 == 0 else .52); v.append(p + (side * math.cos(a) + up * math.sin(a)) * rr + out * s * (lift + .25 * (q % 2 == 0))); cc.append(C['pink'] if q % 2 == 0 else C['blush'])
        o = 1 + ring_ * m * 2; f += [(0, o + q, o + (q + 1) % (m * 2)) for q in range(m * 2)]
    parts.append(raw('fl', v, f, [w] * len(v), 'rak', lambda i: cc[i] + (1,)))
garland(.40, 40, .025, None, each=lotus)
# ---- the crown: tiers of gold like stacked vessels, a leaf of gold in front and at the sides, a jewel on top ----
band = ez + .056; hv = [co[i] for i in body if W[i].get('head', 0) > .8 and 'ears' not in G[i] and abs(co[i].z - band) < .012]; rx = max(abs(p.x) for p in hv) + .010; y0, y1 = min(p.y for p in hv) - .010, max(p.y for p in hv) + .018; cc_ = Vector((0, (y0 + y1) / 2, band)); sq = (y1 - y0) / 2 / rx
def revolve(c, prof, m, cols=32, sq_=1., w=HD, col=None, rib=0.):
    v, f = [], []
    for r, (R, z) in enumerate(prof):
        for k in range(cols): a = 2 * math.pi * k / cols; q = R * (1 + rib * (k % 2)); s_ = 1 + (sq_ - 1) * max(0, 1 - z / .16) if w is HD else 1; v.append(c + Vector((q * math.cos(a), s_ * q * math.sin(a), z)))
    for r in range(len(prof) - 1):
        for k in range(cols): q = (k + 1) % cols; f.append((r * cols + k, r * cols + q, (r + 1) * cols + q, (r + 1) * cols + k))
    return raw('v', v, f, [w] * len(v), m, (lambda i: col + (1,)) if col else None)
P_ = [(1.0, -.012), (1.06, -.004), (1.06, .008), (1.0, .014), (1.0, .036), (1.07, .042), (1.07, .052), (.94, .058), (.99, .080), (.96, .100), (.78, .108), (.84, .126), (.80, .144), (.62, .151), (.68, .167), (.63, .183), (.45, .190), (.50, .204), (.44, .218), (.25, .226), (.30, .238), (.22, .252), (.08, .262), (.10, .272), (.0, .292)]
parts.append(revolve(cc_, [(rx * a, z) for a, z in P_], GL, 36, sq))
for a in [k * math.pi / 8 for k in range(-6, 7)]: parts.append(blob(cc_ + Vector((math.sin(a) * rx * 1.02, -math.cos(a) * rx * sq * 1.02, .025)), .0095, (1, 1, 1.1), 'rak', HD, 8, 6, C['gem'] if round(a / (math.pi / 8)) % 2 == 0 else C['emer']))
for a, L in ((0, .125), (.72, .092), (-.72, .092), (1.45, .080), (-1.45, .080)):  # the leaves
    o_ = Vector((math.sin(a), -math.cos(a) * sq, 0)).normalized(); side = Vector((math.cos(a), math.sin(a), 0)); base = cc_ + Vector((math.sin(a) * rx * 1.05, -math.cos(a) * rx * sq * 1.05, .040)); v, f = [], []
    for r in range(7):
        t = r / 6; wd = L * .36 * (math.sin(math.pi * min(1, .28 + t * .72)) ** .8 if t < 1 else 0)
        for u in (-1, -.5, 0, .5, 1): v.append(base + side * wd * u + Vector((0, 0, L * t)) + o_ * (.010 * (1 - u * u) - .014 * t))
    for r in range(6):
        for q in range(4): i = r * 5 + q; f.append((i, i + 1, i + 6, i + 5))
    parts += [raw('leaf', v, f, [HD] * len(v), GL), blob(base + Vector((0, 0, L * .40)) + o_ * .008, L * .115, (1, 1, 1.4), 'rak', HD, 8, 6, C['gem'])]
# ---- the mace, planted head down beside him (it stands by itself: weighted to the hips, which stay still) ----
MX, MY, MT = -.45, -.20, .985; mc = Vector((MX, MY, 0))
parts.append(revolve(mc, [(.002, .0), (.030, .004), (.022, .020), (.045, .034), (.100, .066), (.128, .110), (.132, .145), (.120, .185), (.085, .225), (.045, .250), (.034, .262), (.040, .276), (.026, .290)], GL, 20, 1, PV, None, .10))
parts.append(revolve(mc, [(.0185, .285), (.0185, .90)], 'rak', 12, 1, PV, C['lac']))
for z in (.36, .52, .68, .84): parts.append(revolve(mc, [(.019, z - .012), (.025, z - .008), (.025, z + .008), (.019, z + .012)], GL, 12, 1, PV))
parts.append(revolve(mc, [(.019, .885), (.034, .900), (.034, .912), (.024, .920), (.040, .942), (.040, .962), (.026, MT - .004), (.001, MT)], GL, 14, 1, PV))

rk = join('rakshasa', parts)
exec(grab('# ---- shade baked in, then', '# ---- a look at him').replace('/rak_mesh.blend', '/yaksha_mesh.blend'))
exec(grab('# ---- a look at him').replace("f'{S}/r_{v}.png'", "f'{S}/s_yaksha_{v}.png'").replace('sc.render.resolution_x, sc.render.resolution_y = 520, 760', 'sc.render.resolution_x, sc.render.resolution_y = 520, 700'))