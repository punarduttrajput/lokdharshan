# The hero's movements: poses given as where the hands and feet are and how the trunk turns; the limbs are solved
# (two-bone inverse kinematics), joined by smooth curves, and written to the skeleton at 30 frames a second.
import bpy, sys, math, json
from mathutils import Matrix, Vector, Quaternion
S = sys.argv[sys.argv.index('--') + 1]; bpy.ops.wm.open_mainfile(filepath=S + '/hero_mesh.blend')
arm = bpy.data.objects['hero']; FPS = 30; bpy.context.scene.render.fps = FPS
R = {b.name: b.matrix_local.copy() for b in arm.data.bones}; H = {b.name: b.head_local.copy() for b in arm.data.bones}; T = {b.name: b.tail_local.copy() for b in arm.data.bones}; PAR = {b.name: b.parent.name if b.parent else None for b in arm.data.bones}
V = Vector; rad = math.radians
def turn(yaw=0, pitch=0, roll=0): return Matrix.Rotation(rad(yaw), 3, 'Z') @ Matrix.Rotation(rad(pitch), 3, 'X') @ Matrix.Rotation(rad(roll), 3, 'Y')
def about(p, Q): return Matrix.Translation(p) @ Q.to_4x4() @ Matrix.Translation(-p)
def basis(x, y):  # an orthonormal frame: x first, y as near as it can be
    x = x.normalized(); y = (y - x * y.dot(x)).normalized(); return Matrix((x, y, x.cross(y))).transposed()
def frame_to(a0, b0, a1, b1): return basis(a1, b1) @ basis(a0, b0).transposed()
# the hand's own directions at rest: f along the fingers, a across the knuckles to the thumb's side, p out of the palm
HAND = {}
for s in 'lr':
    f = (T[f'hand_{s}'] - H[f'hand_{s}']).normalized(); th = T[f'thumb_{s}'] - H[f'hand_{s}']; a = (th - f * th.dot(f)).normalized()
    # (the thumb sits forward of the palm: the knuckle line is worked out from the finger bones' own spread, kept in the mesh)
    HAND[s] = [f, a]
em = {}
for s in 'lr':  # the knuckle line, from the skin the finger bones move: its long axis across the hand
    me = bpy.data.objects['body']; gi = me.vertex_groups[f'fingers_{s}'].index; pts = [v.co.copy() for v in me.data.vertices for g in v.groups if g.group == gi and g.weight > .5]
    f, a = HAND[s]; c = sum(pts, V()) / len(pts); best = max((sum(abs(((p - c) - f * (p - c).dot(f)).dot(d)) for p in pts), i) for i, d in enumerate([Matrix.Rotation(k * math.pi / 36, 3, f) @ a for k in range(36)]))[1]
    d = Matrix.Rotation(best * math.pi / 36, 3, f) @ a; d = d if d.dot(a) > 0 else -d; p = f.cross(d) if s == 'l' else d.cross(f); HAND[s] = [f, d, p]; print('RESULT hand', s, 'fingers', [round(x, 2) for x in f], 'across', [round(x, 2) for x in d], 'palm', [round(x, 2) for x in p])
GRIP = {s: T[f'hand_{s}'] - HAND[s][0] * .012 + HAND[s][2] * .030 for s in 'lr'}  # where a shaft lies in the fist

# ---- the solver ----
def limb(D, par, up, lo, tgt, pole):
    """the deltas of an upper and lower limb bone reaching from the parent's end to tgt, bending toward pole"""
    s = D[par] @ H[up]; u0, l0 = H[lo] - H[up], T[lo] - H[lo]; a, b = u0.length, l0.length; d = tgt - s; L = max(abs(a - b) + .01, min((a + b) * .997, d.length)); d.normalize(); end = s + d * L
    q = (pole - d * pole.dot(d)).normalized(); ca = (a * a + L * L - b * b) / (2 * a * L); mid = s + d * a * ca + q * a * math.sqrt(max(0, 1 - ca * ca)); n0 = u0.cross(l0); u1, l1 = mid - s, end - mid; n1 = u1.cross(l1)
    Qu, Ql = frame_to(u0, n0, u1, n1), frame_to(l0, n0, l1, n1); D[up] = Matrix.Translation(s) @ Qu.to_4x4() @ Matrix.Translation(-H[up]); D[lo] = Matrix.Translation(mid) @ Ql.to_4x4() @ Matrix.Translation(-H[lo]); return end, Ql, l1.normalized()
