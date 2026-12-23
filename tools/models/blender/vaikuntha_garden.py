# The gardens of Vaikuntha (js/scene/vaikuntha.js), on z = 0. Many stand at once: these are kept light.
#   house      a home of the Lord's associates: eight-sided, two storeys of cusped arches with crystal behind them, deep
#              eaves, a ribbed lapis dome; 4.6 across the plinth's half
#   kalpa      a wishing tree: a twisted golden trunk, crowns of emerald leaves, jewels for fruit
#   pavilion   Lakshmi's: a lotus for its floor (its top at z = 1.0, 5.4 in radius), coral pillars, a dome of petals
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
random.seed(11)
def feet(r, z, n, L=.5, a0=60, a1=100, c0=CREAM, c1=ROSE, w=1.0, nl=3): return petal(L, w * 2 * pi * r / n * 1.25, a0, a1, .22, nl, 2, c0, c1, .55, .8).round(n, r).move(0, 0, z)
def cusped(w, h, spring, y0, y1, H, lobes=5):
    """a wall w wide and H high with an arch cut through it, its edge in lobes: the opening h high, straight to spring"""
    o = [(w / 2, 0), (w / 2, H), (-w / 2, H), (-w / 2, 0), (-w * .40, 0), (-w * .40, spring)]; a = w * .40
    for k in range(lobes):
        for t in (.3, .7, 1): q = 180 - 180 * (k + t) / lobes; m = 1 - .16 * (1 - math.sin(pi * t)) ** 1.0; o.append((a * m * cd(q), spring + (h - spring) * m * sd(q) ** (.85 if 0 < q < 180 else 1)))
    o[-1] = (a, spring); o.append((a, 0)); return slab(o, y0, y1)

h = Part('house', near=1.5); E = 22.5
okt = lambda r, z: r / cd(22.5)
h.add(rev([(4.6, 0), (4.6, .22), (4.42, .30), (4.42, .46), (4.5, .52), (4.05, .54), (4.05, .74), (4.12, .80), (0, .80)], 8, a0=E), 'ivory', 20); h.add([box(1.8 - .0, .34, .27 * (3 - k), (0, -4.02 - .34 * k, 0), .03, z0=0) for k in range(3)], 'ivory')
def storey(R, z, H, w, seg, lob=5):
    ap = R * cd(22.5)
    h.add(cusped(w, H * .82, H * .46, -.10, .10, H, lob).move(0, -ap, z).round(8), 'ivory', 25)
    h.add(rev([(.17, 0), (.20, .06), (.13, .18), (.11, .26), (.10, H - .42), (.18, H - .20), (.20, H - .06), (.16, H)], 6).move(R - .02, 0, z).round(8, 0, E), 'gold', 45)
storey(3.62, .80, 3.55, 2.72, 6); storey(2.42, 5.35, 2.15, 1.82, 5, 3)
h.add([rev([(2.80, .80), (2.80, 4.4)], 8, a0=E), rev([(1.9, 5.3), (1.9, 7.6)], 8, a0=E)], 'crystal', 10)
h.add([box(.09, .05, 3.4, (0, -2.62, 0), 0, z0=.82).round(8, 0, 0)] + [box(2.0, .05, .08, (0, -2.62, z), 0).round(8) for z in (1.9, 3.0)], 'gold')
def eave(r, z, k=1.): return rev([(0, z), (r, z), (r * 1.27, z - .26 * k), (r * 1.29, z - .16 * k), (r * 1.02, z + .20 * k), (r * .98, z + .42 * k), (r * 1.01, z + .48 * k), (0, z + .50 * k)], 8, a0=E)
h.add([eave(3.72, 4.62), eave(2.46, 7.68, .8)], 'ivory', 25)
for r, z, n in ((3.72 * 1.28, 4.36, 40), (2.46 * 1.28, 7.47, 24)):  # the drops along the eaves
    P = [V((r * cd(E + 45 * k), r * sd(E + 45 * k), z)) for k in range(9)]; m = n // 8
    for a, b in zip(P, P[1:]):
        d = (b - a).normalized(); L = (b - a).length / m
        for q in range(m): c0 = a + d * L * q; c1 = c0 + d * L; h.add(Geo([c0, c1, (c0 + c1) / 2 - V((0, 0, .26))], [(0, 1, 2)], sheet=True), 'gold')
