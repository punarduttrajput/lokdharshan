# What the yatri travels in (js/scene/vehicles.js), each facing -y (the game's +z).
#   nauka       a boat 9 long, its waterline at z = 0: lapped planks, a golden swan for its prow with wings laid back
#               along the bows, thwarts, a deck (z = 0.12) to stand on, a mast and a striped saffron sail, a lamp astern
#   nauka_oar   an oar, its thole at the origin, reaching out along +x
#   rath        a war chariot's body: the floor at z = 1.05, a curved breastwork in front and at the sides, open behind,
#               four turned pillars under a domed canopy, a pennant, the pole and the yoke for two horses
#   rath_wheel  its wheel, 0.95 in radius, axle along x through the origin (set at x = +/- 1.25, z = 0.95, y = 0.25)
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

n = Part('nauka', near=.9)
hw = lambda y: 1.28 * (1 - (y / 4.7) ** 2 * (.35 + .65 * (y / 4.7) ** 2)); gun = lambda y: .62 + .045 * y * y; keel = lambda y: -.55 + .0024 * y ** 4
W0, W1 = lin((.98, .92, .86)), lin((.78, .70, .66)); PAINT = lin((.95, .36, .26))
S = 7  # planks to a side, each lapped over the one below
def hull(i, j, side, inn=0):
    y = -4.55 + 9.1 * i; return y
rows = []; ST = 22
for side in (1, -1):
    v, f, c = [], [], []
    for i in range(ST + 1):
        y = -4.55 + 9.1 * i / ST
        for s in range(S):
            for e in (0, 1):  # (the plank's upper edge stands out over the plank below)
                a = 90 * (s + e) / S; out = 1 + (.035 if e == 0 and s else 0) ; v.append(V((side * max(.02, hw(y)) * cd(a) * out + side * (.018 if e == 0 else 0), y, gun(y) - (gun(y) - keel(y)) * sd(a)))); c.append((mix(PAINT, WHITE, 0) if s == 1 else W0 if s % 2 else W1))
    m = 2 * S
    for i in range(ST):
        for q in range(m - 1): f.append((i * m + q, i * m + q + 1, (i + 1) * m + q + 1, (i + 1) * m + q))
    g = Geo(v, f, c, sheet=True); n.add(g if side > 0 else g.map(lambda p: p, True), 'wood', 24)
for side in (1, -1):
    n.add(sweep([V((side * (max(.02, hw(y)) + .02), y, gun(y) + .02)) for y in [-4.55 + 9.1 * i / 18 for i in range(19)]], (.10, .06), 6, up=(0, 0, 1)), 'wood_red', 50)
    n.add(sweep([V((side * (max(.02, hw(y)) * 1.0 + .075), y, gun(y) - .20)) for y in [-4.4 + 8.8 * i / 18 for i in range(19)]], .035, 5), 'gold', 80)
    n.add([ball(.055, (side * (hw(y) + .085), y, gun(y) + .02), 6, 4) for y in [-3.6 + .8 * i for i in range(10)]], 'gold', 80)
    n.add([sweep(spl([(side * hw(y) * .97 * cd(a), y, gun(y) - (gun(y) - keel(y)) * sd(a) * .93) for a in (0, 25, 50, 75)], 6), .04, 4) for y in (-3.2, -2.2, -1.2, -.2, .8, 1.8, 2.8, 3.6)], 'wood_red', 60)
