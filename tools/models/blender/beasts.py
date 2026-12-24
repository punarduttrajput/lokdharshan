# The animals of Bhurloka (js/life/animals.js, js/scene/draught.js, js/scene/nandi.js), in place of the bought-in ones:
#   cow     a desi cow: small hump, long dewlap, hanging ears, an udder         bull     a zebu bull: high hump, lyre horns
#   nandi   the same bull dressed for Shiva's door: gilt horns, garland, bell, saddle cloth       horse   a Marwari, ears curving in
#   (beasts_wild.py: elephant, a tusker of the hills; tiger; snake, a cobra with its hood spread)
# clips: Idle, Eating, Idle_Headlow, Walk, Gallop; the elephant has no Gallop, the tiger does not eat; the snake Idle, Walk, Strike
#   blender --background --python beasts.py -- <work folder> <which>      then shrink.mjs <work>/<which>.glb models/animals/<which>.glb
import os, sys; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from beast_kit import *
random.seed(5); C = lambda *c: lin(c); W_ = sys.argv[-1]; SH = lambda p, f=9: .5 + .5 * math.sin(p.y * f + p.z * f * 1.4 + math.sin(p.x * f * 1.9)); ab = lambda p: V((abs(p.x), p.y, p.z)); near_ = lambda p, q, r: math.exp(-((ab(p) - V(q)).length / r) ** 2)
def legs(s, F, H): return [SW([(s * x, y, z) for x, y, z in P], R, up=FW) for P, R in (F + H)]
def eye(tree, items, y, z, r, iris, lid, side=.5, deep=.009, front=False):
    for s in (1, -1):
        o, d = (V((s * side, y, z)), V((-s, 0, 0))) if not front else (V((s * side, y - .5, z)), V((0, 1, 0))); h = tree.ray_cast(o, d)[0]; n = V((s, 0, 0)) if not front else V((s * .35, -.94, 0)); e = h - n * deep
        items.append((ball(r, e, 14, 10).tint(lambda p, e=e, n=n: C(.03, .02, .02) if ((p - e).normalized() - n).length < .55 else iris), 'eye', 'head', 70)); L = V((0, 1, 0)) if not front else V((1, 0, 0))
        items.append((sweep([e + n * r * (.55 + .25 * math.sin(a)) + L * (-r * 1.25 * math.cos(a)) + V((0, 0, r * .95 * math.sin(a))) for a in (pi * j / 8 for j in range(9))], r * .30, 6).tint(lid), 'hide', 'head', 70))
def tailbones(P): return {f'tail{i + 1}': ('hips' if i == 0 else f'tail{i}', P[i], P[i + 1]) for i in range(len(P) - 1)}
def tailw(P):
    P = [V(p) for p in P]
    def f(p): d = [seg_(p, a, b) for a, b in zip(P, P[1:])]; w = {f'tail{i + 1}': (max(.01, x)) ** -3 for i, x in enumerate(d)}; t = sum(w.values()); return {q: x / t for q, x in w.items() if x / t > .05}
    return f
