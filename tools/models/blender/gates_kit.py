# The water gates north of the village (js/life/questFish.js): old carved stone, timber bound in iron. Z up, metres; a gate
# stands across the water, which runs along y. The game moves the leaf (up when it is open) and turns the wheel.
#   gate_frame   two pillars, the lintel over them, the sill, and the walls that hold the banks
#   gate_leaf    the board that shuts the water off, drawn round its own middle, with the two screws that lift it
#   wheel_post   the pillar a gate stone turns on (the wheel's middle is at z = 1.35)
#   wheel        the gate stone: a lotus wheel with eight handles
#   tank         the tank's rim, 7 across inside, its lamps, and the cow's mouth the channel comes in by (at y = +)
#   curb         one stone of the channel's edge, 1 long (along y)
#   crop         one tuft of millet
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
random.seed(4); U = random.uniform
MAT.update({'sandstone': ((.80, .69, .53), 0, .85, None), 'sandstone_dark': ((.62, .52, .40), 0, .9, None), 'leaf_crop': ((1, 1, 1), 0, .7, None), 'wood_old': ((.42, .27, .16), 0, .8, None)})
def lotus(r, n=8, z=0, h=.05): return [petal(r, r * .62, 24, 4, .3, 5, 4, WHITE, WHITE, .55, .4).round(n, r * .12).move(0, 0, z), petal(r * .6, r * .42, 40, 10, .3, 4, 2, WHITE, WHITE, .55, .4).round(n, r * .08, 180 / n).move(0, 0, z + .01), ball(r * .2, (0, 0, z + h * .4), 10, 6, (1, 1, .6))]
face = lambda gs, x, y, z, s: [g.rot(x=90 * s).move(x, y, z) for g in gs]  # laid on an upright face looking along -y (s 1) or +y

# ---- the frame ----
f = Part('gate_frame', near=.6)
for s in (1, -1):
    x = s * 1.12; f.add(box(.62, .78, .34, (x, 0, 0), .05, z0=-.35), 'sandstone_dark'); f.add(box(.54, .68, .16, (x, 0, 0), .04, z0=-.02), 'sandstone')
    f.add(rev([(.25, .14), (.25, .62), (.29, .66), (.29, .74), (.22, .80), (.205, 1.55), (.25, 1.60), (.25, 1.68), (.20, 1.74), (.22, 1.92), (.30, 2.04), (.31, 2.12), (0, 2.12)], 16, lambda a, k: 1 - (.05 * abs(sd(a * 4)) if k in (4, 5) else 0)).move(x), 'sandstone', 40)
    f.add(box(.70, .72, .20, (x, 0, 0), .04, z0=2.10), 'sandstone_dark')
    for y in (1, -1):
        f.add(face(lotus(.17, 8), x, -y * .245, .40, y), 'sandstone', 50)
        # the walls that open out from the pillars and hold the banks
        w = [box(.30, .58, .50 - .10 * k, (0, 0, 0), .04, z0=-.35).move(s * (1.14 + .16 * k), -y * (.62 + .55 * k), 0).move(0, 0, 0) for k in range(3)]; f.add(w, 'sandstone_dark'); f.add([box(.38, .60, .09, (0, 0, 0), .025, z0=.15 - .10 * k).move(s * (1.14 + .16 * k), -y * (.62 + .55 * k), 0) for k in range(3)], 'sandstone')
    f.add(box(.10, .10, 2.0, (s * .90, .19, 0), .01, z0=0), 'sandstone_dark'); f.add(box(.10, .10, 2.0, (s * .90, -.19, 0), .01, z0=0), 'sandstone_dark')  # the grooves the leaf slides in
f.add(box(2.0, .8, .22, (0, 0, 0), .04, z0=-.25), 'sandstone_dark')
f.add(box(3.20, .60, .30, (0, 0, 0), .05, z0=2.30), 'sandstone'); f.add(box(3.36, .72, .10, (0, 0, 0), .03, z0=2.58), 'sandstone_dark')
f.add([box(.12, .66, .09, (x * .27, 0, 0), .02, z0=2.22) for x in range(-5, 6)], 'sandstone_dark')
for y in (1, -1):
    f.add(face(lotus(.16, 8), 0, -y * .30, 2.45, y), 'sandstone', 50); f.add([ball(.045, (x * .20, -y * .30, 2.45), 7, 5, (1, .6, 1)) for x in range(-6, 7) if abs(x) > 1], 'sandstone', 60)