h.add([sweep([V((r * cd(E + 45 * k), r * sd(E + 45 * k), z)) for k in range(9)], .05, 4, caps=False) for r, z in ((3.74, 5.10), (2.48, 8.06), (4.09, .80))], 'gold', 30)
h.add(rev([(2.1, 8.06), (2.0, 8.18), (2.0, 8.36), (2.12, 8.42), (0, 8.44)], 16), 'ivory', 35); h.add(onion(2.12, 8.42, 2.72, 24, 12, .075), 'lapis', 40); h.add(feet(2.02, 8.36, 14, .55, 45, 96, WHITE, WHITE, nl=2), 'gold', 60); h.add(kalash(.36, 11.02, 1.2, 8), 'gold', 60)
for k in range(8):  # small chhatris at the corners of the upper terrace
    if k % 2: continue
    at = lambda g: g.move(3.05).rot(z=E + 45 * k); h.add(at(box(.7, .7, .10, b=0, z0=5.12)), 'ivory'); h.add([at(box(.07, .07, .62, (x, y, 0), 0, z0=5.2)) for x in (.24, -.24) for y in (.24, -.24)], 'gold'); h.add(at(onion(.40, 5.82, .62, 10)), 'lapis', 60); h.add(at(ball(.07, (0, 0, 6.48), 5, 4, (1, 1, 1.8))), 'gold', 80)
h.add([petal(.30, .20, 0, 0, 0, 3, 2, BLUSH, ROSE, .5, .4).round(6, .07).rot(x=90).move(0, -3.62 * cd(22.5) - .115, 4.14).round(8)], 'lotus')

k = Part('kalpa', near=2.2, dark=.72)
tr = spl([(0, 0, -.35), (.05, 0, .5), (.22, .1, 1.7), (-.12, .02, 3.0), (.05, -.05, 4.2), (.1, 0, 5.4)], 11)
k.add(sweep(tr, lambda t: .62 * (1 - t) ** 1.2 + .24 + .5 * max(0, .16 - t) / .16, 8, shape=lambda a, t: 1 + .20 * math.cos(math.radians(a * 4 + t * 560))), 'gold_bark', 70)
CR = []
for i in range(6):
    a = i * 60 + 12; z = 3.1 + .35 * (i % 3); tip = V((2.95 * cd(a), 2.95 * sd(a), 6.05 + .55 * (i % 2))); k.add(sweep(spl([(.0, 0, z), (1.0 * cd(a - 16), 1.0 * sd(a - 16), z + 1.0), (2.1 * cd(a - 4), 2.1 * sd(a - 4), z + 1.75), tuple(tip)], 6), lambda t: .27 * (1 - .72 * t), 5), 'gold_bark', 70); CR.append((tip + V((0, 0, .45)), 1.82))
    k.add(sweep(spl([(0, 0, .55), (.75 * cd(a + 30), .75 * sd(a + 30), .28), (1.7 * cd(a + 38), 1.7 * sd(a + 38), -.25)], 4), lambda t: .30 * (1 - .8 * t), 5), 'gold_bark', 70)
