# The beasts of the ocean (js/life/skysea.js), facing -y (the game's +z), their middle at the origin. Each is a body and a
# jaw; the jaw is drawn round its own hinge. The body bends as it swims in the game (a shader), so it is one long piece.
#   makara          as it is carved on the temples: a crocodile's jaws, a trunk curled over them, tusks, a ram's horns, a
#                   lion's forelegs, a scaled fish's body in a collar of petals, its tail breaking into scrolls
#   makara_jaw      hinge at y = -1.7, z = -0.1
#   timingila       the fish that swallows whales: a mountain of plated hide, spines down its back, long fins
#   timingila_jaw   hinge at y = -2.2, z = -0.7
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
random.seed(5)
MAT.update({'pearl': ((.96, .97, .98), 0, .3, None), 'hide': ((1, 1, 1), 0, .42, None), 'fin': ((1, 1, 1), 0, .5, None), 'maw': ((1, 1, 1), 0, .35, None)})
def at(vals, t): x = max(0, min(1, t)) * (len(vals) - 1); i = min(int(x), len(vals) - 2); u = x - i; u = u * u * (3 - 2 * u); a, b = vals[i], vals[i + 1]; return tuple(p + (q - p) * u for p, q in zip(a, b)) if isinstance(a, tuple) else a + (b - a) * u
def tooth(p, d, L, r, m='ivory', bend=None): p, d = V(p), V(d).normalized(); b = V(bend or (0, 0, 0)); return sweep([p + d * L * t + b * t * t for t in (0, .34, .68, 1)], lambda t: max(.004, r * (1 - t ** 1.4)), 6)
def fan(root, dirs, lens, c0, c1, c2, wave=.05, nu=3):  # a fin stretched on spines: root points, the way and length of each
    n = len(dirs); R_ = lambda a: V(root(a)); v, c, f = [], [], []; rows = 7
    for k in range((n - 1) * nu + 1):
        u = k / ((n - 1) * nu); i = min(int(k / nu), n - 2); w = k / nu - i; d = V(dirs[i]).normalized().lerp(V(dirs[i + 1]).normalized(), w).normalized(); L = (lens[i] * (1 - w) + lens[i + 1] * w) * (1 - .16 * math.sin(pi * w)); s = d.cross(V((0, 0, 1)) if abs(d.z) < .9 else V((0, 1, 0))).normalized()
        for r in range(rows + 1): t = r / rows; v.append(R_(u) + d * L * t + s * wave * L * (math.cos(w * 2 * pi) * .35 * t + t * t * .8)); c.append(mix(mix(c0, c1, t * 1.2), c2, (.5 + .5 * math.cos(w * 2 * pi)) * .55 + max(0, t - .8) * 2))
    for k in range((n - 1) * nu):
        for r in range(rows): q = k * (rows + 1) + r; f.append((q, q + 1, q + rows + 2, q + rows + 1))
    return Geo(v, f, c, sheet=True)
mir = lambda g: g.scale(-1, 1, 1)
both = lambda g: [g, mir(g)]

# ======================================== the makara ========================================
TEAL, DEEP, SEA, BELLY, CORAL_, SAND = lin((.13, .55, .52)), lin((.05, .24, .30)), lin((.30, .74, .60)), lin((.96, .88, .66)), lin((.86, .32, .26)), lin((.90, .70, .34))
def scaled(back, deep, belly):
    def f(a, t): u = sd(a); return mix(mix(back, deep, max(0, u) ** 1.4 * .9), belly, max(0, -u * 1.3 + .05) ** .8)
    return f
m = Part('makara', near=.9); N_ = 46
SP = spl([(0, -2.1, .28), (0, -1.1, .34), (0, .2, .26), (0, 1.6, .06), (0, 3.0, -.06), (0, 4.4, .10), (0, 5.5, .52), (0, 6.25, 1.25), (0, 6.30, 2.05), (0, 5.80, 2.42), (0, 5.42, 2.10), (0, 5.62, 1.84)], N_)
RD = [(.92, .86), (1.20, 1.10), (1.34, 1.18), (1.20, 1.04), (.94, .84), (.68, .64), (.48, .47), (.36, .36), (.27, .27), (.20, .20), (.14, .14), (.05, .05)]
m.add(sweep(SP, lambda t: at(RD, t), 18, up=None, skin=(16, .30), tint=scaled(TEAL, DEEP, BELLY)), 'pearl', 70)
def onback(t, a=90): k = t * (N_ - 1); i = min(int(k), N_ - 2); p = SP[i].lerp(SP[i + 1], k - i); d = (SP[i + 1] - SP[i]).normalized(); up_ = V((1, 0, 0)).cross(d); up_ = up_ if up_.z > 0 or i > 28 else -up_; r = at(RD, t); return p + V((1, 0, 0)) * r[0] * cd(a) + up_ * r[1] * sd(a), d, up_
for k in range(17):  # the crest, leaf over leaf
    t = .10 + k * .046; p, d, u = onback(t); L = .95 * math.sin(pi * min(1, .18 + k / 17)) + .15; g = petal(L, L * .55, 62, 24, .02, 5, 2, SEA, SAND, .45, .5).rot(z=90); m.add(g.move(*(p - u * .06)), 'fin', 60)
