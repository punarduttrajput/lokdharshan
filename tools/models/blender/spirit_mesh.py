# The bhuta, the vetala and the chhayagraha, on the rakshasa's modeller (rakshasa_mesh.py): the same skeleton and jaw, each
# with a body, a face and things of its own.
#   bhuta   the restless dead: starved, pale as ash, its hair hanging long, a burning-ground shroud about it, and its feet
#           turned backward, by which a bhuta is known
#   vetala  the spirit that hangs from a tree in the burning ground and enters the dead (the Vetala-panchavimshati): a
#           lean corpse-green body, ribs like a cage, a wild mane, fangs, long claws, a garland of skulls
#   chhaya  the seizer of shadows, of Simhika's kind (Ramayana, Sundara Kanda 1): a giantess of the sea, dark as deep water,
#           weed for hair, in gold; only her upper half is seen above the waves
# blender --background --python spirit_mesh.py -- <work folder holding <kind>_body.blend> <kind>
import os, sys, json, random
HERE = os.path.dirname(os.path.abspath(__file__)); KIND = sys.argv[sys.argv.index('--') + 2]
src = open(HERE + '/hero_mesh.py', encoding='utf8').read(); rak = open(HERE + '/rakshasa_mesh.py', encoding='utf8').read()
def grab(a, b=None, t=None): t = t or rak; i = t.index(a); return t[i:t.index(b, i)] if b else t[i:]
exec(src[:src.index('# ---- the skin: one mesh')].replace("'/body.blend'", f"'/{KIND}_body.blend'"))
random.seed(11)
exec(grab('# ---- the jaw:', '# ---- reshaping'))
BHU, VET, CHH = KIND == 'bhuta', KIND == 'vetala', KIND == 'chhaya'
TH = dict(bhuta="{'forearm': .73, 'upperarm': .72, 'shin': .72, 'thigh': .70, 'neck': .76, 'chest': .92, 'spine': .84}", vetala="{'forearm': .76, 'upperarm': .75, 'shin': .72, 'thigh': .70, 'neck': .76, 'chest': .96, 'spine': .76}", chhaya="{'forearm': 1.16, 'upperarm': 1.08, 'neck': 1.12, 'chest': 1.06}")[KIND]
SZ = dict(bhuta='.004, 1.22, 1.04', vetala='.020, 1.42, 1.22', chhaya='.020, 1.30, 1.0')[KIND]; HEAD = dict(bhuta='.07', vetala='.12', chhaya='.10')[KIND]
sec = grab('# ---- reshaping', 'eyes = part('); a = sec.index('THICK = '); sec = sec[:a] + f'THICK = {TH}\n' + sec[sec.index('SH, HANDS', a):]; sec = sec.replace('SH, HANDS, FEET = .062, 1.48, 1.34', f'SH, HANDS, FEET = {SZ}').replace("* .17 * hd", f'* {HEAD} * hd').replace('* 1.15 * max(0', f"* {1.9 if not CHH else .8} * max(0")
exec(sec)
eyes = part('helper-l-eye') | part('helper-r-eye')
for i in set(skinhead) | eyes:  # the eyes: sunk and wide
    for s in 'lr':
        d = co[i] - eyeC[s]; k = 1 if i in eyes and d.length < .03 else math.exp(-(d.length / .024) ** 4); co[i] = co[i] + Vector((d.x * .26, d.y * .15, d.z * (.50 if not CHH else .30))) * k * (d.length < .06)
exec(grab('def brush(', 'brush(Vector((.018'))
sink = .010 if not CHH else .003
brush(Vector((abs(ex), ey - .004, ez + .002)), .022, (0, sink, 0)); brush(Vector((.018, ey - .020, ez + .026)), .020, (0, -.010, -.004)); brush(Vector((.046, ey - .010, ez + .028)), .018, (.002, -.009, .003))  # sockets under a hard brow
if not CHH:
    brush(Vector((.050, lip.y + .048, lip.z + .010)), .026, (-.014, .012, 0)); brush(Vector((.058, ey + .022, ez - .032)), .018, (.007, -.009, .003)); brush(nose, .018, (0, .006, .004), wide=-.25)  # hollow cheeks, sharp cheekbones, a wasted nose
    brush(Vector((0, chin.y, chin.z + .010)), .026, (0, -.010, -.016), wide=-.15); brush(lip, .032, (0, -.002, 0), [i for i in headish if i not in eyes], wide=.24)
