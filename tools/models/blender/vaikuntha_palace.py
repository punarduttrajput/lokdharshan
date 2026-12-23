# The Lord's palace in Vaikuntha (js/scene/vaikuntha.js), on z = 0. The throne (Ananta, kshira_kit) stands at the origin
# on the floor, z = 1.5. The floor: x +/- 24, y -24 to 14, its steps down to y = -27. Open in front and at the sides.
#   palace   the floor, the cusped fronts, the roof with its parapet, the great ribbed dome over the throne (open to the
#            hall below: its inside is a lotus of gold on lapis), the pediment with the discus
#   column   on the origin (14 of them, x at +/- 6.6 and 19.8), from the floor to the beams at 16.6
#   tower    a pavilion for each corner of the roof
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

def feet(r, z, n, L=.5, a0=60, a1=100, c0=CREAM, c1=ROSE, w=1.0, nl=3, nw=2): return petal(L, w * 2 * pi * r / n * 1.25, a0, a1, .22, nl, nw, c0, c1, .55, .8).round(n, r).move(0, 0, z)
fl = lambda q, z: q.map(lambda v: V((v.x, v.y, z)))
def cusped(w, top, spring, foot, y0, y1, lobes=7, pier=.42):
    """the wall over an arch between two columns, hung from top down to foot at the sides; its edge in lobes"""
    a = w / 2 - pier; o = [(w / 2, foot), (w / 2, top), (-w / 2, top), (-w / 2, foot), (-a, foot), (-a, spring)]; H = top - 1.35 - spring
    for k in range(lobes):
        for t in (.25, .6, .85, 1): q = 180 - 180 * (k + t) / lobes; m = 1 - .13 * (1 - math.sin(pi * t)); o.append((a * m * cd(q), spring + H * m * max(0, sd(q)) ** .9))
    o[-1] = (a, spring); o.append((a, foot)); return slab(o, y0, y1), a, H

P = Part('palace', near=3.0, dark=.55)
# ---- the floor and its steps ----
P.add([box(48, 38, 1.42, (0, -5, 0), .12, z0=.08, top=True), box(48.5, 38.5, .30, (0, -5, 0), .08, z0=0), box(48.36, 38.36, .16, (0, -5, 0), .05, z0=1.16)], 'ivory')
P.add([box(18, .80, 1.5 - (k + 1) * .3, (0, -24.4 - k * .75, 0), .05, z0=0, top=True) for k in range(4)], 'ivory')
P.add([box(18.02, .05, .05, (0, -24.02 - k * .75 - (.0 if k == 0 else .03), 0), 0, z0=1.5 - k * .3 - .06) for k in range(5)][1:], 'gold')
for sx in (1, -1):  # a scroll at either end of the steps, with a lamp of petals on it
    P.add([box(1.2, 3.3, 1.5, (sx * 9.65, -25.4, 0), .08, z0=0), box(1.0, 1.0, .5, (sx * 9.65, -26.4, 0), .06, z0=1.5)], 'ivory'); P.add(feet(.22, 2.0, 8, .9, 34, 96, CREAM, ROSE, nl=5).move(sx * 9.65, -26.4), 'lotus', 70); P.add(feet(.12, 2.02, 7, .7, 50, 100, CREAM, ROSE, nl=4).move(sx * 9.65, -26.4), 'lotus', 70); P.add(ball(.22, (sx * 9.65, -26.4, 2.45), 8, 6, (1, 1, 1.4)), 'bloom_flame', 80)
    P.add(box(1.24, 3.34, .07, (sx * 9.65, -25.4, 0), .02, z0=1.34), 'gold')
