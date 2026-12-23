# The birds and the fish (js/scene/wildlife.js), facing -y (the game's +z), as large as they stand in the game (1.5 units
# to a metre, the small ones a little larger than life). A bird comes in two shapes: X, its wings spread to fly, and
# X_rest, its wings folded (standing, or afloat). Three materials say what may move, and the game's shader moves it:
#   plume  the body     wing  a wing, about its shoulder (the dancing peacock's: its fan)     neck  the neck and head, dipping to feed
# A fish is one long piece, bent by the shader as it swims.
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
random.seed(9)
MAT.update({'plume': ((1, 1, 1), 0, .75, None), 'wing': ((1, 1, 1), 0, .75, None), 'neck': ((1, 1, 1), 0, .7, None), 'scale': ((1, 1, 1), .1, .35, None)})
def at(vals, t): x = max(0, min(1, t)) * (len(vals) - 1); i = min(int(x), len(vals) - 2); u = x - i; u = u * u * (3 - 2 * u); a, b = vals[i], vals[i + 1]; return tuple(p + (q - p) * u for p, q in zip(a, b)) if isinstance(a, tuple) else a + (b - a) * u
mir = lambda g: g.scale(-1, 1, 1)
L_ = lambda r, g, b: lin((r, g, b))
INK, WHITE_, HORN = L_(.05, .05, .06), L_(.97, .96, .93), L_(.35, .30, .26)

def tube(p, m, pts, rad, tint, n=14, seg=10, up=(0, 0, 1), ang=70): p.add(sweep(spl(pts, n), lambda t: at(rad, t), seg, up=None if m == 'neck' else up, tint=tint if callable(tint) else (lambda a, t: tint)), m, ang)
def eyes(p, x, y, z, r, c=INK): p.add([ball(r, (s * x, y, z), 6, 4) .tint(c) for s in (1, -1)], 'neck', 80)
def beak(p, a, b, r, c, bend=(0, 0, 0)): a, b, k = V(a), V(b), V(bend); p.add(sweep([a.lerp(b, t) + k * t * t for t in (0, .4, .75, 1)], lambda t: (r * (1 - t * .92), r * (1 - t * .9)), 6, up=(0, 0, 1), tint=lambda a_, t: c), 'neck', 50)
# a wing spread: the arm goes forward to the wrist and back again, its edge in soft scallops, long feathers at the tip
def wing(p, hx, y0, z0, span, chord, cols, nf=6, flen=.42, fw=.12, fwd=.16, spread=(-4, 82), scal=9):
    cov, sec, prim = cols; lead = lambda u: y0 - span * at([0, fwd * .7, fwd, fwd * .75, fwd * .35], u); ch = lambda u: chord * at([1, .98, .92, .78, .46], u) * (1 + .05 * abs(math.sin(u * scal * pi)))
    g = grid(lambda u, v: V((hx + span * .82 * u, lead(u) + ch(u) * v, z0 + .10 * chord * math.sin(pi * min(1, v * 1.5)) * (1 - .5 * u))), 9, 4, lambda u, v: mix(mix(cov, sec, (v - .25) * 2.2), prim, max(0, u * 1.3 - .55) * v + max(0, v - .85) * 2))
    f = [petal(span * flen * at([.62, .9, 1, .92, .74], k / (nf - 1)), span * fw, 0, 5, .12, 5, 2, mix(sec, prim, .3), prim, .5, .55).rot(z=spread[0] + (spread[1] - spread[0]) * k / (nf - 1)).move(hx + span * (.80 - .10 * k / (nf - 1)), lead(.98) + chord * .40 * k / (nf - 1), z0 - .004 * k) for k in range(nf)]
    p.add([g] + f, 'wing', 60); p.add([mir(x) for x in [g] + f], 'wing', 60)
