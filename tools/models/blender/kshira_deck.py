# Round Vishnu in the Ocean of Milk (js/scene/kshira.js).
#   nabhi     the lotus stalk that rises behind the Lord, and the golden lotus Brahma sits on (its top at z = 15.1)
#   terrace   a marble walk that lies on the milk like an open lotus (10 to 15 from the middle, its deck at z = 0), and
#             the quay in front (x +/- 7, to y = -27, three steps down beyond it)
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

n = Part('nabhi', near=1.0)
st = spl([(-2.3, 1.4, 3.4), (-3.3, 1.9, 4.4), (-4.3, 2.5, 5.7), (-5.0, 3.2, 7.2), (-5.4, 4.1, 8.8), (-5.2, 5.0, 10.4), (-4.4, 5.9, 11.9), (-3.0, 6.6, 13.1), (-1.3, 7.05, 13.7), (0, 7.1, 14.3)], 40)
G0, G1 = lin((.62, .82, .42)), lin((1, 1, .8)); n.add(sweep(st, lambda t: .17 + .05 * math.sin(t * 70) * .3 + .10 * max(0, t - .92) / .08, 8, tint=lambda a, t: mix(G1, WHITE, t * 1.5)), 'leaf', 80)
for t, sz, sg in ((.30, 1.1, 1), (.55, .9, -1)):  # a bud and a leaf on the way up
    i = int(t * 39); d = V((-.7 * sg - .3, -.5, .7)).normalized(); q = spl([st[i], st[i] + d * .6, st[i] + d * .9 + V((0, 0, .6))], 6); n.add(sweep(q, .07, 6), 'leaf', 80)
    n.add(petal(1.0 * sz, .55, 86, 100, .7, 5, 3, lin((1, .82, .5)), lin((1, .95, .8)), .5, .5).round(6, .10).move(*q[-1]), 'lotus_gold', 70)
    n.add(petal(.45 * sz, .4, 70, 100, .5, 3, 2, WHITE, WHITE, .5, .6).round(4, .10).move(*q[-1]), 'leaf', 70)
DEEP, PALE = lin((1, .78, .45)), lin((1, 1, .94)); c = lambda g: g.move(0, 7.1, 14.35)
for num, r, L, W, a0, a1, a, z in ((9, .55, 2.35, 1.35, 6, 48, 0, -.02), (9, .50, 2.15, 1.25, 16, 66, 20, .06), (8, .50, 1.80, 1.1, 30, 78, 8, .16)): n.add(c(petal(L, W, a0, a1, .30, 7, 4, DEEP, PALE, .58, .45, .3).round(num, r, a).move(0, 0, z)), 'lotus_gold', 80)
n.add(c(petal(.9, .5, -10, -60, .2, 4, 2, WHITE, WHITE, .5, .6).round(7, .3)), 'leaf', 70)
n.add(c(rev([(0, .0), (.35, .0), (.6, .18), (1.05, .55), (1.25, .70), (1.22, .76), (0, .76)], 20)), 'lotus_gold', 40)
n.add([c(ball(.07, (r * cd(k * 360 / m + r * 40), r * sd(k * 360 / m + r * 40), .76), 6, 4, (1, 1, .5)).tint(lin((.75, .55, .2)))) for r, m in ((.0, 1), (.42, 6), (.85, 11)) for k in range(m)], 'lotus_gold', 80)
n.add([c(sweep(spl([(1.15 * cd(k * 12), 1.15 * sd(k * 12), .55), (1.42 * cd(k * 12), 1.42 * sd(k * 12), .85), (1.46 * cd(k * 12), 1.46 * sd(k * 12), 1.1)], 4), lambda t: .018 + .03 * (t > .9), 4)) for k in range(30)], 'gold', 80)