def solve(P):
    D = {}; D['pelvis'] = Matrix.Translation(V(P['root'])) @ about(H['pelvis'], turn(*P['pel']))
    for b in ('spine', 'chest', 'neck', 'head'): D[b] = D[PAR[b]] @ about(H[b], turn(*P[b]))
    ref = D['chest'] if P['space'] == 'chest' else Matrix.Identity(4); rot = ref.to_3x3()
    g = {}
    for s in ('r', 'l'):
        f, a = rot @ V(P[f'f{s}']), rot @ V(P[f'a{s}']); pos = ref @ V(P[f'h{s}'])
        if s == 'l' and P['shaft'] > .01:  # the left hand keeps to the shaft the right one holds
            q, ar = g['r']; k = P['shaft']; on = q + ar * .42; pos = pos.lerp(on, k); a = a.lerp(ar, k)
        a = basis(a, f).col[0]; f = (f - a * f.dot(a)).normalized(); g[s] = (pos, a); Q = frame_to(HAND[s][1], HAND[s][0], a, f); w = pos - Q @ (GRIP[s] - H[f'hand_{s}'])
        # the collar bone lifts and comes forward with a raised arm
        cl = f'clavicle_{s}'; sh = D['chest'] @ H[f'upperarm_{s}']; r3 = D['chest'].to_3x3(); u0 = (r3 @ (H[f'forearm_{s}'] - H[f'upperarm_{s}'])).normalized(); q = u0.rotation_difference((w - sh).normalized()); amt = .26 if (w - sh).normalized().z > u0.z else .06
        q = Quaternion().slerp(q, amt); D[cl] = about(D['chest'] @ H[cl], q.to_matrix()) @ D['chest']
        end, Ql, l1 = limb(D, cl, f'upperarm_{s}', f'forearm_{s}', w, V(P[f'e{s}']))
        # half the hand's twist is taken by the forearm, so the wrist does not wring
        rel = (Q @ Ql.transposed()).to_quaternion(); pr = V((rel.x, rel.y, rel.z)).dot(l1); tw = 2 * math.atan2(pr, rel.w); tw = (tw + math.pi) % (2 * math.pi) - math.pi; fa = f'forearm_{s}'
        D[fa] = about(D[fa] @ H[fa], Matrix.Rotation(tw * .5, 3, l1)) @ D[fa]; D[f'hand_{s}'] = Matrix.Translation(end) @ Q.to_4x4() @ Matrix.Translation(-H[f'hand_{s}'])
        c = P[f'c{s}']; ax = HAND[s][1] if s == 'r' else -HAND[s][1]; t0 = HAND[s][0].cross(HAND[s][2]); ax = t0.normalized()  # turning about it takes the fingers into the palm
        D[f'fingers_{s}'] = D[f'hand_{s}'] @ about(H[f'fingers_{s}'], Matrix.Rotation(rad(72) * c, 3, ax)); D[f'tips_{s}'] = D[f'fingers_{s}'] @ about(H[f'tips_{s}'], Matrix.Rotation(rad(95) * c, 3, ax)); D[f'thumb_{s}'] = D[f'hand_{s}'] @ about(H[f'thumb_{s}'], Matrix.Rotation(rad(38) * c, 3, ax))
    for s in ('l', 'r'):
        end, Ql, l1 = limb(D, 'pelvis', f'thigh_{s}', f'shin_{s}', V(P[f'k{s}']), V(P[f'n{s}'])); d0 = H[f'toe_{s}'] - H[f'foot_{s}']; d0 = V((d0.x, d0.y, 0)); Q = frame_to(d0, V((0, 0, 1)), V(P[f't{s}']), V(P[f'u{s}']))
        D[f'foot_{s}'] = Matrix.Translation(end) @ Q.to_4x4() @ Matrix.Translation(-H[f'foot_{s}']); side = Q @ V((1, 0, 0)); D[f'toe_{s}'] = about(D[f'foot_{s}'] @ H[f'toe_{s}'], Matrix.Rotation(rad(-P[f'b{s}']), 3, side)) @ D[f'foot_{s}']
    return D
