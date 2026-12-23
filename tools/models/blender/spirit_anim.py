# How the bhuta, the vetala, the chhayagraha and the khechara move, on the rakshasa's solver (rakshasa_anim.py).
#   bhuta    never stands: it hangs in the air, legs trailing, and comes with its arms held out
#   vetala   hangs by its feet from its tree, head down; drops to the ground as the yatri comes near, and stalks bent low
#   chhaya   from the waist up, out of the sea: her arms weave, then reach up and hold what flies above her
#   khechara flies: its wings are bones of their own (wing1..3 a side), given as 'w1','w2','w3' (up, back, turned)
# blender --background --python spirit_anim.py -- <work folder holding <kind>_mesh.blend> <kind>
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); KIND = sys.argv[sys.argv.index('--') + 2]
src = open(HERE + '/anim.py', encoding='utf8').read(); rk = open(HERE + '/rakshasa_anim.py', encoding='utf8').read()
def cut(a, b): i = rk.index(a); return rk[i:rk.index(b, i)]
head = cut("exec(src[:src.index('# ---- standing", 'STAND = feet')
exec(head.replace('/rak_mesh.blend', f'/{KIND}_mesh.blend').replace('F = 1.34', f"F = {dict(bhuta=1.04, vetala=1.22, chhaya=1.0, khechara=1.34)[KIND]}"))
if KIND in ('vetala', 'khechara'): exec(cut('STAND = feet', '# ---- fire: the breath'))
else: exec(cut('STAND = feet', "CLIPS['idle'] ="))
if KIND in ('vetala', 'khechara'):
    exec(cut('# ---- a roar at the first', 'mouth = V('))
def loop(T_, f): return T_, f
def ck(o):  # (a pose whole: what it does not say is as the kind's own rest)
    return P(**{**dict(space='world'), **o})
SW = lambda t, T_, p=0: sin(2 * pi * t / T_ + p)

