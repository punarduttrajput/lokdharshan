# The rishi's place of sacrifice on his hilltop (js/life/sites.js): facing -y (the game's +z), where he sits.
#   vedi     the fire's altar: three steps of brick round a square pit, the ash and the charred logs in it (its rim .72 high)
#   things   what the rite needs: his seat of kusha, the pots of water and ghee, the two ladles, wood split for the fire, flowers
#   shala    the shed over it: six posts, a roof of thatch open at the middle for the smoke, strings of mango leaves
# blender --background --python yajna_kit.py -- <work folder>      then shrink.mjs <work>/yajna_kit.glb models/arch/yajna_kit.glb, then thatch.py
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
MAT.update({'clay_brick': ((1, 1, 1), 0, .95, None), 'ash_pit': ((1, 1, 1), 0, 1, None), 'bloom_ember': ((1, .42, .10), 0, .8, (1, .28, .04)), 'wood_log': ((1, 1, 1), 0, .85, None), 'husk_kusha': ((1, 1, 1), 0, .9, None), 'brass': ((.80, .56, .24), .9, .36, None), 'terracotta': ((1, 1, 1), 0, .85, None), 'leaf_mango': ((1, 1, 1), 0, .6, None), 'cloth_thread': ((1, 1, 1), 0, .9, None), 'thatch': ((.72, .58, .36), 0, .95, None), 'bloom_marigold': ((1, .58, .10), 0, .7, (.25, .10, .01))})
random.seed(31); U = random.uniform
RED, BURNT, PALE, SOOT, ASH, BARK, HEART, KUSHA, DRY, LEAF, DEEP, POT = (lin(c) for c in ((.62, .33, .21), (.44, .22, .15), (.72, .47, .32), (.10, .08, .07), (.56, .54, .52), (.34, .25, .17), (.66, .48, .30), (.60, .58, .30), (.76, .66, .42), (.26, .46, .16), (.12, .28, .10), (.60, .30, .17)))
# ---- the altar ----
p = Part('vedi', near=.5, dark=.55)
def bricks(half, z0, courses, bl=.29, bh=.105, dark=0., inner=False):
    out = []
    for c in range(courses):
        n = max(3, round(2 * half / bl)); L = 2 * half / n
        for s in range(4):
            for k in range(-(c % 2), n):
                a, b = max(-half, -half + (k + .5 * (c % 2)) * L), min(half, -half + (k + 1 + .5 * (c % 2)) * L)
                if b - a < .04: continue
                col = mix(mix(RED, BURNT, U(0, .8)), PALE, U(0, .45)); col = mix(col, SOOT, dark * U(.6, 1)); dy = U(-.008, .008)
                out.append(box(b - a - .012, .13, bh - .012, ((a + b) / 2, (-half + .065 + dy) if not inner else (-half - .065 + dy), 0), 0, z0 + c * bh).rot(z=s * 90).tint(col))
    return out
for half, z, c in ((1.70, 0, 2), (1.42, .21, 2), (1.16, .42, 3)): p.add(bricks(half, z, c), 'clay_brick', 40); p.add(box(2 * half - .06, 2 * half - .06, .2, (0, 0, 0), 0, z + c * .105 - .205 - (.0 if half > 1.2 else .3)).tint(mix(BURNT, PALE, .45)), 'clay_brick')
p.add([box(1.88, .43, .02, (-.215, -.945, 0), 0, .722).rot(z=s * 90).tint(mix(PALE, ASH, .3)) for s in range(4)], 'clay_brick'); p.add(bricks(.74, .22, 5, dark=.85, inner=True), 'clay_brick', 40)
p.add(grid(lambda u, v: V(((u - .5) * 1.48, (v - .5) * 1.48, .36 + .16 * math.exp(-((u - .5) ** 2 + (v - .5) ** 2) * 9) + .02 * math.sin(u * 23) * math.sin(v * 19))), 10, 10, lambda u, v: mix(ASH, SOOT, .5 + .5 * math.sin(u * 17 + v * 29))), 'ash_pit', 80)
def log(a, b, r, seed, burnt=0.):
    q = random.Random(seed); a, b = V(a), V(b); P = [a.lerp(b, k / 4) + V((q.uniform(-.012, .012), q.uniform(-.012, .012), 0)) for k in range(5)]; col = mix(BARK, HEART, q.uniform(.1, .7))
    return sweep(P, lambda t: r * (1 - .12 * t), 7, shape=lambda g, t: 1 + .08 * math.sin(math.radians(g * 3) + seed), tint=lambda g, t: mix(mix(col, (0, 0, 0), .25 + .25 * math.sin(math.radians(g * 5) + seed)), SOOT, burnt * max(0, min(1, 1.9 - 3.2 * abs(t - .5)))))
