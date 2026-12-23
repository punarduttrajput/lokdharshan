# The rakshasa: MPFB's heaviest body, reshaped (great shoulders, forearms, hands and feet; a brow, a broad nose, a heavy
# jaw that opens), with horns, tusks, claws, a copper mane, a tiger's skin and gold. Dark as a raincloud, with copper
# hair and eyes, as the Ramayana tells of them. Faces -Y (glTF +Z), metres; one mesh in three materials.
# blender --background --python rakshasa_mesh.py -- <work folder holding rak_body.blend>
import os, json, random
HERE = os.path.dirname(os.path.abspath(__file__))
src = open(HERE + '/hero_mesh.py', encoding='utf8').read()
exec(src[:src.index('# ---- the skin: one mesh')].replace("'/body.blend'", "'/rak_body.blend'"))
random.seed(7)

# ---- the jaw: MakeHuman's own weights for it, and all that hangs from it ----
import bl_ext.user_default.mpfb as mpfb
RD = os.path.dirname(mpfb.__file__) + '/data/rigs/standard/'; rw = json.load(open(RD + 'weights.default.json'))['weights']; jw = {}
for b in ['jaw', 'special04', 'oris01', 'oris02', 'oris06.L', 'oris06.R', 'oris07.L', 'oris07.R'] + [k for k in rw if k.startswith('tongue')]:
    for i, w in rw.get(b, []): jw[i] = jw.get(i, 0) + w
lipz0 = mean([co[i] for i in part('lips')])
for i in part('helper-tongue') | part('helper-lower-teeth'): jw[i] = 1
for i, w in jw.items():
    if i < len(W) and W[i]:
        w = min(1, w); h = W[i]; W[i] = {b: x * (1 - w) for b, x in h.items()}; W[i]['jaw'] = w
for i in part('helper-tongue') | part('helper-lower-teeth'): W[i] = {'jaw': 1}

# ---- reshaping ----
AX = {b: (h.copy(), t.copy()) for b, (p, h, t) in B.items()}
THICK = {'forearm': 1.62, 'upperarm': 1.50, 'shin': 1.34, 'thigh': 1.24, 'neck': 1.62, 'chest': 1.16, 'clavicle': 1.10}
SH, HANDS, FEET = .062, 1.48, 1.34
def warp(p, w):
    q = p.copy(); sg = 1 if p.x > 0 else -1; s = 'l' if sg > 0 else 'r'
    for b, x in w.items():
        k = THICK.get(b[:-2] if b[-2:] in ('_l', '_r') else b)
        if k:
            h, t = AX[b]; d = (t - h).normalized(); r = (p - h) - d * (p - h).dot(d); q += r * (k - 1) * x
    hand = sum(w.get(f'{b}_{s}', 0) for b in ('hand', 'fingers', 'tips', 'thumb')); q += (p - AX[f'hand_{s}'][0]) * (HANDS - 1) * hand
    ft = w.get(f'foot_{s}', 0) + w.get(f'toe_{s}', 0); an = AX[f'foot_{s}'][0]; q += (p - Vector((an.x, an.y, 0))) * (FEET - 1) * ft
    arm = hand + w.get(f'upperarm_{s}', 0) + w.get(f'forearm_{s}', 0); q.x += sg * SH * (arm + .85 * w.get(f'clavicle_{s}', 0)); q.z += .012 * arm
    hd = w.get('head', 0) + w.get('jaw', 0); q += (p - AX['head'][0]) * .17 * hd
    return q
for i in range(len(co)):
    if W[i]: co[i] = warp(co[i], W[i])
# muscle: what stands out from the body's smoothed shape is made to stand out more
mus = sorted(body); nbr = {i: set() for i in mus}
for p in faces_of(body):
    for a, b in zip(p, p[1:] + p[:1]): nbr[a].add(b); nbr[b].add(a)