def foot(x, y, yaw=0, lift=0, pitch=0):
    """a foot on (or lifted from) the ground, its ankle over (x, y); pitch + rises on the toes, - on the heel"""
    an, ball, heel = V((0, 0, .070)), V((0, -.125, .010)), V((0, .045, 0)); pv = ball if pitch > 0 else heel; q = Matrix.Rotation(rad(pitch), 3, 'X'); z = Matrix.Rotation(rad(yaw), 3, 'Z'); p = z @ (pv + q @ (an - pv)) + V((x, y, lift))
    return tuple(p), tuple(z @ q @ V((0, -1, 0))), tuple(z @ q @ V((0, 0, 1))), max(0, pitch) if lift < .01 else 0
def feet(l, r):
    o = {}
    for s, a in (('l', l), ('r', r)): o[f'k{s}'], o[f't{s}'], o[f'u{s}'], o[f'b{s}'] = foot(*a)
    return o
BASE = dict(space='chest', shaft=0, root=(0, 0, -.012), pel=(0, 0, 0), spine=(0, 1, 0), chest=(0, 0, 0), neck=(0, 2, 0), head=(0, -2, 0),
            hl=(.285, -.035, .815), hr=(-.285, -.035, .815), fl=(.05, -.16, -1), fr=(-.05, -.16, -1), al=(-.12, -1, .1), ar=(.12, -1, .1), el=(.35, 1, 0), er=(-.35, 1, 0), cl=.28, cr=.28,
            nl=(.12, -1, 0), nr=(-.12, -1, 0), **feet((.105, .0, 9), (-.105, .0, -9)))
def P(**k): return {**BASE, **k}
def palm(s, f, p):  # fingers and palm given: the across-direction that goes with them
    f, p = V(f), V(p); return tuple(p.cross(f) if s == 'l' else f.cross(p))

# ---- smooth curves through the key poses (monotone cubic: no overshoot, holds stay held) ----
def curve(ts, vs, t, loop):
    n = len(ts)
    if t <= ts[0]: return vs[0]
    if t >= ts[-1]: return vs[-1]
    d = [(vs[i + 1] - vs[i]) / (ts[i + 1] - ts[i]) for i in range(n - 1)]
    def m(i):
        if i in (0, n - 1):
            if not loop: return 0
            a, b = d[-1], d[0]; ha, hb = ts[-1] - ts[-2], ts[1] - ts[0]
        else: a, b = d[i - 1], d[i]; ha, hb = ts[i] - ts[i - 1], ts[i + 1] - ts[i]
        return 0 if a * b <= 0 else (ha + hb) * 3 / ((2 * hb + ha) / a + (hb + 2 * ha) / b)
    i = max(k for k in range(n - 1) if ts[k] <= t); h = ts[i + 1] - ts[i]; x = (t - ts[i]) / h
    return vs[i] * (1 + 2 * x) * (1 - x) ** 2 + m(i) * h * x * (1 - x) ** 2 + vs[i + 1] * x * x * (3 - 2 * x) + m(i + 1) * h * x * x * (x - 1)
def keys(start, *ks, loop=False):
    full, cur = [], start
    for t, ch in ks: cur = {**cur, **ch}; full.append((t, cur))
    ts = [t for t, _ in full]
    def at(t):
        o = {}
        for k, v in full[0][1].items():
            if isinstance(v, str): o[k] = v
            elif isinstance(v, (tuple, list, Vector)): o[k] = tuple(curve(ts, [q[k][i] for _, q in full], t, loop) for i in range(3))
            else: o[k] = curve(ts, [q[k] for _, q in full], t, loop)
        return o
    return ts[-1], at