# a gable of carved stone with a niche, and a pot of gold on it
f.add(slab([(-1.0, 2.67), (1.0, 2.67), (.86, 2.80), (.62, 2.84), (.52, 3.02), (.28, 3.10), (.18, 3.28), (0, 3.34), (-.18, 3.28), (-.28, 3.10), (-.52, 3.02), (-.62, 2.84), (-.86, 2.80)], -.17, .17), 'sandstone', 30)
f.add([g.scale(1, 1, 1) for y in (1, -1) for g in face(lotus(.21, 10), 0, -y * .17, 2.94, y)], 'sandstone_dark', 50); f.add(kalash(.13, 3.30, .42, 12), 'gold', 60)
for s in (1, -1): f.add(kalash(.10, 2.67, .30, 10).move(s * 1.42), 'gold', 60); f.add(sweep([V((s * 1.62 + .08 * s * cd(a), 0, 2.44 + .16 * sd(a))) for a in range(-90, 271, 24)], .035, 6, caps=False), 'iron', 80)  # rings at the ends, where the rope is tied

# ---- the leaf ----
l = Part('gate_leaf', near=.4); l.add([box(.272, .13, 1.0, (-.70 + k * .28, U(-.006, .006), 0), .018).tint(mix(WHITE, (.62, .60, .58), U(0, 1))) for k in range(6)], 'wood_old', 30)
l.add([box(1.70, .17, .10, (0, 0, z), .015) for z in (-.36, .34)], 'iron', 30); l.add([ball(.028, (-.70 + k * .28, y * .088, z), 6, 4) for k in range(6) for y in (1, -1) for z in (-.36, .34)], 'iron', 80)
for y in (1, -1): l.add(face(lotus(.23, 8), 0, -y * .072, 0, y), 'gold', 50)
for s in (1, -1): l.add(sweep([V((s * .52, 0, z / 40 * 1.75 + .45)) for z in range(41)], lambda t: .036 + .010 * math.sin(t * 40 * pi * .9), 7), 'iron', 80); l.add(ball(.075, (s * .52, 0, 2.24), 9, 6), 'iron', 80)

# ---- the gate stone ----
p = Part('wheel_post', near=.5); p.add(box(1.0, 1.0, .30, (0, 0, 0), .05, z0=-.25), 'sandstone_dark'); p.add(box(.80, .80, .14, (0, 0, 0), .04, z0=.05), 'sandstone')
p.add(rev([(.33, .18), (.33, .30), (.24, .40), (.20, .52), (.20, .86), (.25, .92), (.25, .98), (.18, 1.04), (.30, 1.16), (.32, 1.20), (0, 1.20)], 16, lambda a, k: 1 - (.07 * abs(sd(a * 4)) if k in (3, 4) else 0)), 'sandstone', 40); p.add([petal(.20, .19, 80, 40, .4, 4, 2, WHITE, WHITE, .5, .8).round(8, .19).move(0, 0, 1.0)], 'sandstone', 60)
w = Part('wheel', near=.4); w.add(rev([(.20, -.10), (.60, -.10), (.66, -.06), (.66, .06), (.60, .11), (.50, .11), (.47, .075), (.20, .075), (0, .075)], 32), 'sandstone', 35); w.add(lotus(.44, 10, .078, .1), 'sandstone', 50); w.add(kalash(.10, .10, .26, 10), 'gold', 60)
w.add([ball(.028, (.55 * cd(a), .55 * sd(a), .115), 7, 5, (1, 1, .6)) for a in range(0, 360, 15)], 'sandstone', 70)
for k in range(8): w.add(sweep([V((r, 0, 0)) for r in (.60, .72, .86, .98, 1.04)], [.045, .034, .046, .056, .03], 8).rot(z=k * 45), 'wood_old', 60); w.add(sweep([V((.67, 0, 0)), V((.71, 0, 0))], .056, 8).rot(z=k * 45), 'iron', 60)

# ---- the tank ----
T = Part('tank', near=.8); n = 24
def arc(r0, r1, z0, z1, a0, a1, b=.03):  # one stone of a round course
    m = 4; o = [(r0, z0), (r1, z0), (r1, z1 - b), (r1 - b, z1), (r0 + b, z1), (r0, z1 - b)]; k = len(o); v = [V((r * cd(a0 + (a1 - a0) * i / m), r * sd(a0 + (a1 - a0) * i / m), z)) for i in range(m + 1) for r, z in o]
    return Geo(v, [(i * k + q, (i + 1) * k + q, (i + 1) * k + (q + 1) % k, i * k + (q + 1) % k) for i in range(m) for q in range(k)] + [tuple(range(k)), tuple(m * k + q for q in range(k))[::-1]])
