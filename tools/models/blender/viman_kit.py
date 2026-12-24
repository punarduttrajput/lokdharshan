# Pushpaka, Kubera's flying chariot (js/scene/vehicles.js), facing -y (the game's +z): an open lotus whose deck (z = 1.22,
# 2.6 in radius) carries eight pillars, cusped arches and three domes one over another, two white swans drawing it in
# front. It stands at z = 0 on the lotus's foot; it is entered from behind.
#   viman        the chariot itself, with the reins and the poles
#   swan         one swan without its wings, drawn at x = 0 as it stands in the harness (the game sets one at x -2.3 and 2.3)
#   wing_in, wing_out    its left wing (+x) in two, each drawn round its own joint: the shoulder at SHO, and the wrist at
#                WRI from it; spread level, the feathers trailing back. The game beats them (vehicles.js), and mirrors them
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *

p = Part('viman', near=1.2)
def feet(r, z, n, L=.5, a0=60, a1=100, c0=CREAM, c1=ROSE, w=1.0, nl=3, nw=2, skip=lambda k: False): return petal(L, w * 2 * pi * r / n * 1.25, a0, a1, .22, nl, nw, c0, c1, .55, .8).round(n, r, 0, skip).move(0, 0, z)
fl = lambda q, z: q.map(lambda v: V((v.x, v.y, z)))
# ---- the foot and the lotus ----
p.add(rev([(0, 0), (1.05, 0), (1.22, .06), (1.20, .16), (.95, .24), (.70, .34), (.66, .44), (.85, .52)], 24), 'gold', 40); p.add(feet(1.0, .10, 14, .42, 20, -30, CREAM, ROSE), 'lotus', 70)
p.add(rev([(.8, .48), (1.6, .62), (2.4, .84), (2.85, 1.02), (2.9, 1.14), (2.78, 1.2), (0, 1.2)], 32).tint(lambda v: ROSE), 'lotus', 40)
for num, r, L, W, a0, a1, z, a, c1 in ((14, .95, 2.55, 1.35, 4, 40, .40, 0, ROSE), (14, 1.7, 1.95, 1.45, 14, 66, .62, 12.86, lin((.97, .62, .74))), (16, 2.45, 1.15, 1.15, 28, 84, .88, 0, BLUSH)): p.add(petal(L, W, a0, a1, .22, 6, 4, CREAM, c1, .57, .45, .25).round(num, r, a).move(0, 0, z), 'lotus', 80)
# ---- the deck ----
p.add([disc(2.62, 0, 32, 1.22)], 'gold', 30); p.add([fl(petal(1.35, .66, 0, 0, 0, 5, 2, BLUSH, ROSE, .55, .3).round(12, .55), 1.232), fl(petal(.62, .40, 0, 0, 0, 4, 2, CREAM, BLUSH, .55, .3).round(12, .28, 15), 1.238)], 'lotus'); p.add(disc(.30, 0, 16, 1.243), 'gold'); p.add([disc(2.40, 2.22, 40, 1.232), disc(2.02, 1.97, 40, 1.232)], 'lapis')
# ---- the pillars, the railing (open behind), the arches ----
PR = 2.35; E = 22.5; ap = PR * cd(E); at8 = lambda g: g.move(PR).round(8, 0, E)
p.add(at8(rev([(.15, 1.22), (.16, 1.32), (.09, 1.42), (.075, 1.6), (.085, 2.4), (.125, 2.5), (.085, 2.6), (.075, 3.75), (.13, 3.86), (.10, 3.95), (.20, 4.22), (.21, 4.32), (0, 4.33)], 10)), 'gold', 50); p.add(at8(feet(.09, 3.95, 6, .34, 74, 36, CREAM, ROSE)), 'lotus', 60); p.add(at8(ball(.055, (.115, 0, 2.5), 6, 4)), 'bloom_blue', 80)
def cusp(w, z0, spring, top, H, L=7): a = w / 2; return slab([(a, z0), (a, top), (-a, top), (-a, z0)] + [(-a * .90 * cd(180 * (k + t) / L) * (1 - .14 * (1 - math.sin(pi * t))), spring + H * sd(180 * (k + t) / L) ** .9 * (1 - .14 * (1 - math.sin(pi * t)))) for k in range(L) for t in ((.3, .7, 1) if k < L - 1 else (.3, .7))], -.05, .05)
wd = 2 * PR * sd(E) - .12; p.add(cusp(wd, 3.55, 3.62, 4.42, .62).move(0, -ap).round(8), 'ivory', 25)
p.add([sweep([V((wd * .47 * cd(a), -ap - .06, 3.62 + .66 * sd(a) ** .9)) for a in range(4, 177, 21)], .028, 4).round(8)], 'gold', 80); p.add(petal(.15, .10, 0, 0, 0, 3, 2, BLUSH, ROSE, .5, .4).round(8, .05).rot(x=90).move(wd * .40, -ap - .065, 4.26).round(8), 'lotus'); p.add(petal(.15, .10, 0, 0, 0, 3, 2, BLUSH, ROSE, .5, .4).round(8, .05).rot(x=90).move(-wd * .40, -ap - .065, 4.26).round(8), 'lotus')
open_ = lambda k: k == 4
p.add([g.round(8, 0, 0, open_) for g in (sweep([V((x, -ap, 1.98)) for x in (-wd / 2, wd / 2)], .05, 6), sweep([V((x, -ap, 1.42)) for x in (-wd / 2, wd / 2)], .032, 5))], 'gold', 80)
p.add([sweep(spl([(-wd / 2 + (k + .5) * wd / 4 - .15, -ap, 1.42), (-wd / 2 + (k + .5) * wd / 4 - .17, -ap, 1.72), (-wd / 2 + (k + .5) * wd / 4, -ap, 1.97), (-wd / 2 + (k + .5) * wd / 4 + .17, -ap, 1.72), (-wd / 2 + (k + .5) * wd / 4 + .15, -ap, 1.42)], 9), .020, 4).round(8, 0, 0, open_) for k in range(4)], 'gold', 80)
p.add([ball(.05, (-wd / 2 + (k + .5) * wd / 4, -ap, 1.66), 6, 4).round(8, 0, 0, open_) for k in range(4)], 'bloom_blue', 80)
# ---- the domes: a wide eave, a drum of petals, a lotus dome; and four small ones about it ----
p.add(rev([(0, 4.40), (2.52, 4.40), (3.05, 4.22), (3.08, 4.30), (2.66, 4.50), (2.50, 4.60), (2.50, 4.72), (0, 4.74)], 32), 'ivory', 30); p.add([sweep([V((r * cd(a), r * sd(a), z)) for a in range(0, 361, 12)], w, 5, caps=False) for r, z, w in ((3.07, 4.26, .035), (2.52, 4.66, .045))], 'gold', 80)
p.add(petal(.24, .28, -88, -94, .1, 2, 2, WHITE, WHITE, .4, .95).round(48, 3.05).move(0, 0, 4.25), 'gold', 60); p.add([ball(.035, (3.05 * cd(k * 7.5), 3.05 * sd(k * 7.5), 3.99), 5, 4) for k in range(48)], 'bloom_blue', 80)
p.add(rev([(2.35, 4.7), (2.2, 4.86), (1.9, 5.0), (1.72, 5.12), (1.70, 5.5), (1.82, 5.56), (1.82, 5.62), (0, 5.64)], 32), 'ivory', 35); p.add(feet(2.30, 4.68, 24, .62, 64, 104, CREAM, ROSE, .95, 4), 'lotus', 70)
p.add([box(.07, .06, .36, (1.71, 0, 0), 0, z0=5.13).round(24)] + [sweep([V((1.84 * cd(a), 1.84 * sd(a), 5.59)) for a in range(0, 361, 12)], .035, 5, caps=False)], 'gold', 60)
p.add(onion(1.62, 5.6, 1.75, 40, 20, .08).tint(lambda v: mix(ROSE, CREAM, (v.z - 5.6) / 1.9)), 'lotus', 45); p.add(feet(1.62, 5.56, 20, .62, 66, 102, WHITE, WHITE, .9, 3), 'gold', 60)
p.add(petal(.62, .40, -20, -60, .1, 3, 2, WHITE, WHITE, .4, .6).round(8, .08).move(0, 0, 7.36), 'gold', 70); p.add(kalash(.26, 7.28, 1.12, 12), 'gold', 60)
sm = lambda g: g.move(2.05).round(4, 0, 45); p.add([sm(rev([(.045, 4.8), (.045, 5.3)], 5).move(x, y)) for x in (.17, -.17) for y in (.17, -.17)], 'gold'); p.add(sm(rev([(0, 5.28), (.30, 5.28), (.40, 5.22), (.40, 5.26), (.28, 5.36), (0, 5.37)], 12)), 'ivory', 35); p.add(sm(onion(.27, 5.36, .42, 12)), 'lapis', 60); p.add(sm(kalash(.07, 5.74, .32, 6)), 'gold', 60)
# ---- the swans: carved bodies, necks proud, wings half lifted, feather over feather ----
SH, BL = lin((.80, .86, .98)), lin((.62, .74, .95))
w_ = Part('swan', near=1.0); T = lambda g: g
bd = spl([(0, -2.55, 1.62), (0, -2.95, 1.42), (0, -3.5, 1.24), (0, -4.05, 1.30), (0, -4.42, 1.58), (0, -4.62, 1.98), (0, -4.52, 2.42), (0, -4.42, 2.78), (0, -4.56, 3.06), (0, -4.80, 3.10), (0, -4.98, 3.00)], 27)
def rr(t): b = .50 * math.sin(pi * min(1, (t + .02) / .52)) ** .75 if t < .30 else 0; nk = .13; s = max(b, .50 * math.exp(-((t - .27) / .14) ** 2)); hd = .055 * math.exp(-((t - .92) / .06) ** 2); return (max(nk * (1.25 - .4 * t), s * .92) + hd * .8, max(nk * (1.25 - .4 * t), s) + hd)
w_.add(T(sweep(bd, rr, 12, up=(1, 0, 0), tint=lambda a, t: mix(WHITE, SH, .5 - .5 * cd(a) * 0 - .3 * t))), 'lotus', 80)
w_.add(T(sweep(spl([(0, -4.94, 3.03), (0, -5.12, 2.95), (0, -5.30, 2.82)], 4), lambda t: (.075 * (1 - t * .75), .055 * (1 - t * .75)), 6, up=(1, 0, 0))), 'husk', 70); w_.add([T(ball(.030, (s * .115, -4.86, 3.12), 6, 4)) for s in (1, -1)], 'lapis', 80)
w_.add([T(petal(.26, .10, 60 + 25 * k, 90 + 30 * k, .3, 3, 2, WHITE, WHITE, .5, .5).rot(z=90).move(0, -4.72, 3.18)) for k in range(3)], 'gold', 70)
w_.add(T(sweep([V((.17 * cd(a), -4.60 + .17 * sd(a) * .9, 2.12 + .04 * sd(a))) for a in range(0, 361, 40)], .035, 5, caps=False)), 'gold', 80); w_.add(T(ball(.07, (0, -4.79, 2.06), 6, 5)), 'bloom_gem', 80)
w_.add([T(petal(.62, .20, 24 + 10 * abs(k), 50, .1, 3, 2, WHITE, SH, .6, .6).rot(z=90 + k * 16).move(0, -2.70, 1.60)) for k in (-2, -1, 0, 1, 2)], 'lotus', 60)
# the harness: a saddle-cloth of gold, and the reins to the deck
w_.add(T(sweep([V((.545 * cd(a), -3.42, 1.26 + .545 * sd(a))) for a in range(0, 361, 24)], (.03, .10), 4, up=(0, 1, 0), caps=False)), 'gold', 60)
for sx in (1, -1):
    for s in (1, -1): p.add(sweep(spl([(sx * 2.3 + s * .16, -4.58, 2.10), (sx * 2.2 + s * .28, -3.5, 1.98), (sx * 1.25 + s * .12, -2.0, 1.99)], 7), .020, 4), 'gold', 80)