sin, cos, pi = math.sin, math.cos, math.pi
CLIPS, EV = {}, {}
def add(v, b): return tuple(x + y for x, y in zip(v, b))
# ---- standing, walking, running ----
def idle(t):
    b = sin(2 * pi * t / 3.2); w = sin(2 * pi * t / 3.2 + 1); return P(root=(.006 * w, 0, -.014 + .002 * b), spine=(0, 1 - .5 * b, 0), chest=(0, -1.2 * b, 0), head=(2 * w, -2 + .8 * b, 0), hl=(.285 + .003 * b, -.035, .815 + .004 * b), hr=(-.285 - .003 * b, -.035, .815 + .004 * b))
CLIPS['idle'] = (3.2, idle)
def gait(T_, stance, stride, lift, narrow, trunk):
    def f(t):
        o = {}; q = {}
        for s, off in (('l', 0), ('r', .5)):
            u = (t / T_ + off) % 1; sg = 1 if s == 'l' else -1
            if u < stance: k = u / stance; y = -stride / 2 + stride * k; pitch = -16 * max(0, 1 - k / .18) + 34 * max(0, (k - .62) / .38) ** 1.4; z = 0
            else:
                k = (u - stance) / (1 - stance); e = k * k * (3 - 2 * k); y = stride / 2 - stride * e; z = lift * sin(pi * min(1, k * 1.02)) ** 1.1 * (1 if trunk['run'] else 1); pitch = 34 * (1 - k) ** 1.2 * (1 + (1.4 if trunk['run'] else .5) * sin(pi * k)) - 16 * k ** 3
            q[s] = (sg * narrow, y + trunk['y'], sg * 5, z, pitch)
        ph = 2 * pi * t / T_; sw = cos(ph); bob = cos(2 * ph + trunk['bp']); r = trunk['run']; o = P(**feet(q['l'], q['r']))
        o['root'] = (.012 * sin(ph) * (0 if r else 1), 0, trunk['z'] + trunk['bob'] * bob); o['pel'] = (-6 * sw, trunk['lean'] * .4, 0); o['spine'] = (4 * sw, trunk['lean'] * .4, 0); o['chest'] = (8 * sw, trunk['lean'] * .3, 0); o['neck'] = (-3 * sw, -trunk['lean'] * .4, 0); o['head'] = (-3 * sw, -trunk['lean'] * .5, 0)
        for s, sg, k in (('l', 1, -sw), ('r', -1, sw)):  # each arm swings with the other side's leg
            if r:
                o[f'h{s}'] = (sg * (.235 - .07 * max(0, k)), -.17 - .22 * k, 1.09 + .12 * max(0, k) - .02 * k); o[f'f{s}'] = (-sg * .25, -.85, .30 + .45 * k); o[f'a{s}'] = (-sg * .15, .3, 1); o[f'e{s}'] = (sg * .30, 1, -.35); o[f'c{s}'] = .75
            else: o[f'h{s}'] = (sg * (.275 - .015 * k), -.055 - .19 * k, .825 + .05 * k * k + .02 * max(0, k)); o[f'f{s}'] = (sg * .04, -.18 - .38 * k, -1); o[f'a{s}'] = (-sg * .12, -1, .1 - .38 * k); o[f'c{s}'] = .32; o[f'e{s}'] = (sg * .16, 1, 0)
        return o
    return T_, f