for a, n in ((55, 11), (125, 11)):  # a line of gold studs down each side of the crest
    m.add([ball(.075, onback(.10 + k * .062, a)[0], 7, 5) for k in range(n)], 'gold', 80)
m.add([petal(.95, .62, 18, 52, .25, 5, 4, BELLY, CORAL_, .55, .6).rot(x=90).move(0, 0, 1.0).rot(y=k * 30) .scale(1.02, 1, .92).map(lambda p: V((p.x, -p.y, p.z))).move(0, -1.35, .32) for k in range(12)], 'fin', 60)  # the collar of petals
m.add(sweep([V((1.14 * cd(a), -1.42, .32 + 1.05 * sd(a))) for a in range(0, 361, 18)], .10, 7, caps=False), 'gold', 70)
# the tail's scrolls
p, d, u = onback(.70); m.add([petal(1.5 - .12 * abs(k), .62, 0, 60 + 8 * abs(k), .18, 7, 3, TEAL, SAND, .5, .4).rot(z=90 + k * 24, x=0).rot(x=38).move(0, 5.9, .9) for k in range(-3, 4)], 'fin', 60)
m.add([g for s in (1, -1) for g in (sweep(spl([(s * .1, 6.1, 1.1), (s * .8, 6.7, 1.0), (s * 1.3, 6.6, 1.6), (s * 1.0, 6.3, 2.0), (s * .72, 6.4, 1.7), (s * .92, 6.5, 1.55)], 16), lambda t: .17 * (1 - t * .8), 7),)], 'gold', 80)
for s in (1, -1):  # fins behind the forelegs, and by the hips
    m.add(fan(lambda a, s=s: (s * 1.18, .15 + a * .85, .05 - a * .1), [(s * 1, .5, .15), (s * 1, .8, -.05), (s * .9, 1.2, -.25), (s * .55, 1.5, -.4)], [2.0, 2.05, 1.75, 1.2], SEA, TEAL, SAND), 'fin', 60)
    m.add(fan(lambda a, s=s: (s * .70, 3.0 + a * .5, -.15), [(s * 1, .7, -.1), (s * .9, 1.1, -.3), (s * .5, 1.4, -.5)], [1.1, 1.1, .8], SEA, TEAL, SAND), 'fin', 60)
    leg = spl([(s * .85, -.9, -.2), (s * 1.42, -1.05, -.55), (s * 1.50, -1.45, -1.20), (s * 1.44, -1.95, -1.50)], 12); m.add(sweep(leg, lambda t: at([.46, .36, .22, .20, .17], t), 10, skin=(6, .24), tint=lambda a, t: mix(TEAL, DEEP, .2 + .5 * t)), 'pearl', 70); m.add(ball(.25, (s * 1.44, -2.02, -1.52), 9, 6, (1, 1.2, .75)).tint(DEEP), 'hide', 70)
    m.add([tooth((s * 1.44 + (k - 1) * .15, -2.22, -1.55), ((k - 1) * .25, -1, -.25), .36, .075, bend=(0, 0, -.12)) for k in range(3)], 'ivory', 60); m.add(sweep([V((s * 1.47 + .27 * cd(a), -1.42 + .10 * sd(a), -1.10 + .24 * sd(a))) for a in range(0, 361, 30)], .055, 6, caps=False), 'gold', 80)
