# Butterflies of Bharata. Each is a body and two pairs of wings; the wings are drawn round their own hinges at the body's
# side, so that the game can beat them, and their patterns (both faces) are painted here into one picture for each kind.
#   jezebel  Delias eucharis            mormon   Papilio polymnestor (blue Mormon)     tiger    Danaus chrysippus (plain tiger)
#   rose     Pachliopta hector (crimson rose)    pansy    Junonia almana (peacock pansy)       emigrant Catopsilia pomona
#   peacock  Papilio buddha (Malabar banded peacock)     bluetiger Tirumala limniace (blue tiger)
# Parts: <kind>_body, <kind>_fore, <kind>_hind: the right-hand wings (+x), mirrored for the left. A forewing is 1 long; the
# head looks to -y. SPAN is the real span in metres, tip to tip.
#   blender --background --python butterflies.py -- <work folder> [nopic]
# With 'game': the light ones the game draws (js/scene/butterflies.js), all their wings in one picture:
#   shrink.mjs <work>/butterflies_game.glb models/arch/butterflies.glb; and <work>/butterflies.webp into models/tex/
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
import numpy as np
N = 512; random.seed(4); rs = np.random.RandomState(4)
SPAN = dict(jezebel=.075, mormon=.135, tiger=.075, rose=.10, pansy=.058, emigrant=.068, peacock=.105, bluetiger=.095)
H = lambda s: np.array([int(s[i:i + 2], 16) / 255 for i in (1, 3, 5)])
# ---- the shapes of the wings (x outward, y toward the head), root at the origin ----
FORE = dict(
    swallow=[(0, .03), (.24, .20), (.52, .44), (.80, .67), (.95, .745), (1.0, .70), (.965, .52), (.90, .30), (.845, .12), (.78, -.04), (.60, -.09), (.36, -.09), (.12, -.07), (0, -.03)],
    white=[(0, .03), (.24, .19), (.52, .41), (.80, .60), (.95, .655), (.995, .60), (.955, .43), (.885, .22), (.82, .04), (.74, -.09), (.52, -.12), (.26, -.10), (.08, -.06), (0, -.03)],
    danaid=[(0, .03), (.24, .20), (.54, .43), (.82, .58), (.96, .60), (.99, .52), (.93, .36), (.855, .20), (.80, .05), (.74, -.08), (.52, -.115), (.26, -.10), (.08, -.06), (0, -.03)],
    pansy=[(0, .03), (.22, .20), (.50, .43), (.76, .58), (.90, .60), (.955, .53), (.915, .43), (.86, .30), (.855, .18), (.84, .04), (.775, -.08), (.54, -.12), (.26, -.10), (0, -.03)])
HIND = dict(
    round=[(0, .05), (.16, .13), (.38, .13), (.60, .04), (.755, -.12), (.80, -.32), (.755, -.51), (.64, -.66), (.48, -.745), (.32, -.745), (.19, -.66), (.10, -.46), (.05, -.22), (0, -.05)],
    scallop=[(0, .05), (.16, .12), (.38, .11), (.58, .02), (.70, -.11), (.755, -.22), (.725, -.29), (.77, -.39), (.72, -.46), (.72, -.56), (.655, -.61), (.63, -.70), (.555, -.72), (.50, -.80), (.42, -.78), (.33, -.80), (.22, -.70), (.12, -.48), (.05, -.22), (0, -.05)],
    tail=[(0, .05), (.15, .11), (.36, .10), (.55, .01), (.67, -.12), (.735, -.25), (.70, -.32), (.735, -.43), (.685, -.50), (.675, -.60), (.625, -.665), (.62, -.78), (.665, -.93), (.655, -1.0), (.60, -1.0), (.555, -.88), (.53, -.755), (.45, -.76), (.40, -.70), (.30, -.71), (.20, -.62), (.11, -.42), (.05, -.20), (0, -.05)],
    pansy=[(0, .05), (.16, .13), (.38, .13), (.58, .05), (.70, -.08), (.735, -.22), (.70, -.38), (.62, -.52), (.50, -.62), (.40, -.665), (.37, -.72), (.31, -.70), (.21, -.62), (.12, -.44), (.05, -.20), (0, -.05)])