else: brush(Vector((.058, ey + .020, ez - .030)), .022, (.006, -.008, .003)); brush(lip, .032, (0, -.007, 0), [i for i in headish if i not in eyes], wide=.20); brush(nose, .020, (0, -.004, -.004), wide=.15); brush(Vector((0, chin.y, chin.z + .010)), .026, (0, -.010, -.008))
exec(grab('ec = {}', 'for i in range(len(co)):  # a belly'))
if BHU: pass
for i in range(len(co)):  # the ribs stand out like a cage, the belly is fallen in
    p = co[i]
    if CHH or not W[i] or arm_w(i) > .45 or W[i].get('head', 0) + W[i].get('neck', 0) > .5: continue
    n = Vector((p.x, p.y - .02, 0)).normalized(); s_ = p.z + abs(math.atan2(p.x, -p.y)) * .045; r = max(0, min(1, (p.z - 1.09) / .05)) * max(0, min(1, (1.375 - p.z) / .05)) * (1 - math.exp(-(p.x / .022) ** 2) * (p.y < 0)); co[i] = p + n * (.0125 * math.sin(2 * math.pi * s_ / .036) - .006) * r
    k = math.exp(-((p - Vector((0, -.10, 1.06))).length / .105) ** 2); co[i] += Vector((0, .058 * k, 0))
exec(grab("B['jaw'] = ", 'for k in B:'))
if BHU:  # its feet, turned the wrong way round
    ank = {s: B[f'foot_{s}'][1].copy() for s in 'lr'}
    def back(p, s, k): q = p - ank[s]; m = Matrix.Rotation(math.pi * k * (1 if s == 'l' else -1), 3, 'Z'); return ank[s] + m @ q
    for i in range(len(co)):
        for s in 'lr':
            k = min(1, 1.15 * (W[i].get(f'foot_{s}', 0) + W[i].get(f'toe_{s}', 0)))
            if k > 0: co[i] = back(co[i], s, k)
    for s in 'lr':
        for b in (f'foot_{s}', f'toe_{s}'): B[b] = (B[b][0], back(B[b][1], s, 1), back(B[b][2], s, 1))
        for b, v in list(SB.items()):
            if b in MAP and MAP[b] in (f'foot_{s}', f'toe_{s}'): SB[b] = tuple(back(q, s, 1) for q in v)

MATS['rak'] = ('#ffffff', .74 if not CHH else .42, 0)
PAL = dict(bhuta=dict(skin='#aeb6c0', deep='#4b5666', belly='#c6ccd2', lip='#3d4350', claw='#2a2d33', tip='#8e949c', horn='#241c18', ivory='#d9d6c6', fur='#14161b', fur2='#3a3f49', root='#0b0c0f', tongue='#2c2f3a', tiger='#cfc8b6', white='#d6cfbb', black='#6d675a', mark='#e8e6de'),
    vetala=dict(skin='#8b9172', deep='#23281a', belly='#a3a583', lip='#2a2a18', claw='#17150f', tip='#746c50', horn='#241c18', ivory='#d8cf9c', fur='#2b2018', fur2='#6b5132', root='#120c08', tongue='#7a2430', tiger='#4a1c1a', white='#d9cda6', black='#1c0c0c', mark='#d8d2c0'),
    chhaya=dict(skin='#38305e', deep='#120e26', belly='#5a4c86', lip='#170d22', claw='#0c0a12', tip='#5e5470', horn='#241c18', ivory='#dcd2b8', fur='#0c2c2c', fur2='#1f7a68', root='#061414', tongue='#8a2348', tiger='#0f4a4c', white='#cbbd92', black='#082022', mark='#e0a63c'))[KIND]
