# The timber bridges of Bhurloka's path (js/scene/realWorlds.js bridges), in place of the stone ones: a deck of rough-hewn
# planks on long beams, raised on trestles of round logs that stand in the river, with a railing of peeled poles lashed
# with rope. The deck's top is z = 0, the walk 4 wide between the rails; a span is 7 long, from y -3.5 to 3.5, and
# carries the posts at its +y end (the game's -z end); `post` is the pair's one more for the far end.
#   span   the deck, the beams, the railing, and its trestle under the middle of it      post   one railing post, foot at z = 0
#   lamp   a wooden bracket with a hanging lantern, to stand on a post (its glow at 1.02, .46 out)      ramp   planks down to the bank
# blender --background --python bridge_wood.py -- <work folder>      then shrink.mjs <work>/bridge_wood.glb models/arch/bridge_wood.glb
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
MAT.update({'wood_plank': ((1, 1, 1), 0, .86, None), 'wood_log': ((1, 1, 1), 0, .82, None), 'rope': ((.74, .62, .42), 0, .95, None), 'iron': ((.2, .18, .17), 1, .5, None), 'lantern_glow': ((1, .80, .48), 0, .5, (1, .62, .24))})
random.seed(7); U = random.uniform
TEAK, PALE, GREY, WET, HEART = (lin(c) for c in ((.47, .31, .19), (.66, .49, .31), (.52, .46, .39), (.22, .19, .14), (.72, .52, .32)))
def plank(L, W, H, seed, n=4):
    """a sawn plank along x, its edges a little wandering, its ends split, its colour running in the grain"""
    r = random.Random(seed); base = mix(mix(TEAK, PALE, r.uniform(.05, .75)), GREY, r.uniform(0, .55)); v, f, c = [], [], []; cup = r.uniform(-.006, .012); wob = [r.uniform(-.012, .012) for _ in range(n + 1)]; ph = r.uniform(0, 6)
    prof = [(-.5, -.5), (.5, -.5), (.5, .40), (.17, .5), (-.17, .5), (-.5, .40)]
    for k in range(n + 1):
        t = k / n; x = -L / 2 + L * t + (r.uniform(-.02, .02) if k in (0, n) else 0)
        for i, (a, b) in enumerate(prof):
            v.append(V((x + (r.uniform(-.018, .018) if k in (0, n) else 0), a * W + wob[k], b * H + (cup * (1 - (a * 2) ** 2) if b > 0 else 0)))); g = .5 + .5 * math.sin(a * 21 + ph + 1.4 * math.sin(t * 5 + ph)); q = mix(mix(base, (0, 0, 0), .24), base, g)
            q = mix(q, mix(base, PALE, .6), .35 if abs(a) > .4 and b > .2 else 0); c.append(mix(q, WET, .5 if b < 0 else (.22 if k in (0, n) else 0)))
    m = len(prof)
    for k in range(n):
        for i in range(m): f.append((k * m + i, (k + 1) * m + i, (k + 1) * m + (i + 1) % m, k * m + (i + 1) % m))
    f += [tuple(range(m)), tuple(n * m + i for i in range(m))[::-1]]
    g = Geo(v, f, c); a, b, cc = (g.v[i] for i in f[2][:3]); return g if (b - a).cross(cc - b).z > 0 else Geo(v, [q[::-1] for q in f], c)
def log(p0, p1, r0, r1, seed, wet=None, seg=7, n=4):
    """a round log from p0 to p1, not quite straight, with rings of old branches; wet: dark and weedy below this height"""
    r = random.Random(seed); p0, p1 = V(p0), V(p1); base = mix(mix(TEAK, HEART, r.uniform(.1, .8)), GREY, r.uniform(.1, .5)); pts = [p0.lerp(p1, k / n) + V((r.uniform(-.018, .018), r.uniform(-.018, .018), 0)) * (0 < k < n) for k in range(n + 1)]; knots = [r.uniform(.1, .9) for _ in range(3)]; ph = r.uniform(0, 6)
    def tint(a, t):
        z = p0.z + (p1.z - p0.z) * t; q = mix(mix(base, (0, 0, 0), .30), base, .5 + .5 * math.sin(math.radians(a * 5) + ph + 2 * math.sin(t * 7))); return q if wet is None or z > wet + .25 else mix(q, mix(WET, lin((.20, .28, .12)), .5 + .5 * math.sin(a * .1 + t * 20)), .85 * min(1, (wet + .25 - z) / .35))
    return sweep(pts, lambda t: (r0 + (r1 - r0) * t) * (1 + .10 * sum(math.exp(-((t - k) / .025) ** 2) for k in knots)), seg, tint=tint)
def lashing(at_, r, axis, seed, turns=4, w=.016):
    """rope wound round a joint; axis: what it goes round"""
    d = V(axis).normalized(); x = d.cross(V((0, 0, 1)) if abs(d.z) < .8 else V((1, 0, 0))).normalized(); y = d.cross(x); N = turns * 7
    return sweep([V(at_) + (x * math.cos(k / 7 * 2 * pi) + y * math.sin(k / 7 * 2 * pi)) * r + d * ((k / N - .5) * turns * w * 2.1) for k in range(N + 1)], w, 4, caps=False)