sm = {i: co[i].copy() for i in mus}
for _ in range(26): sm = {i: sm[i] * .4 + mean([sm[j] for j in nbr[i]]) * .6 if nbr[i] else sm[i] for i in mus}
for i in mus:
    away = W[i].get('head', 0) + W[i].get('jaw', 0) + sum(W[i].get(f'{b}_{s}', 0) for s in 'lr' for b in ('hand', 'fingers', 'tips', 'thumb', 'foot', 'toe')); d = co[i] - sm[i]; co[i] = co[i] + d * min(1, .022 / max(1e-6, d.length)) * 1.15 * max(0, 1 - 1.4 * away)
SBO = SB; SB = {b: tuple(warp(q, {MAP[b]: 1}) if b in MAP else q for q in v) for b, v in SB.items()}
B = {b: (p, warp(h, {b: 1}), warp(t, {b: 1})) for b, (p, h, t) in B.items()}
for s in 'lr':  # the joints that two bones share, set by the one below
    for a, b in ((f'forearm_{s}', f'hand_{s}'), (f'upperarm_{s}', f'forearm_{s}'), (f'clavicle_{s}', f'upperarm_{s}'), (f'shin_{s}', f'foot_{s}'), (f'thigh_{s}', f'shin_{s}')): B[a] = (B[a][0], B[a][1], B[b][1])
eyeC = {s: mean([co[i] for i in part(f'helper-{s}-eye')]) for s in 'lr'}; lips = part('lips'); lip = mean([co[i] for i in lips]); ex, ey, ez = eyeC['l']
headish = [i for i in range(len(co)) if W[i].get('head', 0) + W[i].get('jaw', 0) > .05]
skinhead = [i for i in headish if i in body]; nose = min((co[i] for i in skinhead if abs(co[i].x) < .004 and lip.z + .015 < co[i].z < ez), key=lambda p: p.y).copy(); chin = min((co[i] for i in skinhead if abs(co[i].x) < .015 and co[i].y < lip.y + .03), key=lambda p: p.z).copy()
print('RESULT landmarks eye', [round(x, 3) for x in eyeC['l']], 'lip', [round(x, 3) for x in lip], 'nose', [round(x, 3) for x in nose], 'chin', [round(x, 3) for x in chin])
eyes = part('helper-l-eye') | part('helper-r-eye')
for i in set(skinhead) | eyes:  # staring eyes
    for s in 'lr':
        d = co[i] - eyeC[s]; k = 1 if i in eyes and d.length < .03 else math.exp(-(d.length / .026) ** 4); co[i] = co[i] + Vector((d.x * .34, d.y * .20, d.z * .46)) * k * (d.length < .06)
def brush(c, r, v, ids=skinhead, both=True, wide=0):
    """pushes the skin round c by v (mirrored); wide: swells it sideways from the middle instead"""
    for i in ids:
        if i in eyes: continue
        p = co[i]; m = Vector((abs(p.x), p.y, p.z)) if both else p; k = math.exp(-((m - c).length / r) ** 2)
        if k > .01: s = -1 if (both and p.x < 0) else 1; co[i] = p + Vector((v[0] * s, v[1], v[2])) * k + Vector((p.x * wide * k, 0, 0))
brush(Vector((.018, ey - .020, ez + .027)), .022, (0, -.019, -.004)); brush(Vector((.045, ey - .010, ez + .030)), .020, (.003, -.015, .005))
brush(Vector((0, nose.y + .012, ez + .010)), .015, (0, -.010, 0))
brush(nose, .026, (0, .003, .004), wide=.75); brush(Vector((.022, nose.y + .016, nose.z - .002)), .012, (.004, -.006, .003))
brush(Vector((.060, ey + .018, ez - .036)), .024, (.008, -.012, .002)); brush(Vector((.045, lip.y + .040, lip.z + .006)), .020, (-.007, .006, 0))
brush(Vector((.062, lip.y + .070, lip.z - .030)), .036, (.017, -.004, -.006)); brush(Vector((0, chin.y, chin.z + .012)), .030, (0, -.024, -.012), wide=.35)
brush(lip, .038, (0, -.015, 0), [i for i in headish if i not in eyes], wide=.30)
ec = {}
for s, sg in (('l', 1), ('r', -1)):
    ids = [i for i in part('ears') if co[i].x * sg > 0]; c = mean([co[i] for i in ids]); ec[s] = (c, min(co[i].z for i in ids))
    for i in ids:
        t = max(0, (co[i].z - c.z) / .030); co[i] = co[i] + Vector((sg * .020 * t, .010 * t + (c.y - co[i].y) * min(.75, .42 * t), .030 * t * t))