for lay in range(4): p.add([log((-.62 + U(0, .1), x, .44 + lay * .11), (.62, x + U(-.1, .1), .44 + lay * .11 + U(0, .05)), .052, lay * 9 + j, 1).rot(z=90 * lay + U(-9, 9)) for j, x in enumerate((-.30, .0, .30))], 'wood_log', 70)
p.add([ball(U(.035, .06), (U(-.45, .45), U(-.45, .45), .50), 6, 4, (1, 1, .6)) for _ in range(26)], 'bloom_ember', 80)
blade = lambda L: petal(L, .016, U(4, 14), U(-8, 4), .1, 3, 2, mix(KUSHA, DRY, U(0, 1)), DRY, .4, .7)
p.add([blade(U(.5, .8)).rot(z=U(-13, 13)).move(U(-1.1, .5), -1.29 + U(-.09, .07), .425 + U(0, .02)).rot(z=s * 90) for s in range(4) for _ in range(34)], 'husk_kusha', 80)
# ---- the things of the rite ----
p = Part('things', near=.5, dark=.6); seat = lambda x, y: [sweep([V((x - .62, y - .42 + .084 * k + .01 * math.sin(k * 5), .035)), V((x, y - .42 + .084 * k, .05)), V((x + .62, y - .42 + .084 * k, .035))], .042, 6, tint=lambda a, t, c=mix(KUSHA, DRY, U(.2, 1)): mix(c, BARK, .35 * (abs(t - .5) < .07 or abs(t - .5) > .42))) for k in range(11)]
p.add(seat(0, -3.0), 'husk_kusha', 80); p.add([blade(U(.12, .24)).rot(z=(0 if s > 0 else 180) + U(-20, 20)).move(s * .60, -3.42 + .84 * U(0, 1), .04) for s in (1, -1) for _ in range(26)], 'husk_kusha', 80); p.add(seat(-2.9, .4), 'husk_kusha', 80)
pot = lambda s, x, y, z=0, c=POT: rev([(0, 0), (.10, .005), (.19, .06), (.235, .16), (.21, .27), (.12, .335), (.095, .36), (.135, .40), (.14, .42), (.11, .415), (.085, .37), (0, .36)], 20).scale(s).move(x, y, z).tint(lambda q: mix(c, SOOT, .35 * max(0, .1 - (q.z - z)) / .1))
for x, y in ((-1.55, -1.95), (1.55, -1.95), (-1.95, 1.75), (1.95, 1.75)):  # (a pot of water at each corner: mango leaves in its mouth, a coconut on them)
    p.add(pot(1.15, x, y), 'terracotta', 60); p.add([ring(.268, .255, .02, 20, .006, .20).move(x, y)], 'cloth_thread'); p.add([petal(.26, .10, 58, 8, .25, 5, 2, DEEP, LEAF, .45, .3).rot(z=a * 51 + 9).move(x + .06 * cd(a * 51 + 9), y + .06 * sd(a * 51 + 9), .46) for a in range(7)], 'leaf_mango', 70); p.add(ball(.115, (x, y, .60), 12, 9, (1, 1, 1.15)).tint(lambda q: mix(BARK, HEART, .5 + .5 * math.sin(q.x * 90 + q.y * 70))), 'wood_log', 80)