CLIPS['walk'] = gait(.96, .58, .86, .085, .080, dict(run=False, y=.0, z=-.048, bob=.016, bp=pi, lean=3))
CLIPS['run'] = gait(.64, .33, .95, .24, .060, dict(run=True, y=.03, z=-.070, bob=.028, bp=.5, lean=14))
# ---- salutation and tapas ----
join = dict(hl=(.021, -.255, 1.215), hr=(-.021, -.255, 1.215), fl=(-.05, -.28, 1), fr=(.05, -.28, 1), al=palm('l', (-.05, -.28, 1), (-1, 0, 0)), ar=palm('r', (.05, -.28, 1), (1, 0, 0)), el=(1, .35, -.45), er=(-1, .35, -.45), cl=.02, cr=.02)
CLIPS['namaste'] = keys(BASE, (0, {}), (.55, join), (1.05, dict(pel=(0, 6, 0), spine=(0, 14, 0), chest=(0, 10, 0), neck=(0, 10, 0), head=(0, 12, 0))), (1.6, {}), (2.05, dict(pel=(0, 0, 0), spine=(0, 1, 0), chest=(0, 0, 0), neck=(0, 2, 0), head=(0, -2, 0))), (2.6, {k: BASE[k] for k in join}))
LOTUS = dict(root=(0, .10, -.680), pel=(0, -4, 0), spine=(0, 3, 0), chest=(0, 0, 0), neck=(0, 3, 0), head=(0, 3, 0), space='world',
    kl=(-.085, -.235, .115), tl=(-1, -.28, -.08), ul=(0, -.75, .55), nl=(1, -.45, .10), kr=(.085, -.135, .085), tr=(1, -.20, -.12), ur=(0, -.8, .5), nr=(-1, -.45, .10), bl=0, br=0,
    hl=(.335, -.205, .300), hr=(-.335, -.205, .300), fl=(.30, -1, -.18), fr=(-.30, -1, -.18), al=palm('l', (.30, -1, -.18), (.1, 0, 1)), ar=palm('r', (-.30, -1, -.18), (-.1, 0, 1)), el=(.7, .7, -.2), er=(-.7, .7, -.2), cl=.38, cr=.38)
def meditate(t): b = sin(2 * pi * t / 5); return P(**{**LOTUS, 'spine': (0, 3 - .7 * b, 0), 'chest': (0, -1.4 * b, 0), 'head': (0, 3 + .8 * b, 0)})
CLIPS['meditate'] = (5.0, meditate)
def tree(t):
    b = sin(2 * pi * t / 5); w = sin(2 * pi * t / 5 + .8); f = (0, .03, 1); k, tt, u, _ = foot(.030, 0, 6)
    return P(space='world', root=(.035 + .003 * w, .0, -.010 + .001 * b), pel=(0, 0, 0), spine=(0, -.6 * b, 0), chest=(0, -1 - 1. * b, 0), head=(0, -1, 0), kl=k, tl=tt, ul=u, nl=(.08, -1, 0), bl=0, kr=(-.030, -.035, .655), tr=(.05, -.16, -1), ur=(-1, .0, -.03), nr=(-1, -.30, 0), br=0,
             hl=(.055 + .003 * w, -.05, 1.905 + .004 * b), hr=(.012 + .003 * w, -.05, 1.905 + .004 * b), fl=f, fr=f, al=palm('l', f, (-1, 0, 0)), ar=palm('r', f, (1, 0, 0)), el=(1, .15, 0), er=(-1, .15, 0), cl=.02, cr=.02)
CLIPS['tapas'] = (5.0, tree)
# ---- the bow: an arrow from the quiver, nocked, drawn to the cheek, held, loosed ----
UP = (0, 0, 1); side = feet((.055, -.19, -38), (-.10, .20, -82)); mid = feet((.10, -.10, -10), (-.105, .09, -45))
bow = P(space='world', hl=(.27, -.22, .92), fl=(.0, -.55, -.85), al=(-.1, -.9, .5), cl=1, el=(.5, .8, -.2), hr=(-.285, -.035, .80), fr=(-.05, -.16, -1), ar=(.12, -1, .1))
CLIPS['dhanush'] = keys(bow, (0, {}),
    (.45, dict(**mid, pel=(-14, 0, 0), chest=(-8, 0, 0), head=(10, 0, 0), hl=(.17, -.42, 1.06), fl=(0, -.9, -.45), al=(-.25, -.4, .9), hr=(-.225, .075, 1.60), fr=(.25, .75, -.35), ar=palm('r', (.25, .75, -.35), (.2, -.4, -.9)), er=(-.7, -.5, .9), cr=.25)),
    (.62, dict(cr=.85)),
    (1.05, dict(**side, root=(-.01, .01, -.035), pel=(-42, 0, 0), spine=(-8, 0, 0), chest=(-12, 0, 0), neck=(22, 0, 0), head=(32, 0, 0), hl=(.02, -.60, 1.27), fl=(-.05, -1, -.02), al=UP, el=(.7, .2, -.6), hr=(-.045, -.40, 1.29), fr=(.10, -1, 0), ar=UP, er=(-.8, .4, -.1), cr=.8)),
    (1.65, dict(pel=(-50, 0, 0), spine=(-10, 0, 0), chest=(-16, -1, 0), neck=(28, 0, 0), head=(44, 1, 0), hl=(-.030, -.745, 1.425), hr=(-.088, -.075, 1.470), er=(-.5, 1, .22))),
    (2.05, dict(hr=(-.090, -.062, 1.470))),
    (2.12, dict(hr=(-.115, .045, 1.478), cr=.15, hl=(-.030, -.75, 1.43))),
    (2.45, dict(hr=(-.165, .09, 1.45))),
    (3.05, {k: bow[k] for k in bow if k != 'space'}))
