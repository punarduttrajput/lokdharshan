# Karkotaka, the naga in the fire (js/life/questFire.js): a great cobra of dark emerald, his belly in plates of old gold, a
# jewel on his brow. Facing -y (the game's +z), standing on z = 0, 4.2 tall.
#   naga_coil   three turns of his body on the ground, the tail lying out from under them
#   naga_neck   from the coils up: the neck, the spread hood, the head; drawn round its own foot, NECK, so it can sway
#   naga_tongue drawn round its root, so it can flick
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
MAT.update({'pearl': ((1, 1, 1), 0, .34, None), 'hide': ((1, 1, 1), 0, .4, None), 'bloom_jewel': ((.62, .93, 1), 0, .08, (.30, .72, .85))})
NECK = V((0, .30, .95))
JADE, NIGHT, MOSS, GOLD_, CREAM_, DARK = lin((.10, .40, .30)), lin((.03, .15, .16)), lin((.36, .56, .24)), lin((.88, .66, .26)), lin((.95, .86, .60)), lin((.10, .07, .05))
def at(vals, t): x = max(0, min(1, t)) * (len(vals) - 1); i = min(int(x), len(vals) - 2); u = x - i; u = u * u * (3 - 2 * u); a, b = vals[i], vals[i + 1]; return tuple(p + (q - p) * u for p, q in zip(a, b)) if isinstance(a, tuple) else a + (b - a) * u
# his back: dark, crossed by bands of moss and gold like a krait's
def back(s): b = s % 1; return mix(mix(JADE, NIGHT, .5 + .5 * math.sin(s * 2 * pi)), GOLD_, 1 if b < .07 else 0) if b < .5 else mix(JADE, MOSS, .5)

# ---- the coils ----
pts = []; turns = 3.05
for k in range(150):  # from the outside in and upward
    u = k / 149; a = -60 + 360 * turns * u; r = 1.50 - .62 * u - .12 * math.sin(u * pi); z = .29 + .72 * max(0, u - .10) ** 1.15; pts.append(V((r * cd(a), r * sd(a) + .05, z)))
a0 = -60; tail = spl([(3.05, -.75, .05), (2.75, -1.30, .07), (2.15, -1.55, .11), (1.55, -1.62, .20), (.98, -1.42, .27)], 22); path = tail[:-1] + pts
end = pts[-1]; path += spl([tuple(pts[-14]), tuple(end), (.74, .02, .99), (.50, .42, 1.05), (.20, .56, 1.14), (.03, .50, 1.32), (0, .50, 1.56)], 30)[7:]  # the last turn goes in under the neck, and up inside it
RAD = [.015, .10, .20, .27, .30, .31, .31, .31, .31, .30, .30, .29, .24]
c = Part('naga_coil', near=.55, dark=.8)
L = [0]
for a, b in zip(path, path[1:]): L.append(L[-1] + (b - a).length)
def tint(a, t): s = L[min(len(L) - 1, round(t * (len(path) - 1)))]; lowr = max(0, -sd(a)); g = back(s * .62); return mix(g, mix(CREAM_, GOLD_, .5 + .5 * math.sin(s * 30)), (lowr - .45) * 4)
c.add(sweep(path, lambda t: at(RAD, L[round(t * (len(path) - 1))] / L[-1]), 16, up=(0, 0, 1), skin=(15, .115), tint=tint), 'pearl', 80)

# ---- the neck and the hood ----
UP_ = .62  # how far the hood and head stand above the first drawing of them
def sm(vals, t): q = spl([V((*v, 0)) for v in vals], 65); k = max(0, min(1, t)) * 64; i = min(int(k), 63); p = q[i].lerp(q[i + 1], k - i); return max(.02, p.x), max(.02, p.y)
n = Part('naga_neck', near=.6, dark=.6); O = lambda x, y, z: V((x, y, z + UP_)) - NECK
NP = spl([V((0, .32, .72)) - NECK, V((0, .50, 1.22)) - NECK, O(0, .52, 1.18), O(0, .42, 1.65), O(0, .28, 2.10), O(0, .12, 2.55), O(0, 0, 2.95), O(0, -.10, 3.24)], 90)
NW = [(.29, .29), (.28, .28), (.27, .25), (.28, .23), (.42, .17), (.70, .12), (.90, .10), (.93, .10), (.80, .11), (.50, .13), (.23, .17)]
def hood(p, w): k = max(0, abs(p.x) - .16); return V((p.x, p.y - .42 * k ** 1.7, p.z + .05 * k))
def ntint(a, t):
    f = max(0, sd(a)); x = cd(a) * sm(NW, t)[0]; wide = sm(NW, t)[0]; g = back(t * 2.9 + .55) if wide < .4 else mix(JADE, NIGHT, .35 + .4 * abs(cd(a)))
    front = NORM * sd(a) > .02
    if front:  # the plates down his throat, and the ribs of the hood shining through
        plate = mix(CREAM_, GOLD_, .5 + .5 * math.sin(t * 190)); rib = mix(mix(JADE, MOSS, .7), GOLD_, .35 + .35 * math.sin(t * 95)); return mix(plate, rib, (abs(x) - .20) * 9) if abs(x) < wide * .93 else GOLD_
    if wide > .4 and abs(x) > wide * .95: g = GOLD_
    return g