# a wing folded against the side: coverts, then the long feathers lying one over another toward the tail
def folded(p, hx, y0, y1, z0, z1, h, cols, thick=.045):
    cov, sec, prim = cols
    for s in (1, -1):
        p.add(sweep(spl([(s * hx * .78, y0, z0), (s * hx, y0 + (y1 - y0) * .3, z0 + h * .05), (s * hx * .86, y0 + (y1 - y0) * .68, (z0 + z1) / 2), (s * hx * .22, y1, z1)], 11), lambda t: (thick * at([.5, 1, .8, .25], t), h * at([.45, 1, .72, .10], t)), 9, up=(0, 0, 1), tint=lambda a, t: mix(mix(cov, sec, t * 2.6 - .5), prim, t * 3 - 1.9 + .25 * (sd(a) < -.3) + .16 * math.sin(t * 46))), 'plume', 60)
def tailfan(p, at_, L, W, n, a, cols, m='plume', droop=-4): p.add([petal(L * (1 - .10 * abs(k / max(1, (n - 1) / 2) - 1)), W, droop, droop - 3, .06, 4, 2, cols[0], cols[1], .7, .5).rot(z=90 + (k / max(1, n - 1) - .5) * 2 * a).move(at_[0], at_[1], at_[2] - .003 * k) for k in range(n)], m, 60)
def legs(p, x, y, z, foot, r, c, knee=.0, toes=.12):
    for s in (1, -1):
        p.add(sweep(spl([(s * x, y, z), (s * x, y + knee, z * .5 + foot * .5), (s * x, y - .01, foot + r)], 5), r, 5, tint=lambda a, t: c), 'plume', 60)
        p.add([sweep([V((s * x, y, foot + r)), V((s * x + toes * sd(b), y - toes * cd(b), foot + r * .5))], lambda t: r * (1 - t * .6), 4, tint=lambda a, t: c) for b in (-32, 0, 32, 180)], 'plume', 60)

# ======================================== the parrot (shuka): green, rose-ringed, a long tail ========================================
GR, GD, GL, RED, ROSEB, BLU = L_(.36, .72, .22), L_(.13, .42, .14), L_(.62, .85, .34), L_(.86, .14, .12), L_(.95, .48, .55), L_(.25, .55, .72)
b = Part('shuka', near=.3, dark=.4)
tube(b, 'plume', [(0, -.36, .05), (0, -.24, .03), (0, -.05, 0), (0, .16, 0), (0, .32, .01)], [(.05, .05), (.10, .10), (.115, .11), (.075, .07), (.02, .02)], lambda a, t: mix(GR, GL, -sd(a) * .9), 12)
b.add(ball(.088, (0, -.39, .075), 10, 7, (1, 1.1, 1)).tint(lambda v: mix(GR, GL, .3)), 'neck', 80); b.add(sweep([V((.093 * cd(a), -.335 + .02 * sd(a), .06 + .093 * sd(a))) for a in range(0, 361, 36)], .014, 5, caps=False).tint(lambda v: INK if v.z < .03 else ROSEB), 'neck', 80)
beak(b, (0, -.455, .085), (0, -.545, .055), .042, RED, (0, .03, -.05)); eyes(b, .066, -.425, .10, .017)
wing(b, .07, -.17, .06, .62, .24, (GR, GD, INK), 5, .40, .11); tailfan(b, (0, .26, .01), .62, .075, 5, 9, (GR, BLU))

