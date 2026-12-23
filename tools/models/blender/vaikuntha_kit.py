# What stands along the avenue of Vaikuntha (js/scene/vaikuntha.js), on z = 0.
#   gate     one of the seven gates: 10 clear between the pillars (x +/- 6.4), a cusped arch of gold between them, a
#            chhatri with a ribbed dome on each, the Lord's discus over the middle
#   lamp     a lotus lamp, its flame at z = 2.78
#   bridge   seven metres of the bridge over the Viraja, along y, its deck at z = 0, 7 wide
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

g = Part('gate', near=1.8)
def lotus_foot(r, z, n, L=.5, a0=60, a1=100, c0=CREAM, c1=ROSE, w=1.0): return petal(L, w * 2 * pi * r / n * 1.25, a0, a1, .22, 4, 2, c0, c1, .55, .8).round(n, r).move(0, 0, z)
flute = lambda n, d: (lambda a, k: 1 - d * abs(math.sin(math.radians(a * n / 2))) ** 1.5)
for sx in (1, -1):
    at = lambda q: q.move(sx * 6.4)
    # the foot: a stepped, moulded block
    g.add([at(box(2.7, 2.7, .34, b=.05, z0=0)), at(box(2.42, 2.42, .30, b=.05, z0=.34)), at(box(2.16, 2.16, .74, b=.06, z0=.64)), at(box(2.4, 2.4, .20, b=.06, z0=1.38))], 'ivory')
    g.add([at(box(2.46, 2.46, .06, b=.02, z0=.99 + .37)), at(box(2.22, 2.22, .05, b=.015, z0=.66))], 'gold')
    for r in range(4): g.add(at(rosettes := petal(.30, .18, 0, 0, .0, 3, 2, BLUSH, ROSE, .55, .3).round(8, .08).rot(x=90).move(0, -1.10, 1.01).rot(z=90 * r)), 'lotus'); g.add(at(ball(.09, (0, -1.11, 1.01), 8, 4, (1, .4, 1)).rot(z=90 * r)), 'gold', 80)
    # the shaft: lotus petals at its foot, fluted between rings of gold, petals again under the capital
    g.add(at(rev([(0, 1.56), (1.04, 1.58), (1.08, 1.70), (.92, 1.84), (.84, 1.98), (.80, 2.2)], 24)), 'ivory'); g.add(at(lotus_foot(.80, 1.80, 12, .78, 66, 98, WHITE, WHITE)), 'gold', 60)
    g.add(at(rev([(.78, 2.2), (.76, 5.0), (.70, 8.3)], 32, flute(16, .10))), 'ivory', 28)
    for z, r in ((2.62, .84), (5.0, .82), (8.12, .76)): g.add(at(rev([(r - .08, z - .13), (r + .02, z - .12), (r + .09, z - .05), (r + .09, z + .05), (r + .02, z + .12), (r - .08, z + .13)], 20)), 'gold', 40)
    g.add([at(ball(.085, ((.91) * cd(k * 45 + 22), (.91) * sd(k * 45 + 22), 5.0), 6, 4)) for k in range(8)], 'bloom_gem', 80)
    g.add(at(rev([(.70, 8.3), (.80, 8.42), (.74, 8.6), (.92, 8.95), (1.12, 9.2), (1.14, 9.34), (0, 9.36)], 24)), 'ivory'); g.add(at(lotus_foot(.74, 8.45, 12, .85, 74, 30, WHITE, WHITE)), 'gold', 60)
    g.add(at(box(2.5, 2.1, .34, b=.06, z0=9.34)), 'ivory'); g.add(at(box(2.3, 1.95, .20, b=.04, z0=9.66)), 'ivory'); g.add(at(box(2.56, 2.16, .06, b=.02, z0=9.62)), 'gold')
    # the brackets that carry the beam: an elephant's trunk of a curve on either side
    for s2 in (1, -1): g.add(at(sweep(spl([(s2 * .72, 0, 8.4), (s2 * 1.05, 0, 8.72), (s2 * 1.5, 0, 9.25), (s2 * 1.85, 0, 9.78)], 7), lambda t: (.20 + .14 * t, .30), 6, up=(0, 1, 0))), 'ivory', 45); g.add(at(ball(.15, (s2 * .80, 0, 8.30), 8, 5)), 'gold', 80)
    # its chhatri: four small columns, an eave, a ribbed dome and a kalash
    zc = 12.55; g.add(at(box(2.5, 1.9, .22, b=.05, z0=zc)), 'ivory'); g.add([at(rev([(.10, 0), (.13, .06), (.07, .14), (.07, .72), (.13, .80), (.13, .86)], 8).move(x, y, zc + .22)) for x in (.88, -.88) for y in (.62, -.62)], 'gold', 40)
    g.add(at(rev([(0, zc + 1.02), (1.28, zc + 1.02), (1.52, zc + .94), (1.52, zc + 1.0), (1.18, zc + 1.22), (0, zc + 1.24)], 24)), 'ivory'); g.add(at(onion(1.10, zc + 1.2, 1.45, 24, 12, .07)), 'lapis', 40); g.add(at(kalash(.24, zc + 2.45, 1.0, 10)), 'gold', 60)
    g.add(at(lotus_foot(1.02, zc + 1.18, 14, .30, 40, 95, WHITE, WHITE)), 'gold', 60)