if KIND == 'bhuta':
    UPZ = .16  # how high it hangs over the ground
    def air(lean, tr, lift=0, sway=0):  # the legs, trailing behind and a little bent, the soles turned up
        o = dict(root=(0, 0, UPZ + lift), pel=(0, lean * .4, 0), spine=(0, lean * .35, 0), chest=(0, lean * .25, 0), neck=(0, -lean * .3, 0), head=(0, -lean * .5, 0))
        for s, sg, k in (('l', 1, 1), ('r', -1, .55)): o.update({f'k{s}': (sg * .07 + .02 * sway, .06 + tr * k, .18 + UPZ + lift + .10 * (1 - k) + tr * .35), f't{s}': (sg * .1, .75, -.66), f'u{s}': (0, .66, .75), f'n{s}': (sg * .12, -1, 0), f'b{s}': 0})
        return o
    REST = dict(hl=(.20, -.20, 1.02), hr=(-.20, -.20, 1.02), fl=(.0, -.25, -1), fr=(.0, -.25, -1), al=(-.4, -.9, .2), ar=(.4, -.9, .2), el=(.6, 1, 0), er=(-.6, 1, 0), cl=.35, cr=.35, jaw=6)
    def drift(t, T_, lean, tr, reach):
        a, b = SW(t, T_), SW(t, T_, 1.1); o = ck({**REST, **air(lean + 2 * a, tr + .03 * b, .035 * a, b)}); z = UPZ + .035 * a
        h0, h1 = V((.21, -.20, 1.02 + z)), V((.17, -.74, 1.30 + z))
        for s, sg, p in (('l', 1, 0), ('r', -1, 1.7)): q = h0.lerp(h1, reach) + V((0, .02 * SW(t, T_, p), .05 * SW(t, T_, p))); o[f'h{s}'] = (sg * q.x, q.y, q.z); f = V((0, -.25, -1)).lerp(V((sg * -.05, -.95, -.30 + .2 * SW(t, T_, p))), reach); o[f'f{s}'] = tuple(f); o[f'e{s}'] = (sg * .8, .6, -.4); o[f'c{s}'] = .30 - .16 * reach
        o['head'] = (6 * b, -lean * .5 + 3 * a, 9 * b); o['jaw'] = 6 + 9 * reach + 4 * a; o['chest'] = (3 * b, lean * .25, 2 * a); return o
    CLIPS['idle'] = (4.0, lambda t: drift(t, 4.0, 6, .10, 0)); CLIPS['walk'] = (2.6, lambda t: drift(t, 2.6, 16, .22, .45)); CLIPS['run'] = (1.4, lambda t: drift(t, 1.4, 34, .42, 1))
    W0 = drift(0, 2.6, 12, .16, .2); up = lambda x, y, z: (x, y, z + UPZ)
    CLIPS['claw'] = keys(W0, (0, {}), (.45, dict(air(-8, .10, .06), jaw=26, hl=up(.42, -.10, 1.74), hr=up(-.42, -.10, 1.74), fl=(.1, -.5, .85), fr=(-.1, -.5, .85), al=(-.9, -.4, .1), ar=(.9, -.4, .1), el=(1, .5, 0), er=(-1, .5, 0), cl=.15, cr=.15)), (.80, dict(air(-12, .06, .10), jaw=34)),
        (.98, dict(air(38, .46, -.02), jaw=38, hl=up(.12, -.80, 1.10), hr=up(-.12, -.80, 1.10), fl=(-.1, -.85, -.5), fr=(.1, -.85, -.5), al=(-.9, -.3, .4), ar=(.9, -.3, .4))), (1.12, dict(hl=up(-.02, -.62, .86), hr=up(.02, -.62, .86), jaw=20)), (1.30, W0))
    CLIPS['roar'] = keys(W0, (0, {}), (.35, dict(air(-14, .06, .08), head=(0, -26, 0), jaw=42, hl=up(.52, -.16, 1.42), hr=up(-.52, -.16, 1.42), fl=(.4, -.4, .8), fr=(-.4, -.4, .8), al=(-.8, -.5, .2), ar=(.8, -.5, .2), cl=.05, cr=.05)), (.55, dict(head=(8, -26, 0))), (.75, dict(head=(-8, -26, 0))), (1.2, W0))
    def dazed(t): a, b = SW(t, 1.6), SW(t, 1.6, 1.5); o = ck({**REST, **air(24, .12, -.10 + .02 * a, a)}); o.update(chest=(6 * a, 14, 8 * a), neck=(0, 14, 0), head=(12 * b, 20, 14 * a), jaw=18, hl=up(.24 + .05 * a, -.34, .72), hr=up(-.24 + .05 * a, -.34, .72)); return o
    CLIPS['dazed'] = (1.6, dazed)
    CLIPS['fall'] = keys(W0, (0, {}), (.5, dict(air(-22, .20, .16), head=(0, -34, 0), jaw=40, hl=up(.56, .10, 1.20), hr=up(-.56, .10, 1.20), fl=(.5, .3, -.6), fr=(-.5, .3, -.6))), (2.2, dict(air(-34, .36, .60), head=(0, -44, 0), jaw=24, hl=(.50, .34, 1.62), hr=(-.50, .34, 1.62))))
    LOOPS_ = "('idle', 'walk', 'run', 'dazed')"

elif KIND == 'vetala':
    TOP = 2.86  # where the branch is that it hangs from (vetala_tree in tomb_tree.py), over the ground
    def hung(t):
        a, b = SW(t, 5), SW(t, 5, 1.3); o = ck(dict(space='chest', root=(.05 * a, .02 * b, TOP - 1.05 - H['pelvis'].z), pel=(8 * b, 180, 3 * a), spine=(0, 3, 0), chest=(4 * a, 5 + 2 * b, 0), neck=(0, 6, 0), head=(10 * b, -16, 0), jaw=8 + 3 * a))
        for s, sg in (('l', 1), ('r', -1)): o.update({f'k{s}': (sg * .09, .01, TOP - AN), f't{s}': (sg * .06, -1, .25), f'u{s}': (0, -.25, -1), f'n{s}': (sg * .2, -1, 0), f'b{s}': 0, f'h{s}': (sg * (.16 + .03 * b), -.16 - .03 * a, 1.96), f'f{s}': (sg * .1, -.2, 1), f'a{s}': (-sg * .7, -.7, 0), f'e{s}': (sg * 1, .3, 0), f'c{s}': .3})
        return o
    CLIPS['hang'] = (5.0, hung)
    h0 = {**hung(0), 'space': 'world', 'hl': (.17, .10, .66), 'hr': (-.17, .10, .66), 'fl': (0, -.2, -1), 'fr': (0, -.2, -1)}
    CLIPS['drop'] = keys(h0, (0, {}), (.16, dict(pel=(0, 150, 0), kl=(.10, -.25, 2.30), kr=(-.10, -.25, 2.30), root=(0, .02, .52), hl=(.40, -.30, .75), hr=(-.40, -.30, .75))), (.34, dict(pel=(0, 70, 0), kl=(.13, .42, 1.25), kr=(-.13, .42, 1.25), root=(0, .05, .22), hl=(.46, -.50, .62), hr=(-.46, -.50, .62))),
        (.52, dict(**feet((.24, -.10, 22), (-.24, .12, -28)), root=(0, .04, -.42), pel=(0, 26, 0), spine=(0, 26, 0), chest=(0, 20, 0), neck=(0, -14, 0), head=(0, -30, 0), hl=(.30, -.52, .10), hr=(-.30, -.52, .10), fl=(0, -.9, -.4), fr=(0, -.9, -.4), al=(-1, 0, .1), ar=(1, 0, .1), jaw=22)), (.68, {}), (.95, {k: W0[k] for k in W0 if k != 'space'}))
    LOOPS_ = "('idle', 'walk', 'run', 'dazed', 'hang')"