# ======================================== the hamsa: a white swan, a gold beak ========================================
CREAMY, SHADE, BILL = L_(1, .97, .90), L_(.80, .82, .88), L_(.95, .58, .16)
def swanhead(p, y, z): p.add(ball(.115, (0, y, z), 10, 7, (.86, 1.25, .92)).tint(WHITE_), 'neck', 80); beak(p, (0, y - .10, z - .01), (0, y - .33, z - .055), .062, BILL); p.add(ball(.05, (0, y - .115, z + .03), 7, 5).tint(INK), 'neck', 80); eyes(p, .085, y - .055, z + .03, .02)
b = Part('hamsa', near=.6, dark=.35)
tube(b, 'plume', [(0, -.66, .02), (0, -.42, -.02), (0, 0, -.04), (0, .42, 0), (0, .74, .06)], [(.10, .10), (.24, .22), (.30, .27), (.20, .17), (.03, .03)], lambda a, t: mix(WHITE_, SHADE, -sd(a) * .8), 14, 12)
tube(b, 'neck', [(0, -.52, .02), (0, -.90, .06), (0, -1.28, .09), (0, -1.52, .10)], [(.12, .12), (.075, .075), (.062, .062), (.075, .075)], WHITE_, 10, 8); swanhead(b, -1.60, .115)
wing(b, .20, -.38, .10, 1.62, .56, (WHITE_, CREAMY, SHADE), 7, .34, .09); tailfan(b, (0, .60, .05), .30, .16, 5, 28, (WHITE_, CREAMY))
b = Part('hamsa_rest', near=.6, dark=.45)
tube(b, 'plume', [(0, -.68, .16), (0, -.48, .12), (0, -.02, .12), (0, .46, .20), (0, .84, .42)], [(.10, .12), (.29, .25), (.36, .30), (.24, .21), (.03, .04)], lambda a, t: mix(WHITE_, SHADE, -sd(a) * .9), 14, 12)
tube(b, 'neck', [(0, -.52, .16), (0, -.80, .34), (0, -.74, .70), (0, -.60, .98), (0, -.70, 1.20), (0, -.86, 1.22)], [(.15, .15), (.10, .10), (.07, .07), (.062, .062), (.07, .07), (.08, .08)], WHITE_, 18, 9); swanhead(b, -.92, 1.215)
folded(b, .33, -.46, .92, .30, .52, .25, (WHITE_, CREAMY, SHADE), .07); tailfan(b, (0, .68, .36), .28, .13, 5, 22, (WHITE_, CREAMY), droop=28)

# ======================================== the sarus crane: grey, its head and upper neck red ========================================
ASH, ASHD, SAR, SKIN = L_(.70, .74, .78), L_(.42, .46, .52), L_(.80, .13, .10), L_(.72, .45, .42)
def cranehead(p, y, z): p.add(ball(.10, (0, y, z), 9, 6, (.85, 1.15, .95)).tint(lambda v: SAR if v.z < z + .045 else ASH), 'neck', 80); beak(p, (0, y - .08, z), (0, y - .46, z - .05), .04, HORN); eyes(p, .078, y - .04, z + .015, .018, L_(.95, .5, .1))
b = Part('sarasa', near=.6, dark=.4)
tube(b, 'plume', [(0, -.56, .02), (0, -.34, 0), (0, .02, -.02), (0, .40, 0), (0, .66, .04)], [(.09, .09), (.19, .18), (.24, .22), (.15, .13), (.03, .03)], lambda a, t: mix(ASH, ASHD, sd(a) * .5), 12, 11)
tube(b, 'neck', [(0, -.46, .02), (0, -.90, .05), (0, -1.34, .06), (0, -1.62, .08)], [(.10, .10), (.06, .06), (.052, .052), (.065, .065)], lambda a, t: mix(ASH, SAR, t * 5 - 2.6), 12, 8); cranehead(b, -1.70, .09)
wing(b, .16, -.30, .09, 1.85, .54, (ASH, ASH, INK), 7, .32, .075); tailfan(b, (0, .54, .03), .28, .13, 5, 24, (ASH, ASHD))
for s in (1, -1): b.add(sweep(spl([(s * .07, .46, -.06), (s * .07, .95, -.06), (s * .06, 1.45, -.04)], 5), .022, 5, tint=lambda a, t: SKIN), 'plume', 60)
b = Part('sarasa_rest', near=.7, dark=.5)
tube(b, 'plume', [(0, -.50, 1.60), (0, -.32, 1.54), (0, .06, 1.48), (0, .44, 1.42), (0, .72, 1.34)], [(.10, .11), (.21, .20), (.26, .24), (.17, .16), (.03, .04)], lambda a, t: mix(ASH, ASHD, -sd(a) * .6), 12, 11)
tube(b, 'neck', [(0, -.40, 1.60), (0, -.66, 1.82), (0, -.62, 2.20), (0, -.54, 2.52), (0, -.62, 2.72)], [(.13, .13), (.075, .075), (.056, .056), (.054, .054), (.066, .066)], lambda a, t: mix(ASH, SAR, t * 5 - 2.5), 16, 8); cranehead(b, -.68, 2.77)
folded(b, .24, -.32, .82, 1.60, 1.36, .20, (ASH, ASH, INK), .06); b.add([petal(.52, .15, -20, -62, .2, 5, 2, ASH, ASHD, .6, .5).rot(z=90 + k * 13).move(0, .52, 1.48) for k in (-2, -1, 0, 1, 2)], 'plume', 60)
legs(b, .10, .06, 1.34, 0, .024, SKIN, .05, .19)