g_ = []
for a, b in (((-24.18, -24.18), (-10.3, -24.18)), ((10.3, -24.18), (24.18, -24.18)), ((-24.18, -24.18), (-24.18, 14.1)), ((24.18, -24.18), (24.18, 14.1))): g_.append(sweep([V((*a, 1.24)), V((*b, 1.24))], .07, 5))
P.add(g_, 'gold', 80)
# the carpet and the inlays: a great lotus round the throne, a border along the hall
P.add([box(5, 14, .03, (0, -17, 0), 0, z0=1.5)], 'cloth_red'); P.add([box(.16, 14, .045, (sx * 2.38, -17, 0), 0, z0=1.5) for sx in (1, -1)] + [fl(petal(.62, .36, 0, 0, 0, 4, 2, WHITE, WHITE, .5, .1).move(-.31).rot(z=90).move(0, -23 + k * 1.75), 1.536) for k in range(8)] + [fl(petal(.46, .22, 0, 0, 0, 3, 2, WHITE, WHITE, .5, .1).move(-.23).rot(z=90).move(sx * 1.5, -22.1 + k * 1.75), 1.536) for k in range(7) for sx in (1, -1)], 'gold')
P.add([disc(10.45, 10.25, 64, 1.512), disc(9.35, 9.22, 64, 1.512)], 'gold'); P.add([disc(10.25, 9.35, 64, 1.508)], 'lapis')
P.add([fl(petal(2.7, 2.3, 0, 0, 0, 5, 2, BLUSH, ROSE, .55, .55).round(20, 6.55), 1.507)], 'lotus'); P.add([fl(petal(.78, .34, 0, 0, 0, 3, 2, WHITE, WHITE, .5, .1).round(20, 8.35, 9), 1.514), fl(petal(.62, .30, 0, 0, 0, 3, 2, WHITE, WHITE, .5, .1).rot(z=90).move(9.8, -.31).round(32), 1.516)], 'gold')
for sx in (1, -1):
    P.add([box(.5, 34, .012, (sx * 21.8, -5.6, 0), 0, z0=1.5), box(17.4, .5, .012, (sx * 12.85, -22.35, 0), 0, z0=1.5)], 'lapis')
    for y in (-18, -9.6, -1.2, 7.2): P.add([fl(petal(1.5, .92, 0, 0, 0, 4, 2, BLUSH, ROSE, .55, .3).round(10, .55).move(sx * 13.2, y), 1.507)], 'lotus'); P.add([disc(.5, 0, 16, 1.511).move(sx * 13.2, y), disc(2.35, 2.24, 32, 1.509).move(sx * 13.2, y)], 'gold')
# ---- the fronts: cusped arches between the columns, in front and down both sides ----
def bay(cx, cy, w, ry):
    g, a, H = cusped(w, 16.7, 12.9, 11.9, -.35, .35); at = lambda q: q.rot(z=ry).move(cx, cy); P.add(at(g), 'ivory', 25)
    for s in (1, -1):
        P.add(at(sweep([V(((a + .12) * cd(q), s * .40, 12.9 + (H + .12) * max(0, sd(q)) ** .9)) for q in range(0, 181, 12)], .085, 5)), 'gold', 80)
        for sx in (1, -1): P.add(at(petal(.46, .28, 0, 0, 0, 3, 2, BLUSH, ROSE, .55, .4).round(8, .14).rot(x=90).move(sx * (w / 2 - 1.0), s * .37, 15.75)), 'lotus'); P.add(at(ball(.16, (sx * (w / 2 - 1.0), s * .38, 15.75), 8, 4, (1, .5, 1))), 'bloom_gem', 80)
    P.add(at(feet(.10, 0, 6, .62, -58, -96, CREAM, ROSE, 3.0, 4).move(0, 0, 15.15)), 'lotus', 70); P.add(at(ball(.12, (0, 0, 14.5), 6, 5, (1, 1, 1.6))), 'gold', 80)
for cx in (-13.2, 0, 13.2): bay(cx, -22, 11.8 if cx else 11.8, 0)
for sx in (1, -1):
    for k in range(4): bay(sx * 19.8, -17.8 + 8.4 * k, 7.0, 90)