NORM = 1; test = sweep(NP, .1, 16, up=(0, 1, 0)); NORM = -1 if test.v[16 * 40 + 4].y > NP[40].y else 1  # which side of the tube looks forward
n.add(sweep(NP, lambda t: sm(NW, t), 48, up=(0, 1, 0), skin=(34, .10), tint=ntint).map(lambda p: hood(p, 0)), 'pearl', 80)
# the head: broad behind the eyes, a blunt snout, a long calm mouth
HP = spl([O(0, .10, 3.17), O(0, -.08, 3.30), O(0, -.32, 3.33), O(0, -.56, 3.27), O(0, -.74, 3.19), O(0, -.80, 3.17)], 34); HW = [(.15, .12), (.27, .19), (.31, .20), (.25, .165), (.17, .125), (.09, .07)]
flip = 1 if sweep(HP, .1, 16, up=(0, 0, 1)).v[16 * 15 + 4].z > HP[15].z else -1
def htint(a, t):
    s = sd(a) * flip; g = mix(JADE, NIGHT, .30 + .4 * max(0, s)); g = mix(g, MOSS, .8 * math.exp(-((s - .1) / .22) ** 2))
    return DARK if -.40 < s < -.27 and t > .25 else mix(g, CREAM_, 1 if s <= -.40 else 0)
n.add(sweep(HP, lambda t: at(HW, t), 30, up=(0, 0, 1), shape=lambda a, t: 1 - .10 * max(0, sd(a) * flip) + (-.035 if -.40 < sd(a) * flip < -.25 and t > .25 else 0), tint=htint), 'hide', 70)
for s in (1, -1):
    e = O(s * .235, -.42, 3.375); n.add(ball(.072, e, 14, 10), 'bloom_eye', 80); n.add(ball(.05, e + V((s * .026, -.024, .004)), 8, 8, (.34, .72, 1.05)).tint((.01, .006, .004)), 'hide', 80)
    n.add(sweep(spl([O(s * .15, -.62, 3.35), O(s * .225, -.49, 3.435), O(s * .275, -.34, 3.43), O(s * .285, -.16, 3.36)], 12), lambda t: .042 * math.sin(pi * (.2 + .7 * t)) + .008, 7).tint(NIGHT), 'hide', 80)
    n.add(ball(.014, O(s * .06, -.80, 3.215), 6, 5).tint(DARK), 'hide', 80)
# the crest: gold leaves round the jewel
n.add([petal(.34 - .05 * abs(k), .17, 66 - 4 * abs(k), 100, .5, 5, 2, WHITE, WHITE, .5, .5).rot(z=90).rot(y=k * 25).move(*O(k * .062, -.20 + .02 * abs(k), 3.50 - .012 * k * k)) for k in range(-3, 4)], 'gold', 70)
n.add(sweep([O(.17 * cd(a), -.26 + .16 * sd(a), 3.515 - .035 * abs(cd(a))) for a in range(0, 361, 24)], .022, 6, caps=False), 'gold', 80)
n.add(ball(.088, O(0, -.40, 3.545), 12, 9, (1, .8, 1.15)), 'bloom_jewel', 30); n.add(sweep([O(.095 * cd(a), -.40 - .045, 3.545 + .108 * sd(a)) for a in range(0, 361, 24)], .015, 5, caps=False), 'gold', 80)
# a collar of gold with a drop, low on the neck
def nk(t, a, off): k = t * 89; i = min(int(k), 88); p = NP[i].lerp(NP[i + 1], k - i); r = sm(NW, t); return hood(p + V((cd(a) * (r[0] + off), sd(a) * (r[1] + off), 0)), 0)
# on the back of the hood, a lotus drawn in gold
def onb(x, t): k = t * 89; i = min(int(k), 88); p = NP[i].lerp(NP[i + 1], k - i); r = sm(NW, t); q = min(.98, abs(x) / r[0]); return hood(p + V((x, r[1] * math.sqrt(1 - q * q) + .004, 0)), 0)
for k in range(8):
    n.add(sweep([onb((.13 + .30 * u) * cd(k * 45) - w * sd(k * 45), .66 + ((.13 + .30 * u) * sd(k * 45) + w * cd(k * 45)) * .33) for u, w in ((q, .125 * math.sin(pi * q ** .8) * (1 if up_ else -1)) for up_, qs in ((1, (0, .15, .3, .5, .7, .85, 1)), (0, (.85, .7, .5, .3, .15, 0))) for q in qs)], .017, 5, caps=False), 'gold', 80)
n.add(sweep([onb(.105 * cd(a), .66 + .035 * sd(a)) for a in range(0, 361, 20)], .022, 6, caps=False), 'gold', 80)
n.add(sweep([nk(.20, a, .012) for a in range(0, 361, 15)], .034, 7, caps=False), 'gold', 80); n.add([ball(.03, nk(.165, a, .03), 7, 5) for a in range(0, 360, 20)], 'gold', 80); n.add(ball(.06, nk(.135, 270 if NORM < 0 else 90, .05), 9, 7, (1, .7, 1.3)), 'bloom_gem', 60)

g = Part('naga_tongue', near=.2, dark=.1); RED = lin((.70, .06, .09))
g.add([sweep(spl([(0, 0, 0), (0, -.16, -.01), (s * .012, -.25, .0), (s * .055, -.36, .035)], 10), lambda t: .013 * (1 - .75 * t), 5).tint(RED) for s in (1, -1)], 'hide', 80)
finish('naga_kit', [('naga_coil+naga_neck', (-2.4, -7.4, 2.6), (.2, -.1, 1.75), 46), ('naga_coil', (3, -7, 5), (.2, -.1, .5), 50), ('naga_neck', (-.9, -4.6, 3.3), (0, -.2, 2.05), 58), ('naga_neck', (1.6, 5.0, 2.8), (0, 0, 1.7), 50)])