for i in range(len(co)):  # a belly, a deep chest, the slab of the shoulders
    p = co[i]
    if W[i] and arm_w(i) < .6:
        k = math.exp(-((p - Vector((0, -.12, 1.07))).length / .15) ** 2); co[i] = p + Vector((p.x * .10, -.045, 0)) * k
        t = math.exp(-((Vector((abs(p.x), p.y, p.z)) - Vector((.10, .02, 1.50))).length / .07) ** 2); co[i] += Vector((0, .006, .012)) * t * (1 if W[i].get('head', 0) < .2 else 0)
B['jaw'] = ('head', Vector((0, (ec['l'][0].y + lip.y) / 2 + .030, ec['l'][1] + .006)), Vector((0, chin.y, chin.z)))
for k in B:
    if B[k][0] is None: continue

# ---- one material for all that is not gold or an eye; the colours are in the vertices ----
MATS['rak'] = ('#ffffff', .62, 0)
C = {k: lin(v)[:3] for k, v in dict(skin='#4f5f80', deep='#232b44', belly='#7f8ba6', lip='#3a2430', claw='#1c1713', tip='#8a7a62', horn='#241c18', ivory='#e6d6b2', fur='#8c2f10', fur2='#d0621c', root='#2a0f08', tongue='#a02a34', tiger='#d98324', white='#ead9b4', black='#17110d', mark='#c4201c').items()}
mix = lambda a, b, t: tuple(x * (1 - max(0, min(1, t))) + y * max(0, min(1, t)) for x, y in zip(a, b))
def skin_col(i):
    p = co[i]; g = G[i]
    if 'lips' in g: return C['lip'] + (1,)
    if 'fingernails' in g or 'toenails' in g: return C['claw'] + (1,)
    n = nB[i]; c = mix(C['skin'], C['deep'], .5 + .7 * n.y if W[i].get('head', 0) + W[i].get('jaw', 0) < .5 else .15); c = mix(c, C['belly'], max(0, -n.y) * .75 * math.exp(-((p.z - 1.18) / .20) ** 2) * (1 - arm_w(i)))
    e = min((p - eyeC[s]).length for s in 'lr'); c = mix(c, C['deep'], 1.1 * math.exp(-(e / .024) ** 2)); c = mix(c, C['deep'], sum(W[i].get(f'{b}_{s}', 0) for s in 'lr' for b in ('hand', 'fingers', 'tips', 'foot', 'toe')) * .7)
    if abs(p.x) < .0065 + max(0, p.z - ez - .02) * .10 and ez + .012 < p.z < ez + .062 and p.y < ey + .03: c = C['mark']
    return tuple(c) + (1,)
nB = normals(body); bf = faces_of(body); parts = []
skin = surface('skin', body, bf, lambda i: co[i], 'rak', skin_col); g = skin.vertex_groups.new(name='_dec'); order = sorted({i for p in bf for i in p})
inner = lambda i: W[i].get('head', 0) + W[i].get('jaw', 0) > .5 and co[i].y > lip.y + .020 and abs(co[i].x) < .040 and co[i].z < ez - .03 and co[i].z > chin.z + .012
for k, i in enumerate(order):
    hw = W[i].get('head', 0) + W[i].get('jaw', 0); g.add([k], .42 if hw > .4 and not inner(i) else 1, 'REPLACE')
mod(skin, 'DECIMATE', ratio=.30, vertex_group='_dec', use_symmetry=True, symmetry_axis='X'); skin.vertex_groups.remove(skin.vertex_groups['_dec']); parts.append(skin)
tg = part('helper-tongue'); t = surface('tongue', tg, faces_of(tg), lambda i: co[i], 'rak', lambda i: C['tongue'] + (1,)); mod(t, 'DECIMATE', ratio=.4); parts.append(t)
IRIS, PUPIL = lin('#ffb62e'), lin('#1a0500')
for s in 'lr':
    e = eyeC[s]; ids = part(f'helper-{s}-eye')
    parts.append(surface('eye', ids, faces_of(ids), lambda i, e=e: e + (co[i] - e) * 1.10 + Vector((0, -.0015, 0)), 'eye', lambda i, e=e: PUPIL if co[i].y < e.y and abs(co[i].x - e.x) < .0035 and abs(co[i].z - e.z) < .011 else IRIS))