WATER = -1.5  # (the river lies this far under the deck)
s = Part('span', near=.9, dark=.6)
n = 21; w = 7 / n
for k in range(n): s.add(plank(U(4.62, 4.86), w - .022, .10, 100 + k).rot(z=90 * 0).move(U(-.05, .05), -3.5 + (k + .5) * w, -.05 + U(-.006, .006)), 'wood_plank', 40)
for x in (-1.75, 0, 1.75): s.add(log((x, -3.52, -.27), (x, 3.52, -.27), .155, .15, 40 + int(x * 4), n=3), 'wood_log', 50)
# the trestle: two pairs of legs leaning in, a cap beam, braces crossed between them, all bound with rope
for y in (-.42, .42):
    s.add([log((sx * 2.35, y, -4.6), (sx * 1.85, y, -.44), .165, .14, 60 + int(sx * 3 + y * 7), WATER) for sx in (1, -1)] + [log((0, y, -4.6), (0, y, -.44), .15, .14, 71 + int(y * 5), WATER)], 'wood_log', 50)
    s.add(log((-2.45, y, -.55), (2.45, y, -.55), .14, .14, 80 + int(y * 5), n=3), 'wood_log', 50); s.add([lashing((sx * 1.87, y, -.55), .17, (1, 0, 0), 1) for sx in (1, 0, -1)], 'rope', 80)
s.add([log((-2.2, .60, -1.75), (2.05, .60, -.75), .075, .07, 90), log((2.2, -.60, -1.75), (-2.05, -.60, -.75), .075, .07, 91)], 'wood_log', 50)
s.add([log((sx * 2.0, -.8, -1.15), (sx * 2.0, .8, -1.15), .07, .07, 95 + sx) for sx in (1, -1)], 'wood_log', 50)
# the railing: posts at its end and its middle, two rails, a slack rope hand-line, short struts outward
def post(p, x, y, seed): sx = 1 if x > 0 else -1; p.add(log((x, y, -.55), (x, y, 1.16), .085, .075, seed), 'wood_log', 50); p.add(rev([(0, 1.24), (.05, 1.225), (.082, 1.17), (.080, 1.12)], 9).tint(PALE).move(x, y, 0) if False else ball(.082, (x, y, 1.165), 9, 5, (1, 1, .62)).tint(mix(PALE, TEAK, .3)), 'wood_log', 60)
for i, x in enumerate((-2.1, 2.1)):
    sx = 1 if x > 0 else -1
    for j, y in enumerate((3.5, 0)):
        post(s, x, y, 110 + i * 4 + j); s.add([lashing((x, y, z), .10, (0, 0, 1), 1, 3, .013) for z in (.98, .52)], 'rope', 80); s.add(log((x + sx * .42, y, -.36), (x + sx * .06, y, .50), .045, .04, 130 + i * 4 + j, seg=6, n=2), 'wood_log', 50)
    for j, (y0, y1) in enumerate(((3.62, -.10), (.10, -3.62))): s.add([log((x + sx * .02, y0, .98 + U(-.01, .01)), (x + sx * .02, y1, .98 + U(-.01, .01)), .055, .048, 140 + i * 4 + j, seg=6, n=3), log((x + sx * .02, y0, .52), (x + sx * .02, y1, .52), .045, .04, 150 + i * 4 + j, seg=6, n=3)], 'wood_log', 50)
    s.add(log((x - sx * .15, -3.5, .035), (x - sx * .15, 3.5, .035), .07, .065, 160 + i, seg=6, n=3), 'wood_log', 50)  # (a kerb, to keep a wheel on)
p = Part('post', near=.6); post(p, 0, 0, 201); p.add([lashing((0, 0, z), .10, (0, 0, 1), 1, 3, .013) for z in (.98, .52)], 'rope', 80)
# the lantern on its bracket, hanging over the water side (+x)
l = Part('lamp', near=.5); l.add([log((0, 0, 0), (0, 0, 1.45), .052, .042, 211, seg=8, n=5), log((-.06, 0, 1.34), (.56, 0, 1.40), .034, .028, 212, seg=6, n=2), log((.02, 0, .98), (.36, 0, 1.36), .024, .022, 213, seg=6, n=2)], 'wood_log', 50); l.add(lashing((0, 0, 1.35), .062, (0, 0, 1), 1, 3, .010), 'rope', 80)
l.add(sweep([V((.46, 0, 1.38)), V((.46, 0, 1.25))], .008, 5), 'iron', 80); l.add([rev([(0, 1.26), (.03, 1.25), (.13, 1.17), (.14, 1.155), (0, 1.155)], 8).move(.46), rev([(0, .86), (.11, .86), (.12, .89), (0, .89)], 8).move(.46)], 'iron', 40); l.add([sweep([V((.46 + .10 * cd(a), .10 * sd(a), .88)), V((.46 + .10 * cd(a), .10 * sd(a), 1.16))], .009, 4) for a in range(0, 360, 60)], 'iron', 80); l.add(rev([(0, .90), (.070, .90), (.082, 1.02), (.070, 1.14), (0, 1.14)], 10).move(.46), 'lantern_glow', 60)
# the ramp: from the deck's end down onto the bank, lying toward -y
r_ = Part('ramp', near=.6)
for k in range(8): t = (k + .5) / 8; r_.add(plank(U(4.5, 4.9), .29, .09, 300 + k).rot(x=17).move(U(-.05, .05), -.03 - t * 2.35, -.05 - t * .72), 'wood_plank', 40)
r_.add([log((x, .15, -.20), (x, -2.55, -1.02), .13, .12, 320 + int(x * 3), n=4) for x in (-1.75, 1.75)], 'wood_log', 50)
finish('bridge_wood', [('span', (-7.5, -8.5, 3.6), (0, 0, -.6), 40), ('span', (9.5, -5, -.4), (0, 0, -1.2), 42), ('lamp', (.6, -4.2, 1.2), (.2, 0, .75), 70), ('ramp', (-4, -8, 3), (0, -1, -.4), 45)], (760, 560))