# ---- a wing: the arm's bones under small coverts, then secondaries from the inner half, long primaries from the hand ----
SHO, WRI = V((.36, -3.95, 1.62)), V((1.15, -.10, .06))
def feather(L, W, at_, yaw, lift, c0, c1, droop=-10, thick=.010):
    """a feather with a shaft, from at_, pointing back (+y) and turned out by yaw; both its faces are drawn"""
    g = petal(L, W, lift, lift + droop, -.10, 6, 4, c0, c1, .70, .55, .2).rot(z=90 - yaw).move(*at_); q = V((sd(yaw), cd(yaw), 0)); return [g, sweep([V(at_) + q * (L * t) + V((0, 0, sd(lift + droop * t * .5) * L * t + .008)) for t in (0, .35, .7, .95)], lambda t: .013 * (1 - .8 * t), 4, tint=lambda a, t: SH)]
def row(p_, num, x0, x1, y0, y1, z, L0, L1, W, yaw0, yaw1, c0, c1, lift=2):
    for k in range(num): t = k / max(1, num - 1); p_.add(feather(L0 + (L1 - L0) * t, W, (x0 + (x1 - x0) * t, y0 + (y1 - y0) * t, z + .006 * k), yaw0 + (yaw1 - yaw0) * t, lift, c0, c1), 'lotus', 70)