gapd = 1.0
for k in range(n):
    a = k * 360 / n; e = 360 / n - gapd * .6
    if abs(((a + e / 2) - 90 + 180) % 360 - 180) > 12: T.add(arc(3.5, 4.15, -.7, .46 + U(-.012, .012), a, a + e).tint(mix(WHITE, (.80, .78, .76), U(0, 1))), 'sandstone', 30)
    T.add(arc(4.1, 4.75, -.8, .22 + U(-.01, .01), a + 7.5, a + 7.5 + e).tint(mix(WHITE, (.80, .78, .76), U(0, 1))), 'sandstone_dark', 30)
    if k % 2 and abs(((a) - 90 + 180) % 360 - 180) > 16: T.add([g.move(3.82, 0, .46).rot(z=a + e / 2) for g in lotus(.20, 8)], 'sandstone', 50)
for a in (45, 135, 225, 315):  # lamp pillars at the four quarters
    q = lambda g: g.move(4.42).rot(z=a); T.add(q(box(.62, .62, .5, (0, 0, 0), .05, z0=-.1)), 'sandstone_dark'); T.add(q(rev([(.22, .4), (.22, .52), (.14, .60), (.13, 1.05), (.19, 1.12), (.27, 1.20), (.27, 1.26), (.16, 1.22), (0, 1.20)], 14)), 'sandstone', 40)
    T.add(q(ball(.055, (0, 0, 1.31), 8, 7, (1, 1, 1.9))), 'bloom_flame', 80)
# the cow's mouth
G = lambda g: g.move(0, 3.72, .42); T.add(box(1.7, .9, .9, (0, 3.85, 0), .06, z0=-.62), 'sandstone'); T.add(G(sweep(spl([(0, .30, .34), (0, -.05, .36), (0, -.42, .22), (0, -.78, .06), (0, -.92, .02)], 18), lambda t: [(.27, .28), (.29, .28), (.23, .23), (.17, .16), (.17, .15)][min(4, int(t * 4.99))], 14, up=(0, 0, 1))), 'sandstone', 60)
for s in (1, -1): T.add(G(sweep(spl([(s * .16, .10, .58), (s * .34, .06, .72), (s * .36, 0, .92), (s * .22, -.03, 1.02)], 12), lambda t: .07 * (1 - .8 * t) + .008, 8)), 'sandstone_dark', 60); T.add(G(petal(.34, .19, 10, -20, .5, 5, 3, WHITE, WHITE, .5, .4).rot(z=0 if s > 0 else 180).move(s * .24, .04, .44)), 'sandstone', 60); T.add(G(ball(.05, (s * .225, -.30, .38), 9, 7)), 'sandstone_dark', 70); T.add(G(ball(.028, (s * .07, -.915, .10), 6, 5)), 'sandstone_dark', 70)
T.add(G(sweep([V((.30 * cd(a), .02 + .06 * sd(a), .36 + .31 * sd(a))) for a in range(0, 361, 20)], .035, 6, caps=False)), 'gold', 80)

c = Part('curb', near=.3); c.add(box(.34, .94, .52, (0, 0, 0), .05, z0=-.28), 'sandstone', 30); c.add(box(.30, .02, .4, (0, .48, 0), 0, z0=-.28), 'sandstone_dark')
k_ = Part('crop', near=.3, dark=.5); G0, G1, EAR = lin((.20, .42, .12)), lin((.56, .72, .24)), lin((.84, .62, .22))
for j in range(5):
    a = j * 137.5; o = V((.09 * cd(a), .09 * sd(a), 0)); H = U(.78, 1.05); lean = V((cd(a) * .16, sd(a) * .16, 0)); top = o + lean + V((0, 0, H)); k_.add(sweep(spl([tuple(o), tuple(o + lean * .3 + V((0, 0, H * .6))), tuple(top)], 6), .011, 4, tint=lambda a_, t: mix(G0, G1, t)), 'leaf_crop', 80)
    k_.add([petal(U(.34, .50), .050, 62, -35, .3, 5, 2, G0, G1, .3, .7).rot(z=a + 70 * i).move(*(o + lean * (.2 * i) + V((0, 0, H * (.18 + .2 * i))))) for i in range(3)], 'leaf_crop', 70); k_.add(sweep([top - V((0, 0, .02)), top + V((0, 0, .06)), top + lean * .2 + V((0, 0, .14)), top + lean * .5 + V((0, 0, .19))], [.012, .034, .032, .008], 6, tint=lambda a_, t: mix(EAR, lin((.62, .34, .10)), .5 + .5 * math.sin(t * 30 + a_))), 'leaf_crop', 70)
finish('gates_kit', [('gate_frame+gate_leaf', (-3.6, -6.4, 2.6), (0, 0, 1.55), 46), ('wheel_post', (-1.4, -3.6, 1.8), (0, 0, .6), 46), ('wheel', (-.8, -2.6, 2.0), (0, 0, 0), 46), ('tank', (-7, -9, 7), (0, 0, 0), 42), ('tank', (1.4, -1.6, 2.2), (0, 3.8, .7), 34), ('crop', (-.6, -2.6, 1), (0, 0, .5), 50)], (560, 520))