n.add([sweep(spl([(0, sg * 3.9, -.10), (0, sg * 4.42, .35), (0, sg * 4.62, 1.0), (0, sg * 4.64, 1.72)], 8), lambda t: (.09 + .05 * t, .13), 6, up=(1, 0, 0)) for sg in (1, -1)] + [sweep([V((0, y, keel(y) - .03)) for y in (-3.95, -2, 0, 2, 3.95)], (.07, .09), 4, up=(1, 0, 0))], 'wood_red', 50)
# inside: the floor of boards from side to side, the deck where the yatri stands, the thwarts
wx = lambda y, z: hw(y) * math.sqrt(max(1e-4, 1 - ((gun(y) - z) / (gun(y) - keel(y))) ** 2))
n.add(grid(lambda a, b: V(((b * 2 - 1) * .97 * wx(-3.9 + 7.8 * a, .03), -3.9 + 7.8 * a, .03)), 12, 2), 'wood')
n.add([box(1.72, .37, .06, (0, -2.0 + k * .4, 0), .012, z0=.06).tint(mix(W0, W1, (k * 7 % 5) / 4)) for k in range(12)], 'wood_pale')
for y in (-2.45, 2.75, -3.2): w = 2 * hw(y) * .93; n.add(box(w, .32, .07, (0, y, 0), .02, z0=.52), 'wood_pale'); n.add([box(.09, .20, .44, (sx * w * .3, y, 0), .01, z0=.08) for sx in (1, -1)], 'wood_pale')
# the mast, its yards and ropes, and the sail with its stripes and a lotus
n.add([rev([(.12, .1), (.12, .5), (.085, .7), (.065, 4.9), (.05, 5.35), (0, 5.36)], 8).move(0, -1.2)], 'wood_pale', 40); n.add([rev([(.13, 0), (.15, .05), (.13, .10)], 10).move(0, -1.2, z) for z in (.75, 2.6, 4.95)], 'gold', 40); n.add(kalash(.13, 5.3, .5, 8).move(0, -1.2), 'gold', 60)
yard = lambda L, z, r: sweep([V((-L / 2 + L * t, -1.36, z)) for t in (0, .12, .5, .88, 1)], [r * .5, r, r * 1.2, r, r * .5], 6); n.add([yard(3.75, 4.92, .055), yard(3.5, 2.42, .05)], 'wood_pale', 60); n.add([ball(.075, (sg * L / 2, -1.36, z), 6, 5) for sg in (1, -1) for L, z in ((3.75, 4.92), (3.5, 2.42))], 'gold', 80)
bil = lambda a, b: V(((b * 2 - 1) * (1.62 + .12 * a - .10 * math.sin(pi * a)), -1.42 - .72 * math.sin(pi * a) ** .8 * math.cos((b * 2 - 1) * 1.25) - .02, 2.46 + 2.42 * a - .10 * math.sin(pi * b) * (1 - a)))
n.add(grid(bil, 10, 14, lambda a, b: (lin((1, .42, .28)) if int(b * 14 + .01) % 4 == 0 or a in (0, 1) else lin((1, .97, .88)))), 'cloth_sail', 60)
em = lambda g: g.map(lambda p: (lambda a, b: bil(a, b) + V((0, -.035, 0)))(.50 + p.y / 2.5, .5 + p.x / 3.3)); n.add(em(petal(.62, .30, 0, 0, 0, 5, 2, WHITE, WHITE, .5, .25).round(8, .16)), 'gold', 70); n.add(em(petal(.34, .2, 0, 0, 0, 3, 2, BLUSH, ROSE, .5, .3).round(8, .12, 22.5)).move(0, -.02), 'lotus', 70); n.add(em(disc(.15, 0, 12)).move(0, -.04), 'bloom_gem')
n.add([sweep([V(a), V(b)], .012, 3) for a, b in (((0, -1.2, 5.25), (0, -4.5, 1.75)), ((0, -1.2, 5.25), (0, 4.4, 1.6)), ((0, -1.2, 5.2), (1.86, -1.36, 4.95)), ((0, -1.2, 5.2), (-1.86, -1.36, 4.95)), ((1.74, -1.36, 2.42), (1.15, .5, .66)), ((-1.74, -1.36, 2.42), (-1.15, .5, .66)), ((.05, -1.2, 5.0), (1.16, -.4, .66)), ((-.05, -1.2, 5.0), (-1.16, -.4, .66)))], 'husk')
n.add([Geo([V((x, 4.45 - (4.45 + 1.2) * .0 - .82 * k, 1.62 + .53 * k)), V((x, 4.1 - .82 * k, 1.86 + .53 * k)), V((x, 4.24 - .82 * k, 1.42 + .53 * k))], [(0, 1, 2)], [mix(ROSE, CREAM, k % 2)] * 3, sheet=True) for k in range(1, 7) for x in (0,)], 'lotus')
# the swan of the prow: a proud neck, a crest and a jewel, feathers down its breast, wings laid back on the bows
nk = spl([(0, -4.30, 1.05), (0, -4.92, 1.55), (0, -5.05, 2.15), (0, -4.80, 2.70), (0, -4.92, 3.12), (0, -5.18, 3.24), (0, -5.42, 3.12)], 20)
n.add(sweep(nk, lambda t: (.27 - .16 * min(1, t / .55) + (.09 * math.exp(-((t - .84) / .10) ** 2))), 10, up=(1, 0, 0), tint=lambda a, t: WHITE), 'gold', 80)
n.add(sweep(spl([(0, -5.36, 3.16), (0, -5.62, 3.06), (0, -5.84, 2.90)], 5), lambda t: (.075 * (1 - t * .8), .06 * (1 - t * .8)), 6, up=(1, 0, 0)), 'husk', 70)
for sx in (1, -1):
    n.add(ball(.042, (sx * .115, -5.20, 3.25), 6, 5), 'bloom_gem', 80); n.add(ball(.12, (sx * .13, -5.02, 1.72), 7, 5, (.4, 1, 1)), 'bloom_blue', 80)
    for r, (cnt, L, W, out) in enumerate(((7, 1.9, .36, .00), (6, 1.35, .32, .05), (5, .85, .28, .10))):
        for k in range(cnt):  # the wing: long feathers, over them short ones, fanned back along the bow
            d = V((sx * .37, .93, -.02 + .115 * k)).normalized(); o_ = V((sx * .93, -.37, .10)).normalized(); u = d.cross(o_).normalized() * (1 if sx < 0 else -1); u = u if u.z > 0 else -u; b = V((sx * (.30 + out), -4.42 + .02 * k, 1.12 + .075 * k)); g = petal(L * (1 - .055 * k), W, 3, -10, .10, 5, 2, lin((1, .80, .5)), WHITE, .6, .5)
            n.add(g.map(lambda p: b + d * p.x + u * p.y + o_ * (p.z + .012 * k)), 'gold', 60)
