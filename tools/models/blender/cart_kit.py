# The bullock cart of the village, which is also Ekachakra's cart (js/scene/draught.js), facing -y (the game's +z).
#   cart_body   the bed with its staked, roped sides under a hooped mat of woven cane, the long pole and the yoke
#   cart_load   sacks and pots for Baka, laid on the bed
#   cart_wheel  a spoked wheel with its iron tyre, its axle along x through the origin, 0.85 in radius (two are set at
#               x = +/- 1.02, z = 0.85, y = 0, and turned)
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
random.seed(3)
MAT.update({'thatch_mat': ((.80, .66, .40), 0, 1, None), 'cloth_sack': ((.84, .74, .54), 0, 1, None), 'terracotta': ((.72, .36, .20), 0, .8, None), 'husk_rope': ((.78, .64, .40), 0, .95, None)})
tn = lambda: mix(lin((.78, .74, .70)), WHITE, random.random())
def log(pts, r, seg=6, n=None): c = tn(); return sweep(spl(pts, n or len(pts) * 3), lambda t: r * (1 + .10 * math.sin(t * 9 + pts[0][0] * 7)), seg).tint(c)

b = Part('cart_body', near=.7)
b.add([box(.255, 3.0, .07, (-.66 + k * .264, 0, 0), .015, z0=1.03).tint(tn()) for k in range(6)] + [box(.12, 3.3, .16, (sx * .62, 0, 0), .03, z0=.87).tint(tn()) for sx in (1, -1)] + [box(1.76, .15, .15, (0, y, 0), .03, z0=1.0).tint(tn()) for y in (-1.5, 0, 1.5)] + [box(.26, .30, .22, (sx * .72, 0, 0), .04, z0=.76).tint(tn()) for sx in (1, -1)], 'wood')
b.add(sweep([V((x, 0, .85)) for x in (-1.2, -.9, 0, .9, 1.2)], [.06, .075, .085, .075, .06], 8), 'wood', 70)
b.add([log([(sx * .80, -1.38 + .46 * k, 1.05), (sx * .82, -1.38 + .46 * k, 1.4), (sx * .84, -1.38 + .46 * k, 1.84)], .034, 5, 4) for k in range(7) for sx in (1, -1)] + [log([(sx * .83, -1.56, z), (sx * .84, 0, z + .02), (sx * .83, 1.56, z)], .042, 6, 7) for sx in (1, -1) for z in (1.36, 1.74)] + [log([(-.86, 1.52, z), (0, 1.55, z), (.86, 1.52, z)], .036, 5, 5) for z in (1.36,)], 'wood', 70)
b.add([sweep([V((sx * .84 + .058 * cd(a), -1.38 + .46 * k + .058 * sd(a), z - .03 + .06 * a / 720)) for a in range(0, 721, 90)], .013, 3) for k in range(7) for sx in (1, -1) for z in (1.37, 1.75)], 'husk_rope', 80)
# the mat over it: woven cane, its strips dark and light by turns, bowed over five hoops
A = lambda a, r=1.: (.86 * r * math.cos(a), 1.72 + 1.12 * r * math.sin(a)); WV = lambda i, j: (lin((1, .97, .88)) if (i + j) % 2 else lin((.76, .70, .60)))
rows, cols = 16, 14
for s, m in ((1.0, 0), (.965, 1)):
    v, f, c = [], [], []
    for i in range(rows):
        for j in range(cols):
            for di, dj in ((0, 0), (1, 0), (1, 1), (0, 1)): x, z = A(math.radians(4 + 172 * (j + dj) / cols), s + (.012 if (i + j) % 2 else 0)); v.append(V((x, -1.36 + 2.78 * (i + di) / rows, z))); c.append(WV(i, j))
            q = len(v) - 4; f.append((q, q + 1, q + 2, q + 3) if m else (q + 3, q + 2, q + 1, q))
    b.add(Geo(v, f, c, sheet=True), 'thatch_mat', 40)