C = {k: lin(v)[:3] for k, v in PAL.items()}
mix = lambda a, b, t: tuple(x * (1 - max(0, min(1, t))) + y * max(0, min(1, t)) for x, y in zip(a, b))
def skin_col(i):
    p = co[i]; g = G[i]
    if 'lips' in g: return C['lip'] + (1,)
    if 'fingernails' in g or 'toenails' in g: return C['claw'] + (1,)
    n = nB[i]; hd = W[i].get('head', 0) + W[i].get('jaw', 0); c = mix(C['skin'], C['deep'], .30 + .5 * n.y if hd < .5 else .06); c = mix(c, C['belly'], max(0, -n.y) * .5 * math.exp(-((p.z - 1.25) / .2) ** 2) * (1 - arm_w(i)))
    if not CHH and hd < .4 and arm_w(i) < .45 and 1.09 < p.z < 1.40: s_ = p.z + abs(math.atan2(p.x, -p.y)) * .045; c = mix(c, C['deep'], .95 * max(0, -math.sin(2 * math.pi * s_ / .036)) ** .7)
    e = min((p - eyeC[s]).length for s in 'lr'); c = mix(c, C['deep'], (2.2 if not CHH else 1.5) * math.exp(-(e / (.031 if not CHH else .022)) ** 2))
    if not CHH: c = mix(c, C['deep'], .85 * math.exp(-((Vector((abs(p.x), p.y, p.z)) - Vector((.050, lip.y + .046, lip.z + .012))).length / .024) ** 2) * (hd > .5)); c = mix(c, C['deep'], sum(W[i].get(f'{b}_{s}', 0) for s in 'lr' for b in ('hand', 'fingers', 'tips', 'foot', 'toe')) * .6)
    c = mix(c, C['deep'], .35 * max(0, math.sin(p.x * 61 + p.z * 37) * math.sin(p.z * 53 - p.y * 41)))  # (mottled)
    if BHU and p.y < ey + .03 and ez + .020 < p.z < ez + .050 and abs(p.x) < .032 and (p.z * 1000) % 10 < 5: c = C['mark']  # (three lines of ash: it is of Shiva's ganas)
    if CHH and abs(p.x) < .006 and ez + .014 < p.z < ez + .036 and p.y < ey + .03: c = C['mark']
    return tuple(c) + (1,)
exec(grab('nB = normals(body); bf', 'IRIS, PUPIL').replace('ratio=.30', 'ratio=.38').replace('1 if hw > .4' , '1 if hw > .4').replace('.42 if hw > .4 and not inner(i) else 1', '(.42 if hw > .4 and not inner(i) else .12 if (not CHH and arm_w(i) < .4 and 1.05 < co[i].z < 1.42) else 1)'))
IRIS, PUPIL = lin(dict(bhuta='#d8f0ff', vetala='#e6ff7a', chhaya='#ff8ad8')[KIND]), lin('#0a0a0a')
if not CHH: PUPIL = IRIS
exec(grab('for s in \'lr\':\n    e = eyeC[s]; ids', '# ---- things that taper')); exec(grab('def spike(', 'for sg in (1, -1):  # the horns'))
for sg in (1, -1):  # fangs
    X = lambda x, y, z: Vector((sg * x, y, z)); a = Vector((sg * .017, lip.y + .005, lip.z + .001)); parts.append(spike(bez(a + X(0, .006, .010), a + X(.001, -.008, .002), a + X(.001, -.010, -.010), a + X(0, -.006, -.026 if not BHU else -.014), 6), .0048, HD, C['ivory'], C['white'], 5))
    if not BHU: a = Vector((sg * .024, lip.y + .010, lip.z - .010)); parts.append(spike(bez(a + X(0, .006, -.006), a + X(.003, -.010, .000), a + X(.006, -.014, .010), a + X(.004, -.010, .024), 6), .0050, JW, C['ivory'], C['white'], 5))
