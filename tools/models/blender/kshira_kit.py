# Vishnu's place in the Ocean of Milk (js/scene/kshira.js), and his throne in Vaikuntha.
#   shesha   Ananta: one long body coiled three times round, tapering to a tail that trails in the milk, and rising
#            behind into seven crowned cobra hoods; the bed on his coils, its top at z = 3.62, 3.9 in radius
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

s = Part('shesha', near=2.2, dark=.6)
BELLY, BACK, BLUE = lin((1, .93, .76)), lin((.95, .97, 1)), lin((.34, .60, .80))
# ---- the body: from the tail's tip, round and up, then rising behind ----
P = [V((cd(a) * r, sd(a) * r, z)) for a, r, z in ((286, 8.7, .75), (277, 8.75, .34), (266, 8.6, .14), (254, 8.2, .14), (241, 7.65, .22), (228, 7.1, .34))]
T0, TURNS = 215, 2.18
for k in range(64):
    t = k / 63; a = T0 - t * TURNS * 360 - 0; P.append(V((cd(a) * (6.75 - 2.0 * t), sd(a) * (6.75 - 2.0 * t), .46 + 2.42 * t)))
a1 = T0 - TURNS * 360  # (the coil ends going round to the back, and there turns upward)
P += [V((cd(a1 - 20) * 4.95, sd(a1 - 20) * 4.95, 3.3)), V((cd(a1 - 38) * 5.45, sd(a1 - 38) * 5.45, 4.2))]
e = P[-1]; P += [V((e.x * .35, 5.95, 5.15)), V((0, 5.95, 6.0)), V((0, 5.75, 6.8))]
body = spl(P, 150)
def rad(t): r = .06 + .86 * min(1, t / .16) ** .8; return r + .22 * max(0, (t - .90) / .10)
s.add(sweep(body, rad, 14, skin=(18, .46)), 'pearl', 80)
s.add(ball(1.14, (0, 5.72, 6.72), 14, 8, (1, 1, .62)), 'pearl', 80)
# ---- the seven hoods, each a neck that spreads, hollow in front, with its head bowed over the Lord ----
for k in range(7):
    q = k - 3; ph = q * 24; up = 1 - abs(q) * .055; back = .34 * (abs(q) % 2); X = V((sd(ph), 0, cd(ph)))
    o = V((0, 5.6 + back * .4, 5.6)); hd = lambda r, y: o + V((sd(ph) * r, 0, cd(ph) * r)) + V((0, y - o.y + back, .30 * abs(q) * r / 6))
    pts = spl([o, hd(1.6, 5.7), hd(3.2 * up, 5.72), hd(4.7 * up, 5.42), hd(5.8 * up, 4.92), hd(6.35 * up, 4.25), hd(6.28 * up, 3.55)], 26)
    def wid(t):
        h = math.exp(-((t - .60) / .19) ** 2); n = .40 - .10 * t; return (n + 1.16 * h * (1 if t < .80 else max(0, 1 - (t - .80) / .16) ** .8), n * .92 - .10 * h)
    def hollow(a, t): h = math.exp(-((t - .60) / .19) ** 2); f = max(0, sd(a)); return 1 - .85 * h * f ** 2 * (1 if abs(cd(a)) < .75 else .5)
    front = lambda t: V((0, -1, 0)) if t < .5 else V((0, -1, 0)).lerp(V((sd(ph), -.2, -cd(ph) * .9)), (t - .5) * 1.3)
    fr = lambda t: tuple(V((0, -1, -.001)) if t < .45 else (V((0, -1, 0)) + V((-sd(ph), 0, -cd(ph))) * (t - .45) * 1.9))
    def colour(a, t):
        f = sd(a)
        if f > .25 and t < .93: return mix(BACK, mix(BELLY, BLUE, abs(cd(a)) * 1.5 - .15), (t - .22) * 6)
        return BACK
    s.add(sweep(pts, wid, 16, up=fr, shape=hollow, skin=(14, .40), tint=colour), 'pearl', 80)
    # belly plates across the hollow of the hood
    for j in range(10):
        t = .40 + j * .040; i = t * 25; c = pts[int(i)].lerp(pts[int(i) + 1], i % 1); d = (pts[int(i) + 1] - pts[int(i)]).normalized(); u = V(fr(t)); x = d.cross(u).normalized(); y = x.cross(d); w, hh = wid(t); w *= .44
        g = grid(lambda a, b: c + x * ((a * 2 - 1) * w) + y * (hh * .30 + .10 * (1 - (a * 2 - 1) ** 2) * (1 - b) + .05 - .06 * b) + d * ((b - .5) * .44), 4, 1); s.add(g.tint(lin((1, .88, .62)) if j % 2 else lin((1, .94, .78))), 'pearl', 60)
    # the head: broad, flat over the brow, drawn in to the snout
    c = pts[-1]; d = (pts[-1] - pts[-3]).normalized(); d = (d + V((0, -.9, .25))).normalized(); u = V((0, 0, 1)); hp = spl([c - d * .15 + V((0, 0, .06)), c + d * .25 + V((0, 0, .05)), c + d * .70, c + d * 1.10 - V((0, 0, .08)), c + d * 1.42 - V((0, 0, .17))], 9)
    HW = [.36, .52, .64, .66, .56, .43, .32, .23, .10]; HH = [.32, .39, .42, .40, .33, .26, .20, .15, .07]
    s.add(sweep(hp, list(zip(HW, HH)), 12, up=u, skin=(12, .34), tint=lambda a, t: mix(BACK, BELLY, -sd(a) * 1.5)), 'pearl', 80)
    x = d.cross(u).normalized(); y = x.cross(d)
    for g_ in (1, -1):
        e = c + d * .80 + x * (.41 * g_) + y * .17; s.add(ball(.10, e, 8, 6), 'bloom_eye', 80); s.add(ball(.045, e + (x * g_ + d * .6).normalized() * .068, 6, 5, (.6, .6, 1.3)).tint((.02, .02, .03)), 'lapis', 80)
        s.add(sweep(spl([e - d * .26 + y * .10, e + y * .115 + x * g_ * .015, e + d * .27 - y * .03 - x * g_ * .06], 5), lambda t: .075 * math.sin(pi * (.12 + .8 * t)), 5), 'gold', 80)
    m = hp[-1]; tq = spl([m + V((0, 0, -.02)), m + d * .25 - V((0, 0, .10)), m + d * .42 - V((0, 0, .04))], 4); s.add(sweep(tq, lambda t: .03 * (1 - t * .8), 4).tint(lin((.8, .15, .2))), 'lotus', 80)
    # the jewel on the brow and the crown over it
    f = Matrix((x, -d, y)).transposed().to_quaternion() if (x.cross(-d)).dot(y) > 0 else Matrix((-x, -d, y)).transposed().to_quaternion(); put = lambda g, at: g.map(lambda p: at + f @ p)
    s.add(ball(.12, c + d * .86 + y * .34, 8, 6, (1, 1, .7)), 'bloom_gem', 80)
    ct = c + d * .34 + y * .31; s.add(put(rev([(0, 0), (.36, 0), (.40, .05), (.36, .12), (.30, .16), (.33, .26), (.26, .40), (.28, .46), (.17, .62), (.19, .67), (.08, .82), (.10, .88), (.02, 1.08), (0, 1.1)], 12), ct), 'gold', 40)
    s.add(put(petal(.34, .22, 78, 60, .2, 3, 2, WHITE, WHITE).round(7, .33).move(0, 0, .06), ct), 'gold', 60)
    s.add(put(ball(.06, (0, -.37, .10), 6, 5), ct), 'bloom_gem', 80)