# ---- the beams: a frieze between two mouldings ----
g.add([box(16.6, 1.55, .20, b=.05, z0=9.86), box(16.2, 1.30, .84, b=.03, z0=10.04), box(16.9, 1.75, .22, b=.06, z0=10.88), box(17.3, 1.95, .12, b=.04, z0=11.08), box(14.6, 1.25, 1.0, b=.05, z0=11.18), box(15.2, 1.6, .20, b=.05, z0=12.16), box(15.5, 1.8, .10, b=.03, z0=12.34), box(15.0, 1.5, .14, b=.03, z0=12.42)], 'ivory')
g.add([box(17.36, 2.01, .05, b=.015, z0=11.02), box(16.64, 1.59, .05, b=.015, z0=10.05), box(15.56, 1.86, .05, b=.015, z0=12.30)], 'gold')
for s in (1, -1):
    y = -s * .655
    for k in range(13): x = (k - 6) * 1.22; g.add(petal(.30, .165, 0, 0, 0, 3, 2, BLUSH, ROSE, .55, .3).round(8, .09).rot(x=90 * 1).move(x, y - s * .012, 10.46).map(lambda p: p, s < 0), 'lotus'); g.add(ball(.10, (x, y - s * .01, 10.46), 8, 4, (1, .5, 1)), 'bloom_gem' if k % 2 else 'gold', 80)
    for k in range(12): g.add(petal(.42, .26, 0, 0, .0, 3, 2, WHITE, WHITE, .5, .1).move(-.21).rot(x=90, y=90).move((k - 5.5) * 1.22, y - s * .014, 10.46), 'gold')
    # hanging petals along the lower edge of the eave, and small arches of gold along the upper beam
    g.add([petal(.36, .52, -88, -96, .1, 3, 2, WHITE, WHITE, .4, .95).rot(z=-90).move((k - 15) * .55, s * -.93, 11.06) if s > 0 else petal(.36, .52, -88, -96, .1, 3, 2, WHITE, WHITE, .4, .95).rot(z=90).move((k - 15) * .55, .93, 11.06) for k in range(31)], 'gold', 60)
    for k in range(9):
        if abs(k - 4) < 2: continue
        x = (k - 4) * 1.5; g.add(sweep([V((x + .45 * cd(a) * (1 if 0 <= a <= 180 else 1), -s * .64, 11.55 + (.42 * sd(a) if 0 <= a <= 180 else -.25))) for a in (-20, 0, 30, 60, 90, 120, 150, 180, 200)], .05, 5), 'gold', 80); g.add(ball(.15, (x, -s * .62, 11.66), 8, 5, (1, .5, 1.3)), 'lapis', 80)