# the head: a skull, the upper jaw, and the trunk that curls back over it
HP = spl([(0, -1.7, .52), (0, -2.5, .72), (0, -3.3, .62), (0, -4.1, .56), (0, -4.75, .78), (0, -5.02, 1.32), (0, -4.78, 1.86), (0, -4.30, 1.92), (0, -4.10, 1.58), (0, -4.32, 1.42)], 40); HR = [(1.00, .92), (1.02, .84), (.80, .60), (.62, .46), (.46, .40), (.34, .33), (.26, .26), (.20, .20), (.14, .14), (.06, .06)]
def snout(a, t): lowr = max(0, -sd(a)); f = max(0, min(1, (t - .10) / .1)) * max(0, min(1, (.50 - t) / .08)); return (1 - .62 * lowr * f) * (1 + (.045 * math.sin(t * 150) if t > .42 else 0))
m.add(sweep(HP, lambda t: at(HR, t), 18, shape=snout, tint=lambda a, t: mix(mix(TEAL, DEEP, .15 + .55 * max(0, sd(a)) + .25 * (t > .45) * (.5 + .5 * math.sin(t * 150))), mix(CORAL_, DEEP, .25) if .12 < t < .47 else BELLY if t < .2 else SEA, max(0, -sd(a) * 1.6 - .25) * (1 if t < .5 else .7))), 'hide', 60)
def lipat(t, s): k = t * 39; i = min(int(k), 38); p = HP[i].lerp(HP[i + 1], k - i); r = at(HR, t); a = -16; q = snout(a, t); return V((s * r[0] * q * cd(a), p.y, p.z + r[1] * q * sd(a)))
for s in (1, -1):
    m.add(ball(.24, (s * .66, -2.52, 1.10), 12, 8), 'bloom_eye', 80); m.add(ball(.10, (s * .80, -2.70, 1.14), 8, 6).tint(lin((.05, .03, .02))), 'hide', 80)
    m.add(sweep(spl([(s * .40, -2.95, 1.12), (s * .66, -2.80, 1.42), (s * .92, -2.42, 1.42), (s * 1.00, -2.05, 1.18), (s * 1.18, -1.80, 1.30), (s * 1.16, -1.62, 1.52), (s * 1.00, -1.72, 1.56)], 20), lambda t: .11 * (1 - t * .55), 7), 'gold', 80)  # the brow, ending in a scroll
    m.add(sweep(spl([(s * .55, -1.75, 1.22), (s * 1.00, -1.25, 1.75), (s * 1.42, -.85, 1.60), (s * 1.50, -1.05, 1.02), (s * 1.38, -1.60, .90), (s * 1.42, -1.95, 1.20), (s * 1.56, -1.92, 1.52)], 30), lambda t: .25 * (1 - t * .92) * (1 + .10 * math.sin(t * 130)) + .01, 9, tint=lambda a, t: mix(mix(lin((.42, .30, .20)), BELLY, t ** .8), lin((.25, .17, .12)), .5 + .5 * math.sin(t * 130))), 'hide', 60)  # the horn
    m.add(petal(.95, .52, 20, -10, .5, 6, 4, CORAL_, TEAL, .5, .35).rot(z=(40 if s > 0 else 140)).move(s * .92, -1.72, .78), 'fin', 70)  # the ear
    m.add(tooth((s * .56, -3.65, .38), (s * .55, -.65, .15), 1.15, .15, bend=(s * .05, -.15, .85)), 'ivory', 70)  # the tusk
    m.add([tooth(lipat(.15 + k * .032, s) * 1 + V((-s * .05, 0, .06)), (s * .10, -.05, -1), .40 + .14 * (k in (2, 6)), .085) for k in range(10)], 'ivory', 60)
    m.add(sweep([lipat(.11 + k * .031, s) + V((0, 0, .09)) for k in range(12)], .055, 6), 'gold', 80)
    m.add(ball(.075, (s * .20, -4.62, 1.02), 7, 5).tint(DEEP), 'hide', 80)
m.add([ball(.11 - .008 * k, (0, -2.45 - .24 * k, 1.56 - .085 * k - (.03 * k * k * .25)), 8, 6) for k in range(6)], 'bloom_blue', 80)
j = Part('makara_jaw', near=.6)
JP = [V((0, .25 - 2.95 * t, -.02 - .32 * math.sin(pi * t * .85))) for t in (k / 13 for k in range(14))]
j.add(sweep(JP, lambda t: (at([.86, .78, .60, .42, .20], t), at([.46, .40, .32, .26, .14], t)), 16, up=(0, 0, 1), shape=lambda a, t: 1 - .72 * max(0, sd(a)), tint=lambda a, t: mix(BELLY, mix(CORAL_, (.2, .02, .02), .25), max(0, sd(a) * 2.2 - .2)) if sd(a) > 0 else mix(TEAL, BELLY, -sd(a) * 1.2)), 'hide', 60)
j.add(sweep(spl([(0, .1, .02), (0, -.9, .06), (0, -1.8, .02), (0, -2.35, .16)], 10), lambda t: (.36 - .20 * t, .10 - .05 * t), 10, up=(0, 0, 1)).tint(CORAL_), 'maw', 70)
for s in (1, -1): j.add([tooth((s * at([.78, .72, .58, .42, .26], k / 9), -.75 - k * .19, -.02 - .05 * math.sin(k * .4)), (s * .14, -.05, 1), .30 + .12 * (k in (4, 8)), .08) for k in range(10)], 'ivory', 60)
j.add([petal(.62, .30, -70, -40, .2, 4, 2, SAND, CORAL_, .5, .5).rot(z=-90).move(x, -1.4 - .35 * (abs(x) < .1), -.32) for x in (-.36, 0, .36)], 'fin', 60)  # the beard under its chin