# ---- things that taper along a curve: horns, tusks, claws, locks of hair ----
def spike(pts, r0, w, c0, c1, seg=6, r1=.0008, flat=1., ridge=0., power=1., colour=None):
    n = len(pts); v, f, ww, cc = [], [], [], []
    for k, p in enumerate(pts):
        t = k / (n - 1); d = (pts[min(n - 1, k + 1)] - pts[max(0, k - 1)]).normalized(); x = d.cross(Vector((0, .3, 1)) if abs(d.z) < .9 else Vector((0, 1, 0))).normalized(); y = d.cross(x); r = r1 + (r0 - r1) * (1 - t ** power) * (1 + ridge * (k % 2))
        for q in range(seg): a = 2 * math.pi * q / seg; v.append(p + x * r * math.cos(a) + y * r * flat * math.sin(a)); ww.append(w(t) if callable(w) else w); cc.append((colour(t) if colour else mix(c0, c1, t)) + (1,))
    for k in range(n - 1):
        for q in range(seg): a = k * seg; f.append((a + q, a + (q + 1) % seg, a + seg + (q + 1) % seg, a + seg + q))
    f.append(tuple((n - 1) * seg + q for q in range(seg))); return raw('s', v, f, ww, 'rak', lambda i: cc[i])
def bez(a, b, c, d, n): return [a * (1 - t) ** 3 + b * 3 * t * (1 - t) ** 2 + c * 3 * t * t * (1 - t) + d * t ** 3 for t in (k / (n - 1) for k in range(n))]
HD, JW = {'head': 1}, {'jaw': 1}; hc = mean([co[i] for i in part('scalp')]) - Vector((0, 0, .04)); headB = bvh({i for i in body if W[i].get('head', 0) + W[i].get('jaw', 0) > .5})
def onhead(d, off=0.): h = headB.ray_cast(hc + d.normalized() * .5, -d.normalized(), .5); return (h[0] if h[0] else hc + d.normalized() * .1) + d.normalized() * off
for sg in (1, -1):  # the horns: out, forward and up, ringed like a buffalo's
    X = lambda x, y, z: Vector((sg * x, y, z)); a = onhead(X(.85, -.42, .85), -.012); parts.append(spike(bez(a, a + X(.10, -.005, .03), a + X(.17, -.05, .10), a + X(.10, -.10, .25), 17), .027, HD, C['horn'], C['ivory'], 9, .001, 1, .10, 1.5, lambda t: mix(C['horn'], C['ivory'], (t - .45) * 1.9)))
    a = Vector((sg * .021, lip.y + .004, lip.z + .001)); parts.append(spike(bez(a + X(0, .006, .010), a + X(.001, -.012, .002), a + X(.002, -.014, -.012), a + X(0, -.009, -.030), 6), .0062, HD, C['ivory'], C['white'], 6))  # upper fangs
    a = Vector((sg * .033, lip.y + .010, lip.z - .010)); parts.append(spike(bez(a + X(0, .006, -.006), a + X(.006, -.018, .000), a + X(.015, -.024, .018), a + X(.010, -.018, .050), 8), .0085, JW, C['ivory'], C['white'], 7))  # tusks from the lower jaw
for n in range(12):  # the lesser teeth, sharp, inside the lips
    u = (n + .5) / 6 - 1; x, y = u * .032, lip.y + .013 + .024 * u * u
    parts.append(spike([Vector((x, y, lip.z + .010)), Vector((x, y - .001, lip.z - .006))], .0036, HD, C['ivory'], C['ivory'], 4)); parts.append(spike([Vector((x * .93, y + .005, lip.z - .013)), Vector((x * .93, y + .004, lip.z + .001))], .0034, JW, C['ivory'], C['ivory'], 4))