EV['dhanush'] = dict(grab=.62, nock=1.05, loose=2.05)
# ---- the sword (and the mace): drawn back over the right shoulder, cut down across, and back to guard ----
gd = P(space='world', **feet((.12, -.14, 0), (-.13, .13, -35)), root=(0, 0, -.045), pel=(-14, 2, 0), spine=(-4, 3, 0), chest=(-4, 2, 0), neck=(10, 0, 0), head=(12, -3, 0), hr=(-.25, -.34, 1.06), fr=(.15, -.95, .10), ar=(.18, -.28, 1), er=(-.6, .8, -.5), cr=1, hl=(.24, -.25, 1.05), fl=(-.3, -.8, .5), al=(-.3, .3, .9), el=(.6, .7, -.6), cl=.6)
wind = dict(root=(-.02, .03, -.04), pel=(-26, -2, 0), spine=(-10, -3, 0), chest=(-16, -4, 0), neck=(18, 0, 0), head=(26, 0, 0), hr=(-.27, .045, 1.64), fr=(-.12, -.35, .95), ar=(-.10, .95, .32), er=(-1, .1, .1), hl=(.18, -.36, 1.18))
cut = dict(**feet((.12, -.14, 0), (-.12, -.30, -8)), root=(0, -.16, -.10), pel=(8, 6, 0), spine=(8, 8, 0), chest=(12, 8, 0), neck=(-8, -6, 0), head=(-12, -8, 0), hr=(-.06, -.80, 1.17), fr=(.12, -.62, -.78), ar=(.05, -.92, .40), er=(-.7, .5, -.4), hl=(.30, .02, 1.02), fl=(.2, -.2, -1), al=(-.2, -1, .2))
thru = dict(root=(.01, -.17, -.115), pel=(20, 7, 0), spine=(12, 10, 0), chest=(20, 9, 0), neck=(-14, -7, 0), head=(-26, -8, 0), hr=(.24, -.62, .86), fr=(.62, -.45, -.62), ar=(.52, -.45, -.72), er=(-.8, .1, .3))
CLIPS['talwar'] = keys(gd, (0, {}), (.34, wind), (.44, dict(hr=(-.26, .06, 1.655))), (.60, cut), (.72, thru), (.86, dict(hr=(.26, -.58, .84))), (1.25, {k: gd[k] for k in gd if k != 'space'}))
EV['talwar'] = dict(hit=.60)
# ---- the spear (and the trident): both hands on the shaft, a lunge ----
sp = P(space='world', shaft=1, **feet((.10, -.20, -8), (-.12, .20, -62)), root=(0, .01, -.055), pel=(-34, 2, 0), spine=(-6, 3, 0), chest=(-8, 2, 0), neck=(20, 0, 0), head=(26, -3, 0), hr=(-.165, .075, 1.03), fr=(.72, -.05, -.62), ar=(.17, -1, .10), er=(-.5, 1, .1), cr=1, hl=(0, -.35, 1.08), fl=(-.72, -.05, -.62), al=(0, -1, .1), el=(.7, .2, -.7), cl=1)
CLIPS['bhala'] = keys(sp, (0, {}), (.32, dict(root=(0, .06, -.07), pel=(-42, 0, 0), chest=(-14, 0, 0), hr=(-.185, .20, 1.05))), (.40, {}),
    (.56, dict(**feet((.10, -.46, -4), (-.12, .22, -58, 0, 18)), root=(0, -.17, -.135), pel=(-8, 6, 0), spine=(4, 7, 0), chest=(8, 6, 0), neck=(4, -6, 0), head=(-2, -8, 0), hr=(-.115, -.375, 1.10), ar=(.10, -1, .06), er=(-.7, .7, -.2))), (.70, dict(hr=(-.115, -.385, 1.10))), (1.15, {k: sp[k] for k in sp if k != 'space'}))