def tuft(at_, L, r, c0, c1, n=9, mat='hair'):
    x, y, z = at_; return (join([sweep(spl([(x, y, z), (x + r * cd(a), y + r * sd(a), z - L * .3), (x + r * .8 * cd(a), y + r * .8 * sd(a), z - L * .7), (x, y, z - L * (1 - .1 * (k % 3)))], 7), lambda t: r * .42 * math.sin(pi * (.15 + .8 * t)) + .001, 5, tint=lambda a, t: mix(c0, c1, t)) for k, a in enumerate(range(0, 360, 360 // n))]), mat, 'tail', 80)
def hoof(s, x, y, w, bone, c, solid_=False):
    if solid_: return [(sweep([V((s * x, y, .075)), V((s * x, y - .022, .04)), V((s * x, y - .040, .002))], [(w * .82, w * .95), (w * .98, w * 1.18), (w * 1.12, w * 1.38)], 14, up=FW).tint(c), 'hoof', bone, 60)]
    return [(sweep([V((s * x + q * w * .46, y + .004, .075)), V((s * x + q * w * .50, y - .020, .04)), V((s * x + q * w * .53, y - .034, .002))], [(w * .52, w * .90), (w * .56, w * 1.05), (w * .60, w * 1.22)], 11, up=FW).tint(c), 'hoof', bone, 60) for q in (1, -1)]
walk4 = {('h', 'l'): 0, ('f', 'l'): .25, ('h', 'r'): .5, ('f', 'r'): .75}
def face(c, ax, short, wide, at_):  # (a head's length and the breadth of its muzzle, set after it is melted together)
    c, ax = V(c), V(ax).normalized()
    def f(p):
        d = (p - c).dot(ax)
        return V((p.x * wide * smooth((d - at_) / .15), 0, 0)) - ax * d * short if d > 0 and (p - c - ax * d).length < .26 else V()
    return f
vb = lambda B: {q: (a, V(b), V(c)) for q, (a, b, c) in B.items()}

# ======================================== cattle ========================================
def zebu(name):
    bull = name != 'cow'; dressed = name == 'nandi'; K = 1.10 if bull else 1.0
    flesh = [SW([(0, -.76, 1.04), (0, -.52, 1.03), (0, -.15, .98), (0, .22, .955), (0, .52, 1.03), (0, .74, 1.07), (0, .85, 1.04)], [(.12, .18), (.235, .335), (.285, .345), (.305 if not bull else .285, .350 if not bull else .325), (.255, .30), (.195, .245), (.08, .13)], 34, 24),
             SW([(0, -.52, 1.13), (0, -.80, 1.22), (0, -1.02, 1.37), (0, -1.16, 1.45)], [(.20, .31), (.15 * K, .235), (.110 * K, .165), (.09, .12)]),
             SW([(0, -.48, .74), (0, -.74, .82), (0, -.96, 1.00), (0, -1.10, 1.22)], [(.035, .12), (.030, .17), (.026, .15), (.03, .07)]),  # the dewlap
             SW([(0, -1.09, 1.52), (0, -1.20, 1.49), (0, -1.34, 1.33), (0, -1.48, 1.15), (0, -1.555, 1.05), (0, -1.58, 1.01)], [(.075, .070), (.112, .105), (.094, .098), (.068, .074), (.070, .060), (.050, .038)], 30, 20, up=(0, -1, .8)),
             SW([(0, -1.18, 1.35), (0, -1.33, 1.19), (0, -1.47, 1.045), (0, -1.51, 1.015)], [(.068, .055), (.058, .045), (.054, .036), (.036, .024)], up=(0, -1, .8)), ball(.045, (0, -1.11, 1.555), 10, 8, (1.5, 1, .8))]
    hz = 1.60 if bull else 1.42; flesh.append(SW([(0, -.18, 1.24), (0, -.34, hz - .10), (0, -.47, hz - (.10 if bull else .08)), (0, -.62, 1.28)], [(.08, .08), (.125 if bull else .10, .13 if bull else .09), (.120 if bull else .09, .13 if bull else .09), (.08, .10)]))
    if not bull: flesh += [ball(.145, (0, .33, .64), 14, 10, (1, 1.15, .85))] + [SW([(s * .055, y, .56), (s * .060, y, .475)], [(.022, .022), (.012, .012)], 5, 8) for s in (1, -1) for y in (.27, .39)]
    else: flesh.append(SW([(0, .02, .66), (0, .24, .60), (0, .34, .62)], [(.04, .06), (.045, .07), (.03, .04)]))
    for s in (1, -1):
        flesh += legs(s, [([(.15, -.42, 1.14), (.19, -.50, .92), (.168, -.47, .70), (.152, -.46, .56)], [(.08, .15), (.115, .17), (.085, .115), (.062, .074)]), ([(.152, -.46, .60), (.148, -.468, .43), (.147, -.475, .38), (.146, -.462, .28), (.145, -.46, .14), (.145, -.472, .092), (.145, -.496, .060)], [(.064, .076), (.054, .060), (.053, .057), (.037, .043), (.034, .039), (.041, .047), (.045, .053)])],
                      [([(.14, .60, 1.14), (.185, .53, .92), (.185, .42, .75), (.168, .47, .61)], [(.10, .15), (.125, .21), (.11, .16), (.074, .10)]), ([(.168, .46, .64), (.152, .56, .485), (.147, .605, .415), (.146, .59, .31), (.145, .56, .14), (.145, .545, .092), (.145, .522, .060)], [(.074, .095), (.049, .066), (.050, .064), (.038, .046), (.035, .040), (.042, .047), (.046, .054)])])
        flesh += [ball(.055, (s * .165, .50, 1.235), 10, 8, (.8, 1.2, .8)), ball(.045, (s * .05, .80, 1.16), 10, 8), ball(.034, (s * .038, -1.555, 1.065), 9, 7), ball(.04, (s * .088, -1.235, 1.455), 10, 8)]
    CREAM_, GREY, DARK, PINK, DUST = C(.93, .90, .84), C(.36, .35, .36), C(.16, .14, .14), C(.74, .56, .50), C(.62, .54, .44); g_ = 0 if dressed else (.75 if bull else .22)
    FC = face((0, -1.12, 1.50), (0, -.69, -.72), .14, .16, .36)
    def tweak(p): a = ab(p); f = FC(p) + V((0, .016, 0)) * math.exp(-((a - V((.036, -1.605, 1.075))).length / .013) ** 2); return f + (V((p.x, 0, 0)).normalized() * .006 * math.sin((p.y * .7 + p.z) * 52) if abs(p.x) > .012 and -1.05 < p.y < -.5 and .7 < p.z < 1.30 else V())
    def colour(p, n):
        c = mix(CREAM_, GREY, g_ * (.25 + .75 * max(math.exp(-((p.y + .55) / .32) ** 2), math.exp(-((p.y - .62) / .22) ** 2))) * (.6 + .4 * SH(p, 6)) + .10 * SH(p, 11)); c = mix(c, DARK, max(.94 * near_(p, (.03, -1.515, 1.105), .078), .7 * near_(p, (.10, -1.22, 1.445), .038))); c = c if bull else mix(c, PINK, .8 * near_(p, (.03, .33, .54), .13))
        return mix(mix(c, DUST, .55 * max(0, 1 - p.z / .32)), DARK, .5 * max(0, 1 - p.z / .13))
    SK, tree = skin(flesh, colour, .0135, 9500, 8, tweak); items = [(SK, 'hide', None, 180)]; add = lambda g, m, w, a=70: items.append((g if isinstance(g, Geo) else join(g), m, w, a))
    T_ = [(0, .85, 1.17), (0, .92, .92), (0, .925, .66), (0, .92, .30)]
    B = {'barrel': (None, (0, .20, .98), (0, -.28, 1.00)), 'chest': ('barrel', (0, -.28, 1.00), (0, -.62, 1.06)), 'neck': ('chest', (0, -.58, 1.14), (0, -.90, 1.28)), 'nape': ('neck', (0, -.90, 1.28), (0, -1.13, 1.45)), 'head': ('nape', (0, -1.13, 1.46), (0, -1.51, 1.09)), 'hips': ('barrel', (0, .28, 1.02), (0, .80, 1.07)), **tailbones(T_)}
    for s, sg in (('l', 1), ('r', -1)): B.update({f'fa_{s}': ('chest', (sg * .155, -.42, 1.06), (sg * .168, -.47, .66)), f'fb_{s}': (f'fa_{s}', (sg * .168, -.47, .66), (sg * .147, -.475, .40)), f'fc_{s}': (f'fb_{s}', (sg * .147, -.475, .40), (sg * .145, -.472, .105)), f'fd_{s}': (f'fc_{s}', (sg * .145, -.472, .105), (sg * .145, -.54, .01)),
        f'ha_{s}': ('hips', (sg * .15, .56, 1.02), (sg * .185, .42, .71)), f'hb_{s}': (f'ha_{s}', (sg * .185, .42, .71), (sg * .147, .605, .415)), f'hc_{s}': (f'hb_{s}', (sg * .147, .605, .415), (sg * .145, .545, .105)), f'hd_{s}': (f'hc_{s}', (sg * .145, .545, .105), (sg * .145, .475, .01)), f'ear_{s}': ('head', (sg * .10, -1.13, 1.49), (sg * .28, -1.12, 1.36))})
    B = vb(B); udder = lambda p: abs(p.x) < .13 and .14 < p.y < .52 and .44 < p.z < .78
    def rule(k, p):
        q = k.split('_')
        if len(q) > 1: return (p.x > 0) == (q[1] == 'l') and p.z < (1.18 if q[0][1] == 'a' else .92) and (-.68 < p.y < -.22 if q[0][0] == 'f' else p.y > .20) and not udder(p) and abs(p.x) > .05
        if k in ('barrel', 'chest', 'hips') and p.z < .60 and abs(p.x) > .07 and not udder(p) and p.y > -.6: return False
        return not (k == 'head' and p.y > -1.08 or k == 'nape' and p.y > -.72 or k == 'neck' and p.y > -.48 or k in ('barrel', 'hips', 'chest') and p.y < -1.0)
    H0, H1, H2 = (C(.90, .86, .80), C(1, 1, 1), C(.95, .90, .85)) if dressed else (C(.30, .27, .25), C(.55, .50, .45), C(.14, .12, .12)); hm = 'gold' if dressed else 'horn'
    for s, q in ((1, 'l'), (-1, 'r')):
        P = [(.065, -1.12, 1.555), (.16, -1.09, 1.62), (.25, -1.06, 1.75), (.265, -1.08, 1.92), (.20, -1.12, 2.06), (.165, -1.13, 2.12)] if bull else [(.060, -1.12, 1.555), (.115, -1.09, 1.595), (.165, -1.10, 1.665), (.165, -1.15, 1.745), (.145, -1.18, 1.785)]; r0 = .044 if bull else .027
        add(sweep(spl([(s * x, y, z) for x, y, z in P], 36), lambda t: r0 * (1 - t) ** .75 * (1 + .05 * math.sin(t * 130) * (1 - t)) + .003, 11, tint=lambda a, t: mix(mix(H0, H1, .5 + .5 * math.sin(t * 130)), H2, max(0, t * 1.6 - .6))), hm, 'head', 60)
        e = petal(.27, .135, -14, -62, .55, 9, 6, CREAM_, CREAM_, .52, .30); e = e.tint(lambda p: mix(PINK, mix(CREAM_, GREY, g_ * .6), min(1, abs(p.y) * 22))); add((e if s > 0 else e.scale(-1, 1, 1)).rot(z=s * 8).move(s * .095, -1.125, 1.495), 'hide', f'ear_{q}')
        items += hoof(s, .145, -.482, .046, f'fd_{q}', C(.17, .15, .14)) + hoof(s, .145, .532, .046, f'hd_{q}', C(.17, .15, .14))
    eye(tree, items, -1.222, 1.447, .023, C(.12, .06, .03), DARK)
    add(sweep(spl(T_, 24), lambda t: .032 * (1 - t) ** .7 + .010, 8).tint(mix(CREAM_, GREY, g_ * .5)), 'hide', 'tail'); items.append(tuft((0, .922, .48), .32, .036, C(.10, .08, .08), C(.05, .04, .04)))
    if dressed:
        def onback(a, y, off): o = V((0, y, .98)); d = V((math.sin(a), 0, math.cos(a))); return (tree.ray_cast(o + d, -d, 1.0)[0] or o + d * .3) + d * off
        y0, y1, a1 = -.12, .50, 1.75; RED, ORE = C(.60, .06, .09), C(.95, .72, .26)
        add(grid(lambda i, j: onback(-a1 + 2 * a1 * i, y0 + (y1 - y0) * j, .014), 40, 20, lambda i, j: ORE if min(i, 1 - i) < .04 or min(j, 1 - j) < .06 or (round(i * 40) % 5 == 0 and round(j * 20) % 5 == 0) else RED), 'cloth', None)
        add([ball(.017, onback(sg * a1, y0 + .62 * j / 15, .02) - V((0, 0, .022)), 7, 5, (1, 1, 1.5)) for sg in (1, -1) for j in range(16)], 'gold', None)
        def loop(yf, zf, tilt, off, n=44):
            c = V((0, yf, zf)); D = [V((math.sin(a), math.cos(a) * sd(tilt), math.cos(a) * cd(tilt))) for a in (2 * pi * k / 90 for k in range(90))]; R = [min(.33, ((tree.ray_cast(c + d * .9, -d, .9)[0] or c + d * .2) - c).length) for d in D]
            for _ in range(4): R = [max(R[k], (R[k - 1] + R[k] + R[(k + 1) % 90]) / 3) for k in range(90)]
            P = [c + d * (r + off) for d, r in zip(D, R)]; P.append(P[0]); A = [0]
            for a, b in zip(P, P[1:]): A.append(A[-1] + (b - a).length)
            def pt(s): i = next((i for i in range(90) if A[i + 1] >= s), 89); return P[i].lerp(P[i + 1], (s - A[i]) / (A[i + 1] - A[i]))
            return [pt(A[-1] * k / n) for k in range(n + 1)]
        for yf, zf, tl, off, r, cols in ((-.93, 1.24, 14, .030, .034, (C(.98, .55, .08), C(1, .76, .16))), (-.86, 1.20, 12, .026, .030, (C(.95, .93, .86), C(.98, .55, .08)))): add([ball(r * (1 if j % 4 else 1.15), p, 7, 5).tint(cols[j % 2] if j % 4 else C(.42, .16, .10)) for j, p in enumerate(loop(yf, zf, tl, off, 42)[:-1])], 'flower', None, 80)
        L = loop(-1.0, 1.30, 20, .014); lo = min(L, key=lambda p: p.z); add(sweep(L, .013, 7, caps=False), 'gold', None); add(rev([(0, 0), (.018, 0), (.036, -.03), (.048, -.085), (.060, -.10), (0, -.10)], 14).move(lo.x, lo.y, lo.z - .01), 'gold', None); add(ball(.016, (lo.x, lo.y, lo.z - .125), 7, 6), 'gold', None)
        br = tree.ray_cast(V((0, -2.2, 1.44)), V((0, 1, 0)))[0]; add(ball(.040, br, 12, 8, (1, .4, 1.3)), 'gold', 'head'); add([ball(.012, (tree.ray_cast(V((sg * .020 * j, -2.2, 1.455 + .007 * j)), V((0, 1, 0)))[0] or br), 6, 5) for sg in (1, -1) for j in range(2, 6)], 'gold', 'head')
        for y in (-.462, .56): add([sweep([V((sg * .146 + .050 * cd(a), y + .054 * sd(a), .20)) for a in range(0, 361, 24)], .011, 6, caps=False) for sg in (1, -1)], 'gold', None)
    arm, ob = build(name, items, B, dict(barrel=.32, chest=.30, hips=.30, neck=.20, nape=.15, head=.15, fa=.115, ha=.14, fb=.07, hb=.075), rule, tailw(T_), .36)
    G = dict(size=1, walk=(1.15, 1.02, .64, walk4, .105), run=(.62, 2.35, .34, {('h', 'l'): 0, ('h', 'r'): .12, ('f', 'l'): .46, ('f', 'r'): .60}, .24), side=(-1, 1), swing=(.42, .48), bow=.14, low=(1.22, .36, -.98), Eating=6.0, Idle=4.0, Idle_Headlow=4.0, stoop=.02)
    clips(name, arm, ob, B, G, ['Idle', 'Idle_Headlow'] if dressed else ['Idle', 'Eating', 'Idle_Headlow', 'Walk', 'Gallop'], None, [[('Idle', 0, 0), ('Idle', 0, 1), ('Idle_Headlow', 1, 1), ('Idle', 0, 2)] if dressed else [('Idle', 0, 0), ('Idle', 0, 1), ('Eating', 3, 1), ('Idle', 0, 2), ('Walk', .3, 1), ('Walk', .8, 1), ('Gallop', .1, 1), ('Gallop', .3, 1)], name, 5.4, (0, -.30, .95), 44, 440, 400])

# ======================================== the horse ========================================
def horse(name):
    flesh = [SW([(0, -.68, 1.16), (0, -.44, 1.15), (0, -.05, 1.12), (0, .28, 1.14), (0, .55, 1.20), (0, .76, 1.19), (0, .86, 1.14)], [(.10, .16), (.205, .33), (.240, .315), (.225, .285), (.225, .265), (.165, .215), (.06, .10)], 34, 24), SW([(0, -.10, 1.38), (0, -.32, 1.46), (0, -.54, 1.42)], [(.06, .06), (.07, .075), (.07, .09)]),
             SW([(0, -.48, 1.22), (0, -.72, 1.45), (0, -.90, 1.70), (0, -.98, 1.86)], [(.155, .29), (.115, .215), (.085, .155), (.068, .11)], up=(0, 1, .6)), SW([(0, -.95, 1.90), (0, -1.04, 1.91), (0, -1.18, 1.78), (0, -1.32, 1.58), (0, -1.41, 1.45), (0, -1.435, 1.41)], [(.05, .06), (.082, .092), (.073, .098), (.052, .068), (.055, .056), (.036, .034)], 30, 20, up=(0, -1, .8)),
             SW([(0, -1.02, 1.76), (0, -1.15, 1.63), (0, -1.33, 1.465), (0, -1.39, 1.42)], [(.056, .088), (.050, .062), (.040, .036), (.026, .024)], up=(0, -1, .8)), ball(.09, (0, -.64, 1.10), 12, 9, (1.5, .8, 1.3))]
    for s in (1, -1):
        flesh += legs(s, [([(.12, -.40, 1.22), (.16, -.48, 1.03), (.138, -.44, .85), (.122, -.44, .70)], [(.07, .14), (.095, .155), (.072, .10), (.050, .066)]), ([(.122, -.44, .74), (.117, -.445, .57), (.116, -.455, .505), (.115, -.445, .43), (.115, -.445, .21), (.115, -.455, .148), (.115, -.488, .062)], [(.053, .067), (.044, .049), (.049, .053), (.032, .037), (.029, .035), (.036, .042), (.035, .042)])],
                      [([(.10, .56, 1.28), (.16, .53, 1.05), (.162, .42, .87), (.142, .50, .71)], [(.11, .15), (.135, .23), (.11, .16), (.065, .09)]), ([(.142, .49, .74), (.127, .61, .585), (.121, .655, .515), (.12, .64, .41), (.12, .61, .21), (.12, .60, .148), (.12, .567, .062)], [(.064, .084), (.046, .062), (.048, .063), (.035, .043), (.031, .037), (.037, .043), (.036, .043)])])
        flesh += [ball(.034, (s * .062, -1.085, 1.86), 9, 7), ball(.026, (s * .030, -1.425, 1.47), 8, 6), ball(.05, (s * .055, -1.03, 1.72), 10, 8)]
    FC = face((0, -1.0, 1.92), (0, -.69, -.72), .15, .18, .36); PALE, SHADE, POINT = C(.97, .96, .94), C(.82, .79, .76), C(.22, .20, .21)
    def colour(p, n): c = mix(PALE, SHADE, .45 * SH(p, 7)); c = mix(c, POINT, .95 * smooth((.62 - p.z) / .22)); return mix(c, POINT, .75 * near_(p, (.02, -1.365, 1.50), .07))
    SK, tree = skin(flesh, colour, .0125, 9500, 8, lambda p: FC(p) + V((0, .012, 0)) * math.exp(-((ab(p) - V((.034, -1.455, 1.475))).length / .012) ** 2)); items = [(SK, 'hide', None, 180)]; add = lambda g, m, w, a=70: items.append((g if isinstance(g, Geo) else join(g), m, w, a))
    T_ = [(0, .86, 1.30), (0, 1.00, 1.14), (0, 1.04, .86), (0, 1.03, .40)]
    B = {'barrel': (None, (0, .20, 1.16), (0, -.22, 1.18)), 'chest': ('barrel', (0, -.22, 1.18), (0, -.56, 1.22)), 'neck': ('chest', (0, -.52, 1.28), (0, -.76, 1.54)), 'nape': ('neck', (0, -.76, 1.54), (0, -.98, 1.86)), 'head': ('nape', (0, -.98, 1.88), (0, -1.36, 1.50)), 'hips': ('barrel', (0, .24, 1.20), (0, .80, 1.24)), **tailbones(T_)}
    for s, sg in (('l', 1), ('r', -1)): B.update({f'fa_{s}': ('chest', (sg * .13, -.38, 1.18), (sg * .138, -.45, .80)), f'fb_{s}': (f'fa_{s}', (sg * .138, -.45, .80), (sg * .116, -.455, .505)), f'fc_{s}': (f'fb_{s}', (sg * .116, -.455, .505), (sg * .115, -.455, .15)), f'fd_{s}': (f'fc_{s}', (sg * .115, -.455, .15), (sg * .115, -.54, .01)),
        f'ha_{s}': ('hips', (sg * .12, .54, 1.16), (sg * .16, .43, .82)), f'hb_{s}': (f'ha_{s}', (sg * .16, .43, .82), (sg * .121, .655, .515)), f'hc_{s}': (f'hb_{s}', (sg * .121, .655, .515), (sg * .12, .60, .15)), f'hd_{s}': (f'hc_{s}', (sg * .12, .60, .15), (sg * .12, .515, .01)), f'ear_{s}': ('head', (sg * .045, -.99, 1.965), (sg * .03, -.985, 2.12))})
    B = vb(B)
    def rule(k, p):
        q = k.split('_')
        if len(q) > 1: return (p.x > 0) == (q[1] == 'l') and p.z < (1.30 if q[0][1] == 'a' else 1.02) and (-.68 < p.y < -.22 if q[0][0] == 'f' else p.y > .20) and abs(p.x) > .03
        if k in ('barrel', 'chest', 'hips') and p.z < .77 and abs(p.x) > .05: return False
        return not (k == 'head' and p.y > -.95 or k == 'nape' and (p.y > -.62 or p.z < 1.42) or k == 'neck' and p.y > -.42 or k in ('barrel', 'hips', 'chest') and (p.y < -.80 or p.z > 1.62))
    HR, HR2 = C(1, 1, 1), C(.70, .68, .66); crest = spl([(0, -.36, 1.53), (0, -.56, 1.66), (0, -.74, 1.84), (0, -.90, 1.99), (0, -1.00, 2.01)], 40)
    for j, p in enumerate(crest):
        for r in range(2):
            L = (.20 + .10 * math.sin(pi * j / 40)) * U(.8, 1.15); out = U(.030, .062) * (1 if (j + r) % 2 else -1)
            add(sweep(spl([tuple(p + V((U(-.012, .012), .012 * r, -.02))), tuple(p + V((out, .02, -.015))), tuple(p + V((out * 1.8, .05 + U(-.02, .02), -L * .55))), tuple(p + V((out * 1.7, .07 + U(-.03, .03), -L)))], 7), lambda t: (.020 * (1 - t) ** .6 + .002, .008), 5, tint=lambda a, t, c=U(0, 1): mix(HR, HR2, c)), 'hair', None, 80)
    add([sweep(spl([(x, -.99, 2.0), (x * 1.4, -1.07, 1.98), (x * 1.9 + U(-.01, .01), -1.125, 1.88 - U(0, .03))], 6), lambda t: (.014 * (1 - t) + .001, .006), 5).tint(HR2) for x in (-.03, -.018, -.006, .006, .018, .03)], 'hair', 'head')
    add([sweep(spl([(.012 * cd(a), .85, 1.31), (.05 * cd(a), .99 + .035 * sd(a), 1.16), (.075 * cd(a), 1.05 + .055 * sd(a), .86), (.06 * cd(a), 1.04 + .05 * sd(a), .60), (.02 * cd(a), 1.03, .36 + U(0, .08))], 14), lambda t: .026 * math.sin(pi * (.12 + .84 * t)) + .002, 6, tint=lambda q, t, c=U(0, 1): mix(HR, HR2, c)) for a in range(0, 360, 24)], 'hair', 'tail', 80)
    for s, q in ((1, 'l'), (-1, 'r')):
        e = petal(.155, .070, 78, 118, .75, 7, 4, SHADE, SHADE, .45, .5).tint(lambda p: mix(C(.55, .45, .42), PALE, min(1, abs(p.y) * 40))); add((e if s > 0 else e.scale(-1, 1, 1)).rot(z=-s * 35).move(s * .048, -.985, 1.965), 'hide', f'ear_{q}')
        items += hoof(s, .115, -.488, .040, f'fd_{q}', C(.20, .18, .17), True) + hoof(s, .12, .567, .040, f'hd_{q}', C(.20, .18, .17), True)
    eye(tree, items, -1.083, 1.837, .027, C(.10, .05, .03), POINT, .5, .006)
    arm, ob = build(name, items, B, dict(barrel=.30, chest=.28, hips=.28, neck=.20, nape=.14, head=.14, fa=.10, ha=.13, fb=.06, hb=.07), rule, tailw(T_), .34)
    G = dict(size=1, walk=(1.05, 1.45, .62, walk4, .12), run=(.56, 3.0, .30, {('h', 'l'): 0, ('h', 'r'): .14, ('f', 'l'): .40, ('f', 'r'): .56}, .30), side=(-1, 1), swing=(.45, .50), bow=.18, low=(1.55, .38, -1.42), Eating=6.0, Idle=4.0, Idle_Headlow=4.0, stoop=.03, reach=.30, leap=.07, ear=lambda sg, ph, go: Rz(sg * .25 * max(0, math.sin(ph * 2 + sg)) ** 4))
    clips(name, arm, ob, B, G, ['Idle', 'Eating', 'Idle_Headlow', 'Walk', 'Gallop'], None, [[('Idle', 0, 0), ('Idle', 0, 1), ('Eating', 3, 1), ('Idle', 0, 2), ('Walk', .3, 1), ('Walk', .8, 1), ('Gallop', .1, 1), ('Gallop', .3, 1)], name, 6.0, (0, -.15, 1.08), 44, 440, 420])

if __name__ == '__main__':
    if W_ in ('cow', 'bull', 'nandi'): zebu(W_)
    elif W_ == 'horse': horse(W_)
    else: exec(open(HERE + '/beasts_wild.py', encoding='utf8').read())
