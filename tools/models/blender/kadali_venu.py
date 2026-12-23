# The banana (kadali) and the bamboo (venu) of Bhurloka's woods, rivers and village (js/scene/realWorlds.js modelBeds).
# One model to a run:   blender ... --python kadali_venu.py -- <work> tree_banana | tree_banana2 | tree_bamboo | tree_bamboo2
# then shrink.mjs <work>/<name>.glb models/<name>.glb
# Colour is kept at each point, no picture is used. The game knows the materials by name: Bark_* and Leaves_* sway and thin
# away before the camera; a bamboo leaf is a piece of its own, so that half of them can be left out a little way off.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
MAT.update({'Bark_Banana': ((1, 1, 1), 0, .7, None), 'Leaves_Banana': ((1, 1, 1), 0, .6, None), 'Bark_Bamboo': ((1, 1, 1), 0, .55, None), 'Leaves_Bamboo': ((1, 1, 1), 0, .7, None)})
WHICH = next(n for n in ONLY if n.startswith('tree_')); U = random.uniform
random.seed({'tree_banana': 5, 'tree_banana2': 12, 'tree_bamboo': 7, 'tree_bamboo2': 21}[WHICH])
c_ = lambda r, g, b: lin((r, g, b))
P_ = Part(WHICH, near=.9, dark=.55)
def turn(p, a): return V((p.x * cd(a) - p.y * sd(a), p.x * sd(a) + p.y * cd(a), p.z))

# ---- banana ----
STEM0, STEM1, DRY = c_(.52, .56, .27), c_(.66, .72, .36), c_(.42, .29, .17)
RIB, LEAF0, LEAF1, YOUNG = c_(.80, .86, .48), c_(.20, .43, .13), c_(.36, .60, .20), c_(.56, .76, .30)
def blade(root, az, rise, L, W, droop, young=0., dry=0., nk=11):
    """one leaf: a stalk, then a blade each side of a rib that arches over, torn by the wind into strips"""
    pts, a, p = [], rise, V(root); stalk = .16 * L
    for k in range(nk + 2): # (the rib: two steps of stalk, then the blade)
        pts.append(p.copy()); st = stalk / 2 if k < 2 else L / nk; p = p + turn(V((cd(a), 0, sd(a))), az) * st; a -= droop * (.35 + 1.3 * k / nk) / nk
    side = turn(V((0, 1, 0)), az)
    P_.add(sweep(pts, lambda t: (.034 * (1 - .8 * t), .022 * (1 - .8 * t)), 3, up=(0, 0, 1), caps=False, tint=lambda q, t: mix(RIB, DRY, dry)), 'Bark_Banana', 80)
    v, f, c = [], [], []; w = lambda t: W * min(1, (t / .16) ** .6 if t > 0 else 0) * (1 - max(0, (t - .55) / .45) ** 2.4)
    for s in (-1, 1):
        fold = U(24, 40) - 12 * young + 26 * dry
        for k in range(nk):
            t0, t1 = k / nk, (k + 1) / nk; A, B = pts[k + 1], pts[k + 2]; d = (B - A).normalized(); n = side.cross(d); n = n if n.z > 0 or dry else -n
            torn = U(.02, .20) if random.random() < .55 - .4 * young else 0; sag = fold + U(-6, 16) * (1 - young); fw = d * .10 * L / nk * 2
            for j in range(3): # out from the rib: 0, half, edge
                u = j / 2; ww0, ww1 = w(t0) * u, w(t1) * u; dn = lambda x: -n * x * sd(sag) * (.6 + .5 * u)
                g0 = A.lerp(B, torn * u * .8); g1 = B.lerp(A, torn * u * .5)
                v += [g0 + side * s * ww0 * cd(sag * u) + dn(ww0) + fw * u, g1 + side * s * ww1 * cd(sag * u) + dn(ww1) + fw * u]
                g = mix(mix(LEAF0, LEAF1, .25 + .75 * random.random() * (1 - .3 * u)), YOUNG, young); g = mix(g, RIB, .45 if j == 0 else 0); g = mix(g, DRY, max(dry, (.55 if j == 2 and torn > .12 else 0))); c += [g, g]
            b = len(v) - 6
            for j in range(2): q = (b + j * 2, b + j * 2 + 1, b + j * 2 + 3, b + j * 2 + 2); f.append(q if s > 0 else q[::-1])
    P_.add(Geo(v, f, c, sheet=True), 'Leaves_Banana', 50)