EV['bhala'] = dict(hit=.56)
# ---- the chakra: raised, spun up above the hand, thrown, caught ----
ck = P(space='world', cr=.8)
CLIPS['chakra'] = keys(ck, (0, {}), (.45, dict(**feet((.11, -.12, 0), (-.12, .13, -30)), root=(0, .01, -.03), pel=(-10, -1, 0), chest=(-8, -3, 0), neck=(6, -3, 0), head=(12, -6, 0), hr=(-.255, -.13, 1.80), fr=(.05, -.05, 1), ar=palm('r', (.05, -.05, 1), (.15, -1, 0)), er=(-1, -.1, 0), cr=.12, hl=(.25, -.22, 1.02), fl=(-.1, -.7, -.6), al=(-.3, -.6, .7))), (1.05, dict(hr=(-.255, -.12, 1.81))),
    (1.28, dict(root=(-.01, .05, -.05), pel=(-26, -3, 0), spine=(-8, -4, 0), chest=(-18, -5, 0), neck=(16, 0, 0), head=(28, 0, 0), hr=(-.40, .14, 1.62), fr=(-.3, .5, .85), ar=palm('r', (-.3, .5, .85), (.3, -.8, .5)), cr=.5)),
    (1.48, dict(**feet((.11, -.20, 0), (-.12, .15, -30, 0, 24)), root=(0, -.12, -.07), pel=(10, 5, 0), spine=(8, 6, 0), chest=(16, 6, 0), neck=(-10, -4, 0), head=(-18, -5, 0), hr=(-.10, -.76, 1.40), fr=(.12, -1, .02), ar=palm('r', (.12, -1, .02), (.1, 0, -1)), er=(-.8, .4, -.3), cr=.05)),
    (1.70, dict(hr=(.02, -.74, 1.24))), (2.15, dict(**feet((.105, 0, 9), (-.105, 0, -9)), root=(0, 0, -.02), pel=(-4, 0, 0), spine=(0, 1, 0), chest=(-4, 0, 0), neck=(2, 0, 0), head=(4, -4, 0), hr=(-.25, -.42, 1.42), fr=(-.05, -.55, .85), ar=palm('r', (-.05, -.55, .85), (.2, -.9, -.5)), cr=.1)), (2.45, dict(cr=.8)), (2.95, {k: ck[k] for k in ck if k != 'space'}))