# ---- the roof: beams, a deep eave with its drops of gold, the ceiling's squares, a parapet of buds ----
P.add([box(43.6, 13.4, 1.0, (0, -16.0, 0), .06, z0=16.6), box(43.6, 3.7, 1.0, (0, 11.35, 0), .06, z0=16.6), box(12.4, 19.0, 1.0, (-15.6, 0, 0), 0, z0=16.6), box(12.4, 19.0, 1.0, (15.6, 0, 0), 0, z0=16.6)], 'ivory')
def loft(rows, x0, x1, y0, y1):  # mouldings all round a rectangle: rows of (out, z)
    v = []; [v.extend([V((x0 - d, y0 - d, z)), V((x1 + d, y0 - d, z)), V((x1 + d, y1 + d, z)), V((x0 - d, y1 + d, z))]) for d, z in rows]
    return Geo(v, [(k * 4 + q, k * 4 + (q + 1) % 4, k * 4 + 4 + (q + 1) % 4, k * 4 + 4 + q) for k in range(len(rows) - 1) for q in range(4)])
X, Y0, Y1 = 21.8, -22.7, 13.2
P.add(loft([(0, 16.75), (.25, 17.0), (.30, 17.25), (.55, 17.32), (2.05, 16.86), (2.10, 17.02), (.75, 17.72), (.55, 17.86), (.62, 18.05), (.85, 18.18), (.85, 18.32), (.60, 18.40), (.45, 18.46), (-.6, 18.48)], -X, X, Y0, Y1), 'ivory', 25)
P.add([loft([(2.02, 16.82), (2.18, 16.80), (2.20, 16.98), (2.08, 17.04)], -X, X, Y0, Y1), loft([(.86, 18.16), (.94, 18.18), (.94, 18.32), (.86, 18.35)], -X, X, Y0, Y1)], 'gold', 25)
dr = []
for (ax, ay), (bx, by) in (((-X - 2.1, Y0 - 2.1), (X + 2.1, Y0 - 2.1)), ((X + 2.1, Y0 - 2.1), (X + 2.1, Y1 + 2)), ((-X - 2.1, Y1 + 2), (-X - 2.1, Y0 - 2.1))):
    a, b = V((ax, ay, 16.84)), V((bx, by, 16.84)); n = round((b - a).length / .72); d = (b - a) / n
    for q in range(n): dr.append(Geo([a + d * q, a + d * (q + 1), a + d * (q + .5) - V((0, 0, .62)), a + d * (q + .82) - V((0, 0, .30)), a + d * (q + .18) - V((0, 0, .30))], [(0, 4, 2, 3, 1)], sheet=True))
P.add(dr, 'gold')
P.add([box(43.6, .5, .12, (0, Y0 + .1, 0), 0, z0=18.46)] + [box(.5, 35, .12, (sx * (X - .1), -4.8, 0), 0, z0=18.46) for sx in (1, -1)], 'ivory')
bud = rev([(.22, 0), (.26, .16), (.14, .30), (.30, .62), (.26, .86), (.07, 1.18), (0, 1.3)], 8); bk = [(x, Y0 - .2) for x in [-20.9 + 1.55 * k for k in range(9)] + [8.5 + 1.55 * k for k in range(9)]] + [(sx * (X + .2), -20.6 + 1.9 * k) for k in range(18) for sx in (1, -1)]
P.add([bud.move(x, y, 18.46) for x, y in bk], 'gold', 60)
# the ceiling's squares, each with a lotus, seen by one who looks up
for cx in (-17.2, -13.2, -4.0, 4.0, 13.2, 17.2)[1:5]:
    for cy in (-19, -14.4): P.add([box(6.4, .16, .14, (cx, cy + s * 1.95, 0), 0, z0=16.48) for s in (1, -1)] + [box(.16, 4.0, .14, (cx + s * 3.15, cy, 0), 0, z0=16.48) for s in (1, -1)], 'gold'); P.add(petal(1.25, .66, 0, 8, .0, 4, 2, BLUSH, ROSE, .55, .3).round(10, .38).rot(x=180).move(cx, cy, 16.52), 'lotus')