# claws: from each nail, along its finger
def islands(name):
    left = part(name) & body; out = []; nb = {}
    for p in faces_of(left):
        for i in p: nb.setdefault(i, set()).update(p)
    while left:
        st = [left.pop()]; got = set(st)
        while st:
            for j in nb.get(st.pop(), ()):
                if j in left: left.discard(j); got.add(j); st.append(j)
        out.append(got)
    return [g for g in out if len(g) > 5]
nails = islands('fingernails'), islands('toenails'); print('RESULT nails', [len(n) for n in nails])
for g_ in nails[0]:
    c = mean([co[i] for i in g_]); s = 'l' if c.x > 0 else 'r'; bone = min((f'{f}_03_{s}' for f in ('index', 'middle', 'ring', 'pinky', 'thumb')), key=lambda b: (SB[b][1] - c).length); d = (SB[bone][1] - SB[bone][0]).normalized(); w = {f'thumb_{s}' if 'thumb' in bone else f'tips_{s}': 1}; pn = mean([nB[i] for i in g_]).normalized()
    parts.append(spike(bez(c - d * .010 - pn * .003, c + d * .014 + pn * .004, c + d * .034 + pn * .000, c + d * .052 - pn * .016, 6), .0088, w, C['claw'], C['tip'], 6))
for g_ in nails[1]:
    c = mean([co[i] for i in g_]); s = 'l' if c.x > 0 else 'r'; r = .0085 + .004 * (len(g_) > 28); parts.append(spike(bez(c + Vector((0, .010, -.002)), c + Vector((0, -.012, .008)), c + Vector((0, -.026, .004)), c + Vector((0, -.036, -.012)), 5), r, {f'toe_{s}': 1}, C['claw'], C['tip'], 6))
# the mane: copper locks, dark at the root, thrown back and out
bodyB = bvh({i for i in body if arm_w(i) < .5}); scalp = part('scalp')
cp = surface('cap', scalp, faces_of(scalp), lambda i: co[i] + (co[i] - hc).normalized() * .005, 'rak', lambda i: mix(C['root'], C['fur'], .55) + (1,)); mod(cp, 'DECIMATE', ratio=.5); parts.append(cp)
def lock(a, out, length, r, droop, wfun, kind=0, seg=4, n=6):
    pts = [a]; d = out.normalized(); st = length / (n - 1)
    for k in range(1, n):
        d = (d + Vector((random.uniform(-.10, .10), random.uniform(-.06, .06), -droop))).normalized(); p = pts[-1] + d * st; h, nn, _, dist = bodyB.find_nearest(p)
        if h is not None and (p - h).dot(nn) < .012 and dist < .1: p = h + nn * .014
        pts.append(p)
    c = mix(C['fur'], C['fur2'], random.random() ** 1.6); return spike(pts, r, wfun, C['root'], c, seg, .0015, .42, 0, 2.6, lambda t: mix(C['root'], c, .30 + t * 1.2))
for ring_, (el, num, ln, r) in enumerate(((80, 8, .24, .030), (62, 14, .28, .031), (42, 17, .32, .031), (22, 18, .35, .031), (4, 17, .36, .030), (-14, 13, .33, .027))):
    for k in range(num):
        az = (k + .5 * (ring_ % 2)) / (num - 1) * 230 - 115 + random.uniform(-5, 5) if el < 70 else k * 360 / num; e, a = math.radians(el), math.radians(az)
        if el > 20 and abs(az) > 100 and el < 70: continue
        d = Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e))); p = onhead(d, -.004)
        if p.y < ey + .055 and p.z < ez + .05: continue
        out = Vector((d.x * .85, d.y * .6 + .50, d.z * .75 - .12 + .30 * (el > 70))); long = ln * random.uniform(.85, 1.15)
        parts.append(lock(p, out, long, r, (.34 if el < 50 else .27) * random.uniform(.8, 1.2), lambda t, e=el: {'head': 1 - .55 * max(0, t - .3), 'neck': .25 * max(0, t - .3), 'chest': .30 * max(0, t - .3)}))