# ---- the bed, quilted, with its hem of gold, a fringe of petals and bolsters behind ----
def quilt(a, k): return 1
bed = [(0, 3.62), (1.3, 3.62), (2.6, 3.62), (3.3, 3.61), (3.68, 3.54), (3.90, 3.36), (3.94, 3.10), (3.82, 2.86), (3.86, 2.6), (4.2, 2.2), (4.5, 1.8)][::-1]
RED, WINE = WHITE, (.55, .5, .5)
s.add(rev(bed, 48).tint(lambda p: mix(RED, WINE, .5 + .5 * math.cos(math.atan2(p.y, p.x) * 12)) if p.xy.length > 3.0 else RED), 'cloth_red', 60)
s.add([ring(3.60, 3.44, .03, 48, 0, 3.625), ring(2.45, 2.38, .03, 40, 0, 3.625), ring(1.05, .98, .03, 32, 0, 3.625)], 'gold', 40)
s.add([sweep([V((4.0 * cd(a), 4.0 * sd(a), 3.24)) for a in range(0, 361, 9)], .075, 6, caps=False), sweep([V((3.92 * cd(a), 3.92 * sd(a), 2.90)) for a in range(0, 361, 9)], .06, 6, caps=False)], 'gold', 80)
s.add(petal(.46, .46, -78, -100, .15, 3, 2, WHITE, WHITE, .4, .9).round(26, 3.93).move(0, 0, 2.92), 'gold', 60)
s.add([ball(.055, (3.98 * cd(k * 360 / 26), 3.98 * sd(k * 360 / 26), 2.42), 5, 4) for k in range(26)], 'bloom_gem', 80)
s.add(petal(1.5, .62, 8, 4, .06, 4, 2, WHITE, WHITE, .55, .2).round(8, .55).move(0, 0, 3.632).map(lambda p: V((p.x, p.y, 3.634))), 'gold', 60)
for x, y, r, L in ((0, 2.75, .44, 3.4), (-2.45, 1.7, .34, 1.5), (2.55, 1.6, .34, 1.4)):
    a = 0 if x == 0 else (48 if x < 0 else -48); g = sweep([V((L * (t - .5), 0, 0)) for t in (0, .04, .12, .5, .88, .96, 1)], [r * .55, r * .86, r, r * 1.03, r, r * .86, r * .55], 14).rot(z=a).move(x, y, 3.62 + r * .94); s.add(g, 'cloth_red', 60)
    s.add([ball(r * .5, (0, 0, 0), 8, 5, (.35, 1, 1)).move(sg * L * .5).rot(z=a).move(x, y, 3.62 + r * .94) for sg in (1, -1)] + [sweep([V((sg * L * .37, r * 1.03 * cd(b), r * 1.03 * sd(b))) for b in range(0, 361, 30)], .035, 5, caps=False).rot(z=a).move(x, y, 3.62 + r * .94) for sg in (1, -1)], 'gold', 80)
finish('kshira_kit', [('shesha', (-9, -21, 11), (0, 0, 5.6), 40), ('shesha', (0, -17, 8.5), (0, 3, 9), 48), ('shesha', (13, 18, 12), (0, 0, 5.4), 40), ('shesha', (3.5, -5.0, 10.6), (1.0, 4.2, 11.0), 42)])