# ---- the drum and the great dome ----
P.add(rev([(9.3, 16.5), (13.2, 16.5), (13.2, 18.6), (12.2, 18.8), (11.0, 19.2), (10.7, 19.6), (10.7, 21.9), (11.0, 22.1), (11.5, 22.3), (11.5, 22.55), (10.6, 22.9), (9.4, 22.9)], 48), 'ivory', 30)
P.add([sweep([V((r * cd(a), r * sd(a), z)) for a in range(0, 361, 10)], w, 5, caps=False) for r, z, w in ((9.35, 16.62, .16), (11.5, 22.45, .14), (10.95, 19.3, .12), (9.45, 22.6, .16))], 'gold', 80)
for k in range(24):  # windows of crystal round the drum, each in an arch of gold
    at = lambda g: g.rot(z=k * 15 + 7.5); P.add(at(Geo([V((10.76, y, z)) for y, z in ((-.62, 19.75), (.62, 19.75), (.62, 20.9), (.44, 21.3), (0, 21.6), (-.44, 21.3), (-.62, 20.9))], [(0, 1, 2, 3, 4, 5, 6)])), 'crystal'); P.add(at(sweep([V((10.78, y, z)) for y, z in ((-.68, 19.7), (-.68, 20.9), (-.48, 21.36), (0, 21.7), (.48, 21.36), (.68, 20.9), (.68, 19.7))], .075, 4)), 'gold', 50); P.add(at(box(.24, .26, 2.3, (10.75, -1.40, 0), 0, z0=19.6)), 'ivory')
P.add(feet(10.9, 22.7, 32, 1.5, 62, 98, WHITE, WHITE, .92, 4), 'gold', 60)
rd = lambda a, k: 1 - .05 * (1 - abs(math.sin(math.radians(a * 12)))) ; H = 13.2
prof = [(.90, 0), (1.0, .10), (1.06, .22), (1.05, .34), (.97, .47), (.82, .60), (.62, .72), (.40, .83), (.21, .92), (.08, .98)]
P.add(rev([(r * 10.9, 22.7 + z * H) for r, z in prof] + [(0, 22.7 + H)], 96, lambda a, k: rd(a, k)), 'lapis', 50)
P.add([sweep([V((r * 10.9 * .955 * cd(a) + .06 * cd(a), r * 10.9 * .955 * sd(a) + .06 * sd(a), 22.7 + z * H)) for r, z in prof], lambda t: .17 * (1 - .5 * t), 4) for a in range(0, 360, 15)], 'gold', 80)
P.add(petal(2.6, 1.6, -18, -58, .1, 4, 2, WHITE, WHITE, .4, .6).round(12, .3).move(0, 0, 36.0), 'gold', 70); P.add(kalash(1.35, 35.6, 5.4, 18), 'gold', 60)
# inside: a lotus of gold on the blue, looked up at from the throne
inn = [(9.4, 22.6), (10.0, 24.5), (9.9, 27.0), (8.6, 29.4), (6.2, 31.6), (3.0, 33.4), (0, 34.2)]; P.add(rev(inn, 32).map(lambda p: p, True), 'lapis', 60)
for n, k0, k1, w in ((16, 0, 3, 2.6), (16, 2, 5, 1.6)):
    for k in range(n):
        a = k * 360 / n + (k0 and 11.25); c = spl([V((r * .97, 0, z - .15)) for r, z in inn[k0:k1 + 1]], 7); L = [math.sin(pi * (.08 + .92 * t)) * w / 2 for t in (0, 1 / 6, 2 / 6, 3 / 6, 4 / 6, 5 / 6, 1)]
        P.add(sweep([V((q.x, y, q.z)) for q, y in zip(c, L)] + [V((q.x, -y, q.z)) for q, y in list(zip(c, L))[::-1][1:]], .055, 3).rot(z=a), 'gold', 80)