elif KIND == 'chhaya':
    S0 = dict(space='world', root=(0, 0, 0), pel=(0, 0, 0), spine=(0, 2, 0), chest=(0, 2, 0), neck=(0, 0, 0), head=(0, -6, 0), jaw=4, el=(.7, .8, -.3), er=(-.7, .8, -.3), cl=.15, cr=.15)
    def weave(t):
        a, b = SW(t, 4), SW(t, 4, 1.6); o = ck(S0); o.update(root=(.02 * a, 0, .012 * b), spine=(4 * a, 3, 3 * a), chest=(6 * a, 3, 4 * b), head=(-6 * a, -8, 4 * b))
        for s, sg, p in (('l', 1, 0), ('r', -1, 2.4)): c, d = SW(t, 4, p), SW(t, 4, p + 1.5); o.update({f'h{s}': (sg * (.62 + .08 * c), -.28 - .10 * d, 1.34 + .16 * c), f'f{s}': (sg * .55, -.5, .4 + .5 * d), f'a{s}': (-sg * .4, -.6, .7), f'c{s}': .12 + .08 * d})
        return o
    CLIPS['idle'] = (4.0, weave)
    def seize(t):
        a, b = SW(t, .9), SW(t, .9, 2); o = ck(S0); o.update(root=(0, 0, .02), spine=(1.5 * a, -8, 0), chest=(2 * a, -12, 0), neck=(0, -14, 0), head=(3 * b, -30, 0), jaw=22 + 5 * b)
        for s, sg, c in (('l', 1, a), ('r', -1, b)): o.update({f'h{s}': (sg * (.27 + .012 * c), -.36, 1.99 + .02 * c), f'f{s}': (-sg * .12, -.25, 1), f'a{s}': (-sg * .5, -.85, -.1), f'e{s}': (sg * 1, .1, -.2), f'c{s}': .34 + .10 * c})
        return o
    CLIPS['seize'] = (.9, seize); z0 = seize(0)
    CLIPS['claw'] = keys(z0, (0, {}), (.16, dict(cl=.85, cr=.85, hl=(.25, -.30, 2.03), hr=(-.25, -.30, 2.03))), (.42, dict(root=(0, -.05, -.10), spine=(0, 14, 0), chest=(0, 18, 0), head=(0, -20, 0), jaw=40, hl=(.30, -.50, 1.22), hr=(-.30, -.50, 1.22), fl=(-.1, -.8, .3), fr=(.1, -.8, .3))), (.80, dict(jaw=24, hl=(.34, -.42, 1.12), hr=(-.34, -.42, 1.12))))
    CLIPS['roar'] = keys(ck(S0), (0, {}), (.4, dict(chest=(0, -10, 0), head=(0, -22, 0), jaw=42, hl=(.74, -.10, 1.62), hr=(-.74, -.10, 1.62), fl=(.5, -.3, .8), fr=(-.5, -.3, .8), al=(-.8, -.5, .2), ar=(.8, -.5, .2))), (.9, {}), (1.4, weave(0)))
    def dazed(t): a, b = SW(t, 1.5), SW(t, 1.5, 1.4); o = ck(S0); o.update(root=(.02 * a, 0, -.08), spine=(4 * a, 12, 5 * a), chest=(3 * b, 14, 6 * a), neck=(0, 12, 0), head=(12 * b, 16, 10 * a), jaw=16, hl=(.46 + .04 * a, -.34, 1.02), hr=(-.16 + .02 * b, -.28, 1.60), fl=(.2, -.7, -.6), fr=(.3, -.2, .9)); return o
    CLIPS['dazed'] = (1.5, dazed)
    CLIPS['fall'] = keys(ck(S0), (0, {}), (.4, dict(chest=(0, -14, 0), head=(0, -34, 0), jaw=40, hl=(.40, -.20, 2.00), hr=(-.40, -.20, 2.00), fl=(.2, -.2, 1), fr=(-.2, -.2, 1))), (2.2, dict(root=(0, .10, -.30), spine=(0, -14, 0), chest=(0, -18, 0), jaw=18, hl=(.30, .02, 1.86), hr=(-.30, .02, 1.86))))
    LOOPS_ = "('idle', 'dazed', 'seize')"