# ======================================== the timingila ========================================
INK, SLATE, PALE, PLATE, GUM = lin((.045, .10, .20)), lin((.14, .27, .45)), lin((.78, .84, .86)), lin((.30, .44, .58)), lin((.45, .10, .14))
w = Part('timingila', near=1.8); NT = 54
TP = spl([(0, -6.4, .55), (0, -5.4, .75), (0, -4.0, .72), (0, -2.4, .50), (0, -.6, .28), (0, 1.4, .10), (0, 3.4, 0), (0, 5.4, .06), (0, 7.2, .22), (0, 8.6, .36)], NT)
TR = [(1.10, .70), (1.95, 1.25), (2.45, 1.75), (2.75, 2.25), (2.75, 2.45), (2.35, 2.15), (1.72, 1.62), (1.08, 1.12), (.52, .80), (.26, .52)]
def head(a, t): lowr = max(0, -sd(a)); f = max(0, min(1, (.46 - t) / .10)); return (1 - .80 * lowr ** .8 * f) * (1 + .018 * math.sin(a * .3) * (t > .3))
w.add(sweep(TP, lambda t: at(TR, t), 26, up=(0, 0, 1), shape=head, tint=lambda a, t: mix(mix(SLATE, INK, max(0, sd(a)) ** 1.2), mix(GUM, INK, .25) if t < .36 else PALE, max(0, min(1, -sd(a) * 2.2 - .25)))), 'hide', 60)
def skinat(t, a): k = t * (NT - 1); i = min(int(k), NT - 2); p = TP[i].lerp(TP[i + 1], k - i); r = at(TR, t); m_ = head(a, t); return p + V((r[0] * m_ * cd(a), 0, r[1] * m_ * sd(a))), V((cd(a) / r[0], 0, sd(a) / r[1])).normalized()
for row in range(17):  # plates of horn, row behind row, over its back
    t = .10 + row * .046
    for q in range(-3, 4):
        a = 90 + q * (19 - row * .15) + (9 if row % 2 else 0); p, n = skinat(t, a); W_ = at(TR, t)[0] * .40; L = .92 - .02 * row; x = n.cross(V((0, -1, 0))).normalized(); y = V((0, 1, 0)); g = petal(L, W_, 16, 3, .10, 4, 3, INK, PLATE, .55, .75, .3); w.add(g.map(lambda v: p - n * .05 - y * .3 + y * v.x + x * v.y + n * v.z), 'hide', 50)
for k in range(13):  # the spines down its back
    t = .20 + k * .055; p, n = skinat(t, 90); L = 1.35 * math.sin(pi * min(1, .22 + k / 14)) + .2; w.add(tooth(p - V((0, 0, .15)), (0, .75, 1), L, .20, bend=(0, L * .35, 0)).tint(lambda v: mix(PLATE, PALE, (v.z - p.z) / L)), 'hide', 50)
