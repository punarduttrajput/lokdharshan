# The four hidden herbs of the mountain and their look-alikes (js/life/questHerbs.js). Each part is one plant about 1.5 high,
# standing on z = 0. <herb>0 is the true one; 1 and 2 are like it but for what the sick man's wife told the yatri:
#   vish  arrowhead leaves pointing down          1 the same leaves pointing up            2 round leaves
#   suv   green at the heart, gold at the edge    1 gold all through                       2 gold at the heart, green at the edge
#   san   two stems grown into one                1 two stems, apart                       2 one stem
#   mri   dry as straw, one green shoot           1 green all through                      2 dry, no shoot
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
MAT.update({'leaf_herb': ((1, 1, 1), 0, .55, None), 'stem_herb': ((1, 1, 1), 0, .7, None), 'husk_ground': ((1, 1, 1), 0, .95, None)})
U = random.uniform
GREEN, DEEP, LIME, STEM, GOLD_, AMBER, STRAW, DUST, LILAC, PLUM, WHITEV, SOIL = (lin(c) for c in ((.24, .56, .22), (.10, .32, .14), (.58, .84, .30), (.34, .46, .18), (1, .80, .22), (.86, .52, .10), (.80, .66, .38), (.52, .38, .20), (.76, .52, .96), (.46, .22, .66), (.97, .90, 1), (.24, .17, .11)))
def leaf(L, wide, colour, a0=0, a1=0, cup=.2, nl=8, nw=4, wave=0.):
    """a leaf from the origin along +x; wide(t): half its width; colour(t, u): along it, and across (-1 .. 1)"""
    v, c, f = [], [], []; p = V((0, 0, 0)); m = nw + 1
    for k in range(nl + 1):
        t = k / nl; a = a0 + (a1 - a0) * t; n = V((-sd(a), 0, cd(a))); w = max(.0015, wide(t))
        for q in range(m): u = q / nw * 2 - 1; v.append(p + V((0, u * w, 0)) + n * (cup * w * abs(u) ** 1.4 + wave * w * math.sin(t * 17 + u * 2) * abs(u))); c.append(colour(t, u))
        am = a0 + (a1 - a0) * (t + .5 / nl); p = p + V((cd(am), 0, sd(am))) * (L / nl)
    for k in range(nl):
        for q in range(nw): f.append((k * m + q, (k + 1) * m + q, (k + 1) * m + q + 1, k * m + q + 1))
    return Geo(v, f, c, sheet=True)
oval = lambda W: lambda t: W * math.sin(pi * min(1, t ** .8 * 1.0)) ** .75 if 0 < t < 1 else .002
veined = lambda a, b, rib: lambda t, u: mix(mix(a, b, .25 + .6 * t + .22 * math.sin(t * 40 - abs(u) * 6)), rib, .8 if abs(u) < .1 else 0)
def stem(pts, r0, r1, c0=DEEP, c1=STEM, seg=8, n=16): return sweep(spl(pts, n), lambda t: r0 + (r1 - r0) * t, seg, tint=lambda a, t: mix(c0, c1, t * 1.3))
def ground(p, seed):  # a little earth, a few stones and blades, so that it grows out of something
    random.seed(seed); p.add(rev([(.40, -.10), (.36, .0), (.22, .055), (0, .08)], 14, lambda a, k: 1 + .12 * math.sin(math.radians(a * 3) + seed)).tint(lambda q: mix(SOIL, lin((.36, .28, .17)), q.z * 9)), 'husk_ground', 60)
    p.add([ball(U(.04, .075), (.36 * cd(a), .36 * sd(a), .02), 7, 5, (1.2, 1, .7)).tint(lin((.50, .48, .45))) for a in (U(0, 360) for _ in range(5))], 'husk_ground', 60)
    p.add([leaf(U(.16, .30), lambda t: .012 * (1 - t), lambda t, u: mix(DEEP, GREEN, t), 70, 20, 0, 4, 1).rot(z=a).move(.2 * cd(a), .2 * sd(a), .04) for a in (U(0, 360) for _ in range(12))], 'leaf_herb', 60)
def part(name, seed): p = Part(name, near=.35, dark=.7); ground(p, seed); k = 1.5 if name[:3] == 'san' else 1.15; p.items = [(g.scale(k, 1.1, 1), m, a) for g, m, a in p.items]; return p