jawline = []  # the beard, from the jaw's edge
for k in range(19):
    u = k / 9 - 1; a = Vector((u * .075, chin.y + .012 + .095 * abs(u) ** 1.6, chin.z + .012 + .050 * abs(u) ** 2)); h = headB.find_nearest(a)[0]; parts.append(lock(h, Vector((u * .6, -.55 + .4 * abs(u), -.9)), .125 - .045 * abs(u), .0105, .10, JW, n=5))
for sg in (1, -1):  # the moustache, curled up at its ends; the brows, bristling
    X = lambda x, y, z: Vector((sg * x, y, z)); a = Vector((sg * .006, lip.y - .006, lip.z + .015)); parts.append(spike(bez(a, a + X(.034, -.014, -.002), a + X(.062, .012, -.032), a + X(.092, .012, .020), 11), .0125, HD, C['root'], C['fur2'], 6, .0012, .8, 0, 2.2))
    for k in range(5):
        x = .010 + .013 * k; h = headB.ray_cast(Vector((sg * x, ey - .3, ez + .024 + .0022 * k)), Vector((0, 1, 0)), .5)[0]; parts.append(lock(h + Vector((0, .003, 0)), X(.55 + .16 * k, -.55, .75), .034, .0066, -.08, HD, n=4))
# ---- the tiger's skin about his hips ----
legs = {i for i in body if arm_w(i) == 0}; skirt = part('helper-skirt'); tights = part('helper-tights')
tsrc = src[src.index('kS, kT = kd_of'):src.index("tube('lower_dhoti'")]; exec(tsrc)
top = min(szT - .006, 1.05); cl = tube('tiger', top, .60, lambda r, k: 'rak', rows=14, cols=72, flare=.050, pleat=.010, gap=.022); me = cl.data
for v in me.vertices:
    a = math.atan2(v.co.x, -v.co.y); t = (top - v.co.z) / (top - .60); jag = .045 * math.sin(a * 5 + .6) + .030 * math.sin(a * 11 + 2)
    if t > .5: v.co.z += (jag + .05 * math.cos(a) ** 2) * (t - .5) * 2
    s = math.sin(a * 13 + 2.6 * math.sin(t * 7 + a * 2)) * (.55 + .45 * math.sin(t * 19 + a * 3)); me.color_attributes['Color'].data[v.index].color = (C['black'] if s > .30 else mix(C['tiger'], C['white'], (t - .72) * 2.4)) + (1,)
parts.append(cl)
# ---- gold ----
bt = tube('belt', top + .018, top - .040, lambda r, k: 'gold', rows=3, cols=48, flare=0, pleat=0, gap=.040); parts.append(bt)
def blob(c, r, sq, m, w, seg=10, rings=7, col=None):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=1); bm.verts.index_update(); v = [c + Vector((x.co.x * r * sq[0], x.co.y * r * sq[1], x.co.z * r * sq[2])) for x in bm.verts]; f = [tuple(x.index for x in q.verts) for q in bm.faces]; bm.free(); return raw('b', v, f, [w] * len(v), m, (lambda i: col + (1,)) if col else None)
fy = -(reach(tB, 0, top - .01) + .052); parts += [blob(Vector((0, fy, top - .015)), .046, (1, .30, 1), 'gold', {'pelvis': 1}, 14, 9), blob(Vector((0, fy - .012, top - .015)), .019, (1, .5, 1.2), 'rak', {'pelvis': 1}, 8, 6, C['mark'])]
for k in range(-3, 4):  # small skulls along the belt
    if not k: continue
    a = k * .42; r = reach(tB, a, top - .02) + .052; c = D(a) * r + Vector((0, 0, top - .052)); d = D(a); parts += [blob(c, .023, (1, 1, 1.05), 'rak', {'pelvis': 1}, 8, 6, C['white']), blob(c + d * .006 + Vector((0, 0, -.020)), .015, (1, .9, .8), 'rak', {'pelvis': 1}, 6, 4, C['white'])]
    for q in (1, -1): parts.append(blob(c + d * .018 + d.cross(Vector((0, 0, 1))) * .0085 * q + Vector((0, 0, .001)), .0062, (1, 1, 1.1), 'rak', {'pelvis': 1}, 5, 4, C['black']))