exec(grab('for n in range(12):  # the lesser teeth', '# claws: from each nail')); cl_ = grab('# claws: from each nail', '# the mane:')
exec(cl_ if not BHU else cl_[:cl_.index('for g_ in nails[1]')])
exec(grab('bodyB = bvh({i for i in body', 'def lock(')); exec(grab('def lock(', "for ring_, (el"))
RINGS = dict(bhuta=((80, 8, .74, .026), (62, 15, .82, .027), (42, 19, .86, .027), (22, 21, .84, .026), (4, 20, .76, .024), (-14, 15, .62, .020)), vetala=((80, 9, .30, .028), (62, 15, .38, .029), (42, 19, .44, .030), (22, 20, .46, .029), (4, 19, .42, .027), (-14, 14, .36, .024)), chhaya=((80, 9, .58, .034), (62, 16, .74, .036), (42, 21, .86, .037), (22, 23, .90, .036), (4, 22, .84, .034), (-14, 17, .70, .030)))[KIND]
for ring_, (el, num, ln, r) in enumerate(RINGS):
    for k in range(num):
        az = (k + .5 * (ring_ % 2)) / (num - 1) * 236 - 118 + random.uniform(-5, 5) if el < 70 else k * 360 / num; e, a = math.radians(el), math.radians(az)
        if el > 20 and abs(az) > (112 if BHU else 104) and el < 70: continue
        d = Vector((math.sin(a) * math.cos(e), math.cos(a) * math.cos(e), math.sin(e))); p = onhead(d, -.004)
        if p.y < ey + .050 and p.z < ez + .05: continue
        wild = .15 if BHU else .55 if VET else .30; out = Vector((d.x * 1.6, d.y * 1.2 + .5, .25 if not VET else .8)) if el > 70 else Vector((d.x * .75, d.y * .6 + .20 + .25 * wild, d.z * .6 + (.45 * wild if el > 40 else -.1))); long = ln * random.uniform(.72, 1.12)
        parts.append(lock(p, out, long, r, (.62 if BHU else .27 if VET else .40) * random.uniform(.8, 1.2), lambda t, e=el: {'head': 1 - .8 * max(0, min(1, t * 1.8 - .25)), 'neck': .2 * max(0, min(1, t * 1.8 - .25)), 'chest': .6 * max(0, min(1, t * 1.8 - .25))}, n=8 if not VET else 6))
if BHU:  # two or three locks fallen across its face
    for x, l in ((-.030, .30), (.022, .36), (-.012, .24)): p = onhead(Vector((x * 9, -.42, .9))); parts.append(lock(p, Vector((x * 3, -.9, -.2)), l, .012, .55, HD, n=7))
if VET and 0: exec(grab('jawline = []', 'for sg in (1, -1):  # the moustache').replace('.125 - .045', '.105 - .045'))

# ---- cloth ----
exec(grab('legs = {i for i in body', 'top = min(szT').replace("exec(tsrc)", "exec(tsrc)"))
top = min(szT - .006, 1.03); hem = dict(bhuta=.20, vetala=.62, chhaya=.30)[KIND]
cl = tube('cloth', top, hem, lambda r, k: 'rak', rows=18, cols=72, flare=.075 if BHU else .04, pleat=.016, gap=.018); me = cl.data
for v in me.vertices:
    a = math.atan2(v.co.x, -v.co.y); t = (top - v.co.z) / (top - hem); jag = (.5 + .5 * math.sin(a * 7 + 1.3)) ** 2 * .30 + (.5 + .5 * math.sin(a * 17 + .4)) ** 3 * .14 if not CHH else 0
    if t > .35: v.co.z += jag * (t - .35) / .65 * (1 if BHU else .55)  # torn to ribbons
    st = .5 + .5 * math.sin(a * 5 + 3 * math.sin(t * 5)); c = mix(C['tiger'], C['black'], .25 + .55 * t * st + (.25 if t > .85 else 0)); me.color_attributes['Color'].data[v.index].color = c + (1,)
parts.append(cl)
exec(src[src.index('trunk = {i for i in tights'):src.index('hipR, shL =')])
if BHU:  # the shroud's end, thrown over a shoulder
    parts.append(loop('sh', Vector((-.12, 0, 1.03)), Vector((.105, .01, 1.42)), .075, lambda r: 'rak', off=.028, ripple=.009, rows=7, cols=56)); me = parts[-1].data
    for v in me.vertices: me.color_attributes['Color'].data[v.index].color = mix(C['tiger'], C['black'], .3 + .35 * math.sin(v.co.z * 40 + v.co.x * 30)) + (1,)