CR += [(V((0, 0, 7.9)), 2.15), (V((.5, .4, 8.9)), 1.4)]
LO, MI, HI = lin((.45, .60, .55)), WHITE, lin((1, 1, .62))
for c, r in CR:  # each crown: a dark heart, and over it tufts of long leaves that hang outward
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1); core = of_bm(bm).map(lambda p: V((p.x * r * .80, p.y * r * .80, p.z * r * .60)) * random.uniform(.92, 1.05) + c); k.add(core.tint(lin((.40, .52, .46))), 'emerald_leaf', 180)
    n = int(34 * r / 1.8)
    for q in range(n):
        u = 1 - (q + .5) / n * 1.62; a = q * 137.5; s = math.sqrt(max(0, 1 - u * u)); d = V((s * cd(a), s * sd(a), u)); p = c + V((d.x * r * .84, d.y * r * .84, d.z * r * .64)); out = V((d.x, d.y, d.z * .5 + .10)).normalized(); side = out.cross(V((0, 0, 1))).normalized(); top = side.cross(out)
        for w, tw in ((-.55, .9), (0, 1.1), (.55, .9)):
            f = (out + side * w).normalized(); L = r * .46 * tw * random.uniform(.85, 1.15); W = L * .30; sd_ = f.cross(top).normalized(); g0 = mix(LO, MI, .35 + .5 * u); g1 = mix(MI, HI, .3 + .6 * max(0, u) + random.uniform(-.2, .2))
            v = [p, p + f * L * .45 + sd_ * W + top * .10 * r, p + f * L * .5 + top * .16 * r, p + f * L * .45 - sd_ * W + top * .10 * r, p + f * L - V((0, 0, .16 * r))]; k.add(Geo(v, [(0, 1, 2), (0, 2, 3), (1, 4, 2), (2, 4, 3)], [g0, mix(g0, g1, .5), mix(g0, g1, .6), mix(g0, g1, .5), g1], sheet=True), 'emerald_leaf', 180)
for i in range(15):
    a = i * 24 + 8; c, r = CR[i % 6]; p = c + V((cd(a * 2.1) * r * .82, sd(a * 2.1) * r * .82, -r * (.52 + .1 * (i % 3)))); k.add(rev([(0, -.24), (.13, -.13), (.17, 0), (.10, .13), (0, .18)], 6).move(*p), 'bloom_fruit', 70); k.add(sweep([p + V((0, 0, .16)), p + V((0, 0, .5))], .022, 3), 'gold_bark')
for i in range(13):
    c, r = CR[i % 8]; a = i * 97; e = 38 + 14 * (i % 3); d = V((cd(a) * cd(e), sd(a) * cd(e), sd(e))); k.add(petal(.34, .26, 28, 58, .3, 2, 2, lin((1, .8, .5)), WHITE, .5, .4).round(5, .03).move(*(c + V((d.x * r * .98, d.y * r * .98, d.z * r * .80)))), 'bloom_flower', 60)