# ---- Vishalyakarani ----
def arrowhead(L, W): return lambda t: W * (.30 + .70 * min(1, t / .12)) * max(0, 1 - (max(0, t - .12) / .88) ** 1.15)
def barbs(L, W, col):  # an arrow's head with its two barbs swept back past the stalk
    return [leaf(L, arrowhead(L, W), col, 0, -8, .18, 9, 4)] + [leaf(L * .42, lambda t: W * .30 * (1 - t) ** .8, col, 0, -4, .1, 5, 2).rot(z=180 - s * 38).move(L * .10, s * W * .45) for s in (1, -1)]
for v in range(3):
    p = part(f'vish{v}', 11 + v); H = 1.42; p.add(stem([(0, 0, 0), (.03, .02, .5), (-.02, .0, 1.0), (0, 0, H)], .034, .018), 'stem_herb', 80); col = veined(DEEP, GREEN, LIME)
    for k in range(9):
        a = k * 137.5; z = .42 + k * .115; out = .30 - .012 * k; s = 1 - .035 * k
        turn = lambda g, a=a: g.rot(z=a)
        p.add(turn(stem([(0, 0, z - .06), (out * .55, 0, z + .10), (out, 0, z + .07)], .012, .008, STEM, STEM, 5, 7)), 'stem_herb', 80)
        base = [leaf(.34 * s, oval(.15 * s), col, 6, -30, .15, 8, 4)] if v == 2 else barbs(.36 * s, .15 * s, col)
        for g in base:
            # (the true ones hang point down, faces outward; the false stand point up)
            g = g.rot(x=0) if v == 2 else g.rot(y=82 if v == 0 else -72); p.add(turn(g.move(out, 0, z + .07)), 'leaf_herb', 70)
    top = V((0, 0, H)); p.add([petal(.10, .055, 50, 80, .4, 4, 2, WHITEV, lin((.62, .86, 1)), .5, .4).round(6, .012, j * 30).move(*(top + V((0, 0, j * .035)))) for j in range(3)], 'leaf_herb', 70)

# ---- Suvarnakarani ----
def two(inner, edge):
    def f(t, u): e = max(abs(u) ** 1.1, ((t - .5) / .5) ** 3 if t > .5 else 0); k = max(0, min(1, (e - .50) / .16)); return mix(mix(mix(inner, (0, 0, 0), .18 + .14 * math.sin(t * 34 - abs(u) * 5)), edge, k), mix(inner, WHITE, .35), .55 if abs(u) < .07 and t < .9 else 0)
    return f
for v in range(3):
    p = part(f'suv{v}', 21 + v); col = [two(GREEN, GOLD_), two(GOLD_, GOLD_), two(GOLD_, GREEN)][v]
    p.add(stem([(0, 0, 0), (.01, 0, .35), (0, 0, .66)], .045, .034), 'stem_herb', 80)
    for ring_, (num, z, L, W, a0, a1) in enumerate(((6, .52, .72, .215, 34, -26), (5, .62, .60, .19, 54, 2), (4, .70, .42, .14, 72, 38))):
        for k in range(num): p.add(leaf(L * U(.94, 1.05), oval(W), col, a0, a1, .22, 11, 8, .05).move(.02).rot(z=k * 360 / num + ring_ * 27).move(0, 0, z), 'leaf_herb', 80)
    p.add(stem([(0, 0, .66), (.02, 0, 1.0), (0, .01, 1.26)], .018, .010, STEM, STEM), 'stem_herb', 80)
    fl = GOLD_ if v != 2 else LIME; p.add([ball(.030 - .0012 * j, (.036 * cd(j * 137), .036 * sd(j * 137), 1.10 + j * .018), 7, 5).tint(mix(fl, AMBER, j / 14)) for j in range(13)], 'leaf_herb', 80)

# ---- Sandhani ----
def flower(at, s=1.): return [petal(.20 * s, .125 * s, 38, 4, .3, 6, 4, WHITEV, PLUM if j else LILAC, .6, .35, .4).round(6, .012, j * 30).move(0, 0, j * .018).rot(x=22, y=(26 if at[0] > .1 else -26 if at[0] < -.1 else 8)).move(*at) for j in range(2)] + [ball(.030 * s, V(at) + V((0, 0, .055)), 8, 6).tint(GOLD_)]
def sprig(p, a, out, z0, lean, base):  # leaves in pairs up a stem
    for j in range(3):
        for s in (1, -1): p.add(leaf(.27 - .03 * j, oval(.062), veined(DEEP, GREEN, LIME), 32, -14, .2, 7, 2).rot(z=a + 90 * s + j * 60).move(*(V(base) + V((lean[0] * j, lean[1] * j, .20 + z0 * j)))), 'leaf_herb', 70)