n.add([petal(.50 - .05 * abs(k), .15, 70 - 18 * k, 105 - 22 * k, .3, 4, 2, WHITE, WHITE, .5, .5).rot(z=90).move(0, -5.10 + .05 * k, 3.33 - .02 * abs(k)) for k in (-1, 0, 1, 2)], 'gold', 70)
n.add([ball(.05, nk[4] + V((x, -.27 + abs(x) * .7, -.0 - abs(x) * .3)), 5, 4) for x in (-.24, -.16, -.08, 0, .08, .16, .24)], 'lotus', 80)
# the stern: tail feathers curling up over the lamp
for k in range(5): q = k - 2; n.add(sweep(spl([(q * .05, 4.35, 1.2), (q * .16, 4.78, 1.95 - .06 * abs(q)), (q * .27, 4.95, 2.75 - .14 * abs(q)), (q * .38, 4.68, 3.18 - .22 * abs(q)), (q * .42, 4.42, 3.02 - .22 * abs(q))], 9), lambda t: (.10 + .08 * math.sin(pi * t), .035), 6, up=(1, 0, 0)), 'gold', 70); n.add(ball(.075, (q * .36, 4.80, 3.0 - .2 * abs(q)), 6, 5, (1, .6, 1)), 'bloom_blue', 80)
n.add(sweep([V((0, 4.70, 2.78)), V((0, 4.2, 2.80)), V((0, 4.2, 2.62))], .02, 4), 'gold'); n.add(rev([(0, 2.28), (.09, 2.30), (.13, 2.36), (.05, 2.40), (.0, 2.40)], 8).move(0, 4.2), 'gold', 50); n.add(ball(.09, (0, 4.2, 2.47), 8, 6, (1, 1, 1.2)), 'bloom_flame', 80); n.add(rev([(.12, 2.56), (.08, 2.62), (0, 2.66)], 8).move(0, 4.2), 'gold', 50)
# the painted eyes at the bows, that see the way
for sx in (1, -1):
    y = -3.55; b = V((sx * (hw(y) + .05), y, gun(y) - .36)); yaw = math.degrees(math.atan2(hw(-3.4) - hw(-3.7), .3)); pl = lambda g, d: g.map(lambda p: V((p.x, p.z, p.y))).rot(z=0).map(lambda p: b + V((sx * (d + (p.x) * math.tan(math.radians(yaw)) * 1.0), p.x, p.z * .8 )))
    n.add(pl(petal(.52, .30, 0, 0, 0, 5, 2, WHITE, WHITE, .5, .1).move(-.26), .03), 'lotus'); n.add(pl(disc(.10, 0, 10), .045), 'lapis'); n.add(pl(disc(.045, 0, 8), .055), 'bloom_gem')