EV['chakra'] = dict(spin=.45, loose=1.48, catch=2.40)
# ---- guard, struck, overcome ----
CLIPS['guard'] = keys(gd, (0, {}), (.22, dict(root=(0, .05, -.10), pel=(-20, -2, 0), spine=(-4, 4, 0), chest=(-4, 4, 0), hr=(-.17, -.40, 1.50), fr=(.35, -.85, .35), ar=(.95, .30, .10), er=(-.8, .2, -.6), hl=(.20, -.36, 1.38), fl=(-.2, -.5, .8), al=(-.6, .4, .1))), (.75, {}), (1.1, {k: gd[k] for k in gd if k != 'space'}))
CLIPS['hit'] = keys(BASE, (0, {}), (.10, dict(**feet((.11, -.05, 5), (-.12, .10, -20)), root=(0, .07, -.05), pel=(8, -8, 3), spine=(6, -10, 0), chest=(10, -9, 0), neck=(0, 8, 0), head=(4, 12, 0), hl=(.36, -.18, 1.02), hr=(-.34, -.24, 1.05), fl=(.3, -.7, -.5), fr=(-.3, -.7, -.5), cl=.1, cr=.1)), (.24, {}), (.65, {k: BASE[k] for k in BASE if k != 'space'}))
kn = {}
for s, sg in (('l', 1), ('r', -1)): kn.update({f'k{s}': (sg * .125, .42, .095), f't{s}': (0, .72, -.70), f'u{s}': (0, -.70, -.72), f'n{s}': (sg * .1, -1, -.25), f'b{s}': 0})
kr = {**kn}
CLIPS['kneel'] = keys(BASE, (0, {}), (.35, dict(root=(0, .06, -.16), spine=(0, 14, 0), chest=(0, 10, 0), head=(0, 8, 0), hl=(.27, -.18, .84), hr=(-.27, -.18, .84))), (.60, dict(root=(0, .04, -.29), **{f'{a}{s}': v for s, sg in (('l', 1), ('r', -1)) for a, v in (('k', (sg * .115, .21, .215)), ('t', (0, -.12, -1)), ('u', (0, -1, .12)), ('b', 35))})), (.85, dict(**kn, root=(0, .02, -.41), pel=(0, 4, 0), spine=(0, 16, 0), chest=(0, 12, 0), neck=(0, 14, 0), head=(0, 18, 0), hl=(.21, -.16, .87), hr=(-.21, -.16, .87), fl=(.0, -.7, -.7), fr=(0, -.7, -.7))), (1.6, dict(root=(0, .06, -.415), spine=(0, 20, 0), neck=(0, 18, 0), head=(0, 20, 0), hl=(.19, -.15, .90), hr=(-.19, -.15, .90))), (2.0, {}))
CLIPS['fist'] = (.1, lambda t: P(cl=1, cr=1))
# how an astra is carried when he is not using it: long ones upright, the sword and mace tilted forward
CLIPS['carry'] = (.1, lambda t: P(cl=1, cr=1, hl=(.30, -.27, 1.0), fl=(-.05, -1, -.05), al=(.0, 0, 1), hr=(-.30, -.27, .98), fr=(.05, -1, -.05), ar=(.0, 0, 1), el=(.5, 1, -.2), er=(-.5, 1, -.2)))
CLIPS['carryLow'] = (.1, lambda t: P(cl=1, cr=1, hr=(-.29, -.20, .92), fr=(.05, -.85, -.5), ar=(.05, -.62, .78), er=(-.4, 1, -.1)))

# ---- written to the skeleton ----
ORDER = []
def walk(b): ORDER.append(b.name); [walk(c) for c in b.children]
[walk(b) for b in arm.data.bones if not b.parent]
arm.animation_data_create(); worst = {}
for name, (dur, at) in CLIPS.items():
    act = bpy.data.actions.new(name); arm.animation_data.action = act; prev = {}; n = max(1, round(dur * FPS)); reach = 0
    for fr in range(n + 1):
        pose = at(dur * fr / n) if fr < n or name not in ('idle', 'walk', 'run', 'meditate', 'tapas') else at(0); D = solve(pose)
        for b in ORDER:
            Dp = D[PAR[b]] if PAR[b] else Matrix.Identity(4); M = R[b].inverted() @ Dp.inverted() @ D[b] @ R[b]; pb = arm.pose.bones[b]; q = M.to_quaternion()
            if b in prev and prev[b].dot(q) < 0: q.negate()
            prev[b] = q.copy(); pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=fr)
            if b == 'pelvis': pb.location = M.to_translation(); pb.keyframe_insert('location', frame=fr)
    print('RESULT clip', name, round(dur, 2), 's')
arm.animation_data.action = None
for pb in arm.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0)
gl = lambda v: [round(v.x, 5), round(v.z, 5), round(-v.y, 5)]
arm['rigInfo'] = json.dumps(dict(events=EV, grip={s: dict(at=gl(GRIP[s]), y=gl(HAND[s][1]), z=gl(HAND[s][0]), palm=gl(HAND[s][2])) for s in 'lr'}))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=S + '/hero.glb', export_format='GLB', export_animation_mode='ACTIONS', export_extras=True, export_vertex_color='ACTIVE', export_optimize_animation_size=True, export_texcoords=False, export_all_influences=False)
bpy.ops.wm.save_as_mainfile(filepath=S + '/hero.blend')