for s in (1, -1):
    w.add(fan(lambda a, s=s: (s * 2.45, -1.9 + a * 1.5, -.55 - a * .2), [(s * 1, .35, -.25), (s * 1, .65, -.30), (s * 1, 1.05, -.35), (s * .7, 1.5, -.4), (s * .4, 1.6, -.4)], [4.4, 4.3, 3.5, 2.5, 1.6], INK, SLATE, PLATE, .06), 'fin', 60)
    w.add(fan(lambda a, s=s: (s * 1.35, 4.2 + a * .8, -.35), [(s * 1, .7, -.3), (s * .8, 1.2, -.4), (s * .4, 1.5, -.4)], [1.8, 1.7, 1.2], INK, SLATE, PLATE), 'fin', 60)
    w.add(ball(.34, (s * 2.12, -3.55, .72), 12, 8), 'bloom_eye', 80); w.add(ball(.15, (s * 2.36, -3.72, .74), 8, 6).tint((.01, .005, .005)), 'hide', 80)
    w.add(sweep(spl([(s * 1.70, -4.25, 1.05), (s * 2.18, -3.85, 1.22), (s * 2.46, -3.35, 1.10), (s * 2.58, -2.80, .78)], 12), lambda t: .24 * math.sin(pi * (.15 + .75 * t)) + .04, 8).tint(INK), 'hide', 70)  # the brow
    w.add([tooth(skinat(.008 + (k / 14) ** 1.35 * .33, -10 if s > 0 else 190)[0] + V((-s * .10, .10, .12)), (s * .06, 0, -1), .62 + .26 * (k % 4 == 1), .15, bend=(0, .12, 0)) for k in range(15)] + ([tooth((x, -6.36, .42), (0, -.1, -1), .5, .13) for x in (-.62, -.21, .21, .62)] if s > 0 else []), 'ivory', 60)
    w.add([sweep([V((s * (2.70 - .02 * k), -.95 + .32 * k + .10 * u * u, .55 - u * .55)) for u in (q / 6 - .1 for q in range(9))], .06, 5).tint(INK) for k in range(4)], 'hide', 70)  # the gills
w.add(fan(lambda a: (0, 8.35 + a * .25, .15 + a * .45), [(0, .55, -1), (0, 1, -.75), (0, 1, -.25), (0, .8, .1), (0, 1, .45), (0, 1, .95), (0, .5, 1.2)], [2.6, 2.6, 1.7, 1.2, 1.9, 3.0, 3.1], INK, SLATE, PLATE, .03), 'fin', 60)
w.add([ball(random.uniform(.09, .19), skinat(random.uniform(.08, .8), random.uniform(-10, 60) if random.random() < .5 else random.uniform(120, 190))[0], 7, 4, (1, 1, .7)).tint(mix(PALE, SAND, .5)) for k in range(46)], 'hide', 70)  # barnacles
k_ = Part('timingila_jaw', near=1.2)
def scoop(u, v, out=1.):  # u along from the hinge to the chin, v round from one side to the other, under
    y = .55 - 4.95 * u; W_ = at([2.62, 2.60, 2.35, 1.85, 1.0], u) * out; H_ = at([1.75, 1.70, 1.40, .98, .45], u) * out; a = pi * v; return V((W_ * math.cos(a), y - .25 * math.sin(a) * (u > .9), -H_ * math.sin(a) + .30 * u + .12))
k_.add(grid(lambda u, v: scoop(u, v, 1 + .018 * math.sin(v * pi * 22)), 18, 44, lambda u, v: mix(mix(SLATE, PALE, math.sin(pi * v) * 1.5), INK, .30 * (.5 + .5 * math.cos(v * pi * 22)))), 'hide', 40)
k_.add(grid(lambda u, v: scoop(u, 1 - v, .90) + V((0, .05, .04)), 14, 18, lambda u, v: mix(GUM, (.05, .01, .02), .55 * math.sin(pi * v) + .2)), 'maw', 60)
rim = [scoop(u / 16, 0, .95) for u in range(17)]; k_.add([sweep([V((p.x * s, p.y, p.z)) for p in rim], .14, 7).tint(mix(SLATE, GUM, .4)) for s in (1, -1)], 'hide', 70); k_.add(sweep([scoop(1, v / 10, .97) for v in range(11)], .15, 7).tint(SLATE), 'hide', 70)
for s in (1, -1): k_.add([tooth((lambda p: (p.x * s, p.y, p.z))(scoop(.16 + k * .062, 0, .95)), (s * .05, 0, 1), .50 + .25 * (k % 4 == 2), .13, bend=(0, .1, 0)) for k in range(14)], 'ivory', 60)
k_.add(sweep(spl([(0, .3, -.75), (0, -1.4, -.55), (0, -2.8, -.35), (0, -3.6, -.05)], 12), lambda t: (1.05 - .55 * t, .22 - .08 * t), 12, up=(0, 0, 1)).tint(lin((.62, .20, .24))), 'maw', 70)
finish('sea_monsters', [('makara', (-8.5, -8.5, 4), (0, .3, .4), 44), ('makara', (-3.2, -9.5, 2.2), (0, -2.8, .7), 60), ('timingila', (-13, -13, 5), (0, .6, .2), 44), ('timingila', (-3.5, -15, 1), (0, -3, .3), 52), ('makara_jaw', (-3, -4.6, 2), (0, -1.2, 0), 50), ('timingila_jaw', (-5, -9.6, 4), (0, -2, -.4), 50)])