o = Part('nauka_oar', near=.4)
o.add(sweep([V((x, 0, 0)) for x in (-.8, -.72, -.4, .2, 1.4, 2.5)], [.03, .045, .038, .046, .042, .036], 6), 'wood_pale', 60); o.add([sweep([V((x, 0, 0)), V((x + .10, 0, 0))], .058, 8) for x in (-.08, 1.9)] + [ball(.055, (-.82, 0, 0), 6, 5)], 'gold', 60)
bl = [(2.42, .04), (2.6, .13), (2.95, .185), (3.25, .175), (3.42, .10)]; o.add(Geo([V((x, s * w, z)) for x, w in bl for s, z in ((1, 0), (0, .035), (-1, 0), (0, -.035))], [(i * 4 + q, i * 4 + 4 + q, i * 4 + 4 + (q + 1) % 4, i * 4 + (q + 1) % 4) for i in range(4) for q in range(4)] + [(0, 1, 2, 3), (19, 18, 17, 16)], [WHITE if x < 3.0 else PAINT for x, w in bl for _ in range(4)]), 'wood_pale', 30)

R = Part('rath', near=.8)
R.add([box(2.06, 2.55, .12, (0, .1, 0), .03, z0=.93), box(.16, 2.6, .16, (.62, .1, 0), .03, z0=.80), box(.16, 2.6, .16, (-.62, .1, 0), .03, z0=.80)], 'wood'); R.add([box(1.96, .29, .02, (0, -.95 + k * .30, 0), .006, z0=1.045).tint(mix(W0, W1, k % 3 / 2)) for k in range(8)], 'wood_pale')
R.add([sweep([V((-1.4, .25, .95)), V((1.4, .25, .95))], .07, 8)], 'iron', 60)
R.add([sweep(spl([(0, -.9, .92), (0, -2.0, .90), (0, -3.2, 1.08), (0, -4.2, 1.46), (0, -4.72, 1.80), (0, -4.70, 2.08), (0, -4.52, 2.10)], 14), lambda t: .085 - .03 * t, 8), sweep(spl([(-1.38, -4.45, 1.50), (-1.05, -4.5, 1.70), (-.55, -4.5, 1.56), (0, -4.5, 1.64), (.55, -4.5, 1.56), (1.05, -4.5, 1.70), (1.38, -4.45, 1.50)], 17), .06, 6)], 'wood_red', 70)
R.add([ball(.09, (sx * 1.38, -4.45, 1.50), 7, 5) for sx in (1, -1)] + [ball(.09, (0, -4.50, 2.08), 8, 6)] + [sweep([V((sx * x, -4.5, z)), V((sx * x, -4.5, z - .22))], .03, 5) for sx in (1, -1) for x, z in ((.45, 1.58), (1.10, 1.68))] + [rev([(.10, 0), (.12, .04), (.10, .08)], 8).rot(x=80).move(0, y, z) for y, z in ((-1.5, .90), (-2.6, .98), (-3.7, 1.27))], 'gold', 70)
# the breastwork: a curved front, sides swept down behind, panelled red between bands of gold, a sun on each face
path = spl([(1.02, 1.12), (1.02, .55), (1.02, -.10), (1.0, -.66), (.82, -1.06), (.46, -1.27), (0, -1.33), (-.46, -1.27), (-.82, -1.06), (-1.0, -.66), (-1.02, -.10), (-1.02, .55), (-1.02, 1.12)], 41); topz = lambda y: 2.02 - .46 * max(0, (y + .1) / 1.22) ** 1.6
for d, m, tn in ((0, 'cloth_lac', lambda i, k: WHITE if (i // 4) % 2 else lin((.82, .72, .72))), (-.05, 'wood', None)):
    v = [V((p.x, p.y, 0)) for p in path]; cc = V((0, -.1, 0)); vv, ff, col = [], [], []
    for i, p in enumerate(v):
        q = p + (cc - p).normalized() * -d * 1.0
        for k in range(4): vv.append(V((q.x, q.y, 1.05 + (topz(p.y) - 1.05) * k / 3))); col.append(tn(i, k) if tn else WHITE)
    for i in range(len(v) - 1):
        for k in range(3): ff.append((i * 4 + k, i * 4 + 4 + k, i * 4 + 5 + k, i * 4 + 1 + k))
    R.add(Geo(vv, ff, col, sheet=True), m, 50)
rail = lambda f, r: sweep([V((p.x, p.y, f(p.y))) for p in path], r, 7); R.add([rail(topz, .06), rail(lambda y: 1.09, .045), rail(lambda y: 1.05 + (topz(y) - 1.05) * .72, .028)], 'gold', 80)
R.add([ball(.028, (p.x * 1.03, p.y * 1.03 if p.y < 0 else p.y, 1.05 + (topz(p.y) - 1.05) * .86), 5, 4) for p in path[1:-1:2]], 'gold', 80)
def sun(at, yaw, r): f = lambda g: g.rot(x=90).rot(z=yaw).move(*at); R.add([f(petal(r, r * .42, 4, 4, .1, 3, 2, WHITE, WHITE, .35, .7).round(12, r * .42)), f(ring(r * .52, r * .40, .05, 16, .01))], 'gold', 60); R.add(f(ball(r * .38, (0, 0, .01), 10, 5, (1, 1, .4))), 'bloom_gem', 80)
sun((0, -1.38, 1.46), 0, .21); sun((1.075, .02, 1.44), 90, .20); sun((-1.075, .02, 1.44), -90, .20); sun((.80, -1.16, 1.44), 47, .15); sun((-.80, -1.16, 1.44), -47, .15)
# the pillars and the canopy
pil = rev([(.10, 1.05), (.11, 1.15), (.06, 1.26), (.05, 1.7), (.085, 1.82), (.10, 1.92), (.085, 2.02), (.05, 2.14), (.045, 2.9), (.075, 3.0), (.05, 3.10), (.05, 3.35), (.10, 3.52), (.12, 3.62), (.10, 3.70)], 8)
R.add([pil.move(sx * .92, y) for sx in (1, -1) for y in (-.70, 1.08)], 'gold', 45)
def cusp(w): a = w / 2; o = [(a, 3.74), (-a, 3.74), (-a, 3.36)] + [(-a * .93 * cd(180 * (k + t) / 5) * (1 - .13 * (1 - math.sin(pi * t))), 3.36 + .28 * sd(180 * (k + t) / 5) * (1 - .13 * (1 - math.sin(pi * t)))) for k in range(5) for t in (.3, .7, 1)] + [(a, 3.36)]; return slab(o[:-2] + [(a, 3.36)], -.03, .03)
R.add([cusp(1.75).move(0, -.70), cusp(1.75).move(0, 1.08), cusp(1.70).rot(z=90).move(.92, .19), cusp(1.70).rot(z=90).move(-.92, .19)], 'wood_red', 25)
sq = lambda rows, cx=0, cy=.19: Geo([V((cx + a * (hx + d), cy + b * (hy + d), z)) for d, z in rows for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1)) for hx, hy in ((1.0, .98),)], [(k * 4 + q, k * 4 + (q + 1) % 4, k * 4 + 4 + (q + 1) % 4, k * 4 + 4 + q) for k in range(len(rows) - 1) for q in range(4)] + [(3, 2, 1, 0), tuple(len(rows) * 4 - 4 + q for q in range(4))])
R.add(sq([(0, 3.70), (.10, 3.74), (.10, 3.82), (.0, 3.86)]), 'gold', 25); R.add(sq([(.0, 3.84), (.34, 3.66), (.36, 3.70), (.10, 3.95), (-.16, 4.20), (-.30, 4.34)]).tint(lambda p: mix(lin((1, .62, .42)), WHITE, (p.z - 3.7) * 2)), 'cloth_saffron', 25); R.add(sq([(.33, 3.655), (.385, 3.65), (.385, 3.72), (.34, 3.735)]), 'gold', 25)
E4 = [V((a * 1.37, .19 + b * 1.35, 3.68)) for a, b in ((-1, -1), (1, -1), (1, 1), (-1, 1), (-1, -1))]; fr = []
for a, b in zip(E4, E4[1:]):
    d = (b - a) / 9
    for q in range(9): fr.append(Geo([a + d * q, a + d * (q + 1), a + d * (q + .5) - V((0, 0, .20))], [(0, 2, 1)], [CREAM, CREAM, ROSE], sheet=True)); R.add(ball(.030, a + d * (q + .5) - V((0, 0, .22)), 5, 4), 'gold', 80)
R.add(fr, 'lotus')
R.add([rev([(.74, 4.30), (.80, 4.36), (.74, 4.44), (0, 4.46)], 20).move(0, .19), onion(.72, 4.42, .95, 24, 12, .08).move(0, .19), petal(.30, .34, 60, 100, .2, 3, 2, WHITE, WHITE, .5, .8).round(12, .74).move(0, .19, 4.38), kalash(.17, 5.30, .72, 10).move(0, .19)], 'gold', 45)
R.add([kalash(.10, 3.86, .45, 8).move(a * .98, .19 + b * .96) for a in (1, -1) for b in (1, -1)], 'gold', 60)
R.add(sweep([V((.95, 1.30, 1.5)), V((.95, 1.30, 5.95))], lambda t: .04 - .015 * t, 6), 'gold', 80); R.add(ball(.07, (.95, 1.30, 6.0), 7, 6, (1, 1, 1.5)), 'gold', 80)
R.add(grid(lambda a, b: V((.95 + .10 * math.sin(a * 6.5) * a, 1.32 + 1.55 * a, 5.88 - .10 * a - (.62 * (1 - .62 * a)) * b + .05 * math.sin(a * 5))), 9, 3, lambda a, b: lin((1, .45, .30)) if b in (0, 1) or a > .92 else WHITE), 'cloth_saffron', 60); R.add(ball(.10, (.98, 1.72, 5.56), 8, 5, (.25, 1, 1)), 'gold', 80)
# a quiver at the side, for the bow that is drawn from here
R.add(rev([(.09, 0), (.11, .05), (.10, .62), (.12, .68), (0, .69)], 9).rot(y=10).move(.84, .62, 1.10), 'cloth_lac', 45); R.add([sweep([V((.95 + x, .62 + y, 1.72)), V((.99 + x * 1.4, .62 + y * 1.4, 2.02))], .012, 4) for x, y in ((0, 0), (.05, .03), (-.05, .02), (.01, -.05), (.03, .06))], 'wood_pale'); R.add([ball(.03, (.99 + x * 1.4, .62 + y * 1.4, 2.03), 4, 3, (1, .4, 2.2)) for x, y in ((0, 0), (.05, .03), (-.05, .02), (.01, -.05), (.03, .06))], 'lotus', 80)

w = Part('rath_wheel', near=.35); tw = lambda g: g.rot(y=90)
w.add(tw(ring(.95, .885, .15, 40, .012)), 'iron', 40); w.add(tw(ring(.89, .74, .13, 40, .02)), 'wood_red', 40)
sp = rev([(.05, .17), (.045, .24), (.028, .30), (.045, .42), (.052, .50), (.028, .60), (.045, .68), (.05, .75)], 7); w.add([sp.rot(x=k * 30) for k in range(12)], 'wood_red', 60)
w.add([tw(ring(.755, .73, .15, 40, 0)), tw(ring(.90, .875, .145, 40, 0))], 'gold', 30); w.add([ball(.030, (sx * .068, .815 * cd(k * 30 + 15), .815 * sd(k * 30 + 15)), 6, 4) for k in range(12) for sx in (1, -1)], 'gold', 80)
hub = rev([(0, -.28), (.05, -.26), (.09, -.20), (.10, -.15), (.18, -.12), (.21, -.05), (.21, .05), (.18, .12), (.10, .15), (.09, .20), (.05, .26), (0, .28)], 14); w.add(tw(hub), 'gold', 45); w.add([tw(petal(.13, .10, 0, 0, 0, 3, 2, WHITE, WHITE, .5, .5).round(12, .20)).move(sx * .06) for sx in (1, -1)], 'gold')
finish('ride_kit', [('nauka+nauka_oar', (-7.5, -11, 5.5), (0, -.3, 1.7), 42), ('nauka', (-3.4, -8.8, 3.0), (0, -4.2, 1.9), 42), ('rath+rath_wheel', (-6, -9, 4.6), (0, -.6, 2.7), 44), ('rath', (5.0, 6.8, 4.4), (0, 0, 2.8), 40), ('rath_wheel', (3, -2.2, .8), (0, 0, 0), 46), ('nauka', (4.5, 9, 5), (0, 1, 1.7), 40)])