p.add(rev([(0, .0), (.13, 0), (.20, .05), (.215, .13), (.17, .19), (.18, .21), (.155, .205), (.15, .17), (0, .165)], 20).move(1.0, -2.55), 'brass', 60)  # (the ghee)
p.add(rev([(0, 0), (.09, 0), (.145, .06), (.15, .14), (.10, .22), (.05, .25), (.05, .30), (.075, .32), (0, .32)], 18).move(-.95, -3.05), 'brass', 60); p.add(sweep([V((-.95 + .12 * cd(a), -3.05, .26 + .17 * sd(a))) for a in range(-10, 191, 20)], .012, 6), 'brass', 60); p.add(sweep(spl([(-.83, -3.05, .10), (-.74, -3.05, .15), (-.71, -3.05, .22)], 6), .018, 6), 'brass', 60)  # (his kamandalu)
for x, r, L in ((.72, .05, .75), (.86, .036, .62)): p.add([sweep([V((x, -2.42, .05)), V((x + .02, -2.42 - L, .07))], .016, 6, tint=lambda a, t: HEART), rev([(0, 0), (r, .005), (r * 1.25, .05), (r * 1.05, .05), (0, .02)], 12).move(x, -2.40, .035).tint(HEART)], 'wood_log', 60)
for lay in range(4): p.add([log((2.35 + .13 * j, -1.15 + U(-.05, .05), .07 + lay * .115), (2.35 + .13 * j + U(-.03, .03), -.05 + U(-.05, .05), .07 + lay * .115), .055, 60 + lay * 7 + j) for j in range(6 - lay)], 'wood_log', 70)
p.add(rev([(0, .02), (.20, .02), (.28, .10), (.30, .13), (.27, .125), (.19, .05), (0, .05)], 20).move(-1.15, -2.45).tint(mix(HEART, DRY, .5)), 'husk_kusha', 60); p.add([ball(U(.03, .045), (-1.15 + r * cd(a), -2.45 + r * sd(a), .10 + U(0, .05)), 7, 5, (1, 1, .7)) for a, r in ((U(0, 360), .22 * math.sqrt(U(0, 1))) for _ in range(46))], 'bloom_marigold', 80)
# ---- the shed ----
p = Part('shala', near=1.0, dark=.6); H, R = 2.95, 3.55; posts = [(R * cd(a), R * sd(a)) for a in range(0, 360, 60)]
for k, (x, y) in enumerate(posts):
    p.add(log((x, y, -.4), (x * .985, y * .985, H), .115, 80 + k), 'wood_log', 70); p.add([log((x * .99, y * .99, H - .35), (x * .99 + s * .30 * -y / R, y * .99 + s * .30 * x / R, H + .08), .06, 90 + k * 2 + s) for s in (1, -1)], 'wood_log', 70)
    x1, y1 = posts[(k + 1) % 6]; e = .04; p.add(log((x - (x1 - x) * e, y - (y1 - y) * e, H), (x1 + (x1 - x) * e, y1 + (y1 - y) * e, H), .085, 110 + k), 'wood_log', 70); p.add(log((x * 1.20, y * 1.20, H - .74), (x * .30, y * .30, H + 1.42), .06, 130 + k), 'wood_log', 70)
    p.add(log(((x + x1) * .67, (y + y1) * .67, H - .66), ((x + x1) * .165, (y + y1) * .165, H + 1.44), .05, 140 + k), 'wood_log', 70)
    # strings of mango leaves and marigolds from post to post
    n = 15; P = [V((x + (x1 - x) * t, y + (y1 - y) * t, H - .10 - .22 * math.sin(pi * t))) for t in (j / n for j in range(n + 1))]; p.add(sweep(P, .010, 4, tint=lambda a, t: DRY), 'cloth_thread'); az = math.degrees(math.atan2(y1 - y, x1 - x))
    for j in range(1, n): p.add(petal(.24, .085, -78, -92, .2, 5, 2, LEAF, mix(LEAF, DEEP, U(0, 1)), .4, .3).rot(z=az + 90 + U(-25, 25)).move(*P[j]), 'leaf_mango', 70) if j % 2 else p.add(ball(.05, P[j] - V((0, 0, .05)), 8, 6), 'bloom_marigold', 80)
def cone(r0, z0, r1, z1, th, seg=36, sag=.10): rows = 6; out = [(r0 + (r1 - r0) * k / rows, z0 + (z1 - z0) * k / rows - sag * math.sin(pi * k / rows)) for k in range(rows + 1)]; inn = [(r - .02, z - th) for r, z in out][::-1]; q = out + inn + [out[0]]; return rev(q, seg, lambda a, k: 1 + .012 * math.sin(math.radians(a * 7)) + .010 * math.sin(math.radians(a * 13 + 40)))
p.add(cone(4.55, H - .52, 1.05, H + 1.80, .20), 'thatch', 50)
for k in range(6): a = k * 60 + 30; p.add(log((.92 * cd(a), .92 * sd(a), H + 1.62), (.86 * cd(a), .86 * sd(a), H + 2.42), .045, 150 + k), 'wood_log', 70)
p.add(cone(1.62, H + 2.08, .03, H + 3.10, .14, 24, .06), 'thatch', 50); p.add([kalash(.16, H + 3.02, .42)], 'brass', 60)
finish('yajna_kit', [('vedi+things', (3.4, -6.6, 3.6), (0, -.6, .3), 36), ('vedi+things+shala', (6.5, -11, 3.4), (0, 0, 2.4), 34)])