exec(src[src.index('def ring(name'):src.index('orn = [ring')])
shins = {s: bvh({i for i in body if W[i].get(f'shin_{s}', 0) > .3}) for s in 'lr'}
for s in 'lr':
    for b, t, wd, tr in (('forearm', .86, .020, arms), ('forearm', .70, .012, arms), ('upperarm', .55, .020, arms), ('shin', .86, .018, shins)): parts.append(ring('r', f'{b}_{s}', t, .005, wd, 'gold', tr[s], cols=16))
    sg = 1 if s == 'l' else -1; c = ec[s][0]; c = Vector((c.x + sg * .008, c.y - .004, ec[s][1] - .016)); v, f = [], []
    for k in range(16):
        a = 2 * math.pi * k / 16
        for q in range(6): b = 2 * math.pi * q / 6; v.append(c + Vector((.0042 * math.cos(b) * sg, (.022 + .0042 * math.sin(b)) * math.cos(a), (.022 + .0042 * math.sin(b)) * math.sin(a))))
    for k in range(16):
        for q in range(6): n = (k + 1) % 16 * 6; f.append((k * 6 + q, n + q, n + (q + 1) % 6, k * 6 + (q + 1) % 6))
    parts.append(raw('ear', v, f, [HD] * len(v), 'gold'))
trunk = {i for i in body if arm_w(i) < .5 and co[i].z > .9 and W[i].get('head', 0) < .4}; tNeck, kTr = bvh(trunk), kd_of(trunk); zn = B['neck'][1].z
for drop, size, n, m, big in ((.11, .013, 30, 'gold', 2.2), (.20, .016, 34, 'rak', 1.5)):
    for k in range(n):
        a = 2 * math.pi * k / n; fr = .5 + .5 * math.cos(a); x = math.sin(a) * (.115 + .03 * (1 - abs(2 * fr - 1))); z = zn + .022 - drop * fr ** 1.5; y0 = -1 if fr > .35 else 1
        h = tNeck.ray_cast(Vector((x, .6 * y0, z)), Vector((0, -y0, 0)), 1); y = h[0].y if h[0] else 0; s = size * (big if k == 0 else 1); p = Vector((x, y + y0 * s * .8, z)); parts.append(blob(p, s, (1, 1, 1), m, near(kTr, p, 5), 6, 4, None if m == 'gold' else C['white']))

rk = join('rakshasa', parts)
# ---- shade baked in, then the armature (as the hero's) ----
exec(src[src.index('# ---- shade baked into'):].replace("'/hero_mesh.blend'", "'/rak_mesh.blend'").replace('.data.armatures.new(\'hero\')', '.data.armatures.new(\'rakshasa\')').replace(".50 if o.name == 'body' else .32", '.34').replace('distance = .22', 'distance = .16'))
# ---- a look at him ----
sc = bpy.context.scene; cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3.4; sc.collection.objects.link(sun); sun.rotation_euler = Vector((-1.2, 2, -2)).to_track_quat('-Z', 'Y').to_euler()
sc.world.use_nodes = True; next(n for n in sc.world.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (.55, .6, .7, 1); sc.cycles.samples = 16; sc.view_settings.view_transform = 'Standard'; sc.render.resolution_x, sc.render.resolution_y = 520, 760; cam.data.sensor_fit = 'VERTICAL'
for m in rk.data.materials:
    nt = m.node_tree; at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'Color'; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
    if m.name != 'gold': nt.links.new(at.outputs[0], b.inputs['Base Color'])
for v, a, look, lens in (('f', (-1.5, -4.4, 1.3), (0, 0, 1.0), 46), ('b', (2.2, 3.9, 1.5), (0, 0, 1.0), 46), ('h', (-.45, -1.15, 1.76), (0, -.05, 1.70), 50)):
    cam.location = a; cam.data.lens = lens; cam.rotation_euler = (Vector(look) - Vector(a)).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{S}/r_{v}.png'; bpy.ops.render.render(write_still=True)