def curve(P, n=120): return np.array([tuple(q)[:2] for q in spl(P + [P[0]], n)])[:-1]
BOX = dict(fore=(-.10, -.32), hind=(-.10, -1.05)); W_ = 1.22
class Wing:
    """one wing's ground to paint on: where each point of the picture is, how far from the edge, the veins, the spaces between"""
    def __init__(s, which, P):
        s.which, s.P = which, curve(P); x0, y0 = BOX[which]; g = (np.arange(N) + .5) / N * W_; s.X, s.Y = np.meshgrid(x0 + g, y0 + g); s.edge = s.near(np.vstack([s.P, s.P[:1]]))
        fore = which == 'fore'; s.up, s.lo = (np.array([.50, .315]), np.array([.53, .115])) if fore else (np.array([.36, -.06]), np.array([.24, -.32])); s.n = 7
        a, b = (P[5], P[10]) if fore else (P[4], P[-4]); i0, i1 = (int(np.argmin(np.hypot(*(s.P - np.array(q)).T))) for q in (a, b)); s.T = [s.P[int(i0 + (i1 - i0) * k / s.n)] for k in range(s.n + 1)]; s.C = [s.up + (s.lo - s.up) * k / s.n for k in range(s.n + 1)]
        s.veins = [np.array([(0, 0), s.up * .55 + np.array([0, .02]), s.up]), np.array([(0, 0), s.lo * .55, s.lo]), np.array([s.up, (s.up + s.lo) / 2 - (s.up + s.lo) * .035, s.lo])] + [np.array([c, (c * .5 + t * .5) + (.012 if fore else -.012), t]) for c, t in zip(s.C, s.T)]
        if fore: s.veins += [np.array([(.02, -.01), (.38, -.055), s.P[int(np.argmin(np.hypot(*(s.P - np.array(P[9])).T)))]]), np.array([(.2, .17), (.48, .36), (.80, .60)])]
        s.vein = np.min([s.near(v) for v in s.veins], 0); s.im = np.zeros((N, N, 3))
        s.noise = sum(np.kron(rs.rand(N // k, N // k), np.ones((k, k))) * w for k, w in ((1, .35), (2, .3), (4, .2), (16, .15)))
    def near(s, L):
        d = np.full((N, N), 9.)
        for a, b in zip(L, L[1:]): v = b - a; t = np.clip(((s.X - a[0]) * v[0] + (s.Y - a[1]) * v[1]) / max(1e-9, v @ v), 0, 1); d = np.minimum(d, np.hypot(s.X - a[0] - v[0] * t, s.Y - a[1] - v[1] * t))
        return d
    def fill(s, c): s.im[:] = H(c); return s
    def lay(s, m, c): m = np.clip(m, 0, 1)[..., None]; s.im = s.im * (1 - m) + (H(c) if isinstance(c, str) else c) * m; return s
    def line(s, d, w, soft=.006): return np.clip((w - d) / soft + .5, 0, 1)
    def at(s, k, f): return (s.T[k] + s.T[k + 1]) / 2 * (1 - f) + (s.C[k] + s.C[k + 1]) / 2 * f  # the middle of a space: f 0 at the edge, 1 at the cell
    def spot(s, p, r, c, sq=1., ang=0., soft=.008):
        a = math.radians(ang); u, v = (s.X - p[0]) * math.cos(a) + (s.Y - p[1]) * math.sin(a), -(s.X - p[0]) * math.sin(a) + (s.Y - p[1]) * math.cos(a); return s.lay(np.clip((r - np.hypot(u, v / sq)) / soft + .5, 0, 1), c)
    def spots(s, ks, f, r, c, sq=1.):
        for k in ks: d = s.T[k] - s.C[k]; s.spot(s.at(k, f), r, c, sq, math.degrees(math.atan2(d[1], d[0])) + 90)
        return s
    def streak(s, k, f0, f1, w0, w1, c):
        a, b = s.at(k, f0), s.at(k, f1); v = b - a; t = np.clip(((s.X - a[0]) * v[0] + (s.Y - a[1]) * v[1]) / (v @ v), 0, 1); d = np.hypot(s.X - a[0] - v[0] * t, s.Y - a[1] - v[1] * t); return s.lay(s.line(d, w0 + (w1 - w0) * t), c)
    def border(s, w, c, soft=.02): return s.lay(np.clip((w - s.edge) / soft + .5, 0, 1), c)
    def veined(s, w, c, a=1.): return s.lay(s.line(s.vein, w) * a, c)
    def base(s, r, c, soft=.2): return s.lay(np.clip((r - np.hypot(s.X, s.Y)) / soft + .5, 0, 1), c)
    def eye(s, p, r, rings):
        for q, c in rings: s.spot(p, r * q, c, soft=.006)
        return s
    def done(s, light=1.): shade = (.90 + .16 * s.noise) * (1 - .16 * s.line(s.vein, .004, .012)); return np.clip(s.im * shade[..., None] * light, 0, 1)

def pair(f, h): return Wing('fore', FORE[f]), Wing('hind', HIND[h])
def jezebel():
    a, b = pair('white', 'round'); a.fill('#F4F2EA').veined(.010, '#1B1A1C').border(.030, '#161518'); a.lay(np.clip((a.X + a.Y * .9 - 1.12) / .10, 0, 1) * .75, '#26252A'); [a.streak(k, .10, .30, .024, .030, '#F1EFE8') for k in range(6)]; b.fill('#F4F1E6').veined(.008, '#2A282A').border(.026, '#1D1B1E'); b.spots(range(7), .17, .040, '#E88A78', .8)
    c, d = pair('white', 'round'); c.fill('#F2F0E6').veined(.013, '#111013').border(.026, '#111013'); [c.streak(k, .10, .34, .026, .034, '#F6E27A' if k < 3 else '#F4F1E4') for k in range(7)]; d.fill('#F7C81E').veined(.012, '#0F0E10').border(.024, '#0F0E10'); d.lay(d.line(np.abs(d.edge - .155), .010), '#0F0E10'); d.spots(range(7), .22, .058, '#E23A1E', .72); return (a, b, c, d), ('#3A3A40', '#E9E7E2')
def mormon():
    a, b = pair('swallow', 'scallop'); a.fill('#0B0C12'); [a.streak(k, .10, .62 - .05 * abs(k - 4), .034, .012, '#7FAECB') for k in range(1, 7)]; a.veined(.008, '#07070B').border(.040, '#08080C'); b.fill('#9CC8E0').base(.36, '#08090E', .12); b.veined(.006, '#5C88A6', .7); b.spots(range(7), .10, .052, '#0B0C12', 1.15).spots(range(7), .42, .040, '#10131C', 1.3).border(.018, '#0B0C12')
    c, d = pair('swallow', 'scallop'); c.fill('#17161A'); [c.streak(k, .08, .55, .036, .014, '#A9BFC9') for k in range(0, 7)]; c.veined(.008, '#0C0B0E').base(.20, '#7A1F22', .06); d.fill('#A6B9BE').base(.40, '#131216', .10).base(.17, '#9C2226', .05); d.spots(range(7), .12, .050, '#121116', 1.2).spots(range(7), .40, .036, '#18171C', 1.2).border(.016, '#121116'); return (a, b, c, d), ('#0B0B0E', '#26262C')
def tiger(under=False):
    out = []
    for u in (0, 1):
        a, b = pair('danaid', 'round'); base, dark = ('#D9761F', '#17100C') if not u else ('#D88B3E', '#2A1C14'); a.fill(base); a.lay(np.clip((a.Y * .92 + a.X * .60 - .77) / .03, 0, 1), dark)
        for p, r, sq, g in (((.72, .425), .088, .42, 118), ((.80, .30), .046, .55, 118), ((.615, .47), .040, .5, 110), ((.90, .50), .018, 1, 0), ((.86, .55), .014, 1, 0)): a.spot(p, r, '#FAF6EC', sq, g)
        a.border(.042, dark); a.spots(range(1, 7), .035, .013, '#FFFFFF'); a.lay(np.clip((.022 - np.abs(a.Y - (.03 + .82 * a.X - .06 * a.X ** 2))) / .015, 0, 1) * (a.X < .6), dark); a.veined(.005, dark, .55); b.fill('#E08A2E' if not u else '#D9A35E').border(.052, dark); b.spots(range(7), .055, .015, '#FFFFFF').spots(range(7), .012, .010, '#FFFFFF'); [b.spot(q, r, dark) for q, r in (((.37, -.03), .024), ((.40, -.17), .028), ((.27, -.34), .022))]; b.veined(.004, dark, .28); out += [a, b]
    return out, ('#15110F', '#F4F1EA', 1)
def rose():
    a, b = pair('swallow', 'tail'); a.fill('#0C0B10'); [a.streak(k, .16, .74, .020, .010, '#EDEBE6') for k in (1, 2)]; [a.spot(q, r, '#F3F1EC', .52, g) for q, r, g in (((.50, .34), .10, 128), ((.60, .24), .082, 122), ((.66, .10), .070, 112), ((.80, .50), .078, 118), ((.86, .40), .050, 116))]; a.veined(.010, '#0A090D').border(.05, '#0B0A0E'); b.fill('#0D0B10'); b.spots(range(0, 7), .36, .046, '#C8172E', .85).spots(range(0, 7), .08, .036, '#D4203A', .6)
    c, d = pair('swallow', 'tail'); c.im = a.im.copy(); c.lay(np.full((N, N), .18), '#5A5358'); d.fill('#141116'); d.spots(range(0, 7), .36, .054, '#DE2440', .85).spots(range(0, 7), .08, .042, '#E43A52', .6); return (a, b, c, d), ('#0D0B0E', '#C8172E')
def pansy():
    a, b = pair('pansy', 'pansy'); E = [(1, '#1B1310'), (.86, '#F2B24A'), (.66, '#1C0F14'), (.42, '#5B2E6E'), (.22, '#EFE6F4')]
    for w in (a, b): w.fill('#E3892C'); w.lay(np.clip(1 - np.hypot(w.X, w.Y) / .5, 0, 1) * .45, '#A85A1C'); w.border(.050, '#5A3118').lay(w.line(np.abs(w.edge - .055), .006), '#EDB565').lay(w.line(np.abs(w.edge - .088), .005), '#5A3118'); w.veined(.004, '#8A4A1A', .7)
    for y0, y1, x in ((.10, .24, .22), (.14, .31, .34), (.20, .37, .46)): a.lay(np.clip((.017 - np.abs(a.X - x - (a.Y - .2) * .15)) / .01 + .3, 0, 1) * ((a.Y > y0) & (a.Y < y1)), '#4A2712')
    a.eye(np.array([.70, .10]), .066, E).eye(np.array([.77, .42]), .034, E); b.eye(np.array([.47, -.10]), .125, E).spot((.44, -.07), .022, '#FFFFFF').eye(np.array([.44, -.42]), .046, E); a.lay(np.clip((a.X - .80 + (a.Y - .5) * .3) / .05, 0, 1) * (a.Y > .33) * .55, '#6A3A1C')
    c, d = pair('pansy', 'pansy')
    for w in (c, d): w.fill('#C99A5E'); w.lay(np.clip((np.sin(w.X * 26 + w.Y * 9) * .5 + .3), 0, 1) * .28, '#8A5A30'); w.border(.03, '#8F6238'); w.lay(w.line(np.abs(w.X * .8 + w.Y * .25 - .33), .012), '#F0D8A8').lay(w.line(np.abs(w.X * .8 + w.Y * .25 - .355), .006), '#7A4A26')
    c.eye(np.array([.70, .10]), .056, E); d.eye(np.array([.47, -.10]), .060, E).eye(np.array([.44, -.42]), .040, E); return (a, b, c, d), ('#8A5526', '#D9A866')
def emigrant():
    a, b = pair('white', 'round'); a.fill('#F6F3B4').base(.55, '#F4E94E', .5); a.lay(np.clip((.050 * np.clip((a.X - .30) / .55, 0, 1) * np.clip((a.Y + .02) / .35, 0, 1) - a.edge) / .012, 0, 1), '#2A2218'); a.spot((.545, .235), .017, '#2A2218'); b.fill('#F7F2B0').base(.5, '#F3E54A', .45).border(.010, '#8A7A3A')
    c, d = pair('white', 'round'); c.fill('#EDE58A').spot((.545, .235), .024, '#8E4A2A').spot((.545, .235), .013, '#F3EFD6'); d.fill('#E9E07A'); [d.spot(q, .022, '#8E4A2A') or d.spot(q, .012, '#F6F2DC') for q in ((.35, -.17), (.30, -.25))]
    for w in (c, d): w.lay((w.noise > .74) * .16, '#9A7A2A'); w.border(.010, '#B07A4A')
    return (a, b, c, d), ('#C9BE6A', '#F2EDC0')
def peacock():
    a, b = pair('swallow', 'tail'); band = lambda w, x0, x1, s: np.clip((w.X * 1.0 - w.Y * s - x0) / .03, 0, 1) * np.clip((x1 - (w.X - w.Y * s)) / .03, 0, 1)
    for w in (a, b): w.fill('#0A1712'); w.lay((w.noise > .60) * .75, '#1E6B4A')
    m = band(a, .36, .56, .32); a.lay(m, '#2FC9B4').lay(m * np.clip(a.Y * 2.2, 0, 1) * .55, '#7FE8C8'); m = band(b, .13, .43, -.18) * (b.Y < .12); b.lay(m, '#24BFC0').lay(m * np.clip(-b.Y * 1.6, 0, 1) * .6, '#2A86D8'); a.veined(.007, '#08130E').border(.018, '#050A08'); b.veined(.006, '#08130E', .8).border(.016, '#050A08'); b.spots(range(1, 6), .12, .040, '#1C7FB8', .55); b.spot((.36, -.62), .036, '#B02A44').spot((.36, -.62), .018, '#0A0D10')
    c, d = pair('swallow', 'tail')
    for w in (c, d): w.fill('#2A221C'); w.lay((w.noise > .66) * .5, '#6E5A44')
    [c.streak(k, .10, .55, .030, .012, '#C9B79A') for k in range(7)]; c.veined(.006, '#1A1410').border(.014, '#14100C'); d.spots(range(7), .10, .046, '#8C2E4A', .6).spots(range(7), .17, .026, '#D9C2A0', .4); d.veined(.006, '#1A1410'); return (a, b, c, d), ('#0C1A14', '#2E8A66')
def bluetiger():
    out = []
    for u in (0, 1):
        a, b = pair('danaid', 'round'); dark, pale = ('#0D0C10', '#A9D3E4') if not u else ('#33291F', '#BFDCE2')
        a.fill(dark); [a.streak(k, .52, .92, .026, .012, pale) for k in range(3, 7)]; [a.spot(q, r, pale, sq, g) for q, r, sq, g in (((.30, .10), .19, .13, 14), ((.30, .19), .13, .16, 40), ((.56, .33), .075, .55, 38), ((.70, .47), .075, .34, 30), ((.72, .38), .066, .36, 22), ((.46, -.03), .22, .11, 2))]; a.spots(range(0, 7), .17, .021, pale).spots(range(0, 7), .055, .013, pale)
        b.fill(dark); [b.streak(k, .42, .96, .022, .010, pale) for k in range(7)]; [b.spot(q, r, pale, sq, g) for q, r, sq, g in (((.20, -.12), .19, .15, -38), ((.17, -.20), .20, .13, -58), ((.10, -.33), .22, .12, -76), ((.24, .02), .16, .16, -8))]; b.spots(range(7), .23, .020, pale).spots(range(7), .08, .014, pale); [w.veined(.0045, dark) for w in (a, b)]; out += [a, b]
    return out, ('#121014', '#E8EEF0', 1)
KINDS = dict(jezebel=jezebel, mormon=mormon, tiger=tiger, rose=rose, pansy=pansy, emigrant=emigrant, peacock=peacock, bluetiger=bluetiger)
GLOSS = dict(mormon=.42, peacock=.30, rose=.5)

# ---- a wing's sheet: rows from the root to the edge, a little arched, its two faces a hair apart ----
def sheet(w, slot, camber, rows=(.0, .18, .4, .62, .82, 1.)):
    P = w.P[::2]; n = len(P); x0, y0 = BOX[w.which]; v, f, uv = [], [], []
    for face, dz in ((0, .0025), (1, -.0025)):
        n0 = len(v)
        for s in rows:
            for x, y in P: r = math.hypot(x * s, y * s); v.append(V((x * s, y * s, dz * (1 - s ** 4) + camber * math.sin(min(1.2, r) * 2.4) + .010 * math.sin(math.atan2(y, x + .05) * 13) * s ** 2)))
        for a in range(len(rows) - 1):
            for i in range(n): q = (n0 + a * n + i, n0 + a * n + (i + 1) % n, n0 + (a + 1) * n + (i + 1) % n, n0 + (a + 1) * n + i); f.append(q if face else q[::-1])
        ox, oy = slot[face]
        for q in f[len(uv):]: uv.append([(ox + (v[i].x - x0) / W_ * .5, oy + (v[i].y - y0) / W_ * .5) for i in q])
    return Geo(v, f, None, uv)
def image(name, ws):
    A = np.ones((N * 2, N * 2, 4)); A[:N, :N, :3], A[:N, N:, :3], A[N:, :N, :3], A[N:, N:, :3] = ws[0].done(), ws[1].done(), ws[2].done(.96), ws[3].done(.96)
    im = bpy.data.images.new(name, N * 2, N * 2); im.pixels.foreach_set(A.astype(np.float32).ravel()); im.filepath_raw = f'{OUT}/{name}.png'; im.file_format = 'PNG'; im.save(); im.pack(); return im
def body(c0, c1, dots=0, fat=1.):
    c0, c1 = lin(H(c0)), lin(H(c1)); dot = lambda b: lambda a, t: c1 if math.sin(math.radians(a * 4 + 45 * (int(t * b) % 2))) > .55 and .22 < (t * b) % 1 < .78 else c0
    hair = lambda b, k: dot(b / 5) if dots else lambda a, t: mix(c0, c1, k * (.5 + .5 * math.sin(t * b)) * (1 if abs(a - 90) > 55 else .35)); g = []
    g.append((sweep(spl([(0, -.16, .0), (0, -.10, .02), (0, 0, .025), (0, .09, .01), (0, .13, 0)], 12), lambda t: (.074 * fat * math.sin(pi * (.10 + .84 * t)) ** .6, .080 * fat * math.sin(pi * (.10 + .84 * t)) ** .6), 14, up=(0, 0, 1), tint=hair(9, .45)), 'fur', 80))
    g.append((sweep(spl([(0, .10, 0), (0, .22, -.004), (0, .38, -.022), (0, .50, -.045), (0, .56, -.058)], 18), lambda t: .056 * fat * (math.sin(pi * (.16 + .78 * t)) ** .55) * (1 + .05 * math.sin(t * 50)), 12, up=(0, 0, 1), tint=hair(50, .8)), 'fur', 80))
    for i in range(150):  # the down on his back and breast
        a, y = random.uniform(-150, 330), random.uniform(-.15, .12); r = .066 * fat * math.sin(pi * (.12 + .80 * (y + .16) / .29)) ** .6; o = V((r * cd(a), y, .018 + r * sd(a))); d = (V((cd(a), .9, sd(a)))).normalized() * random.uniform(.030, .062); s_ = d.cross(V((0, 0, 1)) if abs(d.z) < .04 else V((1, 0, 0))).normalized() * .0028; q = mix(c0, c1, .15 if dots else random.uniform(.1, .7))
        g.append((Geo([o - s_, o + s_, o + d], [(0, 1, 2)], [q, q, mix(q, WHITE, .25)], sheet=True), 'fur', 80))
    g.append((ball(.050, (0, -.19, .010), 12, 9, (1.05, .85, .95)).tint(mix(c0, c1, .2)), 'fur', 80)); g += [(ball(.030, (s * .038, -.205, .014), 10, 8, (.8, 1, 1.05)).tint(lin((.10, .07, .06))), 'eye', 80) for s in (1, -1)]
    for s in (1, -1):
        pts = spl([(s * .014, -.225, .035), (s * .10, -.38, .10), (s * .20, -.56, .14), (s * .26, -.68, .145)], 14); g.append((sweep(pts, lambda t: .0045 + .0075 * max(0, (t - .84) / .16) ** .7 * (1 if t < .985 else .6), 6, tint=lambda a, t: mix(c0, WHITE, .25 if int(t * 26) % 2 else 0)), 'fur', 80))
        for y0, y1, x1 in ((-.10, -.17, .15), (-.02, .02, .19), (.05, .17, .17)): g.append((sweep(spl([(s * .035, y0, -.045), (s * x1 * .75, (y0 + y1) / 2, -.075), (s * x1, y1, -.19), (s * (x1 + .02), y1 + (.03 if y1 > 0 else -.03), -.215)], 9), lambda t: .0072 * (1 - .55 * t), 5, tint=lambda a, t: c0), 'fur', 80))
        g.append((sweep(spl([(s * .012, -.225, -.012), (s * .014, -.262, -.016), (s * .013, -.268, .012)], 5), .007, 5, tint=lambda a, t: c1), 'fur', 80))
    coil = [(.004 * k / 20, -.228 - .020 * (1 - k / 26) * cd(k * 44), -.032 - .020 * (1 - k / 26) * sd(k * 44)) for k in range(20)]; g.append((sweep([V(q) for q in coil], .0032, 4, tint=lambda a, t: (.03, .02, .02)), 'fur', 80)); return g
MAT.update({'fur': ((1, 1, 1), 0, .9, None), 'eye': ((1, 1, 1), 0, .15, None)})
if 'game' in ONLY:
    K_ = list(KINDS); Q = 256; AT = np.ones((Q * 4, Q * 8, 4)); sm = lambda im: im.reshape(Q, 2, Q, 2, 3).mean((1, 3)); MAT['wings'] = ((1, 1, 1), 0, .6, None)
    for i, k in enumerate(K_):
        ws, coat = KINDS[k](); ox, oy = (i % 4) * Q * 2, (i // 4) * Q * 2
        for w, x, y, l in ((ws[0], 0, 0, 1), (ws[1], Q, 0, 1), (ws[2], 0, Q, .96), (ws[3], Q, Q, .96)): AT[oy + y:oy + y + Q, ox + x:ox + x + Q, :3] = sm(w.done(l))
        c0, c1 = lin(H(coat[0])), lin(H(coat[1])); st = lambda b: (lambda a, t: mix(c0, c1, .8 * (.5 + .5 * math.sin(t * b)))); p = Part(f'{k}_body', near=.12, dark=.5)
        p.add(sweep(spl([(0, -.16, 0), (0, -.09, .02), (0, .02, .025), (0, .12, 0)], 5), lambda t: .074 * math.sin(pi * (.14 + .78 * t)) ** .6, 7, up=(0, 0, 1), tint=st(5)), 'wings', 80); p.add(sweep(spl([(0, .10, 0), (0, .30, -.012), (0, .56, -.058)], 8), lambda t: .056 * math.sin(pi * (.16 + .78 * t)) ** .55, 6, up=(0, 0, 1), tint=st(26)), 'wings', 80)
        p.add(ball(.052, (0, -.19, .010), 7, 5).tint(mix(c0, (.03, .02, .02), .5)), 'wings', 80)
        for s in (1, -1): p.add(sweep(spl([(s * .014, -.225, .035), (s * .10, -.40, .11), (s * .26, -.68, .145)], 5), lambda t: .008 if t < .99 else .016, 3, tint=lambda a, t: mix(c0, (0, 0, 0), .3)), 'wings', 80)
        for w, which, cam in ((ws[0], 'fore', .035), (ws[1], 'hind', .030)):
            w.P = np.repeat(w.P[np.linspace(0, len(w.P) - 1, 18).astype(int)], 2, 0); g = sheet(w, ((0, 0), (0, 0)), cam, (.0, .5, 1.)); hx = 0 if which == 'fore' else Q; n = len(g.f)
            g.uv = [[((ox + hx + u * 2 * Q) / (Q * 8), (oy + (0 if j < n // 2 else Q) + v * 2 * Q) / (Q * 4)) for u, v in q] for j, q in enumerate(g.uv)]; Part(f'{k}_{which}', near=.01, dark=0).add(g.scale(1, -1, 1), 'wings', 80)
    AT[:3, :3, :3] = 1  # (a white corner, where the bodies look: their colour is in their points)
    im = bpy.data.images.new('butterflies', Q * 8, Q * 4); im.pixels.foreach_set(AT.astype(np.float32).ravel()); sc = bpy.context.scene; sc.render.image_settings.file_format = 'WEBP'; sc.render.image_settings.quality = 88; sc.view_settings.view_transform = 'Standard'; im.save_render(f'{OUT}/butterflies.webp', scene=sc)
    ONLY.append('nopic'); finish('butterflies_game', []); sys.exit(0)
HINGE = dict(fore=V((.040, -.045, .045)), hind=V((.042, .045, .035)))
only = next((o[5:].split(',') for o in ONLY if o.startswith('only=')), list(KINDS))
for k in only:
    ws, coat = KINDS[k](); im = image(k, ws); MAT[f'wing_{k}'] = ((1, 1, 1), 0, GLOSS.get(k, .62), None); m = make(f'wing_{k}'); t = m.node_tree.nodes.new('ShaderNodeTexImage'); t.image = im; m.node_tree.links.new(t.outputs[0], next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED').inputs['Base Color'])
    p = Part(f'{k}_body', near=.12, dark=.5); [p.add(*q) for q in body(*coat)]
    # (the wing's +y is toward the head, that looks to -y: turned over)
    for w, which, slot, cam in ((ws[0], 'fore', ((0, 0), (0, .5)), .035), (ws[1], 'hind', ((.5, 0), (.5, .5)), .030)): Part(f'{k}_{which}', near=.01, dark=0).add(sheet(w, slot, cam).scale(1, -1, 1), f'wing_{k}', 80)
pic = 'nopic' not in ONLY; ONLY.append('nopic'); finish('butterflies', [])
if pic:
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 40; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'Standard'; sc.view_settings.exposure = -.35
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam
    s = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); s.data.energy = 4; s.data.angle = .04; s.data.color = (1, .95, .86); s.rotation_euler = V((.8, .7, -1.6)).to_track_quat('-Z', 'Y').to_euler(); sc.collection.objects.link(s)
    w = sc.world = bpy.data.worlds.new('w'); w.use_nodes = True; bg = next(n for n in w.node_tree.nodes if n.type == 'BACKGROUND'); bg.inputs[0].default_value = (.62, .76, .86, 1); bg.inputs[1].default_value = .75
    for m in bpy.data.materials:
        nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
        if m.name.startswith('wing_'):  # light comes through a wing
            tx = next(n for n in nt.nodes if n.type == 'TEX_IMAGE'); tl = nt.nodes.new('ShaderNodeBsdfTranslucent'); nt.links.new(tx.outputs[0], tl.inputs[0]); mx = nt.nodes.new('ShaderNodeMixShader'); mx.inputs[0].default_value = .22; o_ = next(n for n in nt.nodes if n.type == 'OUTPUT_MATERIAL'); nt.links.new(b.outputs[0], mx.inputs[1]); nt.links.new(tl.outputs[0], mx.inputs[2]); nt.links.new(mx.outputs[0], o_.inputs[0])
        else: a_ = nt.nodes.new('ShaderNodeVertexColor'); a_.layer_name = 'Color'; nt.links.new(a_.outputs[0], b.inputs['Base Color'])
    src = {o.name: o for o in bpy.data.objects if o.type == 'MESH'}; [setattr(o, 'hide_render', True) for o in src.values()]; made = []
    def fly(k, M, lift, size=1., fore=0):
        """one butterfly at M, its wings lifted by `lift` degrees, the forewings swept by `fore`"""
        out = []
        for part in ('body', 'fore', 'hind'):
            for sx in ((1,) if part == 'body' else (1, -1)):
                o = src[f'{k}_{part}'].copy(); sc.collection.objects.link(o); o.hide_render = False; L = Matrix.Identity(4)
                if part != 'body': h = HINGE[part]; L = Matrix.Scale(sx, 4, V((1, 0, 0))) @ Matrix.Translation(h) @ Matrix.Rotation(math.radians(-lift + (4 if part == 'hind' else 0)), 4, 'Y') @ Matrix.Rotation(math.radians(fore if part == 'fore' else 0), 4, 'Z')
                o.matrix_world = M @ Matrix.Scale(size, 4) @ L; out.append(o)
        made.extend(out); return out
    def wipe(): [bpy.data.objects.remove(o) for o in made]; made.clear()
    def shot(f, a, look, lens, wd, ht, dof=None): cam.location = a; cam.data.lens = lens; cam.rotation_euler = (V(look) - V(a)).to_track_quat('-Z', 'Y').to_euler(); cam.data.dof.use_dof = dof is not None; cam.data.dof.focus_distance = dof or 10; cam.data.dof.aperture_fstop = .35; sc.render.resolution_x, sc.render.resolution_y = wd, ht; sc.render.filepath = f'{OUT}/{f}.png'; bpy.ops.render.render(write_still=True)
    singles = [] if 'scene' in ONLY else only  # (scene: only the picture of them all)
    for k in singles: fly(k, Matrix.Identity(4), 9); shot(f'bf_{k}', (.35, -2.35, 3.9), (0, .10, 0), 58, 480, 400); wipe()
    for k in singles: fly(k, Matrix.Rotation(math.radians(-90), 4, 'Z'), 80); shot(f'bu_{k}', (-.45, -4.2, .85), (.08, 0, .42), 66, 480, 400); wipe()
    # a bank of flowers with all eight about it: four feeding or at rest, four in the air
    if len(only) == 8:
        def flat(n, c, r=.7): m = bpy.data.materials.new(n); m.use_nodes = True; b = next(q for q in m.node_tree.nodes if q.type == 'BSDF_PRINCIPLED'); b.inputs['Roughness'].default_value = r; b.inputs['Base Color'].default_value = (*lin(H(c)), 1); return m
        def thing(n, g, m, vc=False):
            me = bpy.data.meshes.new(n); me.from_pydata([tuple(q) for q in g.v], [], g.f); me.materials.append(m); me.polygons.foreach_set('use_smooth', [True] * len(g.f))
            if vc: ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); [setattr(ca.data[i], 'color', (*c, 1)) for i, c in enumerate(g.c)]; nt = m.node_tree; b = next(q for q in nt.nodes if q.type == 'BSDF_PRINCIPLED'); a_ = nt.nodes.new('ShaderNodeVertexColor'); a_.layer_name = 'Color'; nt.links.new(a_.outputs[0], b.inputs['Base Color'])
            o = bpy.data.objects.new(n, me); sc.collection.objects.link(o); return o
        green = flat('green', '#4C7A2E'); bloom = flat('bloom', '#FFFFFF', .6); random.seed(12)
        def flower(at_, lean, s_, c0, c1, rings):
            g = join([petal(.62 * (1 - .20 * j), .30 * (1 - .10 * j), 4 + 17 * j, -14 + 28 * j, .34, 12, 6, c0, c1, .66, .26, .35).round(int(11 - j), .05, j * 17) .move(0, 0, .035 * j) for j in range(rings)] + [ball(.030, (.17 * math.sqrt(k / 40) * cd(k * 137.5), .17 * math.sqrt(k / 40) * sd(k * 137.5), .05 + .035 * rings), 8, 6).tint(mix(lin((.96, .72, .16)), lin((.62, .32, .06)), k / 40)) for k in range(40)])
            o = thing('fl', g.scale(s_).rot(x=lean[0], y=lean[1]).move(*at_), bloom, True); P = V(at_); thing('st', sweep(spl([(P.x * 1.05, P.y + .3, -3.4), (P.x * 1.0 + .06, P.y + .1, P.z * .4 - 1.4), tuple(P - V((0, 0, .02)))], 14), .030, 7), green)
            for q in range(3): a = random.uniform(0, 360); thing('lf', petal(1.0, .34, 40, -20, .15, 7, 4).rot(z=a).move(P.x * 1.03 + .03, P.y + .2, P.z * .4 - 1.9 + .55 * q), green)
        OR, YE, PI_, PK, WH = lin((.98, .52, .06)), lin((1, .80, .20)), lin((.86, .22, .46)), lin((1, .66, .78)), lin((.98, .96, .92))
        FL = [((-1.55, .1, .55), (16, -8), 1.15, OR, YE, 4), ((.15, -.15, .05), (22, 4), 1.2, PI_, PK, 3), ((1.75, .25, .70), (14, 10), 1.1, YE, WH, 3), ((-.55, 1.1, 1.05), (10, 0), 1.0, PK, WH, 3), ((2.7, 1.2, .1), (14, 6), 1.0, OR, YE, 4), ((-2.8, 1.0, -.05), (14, -8), 1.05, PI_, PK, 3), ((.95, 1.7, 1.25), (10, 0), .95, OR, YE, 4)]
        [flower(*q) for q in FL]
        for i in range(90):  # the grass behind, out of focus
            x, y = random.uniform(-7, 7), random.uniform(2.2, 9); thing('gr', petal(random.uniform(3.5, 6), random.uniform(.12, .24), random.uniform(74, 88), random.uniform(10, 60), .3, 7, 2).rot(z=random.uniform(0, 360)).move(x, y, -3.4), green)
        thing('soil', rev([(60, -3.4), (0, -3.4)], 24), flat('soil', '#5F6E3A', 1)); bg.inputs[0].default_value = (.60, .76, .82, 1)
        T = lambda x, y, z, rx, ry, rz: Matrix.Translation(V((x, y, z))) @ Matrix.Rotation(math.radians(rz), 4, 'Z') @ Matrix.Rotation(math.radians(rx), 4, 'X') @ Matrix.Rotation(math.radians(ry), 4, 'Y'); sz = lambda k: SPAN[k] / .095
        s.rotation_euler = V((.55, 1.0, -1.05)).to_track_quat('-Z', 'Y').to_euler()  # (the sun behind the eye, on their wings)
        # (climbing away from the eye, their backs are seen: rx lifts the head, rz near 180 turns it from us)
        for k, M, l in (('jezebel', T(-1.55, .02, 1.10, -8, 0, -66), 76), ('mormon', T(.15, -.12, .72, -46, 0, 196), 10), ('pansy', T(1.80, .16, 1.22, -48, 0, 158), 6), ('tiger', T(-.62, 1.0, 1.62, -20, 0, -60), 62), ('peacock', T(-1.10, .2, 3.05, -62, 10, 158), 14), ('rose', T(1.25, .5, 3.00, -60, -10, 208), 20), ('emigrant', T(3.15, .3, 2.55, -54, 0, 150), 26), ('bluetiger', T(-3.15, .3, 2.60, -58, -6, 204), 12)): fly(k, M, l, sz(k) * .82)
        shot('bf_scene', (0, -12.6, 3.1), (.05, 0, 1.62), 54, 1600, 980, 12.6)