else:  # ---- khechara ----
    _solve = solve
    def solve(P_):
        D = _solve(P_)
        for s, sg in (('l', 1), ('r', -1)):
            par = 'chest'
            for n in ('w1', 'w2', 'w3'): u, bk, tw = P_[n]; b = f'{n}_{s}'; m = Matrix.Rotation(rad(-sg * u), 3, 'Y') @ Matrix.Rotation(rad(sg * bk), 3, 'Z') @ Matrix.Rotation(rad(tw), 3, 'X'); D[b] = D[par] @ about(H[b], m); par = b
        return D
    BASE = {**BASE, 'w1': (0, 0, 0), 'w2': (0, 0, 0), 'w3': (0, 0, 0)}
    AIRK = dict(hl=(.34, -.62, .86), hr=(-.34, -.62, .86), fl=(-.05, -.8, -.5), fr=(.05, -.8, -.5), al=(-.7, -.6, .3), ar=(.7, -.6, .3), el=(.9, .5, .3), er=(-.9, .5, .3), cl=.25, cr=.25)
    def fly(pitch, legs, w=(0, 0, 0), **k):  # its body turned over its hips by `pitch`, the legs out behind
        r = rad(pitch); o = dict(space='world', root=(0, 0, 0), pel=(0, pitch, 0), spine=(0, 4, 0), chest=(0, 4, 0), neck=(0, -pitch * .35, 0), head=(0, -pitch * .45, 0)); c = H['pelvis']
        for s, sg in (('l', 1), ('r', -1)):
            d = .10 * sg; L = .80 * legs; o.update({f'k{s}': (sg * .15, c.y + L * sin(r * 1.05) + d, c.z - L * cos(r * 1.05) - .02), f't{s}': (0, .5 + .5 * sin(r), -.8), f'u{s}': (0, -.8, -.5), f'n{s}': (sg * .3, -cos(r), -sin(r)), f'b{s}': 0})
        o.update(w1=w[0], w2=w[1], w3=w[2]) if isinstance(w[0], tuple) else None; o.update(k); return P(**o)
    def flap(t, T_, amp=1, mid=8): a, b, c = SW(t, T_), SW(t, T_, -.7), SW(t, T_, -1.3); return ((mid + 34 * amp * a, -6 * b, -10 * b), (6 + 20 * amp * b, 4, 0), (4 + 22 * amp * c, 4, 0))
    def cruise(t):
        a = SW(t, .9, 1.6); o = fly(54, .92 + .02 * a, flap(t, .9), **AIRK, jaw=8); o['root'] = (0, 0, -.045 * SW(t, .9)); return o
    CLIPS['idle'] = CLIPS['run'] = CLIPS['walk'] = (.9, cruise)
    UPR = fly(6, .86, ((46, -10, -8), (22, -6, 0), (14, -6, 0)), hl=(.56, -.20, 1.72), hr=(-.56, -.20, 1.72), fl=(.05, -.5, .85), fr=(-.05, -.5, .85), al=(-.9, -.4, .1), ar=(.9, -.4, .1), el=(1, .4, 0), er=(-1, .4, 0), cl=.12, cr=.12, jaw=30)
    def rear(t): o = dict(UPR); a = SW(t, .6); o['w1'] = (40 + 24 * a, -10, -8); o['w2'] = (18 + 14 * SW(t, .6, -.7), -6, 0); o['w3'] = (12 + 14 * SW(t, .6, -1.3), -6, 0); o['head'] = (4 * a, -12, 0); o['root'] = (0, 0, -.05 * a); return o
    CLIPS['rear'] = (.6, rear); u0 = rear(0)
    DIVE = fly(80, .96, ((30, 46, 0), (-8, 34, 0), (-6, 26, 0)), hl=(.20, -1.02, 1.06), hr=(-.20, -1.02, 1.06), fl=(-.05, -1, -.15), fr=(.05, -1, -.15), al=(-.9, 0, .4), ar=(.9, 0, .4), el=(1, .2, .3), er=(-1, .2, .3), cl=.18, cr=.18, jaw=40)
    CLIPS['claw'] = keys(u0, (0, {}), (.18, DIVE), (.52, {**DIVE, 'w1': (18, 50, 0)}), (.62, {**DIVE, 'cl': .7, 'cr': .7, 'hl': (.16, -.90, .92), 'hr': (-.16, -.90, .92)}), (1.0, cruise(0)))
    CLIPS['roar'] = keys(cruise(0), (0, {}), (.35, {**u0, 'jaw': 42}), (.7, {**u0, 'jaw': 38, 'w1': (10, -10, -8)}), (1.2, cruise(0)))
    def dazed(t): a, b = SW(t, 1.0), SW(t, 1.0, 1.5); o = fly(24 + 8 * a, .72, ((10 + 34 * SW(t, .5), 18, 14 * a), (14 * b, 10, 0), (12 * a, 10, 0)), hl=(.44, -.30, .86), hr=(-.44, -.30, .90), jaw=20); o['pel'] = (14 * a, 24 + 8 * a, 16 * b); o['head'] = (12 * b, 10, 12 * a); return o
    CLIPS['dazed'] = (1.0, dazed)
    CLIPS['fall'] = keys(cruise(0), (0, {}), (.4, fly(-20, .7, ((58, -10, 0), (30, 0, 0), (20, 0, 0)), hl=(.62, .06, 1.4), hr=(-.62, .06, 1.4), jaw=40)), (2.2, fly(-74, .74, ((66, -6, 0), (34, 0, 0), (26, 0, 0)), hl=(.50, .50, 1.30), hr=(-.50, .50, 1.30), fl=(.3, .5, .8), fr=(-.3, .5, .8), jaw=26)))
    LOOPS_ = "('idle', 'walk', 'run', 'dazed', 'rear')"