b.add([sweep([V((A(math.radians(a), 1.035)[0], y, A(math.radians(a), 1.035)[1])) for a in range(0, 181, 15)], .032, 5) for y in (-1.38, -.70, 0, .70, 1.42)] + [sweep([V((A(math.radians(a), 1.06)[0], y, A(math.radians(a), 1.06)[1])) for y in (-1.44, 0, 1.48)], .022, 4) for a in (30, 90, 150)], 'wood', 80)
# painted cloths at the mouth of the hood, a lamp, bells on the yoke
b.add([Geo([V((x0, -1.42, z0)), V((x1, -1.42, z1)), V(((x0 + x1) / 2 * .93, -1.45, (z0 + z1) / 2 - .16))], [(0, 2, 1)], [lin((.95, .55, .15)) if k % 2 else lin((.80, .15, .12))] * 3, sheet=True) for k, ((x0, z0), (x1, z1)) in enumerate((A(math.radians(8 + 164 * k / 13), 1.02), A(math.radians(8 + 164 * (k + 1) / 13), 1.02)) for k in range(13))], 'lotus')
b.add([log([(sx * .5, -1.3, .93), (sx * .22, -2.6, 1.02), (sx * .03, -3.6, 1.19), (0, -4.42, 1.38)], .062, 7, 9) for sx in (1, -1)] + [sweep(spl([(-1.3, -4.15, 1.44), (-.82, -4.15, 1.56), (-.35, -4.15, 1.42), (0, -4.15, 1.46), (.35, -4.15, 1.42), (.82, -4.15, 1.56), (1.3, -4.15, 1.44)], 15), .062, 7)] + [log([(x, -4.15, 1.62), (x, -4.15, 1.2), (x, -4.15, .92)], .024, 5, 4) for x in (-1.16, -.48, .48, 1.16)], 'wood', 70)
b.add([sweep([V((sg * .05 * cd(a) , -4.15 + .10 * sd(a) - .02, 1.42 + .10 * cd(a) + sg * .02)) for a in range(0, 361, 45)], .018, 4) for sg in (1, -1)] + [sweep([V((x + .07 * cd(a), -4.15 + .0 , 1.46 + .07 * sd(a))) for a in range(0, 361, 60)], .012, 3) for x in (-.6, .6)], 'husk_rope', 80)
b.add([rev([(.015, .09), (.03, .06), (.045, 0), (0, .01)], 7).move(x, -4.2, 1.26) for x in (-.62, -.52, .52, .62)], 'gold', 60)

l = Part('cart_load', near=.6)
def sack(x, y, z, r, a): g = rev([(0, -.62), (.62, -.60), (.92, -.36), (1, -.02), (.90, .34), (.55, .58), (.22, .68), (.16, .78), (.26, .94), (0, .90)], 10, lambda q, k: 1 + .05 * math.sin(math.radians(q * 3 + k * 50 + a))).scale(r * .92, r, r * .74).rot(x=random.uniform(-8, 8), y=random.uniform(-8, 8), z=a).move(x, y, z); return g.tint(tn())
l.add([sack(sx * .36, y, 1.34, .38, 40 * i) for i, (sx, y) in enumerate([(s, y) for y in (-.98, -.30, .38) for s in (1, -1)])] + [sack(.02, -.62, 1.76, .34, 20)], 'cloth_sack', 70)
l.add([sweep([V((sx * .36 + .075 * cd(a), y + .075 * sd(a), 1.88 - .02)) for a in range(0, 361, 72)], .014, 3) for y in (-.98, .38) for sx in (1, -1)], 'husk_rope', 80)
for x in (-.38, .38): l.add(rev([(0, 0), (.13, .0), (.25, .12), (.28, .25), (.22, .38), (.13, .44), (.12, .48), (.17, .52), (.15, .53), (.10, .49), (0, .48)], 14).tint(lambda p: mix(WHITE, lin((.55, .45, .42)), 1 if abs(p.z - .25) < .03 else 0)).move(x, 1.08, 1.10), 'terracotta', 60)

w = Part('cart_wheel', near=.35); tw = lambda g: g.rot(y=90)
w.add(tw(ring(.85, .795, .13, 32, .015)), 'iron', 40)
for k in range(6): c = tn(); w.add(tw(Geo(*(lambda g: (g.v, g.f))(sweep([V((.725 * cd(a), .725 * sd(a), 0)) for a in [k * 60 + 1 + 58 * q / 6 for q in range(7)]], (.075, .062), 4, up=(0, 0, 1), shape=lambda a, t: 1.25)))).tint(c), 'wood', 50)
w.add([rev([(.055, .14), (.05, .3), (.036, .5), (.05, .66), (.055, .69)], 6).rot(x=k * 30).tint(tn()) for k in range(12)], 'wood', 60)
w.add(tw(rev([(0, -.20), (.08, -.20), (.10, -.14), (.16, -.10), (.18, 0), (.16, .10), (.10, .14), (.08, .20), (0, .20)], 12)), 'wood', 45); w.add([tw(ring(.115, .08, .035, 12, 0, z)) for z in (-.155, .155)] + [ball(.02, (sx * .07, .725 * cd(k * 60), .725 * sd(k * 60)), 5, 4) for k in range(6) for sx in (1, -1)], 'iron', 60)
finish('cart_kit', [('cart_body+cart_load', (-5, -7.5, 4.2), (0, -.8, 1.5), 42), ('cart_wheel', (2.4, -1.8, .8), (0, 0, 0), 44)])