# ======================================== the dove (kapota) ========================================
DOV, DOVD, DOVP, NECKG = L_(.62, .60, .64), L_(.34, .33, .38), L_(.80, .66, .64), L_(.28, .52, .46)
b = Part('kapota', near=.25, dark=.4)
tube(b, 'plume', [(0, -.30, .04), (0, -.18, .01), (0, .02, 0), (0, .20, .01), (0, .32, .02)], [(.05, .05), (.10, .10), (.115, .105), (.07, .06), (.02, .02)], lambda a, t: mix(DOV, DOVP, -sd(a) * .8 * (1 - t)), 10)
b.add(ball(.068, (0, -.33, .075), 9, 6, (.95, 1.1, 1)).tint(lambda v: mix(DOV, NECKG, (.07 - v.z) * 9)), 'neck', 80); beak(b, (0, -.39, .07), (0, -.455, .055), .020, HORN); eyes(b, .055, -.355, .09, .013, L_(.85, .3, .1))
wing(b, .07, -.16, .05, .48, .23, (DOV, DOV, DOVD), 5, .38, .13); tailfan(b, (0, .24, .015), .20, .085, 5, 24, (DOV, DOVD))
b = Part('kapota_rest', near=.25, dark=.5)
tube(b, 'plume', [(0, -.25, .27), (0, -.15, .23), (0, .03, .20), (0, .22, .17), (0, .34, .15)], [(.05, .05), (.105, .105), (.12, .11), (.07, .06), (.02, .02)], lambda a, t: mix(DOV, DOVP, -sd(a) * .8 * (1 - t)), 10)
tube(b, 'neck', [(0, -.19, .26), (0, -.25, .35), (0, -.27, .42)], [(.085, .085), (.06, .06), (.055, .055)], lambda a, t: mix(DOV, NECKG, .8 - abs(t - .35) * 1.6), 6, 8)
b.add(ball(.066, (0, -.285, .455), 9, 6, (.95, 1.1, 1)).tint(DOV), 'neck', 80); beak(b, (0, -.34, .45), (0, -.405, .435), .020, HORN); eyes(b, .054, -.31, .47, .013, L_(.85, .3, .1))
folded(b, .115, -.15, .38, .255, .17, .095, (DOV, DOV, DOVD), .03); tailfan(b, (0, .26, .165), .22, .075, 3, 8, (DOV, DOVD), droop=-8); legs(b, .045, .02, .14, 0, .011, L_(.80, .28, .24), .02, .07)

# ======================================== the peacock (mayura): walking, its train behind it; and dancing ========================================
PB, PBD, TRG, BRZ, EYEB, EYET, GOLD_ = L_(.05, .22, .72), L_(.03, .10, .38), L_(.10, .42, .22), L_(.52, .40, .14), L_(.05, .09, .50), L_(.06, .56, .62), L_(.72, .55, .16)
def eyefeather(L, W, a0=0, a1=0, bare=.0):  # a long thin feather with an eye at its end
    nu = [0, .3, .55, .70, .78, .84, .89, .94, .98, 1]; v, c, f = [], [], []
    for t in nu:
        w = W * (.20 + .12 * t if t < .70 else at([.32, .8, 1, .92, .55, .06], (t - .70) / .30)); a = math.radians(a0 + (a1 - a0) * t); x, z = L * t * math.cos(a), L * t * math.sin(a)
        for q in range(-2, 3):
            u = q / 2; v.append(V((x, u * w / 2, z + .012 * abs(u)))); r = math.hypot((t - .885) * L / (W * .62), u * .75)
            c.append(mix(TRG, BRZ, abs(u) * .7 + .15) if t < .72 or r > .92 else GOLD_ if r > .62 else EYET if r > .36 else EYEB)
    for i in range(len(nu) - 1):
        for q in range(4): k = i * 5 + q; f.append((k, k + 5, k + 6, k + 1))
    return Geo(v, f, c, sheet=True)