if CHH:  # a cloth bound about her breast, its edges gold
    nT = normals(tights); af = [p for p in faces_of(tights) if 1.12 < cen(p).z < 1.375 and max(arm_w(i) for i in p) < .34]; zt = max(cen(p).z for p in af)
    parts.append(surface('choli', tights, af, lambda i: co[i] + nT[i] * .012, lambda p: 'gold' if cen(p).z > zt - .022 or cen(p).z < 1.142 else 'rak', lambda i: mix(C['tiger'], C['black'], .4 + .4 * math.sin(co[i].z * 90)) + (1,), smooth=2))
exec(grab('def blob(', 'fy = -(reach'))
exec(src[src.index('def ring(name'):src.index('orn = [ring')])
def skull(c, d, s):
    side = d.cross(Vector((0, 0, 1))).normalized(); w = {'pelvis': 1} if c.z < 1.06 else near(kTr, c, 5); parts.extend([blob(c, s, (1, 1, 1.08), 'rak', w, 8, 6, C['white']), blob(c + d * s * .28 + Vector((0, 0, -s * .85)), s * .66, (1, .9, .8), 'rak', w, 6, 4, C['white'])]); parts.extend(blob(c + d * s * .78 + side * s * .38 * q + Vector((0, 0, s * .05)), s * .27, (1, 1, 1.1), 'rak', w, 5, 4, C['black']) for q in (1, -1))
trunk2 = {i for i in body if arm_w(i) < .5 and co[i].z > .9 and W[i].get('head', 0) < .4}; tNeck, kTr = bvh(trunk2), kd_of(trunk2); zn = B['neck'][1].z
def garland(drop, n, size, m, col=None, big=1, each=None):
    for k in range(n):
        a = 2 * math.pi * k / n; fr = .5 + .5 * math.cos(a); x = math.sin(a) * (.088 + .03 * (1 - abs(2 * fr - 1))); z = zn + .016 - drop * fr ** 1.5; y0 = -1 if fr > .35 else 1; h = tNeck.ray_cast(Vector((x, .6 * y0, z)), Vector((0, -y0, 0)), 1); y = h[0].y if h[0] else 0; s = size * (big if k == 0 else 1); p = Vector((x, y + y0 * s * .9, z))
        if each: each(p, Vector((x * 2.5, y0, 0)).normalized(), s)
        else: parts.append(blob(p, s, (1, 1, 1), m, near(kTr, p, 5), 6, 4, col))
if VET: garland(.24, 15, .021, None, each=skull); garland(.10, 26, .008, 'rak', C['white'])
if BHU: garland(.16, 30, .0075, 'rak', C['black'])
if CHH:
    garland(.09, 30, .012, 'gold', None, 2.2); garland(.17, 34, .009, 'gold', None, 2.6)
    for s in 'lr':
        for b, t, wd in (('forearm', .88, .018), ('forearm', .74, .010), ('forearm', .62, .010), ('upperarm', .55, .018)): parts.append(ring('r', f'{b}_{s}', t, .004, wd, 'gold', arms[s] if 'arms' in globals() else bvh(body), cols=18))
    for k in range(9): a = (k / 8 - .5) * 1.9; d = Vector((math.sin(a) * .8, -math.cos(a), 1.15 - abs(a) * .35)).normalized(); p = onhead(d, .006); parts.append(spike([p, p + Vector((d.x * .02, d.y * .02, .035 + .030 * math.cos(a * 1.6))), p + Vector((d.x * .03, d.y * .015, .075 + .075 * math.cos(a * 1.6)))], .012, HD, C['mark'], C['mark'], 5))  # her crown of spines

rk = join('rakshasa', parts)
exec(grab('# ---- shade baked in, then', '# ---- a look at him').replace('/rak_mesh.blend', f'/{KIND}_mesh.blend'))
exec(grab('# ---- a look at him').replace("f'{S}/r_{v}.png'", "f'{S}/s_{KIND}_{v}.png'"))