p = Part('pavilion', near=1.8)
p.add(rev([(0, 1.0), (5.32, 1.0), (5.44, .95), (5.46, .84), (5.2, .70), (4.9, .40), (4.6, .05), (4.5, -.2)][::-1], 40), 'ivory', 35)
for num, r, L, W, a0, a1, z, a in ((16, 4.7, 2.5, 2.35, 8, 62, .02, 0), (16, 4.6, 2.9, 2.3, -4, 34, -.12, 11.25)): p.add(petal(L, W, a0, a1, .2, 6, 4, CREAM, ROSE if a else lin((.97, .60, .72)), .56, .55, .25).round(num, r, a, lambda q: 262 < (a + q * 360 / num) % 360 < 278).move(0, 0, z), 'lotus', 80)
fl = lambda q, z: q.map(lambda v: V((v.x, v.y, z)))
p.add([disc(5.30, 5.16, 48, 1.008), disc(3.55, 3.46, 48, 1.008), disc(.42, 0, 20, 1.016)], 'gold'); p.add([disc(5.10, 4.86, 48, 1.006)], 'lapis')
p.add([fl(petal(2.3, 1.1, 0, 0, 0, 6, 2, BLUSH, ROSE, .55, .25).round(14, 1.05), 1.008), fl(petal(1.2, .62, 0, 0, 0, 5, 2, CREAM, BLUSH, .55, .25).round(14, .40, 12.86), 1.012)], 'lotus')
at8 = lambda g, r=4.5: g.move(r).round(8, 0, E)
p.add(at8(rev([(.40, 1.0), (.42, 1.10), (.30, 1.18), (.26, 1.34)], 12)), 'gold', 50); p.add(at8(rev([(.20, 1.3), (.235, 1.8), (.20, 3.2), (.17, 5.2)], 12, lambda a, k: 1 - .08 * abs(math.sin(math.radians(a * 3))))), 'coral', 60)
p.add(at8(feet(.20, 1.24, 6, .42, 62, 98, CREAM, ROSE)), 'lotus', 60); p.add(at8(rev([(.17, 5.2), (.27, 5.28), (.27, 5.36), (.17, 5.44)], 10)), 'gold', 45); p.add(at8(feet(.17, 5.44, 7, .50, 74, 34, CREAM, ROSE)), 'lotus', 60); p.add(at8(rev([(.14, 5.4), (.36, 5.86), (.40, 6.0), (0, 6.02)], 10)), 'ivory', 45)
ap = 4.5 * cd(22.5); p.add(cusped(3.45, 1.42, .32, -.13, .13, 1.86, 7).move(0, -ap, 4.98).round(8), 'ivory', 25)
p.add([sweep([V((1.38 * cd(a) * .93, -ap - .15, 5.32 + 1.13 * sd(a) ** .85)) for a in (4, 25, 45, 65, 90, 115, 135, 155, 176)], .045, 4).round(8)], 'gold', 80)
p.add(petal(.26, .16, 0, 0, 0, 3, 2, BLUSH, ROSE, .5, .4).round(8, .08).rot(x=90).move(0, -ap - .145, 6.63).round(8), 'lotus')
p.add(rev([(0, 6.80), (4.75, 6.80), (5.72, 6.52), (5.76, 6.62), (4.9, 6.98), (4.72, 7.16), (4.72, 7.34), (4.82, 7.42), (0, 7.44)], 40), 'ivory', 30); p.add([sweep([V((5.75 * cd(a), 5.75 * sd(a), 6.56)) for a in range(0, 361, 9)], .055, 5, caps=False), sweep([V((4.80 * cd(a), 4.80 * sd(a), 7.38)) for a in range(0, 361, 9)], .06, 5, caps=False)], 'gold', 80)
p.add(petal(.34, .42, -88, -94, .1, 2, 2, WHITE, WHITE, .4, .95).round(64, 5.72).move(0, 0, 6.54), 'gold', 60)
# the dome: rose, ribbed, with a round of petals opening at its foot and gold between
p.add(onion(4.35, 7.40, 3.5, 48, 16, .075).tint(lambda v: mix(ROSE, BLUSH, (v.z - 7.4) / 3.2)), 'lotus', 40)
p.add(petal(1.7, 1.75, 66, 104, .16, 5, 4, ROSE, CREAM, .5, .75, .3).round(16, 4.45).move(0, 0, 7.36), 'lotus', 80); p.add(petal(.8, .62, 72, 100, .16, 3, 2, WHITE, WHITE, .5, .75).round(16, 4.56, 11.25).move(0, 0, 7.36), 'gold', 70)
p.add(petal(1.2, .85, -26, -62, .1, 4, 2, WHITE, WHITE, .4, .6).round(8, .12).move(0, 0, 10.98), 'gold', 70); p.add(kalash(.46, 10.85, 1.6, 14), 'gold', 60)
finish('vaikuntha_garden', [('house', (-8, -16, 7), (0, 0, 5.6), 38), ('kalpa', (-6, -15, 7), (0, 0, 5.2), 40), ('pavilion', (-8, -18, 7), (0, 0, 5.4), 38), ('pavilion', (2, -9.5, 3), (-.5, 0, 4.2), 28)])