def peacock(p):
    tube(p, 'plume', [(0, -.44, 1.02), (0, -.28, .94), (0, .04, .86), (0, .40, .84), (0, .62, .86)], [(.09, .10), (.20, .20), (.24, .22), (.16, .15), (.05, .05)], lambda a, t: mix(PB, mix(TRG, PBD, .3), t * 1.6 - .3), 12, 11)
    tube(p, 'neck', [(0, -.34, 1.00), (0, -.52, 1.22), (0, -.48, 1.50), (0, -.50, 1.74)], [(.14, .15), (.085, .085), (.062, .062), (.066, .066)], lambda a, t: mix(PB, EYET, .25 * (.5 + .5 * sd(a))), 13, 9)
    p.add(ball(.085, (0, -.535, 1.80), 10, 7, (.9, 1.2, .95)).tint(PB), 'neck', 80); beak(p, (0, -.61, 1.79), (0, -.73, 1.755), .032, HORN, (0, 0, -.02)); eyes(p, .070, -.565, 1.82, .017); p.add([ball(.03, (s * .070, -.555, 1.785), 6, 4, (.4, 1.2, .6)).tint(WHITE_) for s in (1, -1)], 'neck', 80)
    for k in range(-2, 3): p.add(sweep([V((0, -.52, 1.87)), V((k * .035, -.50, 1.99))], .006, 4, tint=lambda a, t: PB), 'neck', 80); p.add(ball(.022, (k * .038, -.50, 2.00), 6, 4).tint(EYET), 'neck', 80)
    folded(p, .225, -.28, .58, .98, .86, .17, (L_(.66, .60, .50), L_(.45, .34, .22), L_(.60, .32, .14)), .05); legs(p, .10, .06, .74, 0, .022, L_(.55, .50, .44), .06, .17)
b = Part('mayura_rest', near=.5, dark=.5); peacock(b)
b.add([eyefeather(1.55 + .85 * (k / 25) + random.uniform(-.08, .08), .20, -14 + 6 * (k % 3) / 2, -22 + 5 * (k % 3) / 2).rot(z=90 + (((k * 7) % 26) / 25 - .5) * 25).move(0, .42, .95 + .035 * (k % 3)) for k in range(26)], 'plume', 60)
b = Part('mayura_dance', near=.5, dark=.35); peacock(b)
for row, (n, L, y) in enumerate(((23, 2.15, .52), (20, 1.72, .47), (15, 1.25, .42))):  # the fan, three rows deep
    b.add([eyefeather(L, .25).map(lambda v: V((v.x, -v.z, v.y))).rot(y=-(180 * ((k + .5) / n) * 1.10 - 9)).map(lambda v: V((v.x, v.y - .10 * v.length ** 1.5 * .5, v.z))).move(0, y, .92) for k in range(n)], 'wing', 60)