# the parapet: buds between the chhatris, and the pediment that holds the discus
g.add([rev([(0, 0), (.16, 0), (.19, .10), (.10, .20), (.17, .34), (.13, .48), (.03, .62), (0, .66)], 8).move(x, 0, 12.55) for x in (-4.6, -3.7, -2.8, 2.8, 3.7, 4.6)], 'gold', 60)
ped = [(-2.3, 12.5)] + [(-2.3 + .1 * k, 12.55 + .55 * sd(k * 30)) for k in (1, 2, 3)] + [(1.95 * cd(a), 14.0 + 1.95 * sd(a)) for a in range(215, -36, -14)] + [(2.3 - .1 * k, 12.55 + .55 * sd(k * 30)) for k in (3, 2, 1)] + [(2.3, 12.5)]
g.add(slab(ped, -.32, .32), 'ivory')
g.add([sweep([V((1.95 * cd(a), y, 14.0 + 1.95 * sd(a))) for a in range(218, -39, -16)], .08, 5) for y in (-.32, .32)], 'gold', 80)
for s in (1, -1):
    C = lambda q: q.rot(x=90).move(0, -s * .40, 14.0)
    g.add([C(ring(1.40, 1.16, .16, 32, .03)), C(ring(.42, .16, .22, 16, .03)), C(ring(.80, .74, .10, 24, .02))] + [C(box(.80, .09, .08, (.78, 0, 0), .02).rot(z=k * 30)) for k in range(12)], 'gold', 40)
    g.add([C(petal(.42, .24, 0, 0, .0, 3, 2, WHITE, WHITE, .3, .7).round(16, 1.38, 11.25))], 'gold', 60); g.add(ball(.17, (0, -s * .46, 14.0), 10, 6), 'bloom_gem', 80)
g.add(kalash(.26, 15.85, .95, 10).move(0, 0, 0), 'gold', 60)
# ---- the arch: a strong rib of gold, its cusps hung with lotus buds, and scrolls filling the corners ----
A = lambda a, r=1.: V((5.36 * r * cd(a), 0, 5.55 + 4.3 * r * sd(a) + (.0 if a != 90 else .0)))
g.add(sweep([A(a) for a in range(0, 181, 9)], (.17, .30), 6, up=(0, 1, 0)), 'gold', 50)
cus = []; N = 9
for k in range(N):
    a0, a1 = 180 * k / N, 180 * (k + 1) / N; cus += [A(a0 + (a1 - a0) * t, .955 - .085 * abs(math.cos(pi * t)) ** 1.5 * (1)) for t in (0, .14, .3, .5, .7, .86)]
cus.append(A(180, .87)); g.add(sweep(cus, (.085, .13), 5, up=(0, 1, 0)), 'gold', 70)
g.add([lotus_foot(.05, 0, 5, .34, -60, -98, CREAM, ROSE, 3.2).move(*A(180 * k / N, .87)).move(0, 0, -.02) for k in range(1, N)], 'lotus', 70); g.add([ball(.07, A(180 * k / N, .87) + V((0, 0, -.36)), 6, 4) for k in range(1, N)], 'gold', 80)
for sx in (1, -1):
    for cx, cz, r, d in ((4.25, 9.05, .46, 1), (3.15, 9.52, .27, -1), (4.95, 8.05, .30, 1)):
        g.add(sweep([V((sx * (cx + r * (1 - t * .78) * cd(d * t * 520 + 200)), 0, cz + r * (1 - t * .78) * sd(d * t * 520 + 200))) for t in [k / 17 for k in range(18)]], lambda t: .055 * (1 - .5 * t), 5), 'gold', 80); g.add(ball(.09, (sx * cx, 0, cz), 6, 5), 'bloom_gem', 80)