def banana(x, y, H, r, leaves, lean=0, laz=0, fruit=False, size=1.):
    d = turn(V((lean, 0, 0)), laz); foot = V((x, y, -.15)); top = foot + V((d.x, d.y, H + .15)); pts = spl([foot, foot + V((d.x * .2, d.y * .2, H * .5)), top], 9); ph = U(0, 360)
    P_.add(sweep(pts, lambda t: r * (1.28 - .62 * t + (.25 * (1 - t / .12) if t < .12 else 0)), 9, shape=lambda a, t: 1 + .05 * sd(a * 3 + t * 500 + ph), tint=lambda a, t: mix(mix(STEM0, STEM1, t), DRY, .75 if sd(a * 2 + t * 700 + ph) > .55 and t < .8 else .1 * (1 - t))), 'Bark_Banana', 70)
    a0 = U(0, 360)
    for k in range(leaves): # (the oldest lowest and widest open, the youngest nearly upright)
        t = k / max(1, leaves - 1); blade(top - V((0, 0, .26 * (1 - t) * size)), a0 + k * 137.5, 34 + 46 * t, size * U(2.15, 2.75) * (1 - .22 * t), size * U(.30, .38), 104 - 52 * t, young=max(0, t - .55) * 1.6)
    P_.add(sweep(spl([top - V((0, 0, .1)), top + V((.02, 0, .5 * size)), top + V((.06, .02, 1.25 * size))], 5), lambda t: .045 * size * (1 - .85 * t), 5, tint=lambda a, t: YOUNG), 'Leaves_Banana', 60) # the new leaf, still rolled
    for k in range(2 if size > .8 else 0): az = U(0, 360); blade(top - V((0, 0, .22)) + turn(V((r * .4, 0, 0)), az), az, -30, 1.6, .15, 75, dry=.95, nk=6) # dead leaves, hanging
    if fruit:
        az = laz + 20; o = lambda q, z: top + turn(V((q, 0, 0)), az) + V((0, 0, z)); st = spl([o(0, 0), o(.30, .28), o(.55, .05), o(.60, -.45), o(.60, -1.15)], 11)
        P_.add(sweep(st, lambda t: .034 - .012 * t, 5, tint=lambda a, t: STEM1), 'Bark_Banana', 70); G0, G1 = c_(.50, .66, .16), c_(.93, .78, .20)
        for h in range(6):
            z = .02 - .135 * h; n = 8 - h // 2; rr = .13 - .008 * h; ripe = max(0, 1 - h / 3.6)
            for q in range(n):
                a = q * 360 / n + h * 22; b = lambda e, up: o(.585, z) + turn(V((e, 0, up)), a); P_.add(sweep([b(.02, 0), b(rr, -.01), b(rr * 1.25, .10), b(rr * 1.12, .19)], [.018, .036, .034, .010], 4, tint=lambda a_, t: mix(G0, G1, ripe) if t < .9 else DRY), 'Bark_Banana', 80)
        P_.add(rev([(0, -.30), (.055, -.22), (.085, -.10), (.06, .02), (.02, .06)], 7).move(*o(.60, -1.18)).tint(lambda p: mix(c_(.42, .10, .20), c_(.62, .20, .26), (p.z - o(.6, -1.18).z + .3) * 2.5)), 'Bark_Banana', 70) # the flower