# ======================================== the eagle (garuda's kin): brown, a white head and breast ========================================
RUST, RUSTD, RUSTL = L_(.56, .27, .12), L_(.20, .10, .07), L_(.72, .42, .20)
b = Part('shyena', near=.5, dark=.4)
tube(b, 'plume', [(0, -.50, .04), (0, -.32, .02), (0, 0, 0), (0, .36, .01), (0, .56, .03)], [(.09, .09), (.17, .17), (.20, .18), (.12, .10), (.04, .03)], lambda a, t: mix(mix(WHITE_, RUST, t * 3.2 - .8 + max(0, sd(a)) * .8), RUSTD, t * .4), 12, 11)
b.add(ball(.115, (0, -.58, .075), 10, 7, (.92, 1.2, .95)).tint(WHITE_), 'neck', 80); beak(b, (0, -.68, .08), (0, -.80, .06), .045, L_(.93, .72, .25), (0, .03, -.06)); eyes(b, .088, -.63, .105, .019)
wing(b, .14, -.30, .07, 1.55, .58, (RUST, RUSTL, RUSTD), 7, .36, .10, .18, (2, 74)); tailfan(b, (0, .46, .03), .46, .17, 7, 34, (RUST, RUSTL))

# ======================================== the fish ========================================
def fan(root, dirs, lens, c0, c1, wave=.03, nu=2):  # a fin stretched on spines
    n = len(dirs); v, c, f = [], [], []; rows = 4
    for k in range((n - 1) * nu + 1):
        u = k / ((n - 1) * nu); i = min(int(k / nu), n - 2); w = k / nu - i; d = V(dirs[i]).normalized().lerp(V(dirs[i + 1]).normalized(), w).normalized(); L = (lens[i] * (1 - w) + lens[i + 1] * w) * (1 - .10 * math.sin(pi * w)); s = d.cross(V((0, 0, 1)) if abs(d.z) < .9 else V((0, 1, 0))).normalized()
        for r in range(rows + 1): t = r / rows; v.append(V(root(u)) + d * L * t + s * wave * L * math.cos(w * 2 * pi) * t); c.append(mix(c0, c1, t))
    for k in range((n - 1) * nu):
        for r in range(rows): q = k * (rows + 1) + r; f.append((q, q + 1, q + rows + 2, q + rows + 1))
    return Geo(v, f, c, sheet=True)
def fish(name, L, H, W, back, side, belly, fin, fin2, bars=0, bar=INK, fork=.55, rows=0):
    p = Part(name, near=.3, dark=.35); y = lambda t: -L / 2 + L * .84 * t
    p.add(sweep([V((0, y(k / 15), 0)) for k in range(16)], lambda t: (W * at([.10, .62, .95, 1, .84, .56, .30, .16], t), H * at([.10, .58, .90, 1, .90, .62, .36, .27], t)), 12, up=(0, 0, 1), tint=lambda a, t: mix(mix(mix(side, back, sd(a) * 1.7 - .15), belly, -sd(a) * 1.6 - .1), bar, (bars and .85 * max(0, math.sin(t * pi * 2 * bars)) ** 3 * (.2 < t < .9)) + (rows and .30 * (.5 + .5 * math.sin(t * 90)) * (.5 + .5 * math.cos(math.radians(a * 12))) * (t > .24)))), 'scale', 70)
    yt = y(.985); p.add(fan(lambda u: (0, yt, H * .24 * (u * 2 - 1)), [(0, .62, -1), (0, 1, -.52), (0, 1, 0), (0, 1, .52), (0, .62, 1)], [L * .27, L * .20, L * .27 * (1 - fork), L * .20, L * .27], fin, fin2), 'scale', 60)
    p.add(fan(lambda u: (0, y(.34 + .30 * u), H * at([.92, .95, .84], u)), [(0, .45, 1), (0, .7, 1), (0, 1, .8), (0, 1, .45)], [H * .85, H * .72, H * .52, H * .38], fin, fin2), 'scale', 60)
    p.add(fan(lambda u: (0, y(.66 + .13 * u), -H * at([.66, .42], u)), [(0, .55, -1), (0, 1, -.8), (0, 1, -.4)], [H * .60, H * .48, H * .30], fin, fin2), 'scale', 60)
    for s in (1, -1):
        p.add(fan(lambda u, s=s: (s * W * .84, y(.27 + .03 * u), -H * (.22 + .22 * u)), [(s * .8, .9, .05), (s * .8, 1, -.35), (s * .5, 1, -.7)], [L * .16, L * .15, L * .09], fin, fin2), 'scale', 60); p.add(fan(lambda u, s=s: (s * W * .45, y(.48 + .05 * u), -H * .86), [(s * .5, .9, -.6), (s * .3, 1, -.4)], [L * .11, L * .07], fin, fin2), 'scale', 60)
        p.add(ball(H * .155, (s * W * .60, y(.125), H * .16), 8, 5, (.55, 1, 1)).tint(L_(.95, .85, .5)), 'scale', 80); p.add(ball(H * .088, (s * W * .70, y(.118), H * .16), 6, 4, (.55, 1, 1)).tint(INK), 'scale', 80)