for k in list(CLIPS):
    if k in ('inhale', 'breathe'): CLIPS.pop(k)
exec(rk[rk.index('mouth = V('):rk.index('tail = src')].replace('abs(v.co.z - 1.585) < .03) + .03, 1.578', "abs(v.co.z - LZ) < .03) + .03, LZ - .007") if False else "LZ = H['jaw'].z - .055\nmouth = V((0, min(v.co.y for v in bpy.data.objects['rakshasa'].data.vertices if abs(v.co.x) < .012 and abs(v.co.z - LZ) < .03) + .02, LZ))\nprint('RESULT mouth', [round(x, 3) for x in mouth], 'eyes about', round(H['head'].z, 3))")
t0 = rk[rk.index('tail = src'):rk.index('# ---- a look at his poses')].replace("('idle', 'walk', 'run', 'breathe', 'dazed')", LOOPS_).replace('/rakshasa.glb', f'/{KIND}.glb').replace('/rakshasa.blend', f'/{KIND}.blend')
exec(t0)
look = rk[rk.index('# ---- a look at his poses'):]; a = look.index('for n, (clip'); SHOW = dict(bhuta=(('idle', 1, 0), ('run', .3, 1), ('claw', .8, 0), ('claw', .98, 1), ('roar', .5, 0), ('fall', 1.6, 1)), vetala=(('hang', 1, 0), ('drop', .3, 1), ('drop', .55, 1), ('walk', .2, 1), ('claw', .8, 0), ('claw', .98, 0)),
    chhaya=(('idle', 1, 0), ('seize', .2, 0), ('seize', .2, 1), ('claw', .45, 0), ('dazed', .3, 0), ('fall', 1.6, 0)), khechara=(('idle', .1, 0), ('idle', .3, 1), ('rear', .1, 0), ('claw', .4, 1), ('dazed', .3, 0), ('fall', 1.4, 1)))[KIND]
exec(look[:a].replace('bpy.ops.mesh.primitive_plane_add(size=9)', '') + f"for n, (clip, t, side) in enumerate(SHOW):" + look[look.index('):\n', a) + 2:].replace("f'{S}/ra_{n:02d}.png'", "f'{S}/{KIND}_a{n}.png'").replace('Vector((0, -.1, 1.05))', "Vector((0, -.1, 1.25))").replace('(-1.6, -4.6, 1.5)', '(-1.9, -5.6, 1.6)').replace('(-4.6, -1.6, 1.4)', '(-5.6, -1.9, 1.5)').replace('cam.data.lens = 42', 'cam.data.lens = 42'))