# ---- bamboo ----
def bamboo(n, H0, H1, spread, C0, C1, L0, L1, sprays, rad=.05):
    leaves = [[], [], []]
    def leaf(p, d, L, W):
        d = d.normalized(); s = d.cross(V((0, 0, 1))); s = (s if s.length > .05 else V((1, 0, 0))).normalized(); s = (s + V((0, 0, U(-.5, .5)))).normalized(); b = len(leaves[0]); m = p + d * L * .36
        leaves[0].extend([p, m + s * W / 2, p + d * L - V((0, 0, .12 * L)), m - s * W / 2]); leaves[1].append((b, b + 1, b + 2, b + 3)); g = mix(L0, L1, random.random()); leaves[2].extend([mix(g, L0, .4), g, mix(g, L1, .5), g])
    # (a row of points either side of each joint of a cane, and one on it)
    ROWS = [0] + [i for j in range(70, 640, 70) for i in (j - 3, j, j + 3)] + [640]; TH = [i / 640 for i in ROWS]; at = lambda t: round(t * (len(ROWS) - 1)); joint = lambda t: at(t) % 3 == 2; seam = lambda t: at(t) % 3 == 1 and at(t) < len(ROWS) - 1
    for k in range(n):
        q = math.sqrt((k + .5) / n); az = k * 137.5 + U(-15, 15); H = U(H0, H1) * (1 - .22 * q * random.random()); out = (.5 + q) * U(.6, 1.1) * H * .15; b = turn(V((q * spread, 0, -.12)), az)
        o = lambda e, z: b + turn(V((e, U(-.04, .04), z)), az); line = spl([o(0, 0), o(out * .10, H * .35), o(out * .45, H * .70), o(out * 1.15, H * .96), o(out * 1.9, H * .97)], 641); pts = [line[i] for i in ROWS]; r = rad * U(.8, 1.15)
        g = mix(C0, C1, random.random()); node = mix(g, c_(.90, .90, .72), .55); base = mix(g, c_(.45, .40, .22), .45)
        P_.add(sweep(pts, lambda t: r * (1 - .82 * TH[at(t)] ** 1.3) * (1.22 if joint(t) else 1), 5, caps=False, tint=lambda a, t: node if joint(t) else mix(g, c_(.20, .22, .10), .6) if seam(t) else mix(base, g, min(1, TH[at(t)] * 5))), 'Bark_Bamboo', 80)
        for i in range(sprays):
            t = .34 + .66 * ((i + random.random()) / sprays) ** .85; p = line[min(640, int(t * 640))]; a = U(0, 360); l = U(.45, 1.15) * (1.15 - .5 * t); e = p + turn(V((l * .8, 0, l * U(-.05, .5))), a)
            P_.add(sweep([p, e], [.011, .004], 3, caps=False, tint=lambda a_, t_: g), 'Bark_Bamboo', 80)
            for m in range(9): u = .12 + .88 * m / 8; leaf(p.lerp(e, u), turn(V((1, U(-1.2, 1.2), U(-1.3, .2))), a), U(.42, .74), U(.085, .13))
    P_.add(Geo(*leaves, sheet=True), 'Leaves_Bamboo', 20)
    for k in range(4): a, q = U(0, 360), spread * U(.9, 1.35); h = U(.35, .9); P_.add(rev([(.055, -.1), (.06, h * .3), (.035, h * .75), (0, h)], 6).move(*turn(V((q, 0, 0)), a)).tint(lambda p: mix(c_(.42, .30, .18), c_(.62, .60, .30), p.z / h)), 'Bark_Bamboo', 70) # young shoots

if WHICH == 'tree_banana':
    banana(0, 0, 2.75, .155, 9, .20, 30, fruit=True); banana(-.75, .45, 2.15, .13, 8, .22, 150, size=.88); banana(.35, -.85, 1.15, .085, 6, .12, 280, size=.6)
elif WHICH == 'tree_banana2':
    banana(0, 0, 2.35, .14, 9, .10, 80, size=.95); banana(.6, .55, .75, .07, 5, .08, 40, size=.5)
elif WHICH == 'tree_bamboo': bamboo(15, 7.6, 10.2, .85, c_(.40, .55, .20), c_(.60, .66, .28), c_(.28, .46, .15), c_(.55, .70, .27), 15, .056)
else: bamboo(10, 5.2, 7.2, .55, c_(.80, .68, .26), c_(.68, .68, .28), c_(.32, .50, .17), c_(.62, .74, .30), 12, .046)
z = 5 if 'bamboo' in WHICH else 2.1
finish(WHICH, [(WHICH, (-3, -9 if z < 3 else -17, z * .8), (0, 0, z), 40), (WHICH, (-1.5, -4.6, 1.6), (0, 0, z * .85), 34)])