# ---- the wall behind the throne, and the discus over the front ----
P.add([box(44, .8, 15.1, (0, 13, 0), 0, z0=1.5)], 'crystal'); P.add([box(44.1, .9, .5, (0, 12.98, 0), .05, z0=1.5), box(44.1, .9, .4, (0, 12.98, 0), .05, z0=16.2)] + [box(.5, .95, 15.1, (sx * 21.8, 12.98, 0), .05, z0=1.5) for sx in (1, -1)], 'gold')
o = [(-8, 18.4), (-8, 19.4)] + [(-8 + 2.6 * (1 - cd(k * 18)), 19.4 + 1.9 * sd(k * 18)) for k in range(1, 6)] + [(5.1 * cd(a), 24.1 + 5.1 * sd(a)) for a in range(207, -28, -9)] + [(8 - 2.6 * (1 - cd(k * 18)), 19.4 + 1.9 * sd(k * 18)) for k in range(5, 0, -1)] + [(8, 19.4), (8, 18.4)]
P.add(slab(o, -.45, .45).move(0, -21.6), 'ivory', 25); P.add([sweep([V((x, -21.6 + s * .47, z)) for x, z in o[1:-1]], .13, 5) for s in (1, -1)], 'gold', 60)
C = lambda q: q.rot(x=90).move(0, -22.16, 24.1)
P.add([C(ring(3.35, 2.80, .34, 48, .07)), C(ring(2.05, 1.92, .18, 36, .04)), C(ring(1.0, .5, .5, 20, .08))] + [C(box(2.1, .20, .20, (1.9, 0, 0), .04).rot(z=k * 22.5)) for k in range(16)] + [C(petal(1.15, .58, 6, -4, .1, 4, 2, WHITE, WHITE, .35, .7).round(20, 3.28)), ball(.5, (0, -22.3, 24.1), 12, 6, (1, .7, 1))], 'gold', 45); P.add(ball(.30, (0, -22.62, 24.1), 10, 6), 'bloom_gem', 80)
P.add([C(petal(.5, .3, 0, 0, 0, 3, 2, BLUSH, ROSE, .5, .5).round(12, 4.45)).move(0, .05)], 'lotus'); P.add(kalash(.55, 29.1, 2.0, 12).move(0, -21.6), 'gold', 60)
for sx in (1, -1): P.add(kalash(.42, 19.35, 1.6, 10).move(sx * 7.6, -21.6), 'gold', 60); P.add([C(petal(.8, .5, 0, 0, 0, 4, 2, BLUSH, ROSE, .55, .4).round(8, .25)).move(sx * 6.2, .03, -4.35)], 'lotus'); P.add(ball(.24, (sx * 6.2, -22.15, 19.75), 8, 4, (1, .5, 1)), 'gold', 80)