for v in range(3):
    p = part(f'san{v}', 31 + v); B0, B1 = lin((.40, .30, .16)), lin((.42, .54, .22))
    if v == 0:  # two that lean together, wind once about each other, and are one from there up
        for s in (1, -1):
            pts = [(s * .40, 0, 0), (s * .37, .02, .22), (s * .20, s * .05, .48), (s * .045, s * .045, .66), (-s * .045, s * .03, .78), (-s * .02, -s * .035, .90), (0, 0, 1.02)]; p.add(stem(pts, .050, .036, B0, B1, 9, 34), 'stem_herb', 80); sprig(p, 0, 0, .10, (-s * .055, 0), (s * .39, 0, 0))
        p.add(ball(.085, (0, 0, .74), 12, 8, (1.0, .8, 1.5)).tint(B1), 'stem_herb', 80); p.add(stem([(0, 0, .84), (.01, 0, 1.15), (0, 0, 1.42)], .062, .030, B1, STEM, 10), 'stem_herb', 80); tops = [((0, 0, 1.42), 1.35), ((.15, .05, 1.27), .8), ((-.15, -.05, 1.24), .8)]
        for (q, _) in tops[1:]: p.add(stem([(0, 0, 1.1), (q[0] * .6, q[1] * .6, 1.17), q], .014, .010, STEM, STEM, 5, 6), 'stem_herb', 80)
    elif v == 1:
        tops = []
        for s in (1, -1): p.add(stem([(s * .36, 0, 0), (s * .37, .02, .5), (s * .42, 0, 1.0), (s * .47, 0, 1.40)], .050, .024, B0, STEM, 9, 20), 'stem_herb', 80); sprig(p, 0, 0, .24, (s * .01, 0), (s * .37, 0, 0)); tops.append(((s * .47, 0, 1.40), 1.1))
    else:
        p.add(stem([(0, 0, 0), (.02, .02, .5), (-.02, 0, 1.0), (0, 0, 1.42)], .066, .030, B0, STEM, 10, 20), 'stem_herb', 80); sprig(p, 0, 0, .26, (0, 0), (0, 0, .05)); tops = [((0, 0, 1.42), 1.35), ((.15, .05, 1.27), .8), ((-.15, -.05, 1.24), .8)]
        for (q, _) in tops[1:]: p.add(stem([(0, 0, 1.1), (q[0] * .6, q[1] * .6, 1.17), q], .014, .010, STEM, STEM, 5, 6), 'stem_herb', 80)
    for q, s in tops: p.add(flower(q, s), 'leaf_herb', 70)

# ---- Mritasanjivani ----
for v in range(3):
    p = part(f'mri{v}', 41 + v); random.seed(77); live = v == 1; col = veined(DEEP, GREEN, LIME) if live else (lambda t, u: mix(mix(STRAW, DUST, .3 + .5 * t + .3 * math.sin(t * 30 + abs(u) * 8)), lin((.90, .80, .52)), .6 if abs(u) < .12 else 0))
    for k in range(17):  # (a tussock of long leaves; the dry ones curled and hanging)
        a = k * 137.5; L = U(.62, .95) * (1.25 if live else 1); a0 = U(52, 84); p.add(leaf(L, lambda t: .058 * math.sin(pi * min(1, .12 + t * .88)) ** .8, col, a0, a0 - U(70, 95) if live else a0 - U(95, 128), .35 if live else .9, 11, 3, 0 if live else .12).rot(x=U(-10, 10)).rot(z=a).move(.05 * cd(a), .05 * sd(a), .03), 'leaf_herb', 70)
    if not live: p.add([stem([(0, 0, 0), (.06 * cd(a), .06 * sd(a), .5), (.18 * cd(a), .18 * sd(a), U(.75, .95))], .012, .006, DUST, STRAW, 5, 7) for a in (20, 150, 260)], 'stem_herb', 80)
    if v == 0:
        F0, F1 = lin((.30, .80, .20)), lin((.72, 1, .36)); p.add(stem([(0, 0, 0), (.02, -.02, .5), (-.01, 0, 1.0), (0, 0, 1.34)], .030, .018, F0, F1), 'stem_herb', 80)
        for j, (z, L) in enumerate(((.78, .30), (.92, .30), (1.06, .27), (1.18, .24), (1.28, .20), (1.34, .17))): p.add(leaf(L, oval(.075), veined(F0, F1, WHITEV), 52, 8, .25, 8, 4).rot(z=j * 137.5).move(0, 0, z), 'leaf_herb', 80)
finish('herbs_kit', [(f'{h}{v}', (-.7, -3.4, 1.5), (0, 0, .75), 62) for h in ('vish', 'suv', 'san', 'mri') for v in range(3)], (300, 380))