fish('rohita', 1.05, .165, .10, L_(.30, .26, .20), L_(.82, .60, .42), L_(.97, .92, .82), L_(.80, .28, .16), L_(.95, .48, .30), rows=1, bar=L_(.55, .22, .12))
fish('suvarna', .80, .15, .10, L_(.94, .42, .06), L_(1, .66, .14), L_(1, .92, .70), L_(1, .55, .10), L_(1, .86, .48), fork=.35, rows=1, bar=L_(.85, .25, .04))
fish('nila', .78, .19, .07, L_(.05, .16, .50), L_(.12, .50, .85), L_(.95, .85, .35), L_(.98, .78, .20), L_(1, .92, .50), bars=3, bar=L_(.03, .06, .25))
# the dolphin (shishumara)
DK, DS, DP = L_(.20, .27, .36), L_(.42, .52, .62), L_(.90, .90, .90); b = Part('shishumara', near=.8, dark=.35)
b.add(sweep(spl([(0, -1.95, -.08), (0, -1.66, -.06), (0, -1.40, .02), (0, -.90, .06), (0, 0, .04), (0, .90, .02), (0, 1.62, 0)], 26), lambda t: at([(.03, .025), (.085, .06), (.22, .22), (.33, .36), (.38, .42), (.30, .34), (.17, .21), (.06, .09)], t), 14, up=(0, 0, 1), tint=lambda a, t: mix(mix(DS, DK, sd(a) * 1.6), DP, -sd(a) * 2 - .35)), 'scale', 70)
b.add(petal(.62, .44, 62, 20, .02, 6, 2, DK, DK, .3, .9).rot(z=90).move(0, -.12, .38), 'scale', 60)
for s in (1, -1):
    b.add(petal(.68, .27, -28, -20, .05, 5, 2, DS, DK, .4, .8).rot(z=38 if s > 0 else 142).move(s * .28, -.78, -.16), 'scale', 60); b.add(petal(.66, .34, 0, 0, .04, 5, 2, DK, DK, .4, .7).rot(z=44 if s > 0 else 136).move(s * .02, 1.52, 0), 'scale', 60); b.add(ball(.034, (s * .215, -1.30, .03), 7, 5).tint(INK), 'scale', 80)

O3 = lambda d, h=.8: (-d, -d, d * h)
finish('birds_fish', [('shuka', O3(1.4), (0, 0, 0), 50), ('hamsa', O3(3.4), (0, -.4, 0), 50), ('hamsa_rest', O3(2.4, .5), (0, -.1, .5), 50), ('sarasa', O3(3.8), (0, -.2, 0), 50), ('sarasa_rest', O3(3.6, .75), (0, 0, 1.4), 50), ('kapota', O3(1.1), (0, 0, 0), 50), ('kapota_rest', O3(.95, .7), (0, 0, .23), 50),
    ('mayura_rest', (-3.6, -3.2, 2.6), (0, .7, .8), 45), ('mayura_dance', (-2.2, -6.2, 2.4), (0, .2, 1.5), 48), ('shyena', O3(3.4), (0, 0, 0), 50), ('rohita', (-1.6, -.9, .6), (0, 0, 0), 55), ('suvarna', (-1.25, -.7, .5), (0, 0, 0), 55), ('nila', (-1.25, -.7, .4), (0, 0, 0), 55), ('shishumara', (-4.2, -2.8, 1.8), (0, -.1, 0), 50)], size=(420, 420))