c = Part('column', near=1.6)
c.add([box(2.5, 2.5, .28, (0, 0, 0), .05, z0=1.5), box(2.2, 2.2, .24, (0, 0, 0), .05, z0=1.78)], 'ivory'); c.add(rev([(1.05, 2.0), (1.10, 2.14), (.98, 2.28), (.84, 2.4), (.80, 2.7)], 20), 'ivory', 40)
c.add(feet(.80, 2.26, 10, .85, 62, 98, WHITE, WHITE), 'gold', 60)
c.add(rev([(.78, 2.7), (.76, 6.5), (.66, 13.6)], 32, lambda a, k: 1 - .10 * abs(math.sin(math.radians(a * 8))) ** 1.5), 'ivory', 28)
for z, r in ((3.2, .82), (6.5, .80), (13.4, .72)): c.add(rev([(r - .1, z - .17), (r + .02, z - .15), (r + .10, z), (r + .02, z + .15), (r - .1, z + .17)], 16), 'gold', 60)
c.add([ball(.10, (.92 * cd(k * 45), .92 * sd(k * 45), 6.5), 6, 4) for k in range(8)], 'bloom_gem', 80)
c.add(rev([(.66, 13.6), (.78, 13.75), (.72, 13.95), (.95, 14.5), (1.28, 15.0), (1.30, 15.2), (0, 15.22)], 20), 'ivory', 40); c.add(feet(.72, 13.85, 10, 1.1, 74, 34, CREAM, ROSE, nl=4), 'lotus', 60)
c.add([box(2.2, 2.2, .30, (0, 0, 0), .06, z0=15.2), box(2.5, 2.5, .30, (0, 0, 0), .06, z0=15.5), box(2.0, 2.0, .85, (0, 0, 0), 0, z0=15.78)], 'ivory'); c.add(box(2.54, 2.54, .07, (0, 0, 0), .02, z0=15.46), 'gold')
for k in range(4): c.add(sweep(spl([(.75, 0, 14.2), (1.2, 0, 14.7), (1.75, 0, 15.5), (2.1, 0, 16.6)], 6), lambda t: (.20 + .14 * t, .26), 6, up=(0, 1, 0)).rot(z=90 * k), 'ivory', 45)

t = Part('tower', near=1.2)
t.add(rev([(3.4, 18.4), (3.4, 18.9), (3.5, 19.1), (3.5, 19.35), (3.1, 19.5), (3.0, 19.7), (0, 19.7)], 24), 'ivory', 30)
t.add([rev([(.20, 19.7), (.22, 19.85), (.14, 20.0), (.13, 21.6), (.22, 21.8), (.24, 21.95)], 8).move(2.45).round(8, 0, 22.5)], 'gold', 50)
w, a, H = cusped(1.95, 22.35, 20.95 + .1, 20.9, -.10, .10, 5, .16); w = slab([(x, min(z, 22.35)) for x, z in [(.97, 21.2), (.97, 22.35), (-.97, 22.35), (-.97, 21.2)] + [(.80 * cd(q) * (1 - .12 * (1 - abs(sd(q * 2.5)))), 21.2 + .85 * sd(q) * (1 - .12 * (1 - abs(sd(q * 2.5))))) for q in range(180, -1, -15)]], -.10, .10)
t.add(w.move(0, -2.45 * cd(22.5)).round(8), 'ivory', 25)
t.add(rev([(0, 22.3), (2.55, 22.3), (3.45, 22.02), (3.5, 22.14), (2.7, 22.5), (2.5, 22.66), (2.5, 22.85), (0, 22.88)], 24), 'ivory', 30); t.add(sweep([V((3.48 * cd(q), 3.48 * sd(q), 22.08)) for q in range(0, 361, 15)], .055, 4, caps=False), 'gold', 80)
t.add(petal(.36, .42, -88, -94, .1, 2, 2, WHITE, WHITE, .4, .95).round(36, 3.46).move(0, 0, 22.05), 'gold', 60)
t.add(onion(2.35, 22.84, 3.7, 32, 16, .07), 'lapis', 45); t.add(feet(2.2, 22.8, 16, .8, 58, 98, WHITE, WHITE), 'gold', 60); t.add(kalash(.46, 26.4, 2.4, 12), 'gold', 60)
t.add(rev([(.5, 19.7), (.7, 19.95), (.4, 20.3), (.9, 20.7), (.8, 21.0), (.2, 21.3), (0, 21.4)], 12), 'gold', 60)
finish('vaikuntha_palace', [('palace', (-34, -72, 20), (0, -4, 17), 40), ('palace', (6, -44, 7), (2, -20, 14), 32), ('palace', (3, -9, 3), (0, 1, 24), 20), ('column+tower', (-9, -26, 16), (0, 0, 15.5), 36)])