L = Part('lamp', near=.5)
L.add(rev([(0, 0), (.40, 0), (.42, .05), (.38, .12), (.27, .18), (.24, .26), (.13, .36), (.09, .52), (.075, .95), (.12, 1.02), (.15, 1.10), (.12, 1.18), (.075, 1.25), (.07, 1.85), (.12, 1.95), (.08, 2.05), (.10, 2.2), (.22, 2.36), (.27, 2.46), (.24, 2.50), (0, 2.50)], 12), 'gold', 45)
L.add(lotus_foot(.22, .20, 8, .26, 20, -50, CREAM, ROSE), 'lotus', 70)
L.add(petal(.44, .30, 22, 72, .3, 4, 2, CREAM, ROSE, .58, .5).round(8, .15).move(0, 0, 2.40), 'lotus', 70); L.add(petal(.34, .24, 50, 88, .3, 4, 2, CREAM, ROSE, .58, .5).round(8, .14, 22.5).move(0, 0, 2.44), 'lotus', 70)
L.add(rev([(0, 2.55), (.09, 2.60), (.13, 2.70), (.09, 2.84), (.03, 3.0), (0, 3.06)], 8), 'bloom_flame', 80)

b = Part('bridge', near=1.0)
prof = [(3.72, 0), (3.72, -.14), (3.60, -.18), (3.60, -.34), (3.45, -.42), (3.2, -.75), (3.1, -.95)]
o = [(x, z) for x, z in prof] + [(-x, z) for x, z in prof[::-1]]
b.add(slab(o, -3.5, 3.5), 'ivory')  # (its ends meet the next span's)
b.add([box(6.3, 1.0, 2.3, b=.10, z0=-3.6), box(6.6, 1.3, .28, b=.08, z0=-1.30), box(6.9, 1.5, .24, b=.08, z0=-3.3)], 'ivory')
b.add([rev([(.52, -3.6), (.52, -1.5), (.62, -1.35), (.62, -1.1), (.3, -.95), (0, -.95)], 12).move(sx * 3.15, 0, 0) for sx in (1, -1)], 'ivory')
for sx in (1, -1):
    b.add([box(.42, 7, .12, (sx * 3.5, 0, 0), .03, z0=0), box(.36, 7, .16, (sx * 3.5, 0, 0), .04, z0=.98)], 'ivory')
    b.add([rev([(.10, .12), (.11, .17), (.055, .25), (.10, .45), (.12, .55), (.055, .78), (.10, .90), (.10, .98)], 6).move(sx * 3.5, y) for y in [-2.92 + .53 * k for k in range(12)]], 'ivory', 60)
    b.add([box(.44, .44, 1.14, (sx * 3.5, y, 0), .04, z0=0) for y in (-3.28,)], 'ivory'); b.add([lotus_foot(.06, 1.14, 6, .30, 55, 104, CREAM, ROSE, 3.0).move(sx * 3.5, -3.28)], 'lotus', 70); b.add(ball(.09, (sx * 3.5, -3.28, 1.24), 6, 5), 'gold', 80)
    b.add([box(.40, 7, .045, (sx * 3.5, 0, 0), .012, z0=1.12), box(.10, 7, .06, (sx * 2.95, 0, 0), 0, z0=0), box(.10, 7, .06, (sx * 2.45, 0, 0), 0, z0=0), box(.05, 7, .06, (sx * 3.73, 0, -.0), 0, z0=-.10)], 'gold', 40)
    b.add([box(.40, 7, .05, (sx * 2.70, 0, 0), 0, z0=0)], 'lapis')
fl = lambda q, z: q.map(lambda p: V((p.x, p.y, z)))
b.add([fl(petal(.95, .50, 0, 0, 0, 4, 2, BLUSH, ROSE, .55, .25).round(10, .30), .025), fl(petal(.5, .34, 0, 0, 0, 4, 2, CREAM, BLUSH, .55, .3).round(10, .30, 18), .035)], 'lotus'); b.add([disc(.31, 0, 14, .045), disc(1.42, 1.34, 40, .025)], 'gold')
finish('vaikuntha_kit', [('gate', (-9, -25, 6), (0, 0, 7.6), 38), ('gate', (1.5, -8.5, 10), (3.2, 0, 10.8), 32), ('lamp', (-1.4, -4.4, 2.4), (0, 0, 1.55), 44), ('bridge', (-9, -11, 5), (0, 0, -.4), 38)])