T = Part('terrace', near=1.6, dark=.55)
# the round walk: its rim moulded like the edge of a petal
P = [(10, -.02), (12.5, 0), (14.78, -.0), (15.0, -.06), (15.02, -.22), (14.8, -.34), (14.72, -.50), (14.95, -.66), (14.9, -.85), (14.4, -1.05), (14.2, -1.7), (10.6, -1.7), (10.4, -1.05), (10.0, -.72), (9.94, -.3), (10, -.02)]
w = rev(P[:-1] + [P[0]], 72); N = (len(P) - 1) * 72; w = Geo(w.v[:N], [tuple(i % N for i in q) for q in w.f]).map(lambda p: p, True); T.add(w, 'marble', 38)
def arc(r, z, a0, a1, rad, seg=6, st=5): m = max(2, int((a1 - a0) / st)); return sweep([V((r * cd(a0 + (a1 - a0) * k / m), r * sd(a0 + (a1 - a0) * k / m), z)) for k in range(m + 1)], rad, seg)
T.add([arc(14.92, -.03, -60, 240, .085), arc(10.06, -.01, 0, 360, .07), arc(14.86, -.52, -60, 240, .06)], 'gold', 80)
# the inlay: a river of lapis with lotuses of rose and gold along it
T.add([ring(13.55, 13.42, .024, 72, 0, .008), ring(11.55, 11.42, .024, 72, 0, .008)], 'gold', 30)
T.add([ring(13.40, 13.12, .02, 72, 0, .007), ring(11.85, 11.57, .02, 72, 0, .007)], 'lapis', 30)
flat = lambda g, z: g.map(lambda p: V((p.x, p.y, z)))
def rosette(r, z, m=8, cols=(ROSE, BLUSH)): return [flat(petal(r * .76, r * .60, 0, 0, 0, 4, 2, cols[1], cols[0], .55, .22).round(m, r * .24), z), flat(petal(r * .4, r * .32, 0, 0, 0, 4, 2, cols[0], cols[1], .55, .3).round(m, r * .22, 180 / m), z + .006)]
for k in range(20): T.add([g.move(12.48).rot(z=k * 18 + 9) for g in rosette(.62, .010)], 'lotus', 30); T.add([disc(.17, 0, 10, .020).move(12.48).rot(z=k * 18 + 9), flat(petal(.85, .34, 0, 0, 0, 4, 2, WHITE, WHITE, .5, .1).move(-.42), .009).rot(z=90).move(12.48).rot(z=k * 18)], 'gold', 30)
# the quay
q = box(14, 13.0, 1.685, (0, -20.1, 0), .10, z0=-1.70, top=True); T.add(q, 'marble', 38)
T.add([box(14.16, 12.9, .22, (0, -20.12, 0), .05, z0=-.42), box(13.7, 12.9, .10, (0, -20.12, 0), 0, z0=-.62)], 'marble', 38)
for k in range(3): T.add(box(14 - .3 * k, .8, 1.4, (0, -27.0 - k * .8, 0), .05, z0=-1.7 - k * .3 - .0, top=True).move(0, -.0), 'marble', 38)
T.add([sweep([V((sx * 6.94, y, -.02)) for y in (-14.2, -20, -26.55)], .075, 6) for sx in (1, -1)] + [sweep([V((x, -26.58, -.04)) for x in (-6.94, 0, 6.94)], .07, 6)], 'gold', 80)
# its great lotus: petals of rose, gold between, a ring of lapis
C = lambda g: g.move(0, -20.6, 0); T.add([C(ring(3.55, 3.15, .02, 56, 0, .008)), C(ring(1.02, .86, .02, 28, 0, .012))], 'lapis', 30); T.add([C(ring(3.68, 3.56, .024, 56, 0, .009)), C(ring(3.14, 3.05, .024, 56, 0, .009))], 'gold', 30)
T.add([C(flat(petal(2.1, 1.05, 0, 0, 0, 6, 2, BLUSH, ROSE, .55, .25).round(12, .95), .010)), C(flat(petal(1.35, .72, 0, 0, 0, 5, 2, CREAM, BLUSH, .55, .25).round(12, .92, 15), .014)), C(flat(petal(.60, .42, 0, 0, 0, 4, 2, ROSE, CREAM, .5, .3).round(8, .24), .013))], 'lotus', 30)
T.add([C(flat(petal(.62, .22, 0, 0, 0, 3, 2, WHITE, WHITE, .5, .1).round(12, 2.45, 15), .013)), C(disc(.27, 0, 14, .02))], 'gold', 30)
for sx in (1, -1):  # borders of the quay
    T.add([box(.28, 11.6, .02, (sx * 6.2, -20.2, .006), 0)], 'lapis', 30); T.add([box(.06, 11.6, .024, (sx * (6.2 + d), -20.2, .006), 0) for d in (.18, -.18)], 'gold', 30)
    for y in (-15.9, -25.2): T.add([g.move(sx * 4.9, y) for g in rosette(.72, .010)], 'lotus', 30)
# the walk is a lotus: two rounds of petals open from under it onto the milk (none where the quay joins it)
gap = lambda a: 240 < (a % 360) < 300
for num, r, L, W, a0, a1, z, off in ((22, 14.15, 3.1, 4.0, -16, 38, -.98, 0), (22, 14.0, 3.9, 4.2, -14, 22, -1.22, 360 / 44)): T.add(petal(L, W, a0, a1, .16, 6, 4, CREAM, ROSE if off else lin((.96, .56, .70)), .55, .62, .22).round(num, r, off, lambda k: gap(off + k * 360 / num)).move(0, 0, z), 'lotus', 80)
# buds of gold on small pillars round the outer edge, and a garland from one to the next
post = [k * 20 - 40 for k in range(15)]
for a in post:
    at = lambda g: g.move(14.62).rot(z=a); T.add(at(rev([(0, 0), (.21, 0), (.21, .08), (.13, .14), (.10, .30), (.15, .42), (.17, .47), (0, .47)], 10)), 'marble', 38); T.add(at(petal(.34, .24, 62, 108, .5, 4, 2, WHITE, WHITE, .5, .6).round(6, .06).move(0, 0, .46)), 'gold', 70)
for a in post[:-1]: T.add(sweep([V((14.62 * cd(a + 20 * t), 14.62 * sd(a + 20 * t), .44 - .26 * 4 * t * (1 - t))) for t in (0, .125, .25, .375, .5, .625, .75, .875, 1)], lambda t: .035, 5, tint=lambda q, t: BLUSH if int(t * 8 + .5) % 2 else ROSE), 'lotus', 80)
finish('kshira_deck', [('nabhi', (3, -9, 17.5), (-1.2, 4.6, 12), 44), ('terrace', (-14, -44, 20), (0, -6, 0), 42), ('terrace', (8, -29, 3.2), (4, -15, 0), 32), ('terrace', (0, -20.6, 14), (0, -20.5, 0), 40)])