arm_ = lambda P, r: sweep(spl(P, 10), lambda t: (r * (1 - .45 * t), r * .62 * (1 - .4 * t)), 8, up=(0, 0, 1), tint=lambda a, t: mix(WHITE, SH, .35 * (1 - sd(a))))
i_ = Part('wing_in', near=.7); i_.add(arm_([(-.10, .06, 0), (.35, -.10, .05), (.80, -.16, .08), tuple(WRI)], .20), 'lotus', 80)
row(i_, 8, .02, 1.12, .06, .02, -.020, .98, 1.16, .30, -6, 6, WHITE, mix(SH, BL, .55)); row(i_, 8, .0, 1.10, .02, -.02, .035, .60, .68, .26, -5, 7, WHITE, mix(SH, BL, .25)); row(i_, 9, .0, 1.12, -.03, -.06, .080, .34, .36, .20, -4, 8, WHITE, SH)
o_ = Part('wing_out', near=.7); o_.add(arm_([(-.06, 0, 0), (.32, -.05, .02), (.66, .02, .02), (.90, .14, .01)], .125), 'lotus', 80)
row(o_, 9, .02, .90, .06, .16, -.018, 1.20, 1.34, .24, 8, 74, WHITE, mix(SH, BL, .75)); row(o_, 8, .0, .82, .02, .10, .028, .66, .60, .22, 8, 66, WHITE, mix(SH, BL, .35)); row(o_, 8, .0, .78, -.03, .06, .062, .34, .30, .17, 8, 60, WHITE, SH)
print('RESULT shoulder', [round(q, 3) for q in SHO], 'wrist', [round(q, 3) for q in WRI])
p.add([sweep(spl([(sx * .75, -2.45, 1.0), (sx * 1.7, -2.95, .72), (sx * 2.3, -3.42, .74)], 6), .055, 6) for sx in (1, -1)], 'gold', 80)
finish('viman_kit', [('wing_in', (-1.5, -3, 3), (.5, .4, 0), 50), ('wing_out', (-1.5, -3, 3), (.6, .4, 0), 50), ('swan', (-4, -9, 3.4), (0, -4, 2), 50), ('viman', (-8, -14, 6), (0, -.8, 3.9), 40), ('viman', (3.6, -10.5, 4), (0, -3.4, 2.2), 38), ('viman', (5, 13, 5), (0, 0, 3.8), 40), ('viman', (0, 9, 3), (0, 0, 2.9), 40)])
