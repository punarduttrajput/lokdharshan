# The rakshasa's movements, on the hero's solver (anim.py): a hunched stand, a prowl, a run, the claw's blow, fire
# breathed from the mouth, a roar, a stagger and his fall. The jaw is a bone of its own ('jaw': degrees it hangs open).
# blender --background --python rakshasa_anim.py -- <work folder holding rak_mesh.blend>
import os
HERE = os.path.dirname(os.path.abspath(__file__)); src = open(HERE + '/anim.py', encoding='utf8').read()
exec(src[:src.index('# ---- standing, walking, running')].replace('/hero_mesh.blend', '/rak_mesh.blend').replace("objects['hero']", "objects['rakshasa.001'] if 'rakshasa.001' in bpy.data.objects else next(o for o in bpy.data.objects if o.type == 'ARMATURE')").replace("bpy.data.objects['body']", "bpy.data.objects['rakshasa']"))
exec(src[src.index('def gait('):src.index("CLIPS['walk']")])
AN = H['foot_l'].z; F = 1.34
def foot(x, y, yaw=0, lift=0, pitch=0):
    an, ball, heel = V((0, 0, AN)), V((0, -.125 * F, .012)), V((0, .045 * F, 0)); pv = ball if pitch > 0 else heel; q = Matrix.Rotation(rad(pitch), 3, 'X'); z = Matrix.Rotation(rad(yaw), 3, 'Z'); p = z @ (pv + q @ (an - pv)) + V((x, y, lift))
    return tuple(p), tuple(z @ q @ V((0, -1, 0))), tuple(z @ q @ V((0, 0, 1))), max(0, pitch) if lift < .01 else 0
solve0 = solve
def solve(P):
    D = solve0(P); D['jaw'] = D['head'] @ about(H['jaw'], turn(0, P['jaw'], 0)); return D  # (+ pitch takes the chin down and back)
STAND = feet((.20, -.08, 20), (-.21, .09, -26))
BASE = {**BASE, 'jaw': 2, **STAND, 'root': (0, 0, -.085), 'pel': (0, 6, 0), 'spine': (0, 10, 0), 'chest': (0, 13, 0), 'neck': (0, -8, 0), 'head': (0, -14, 0),
        'hl': (.50, -.30, .97), 'hr': (-.50, -.30, .97), 'fl': (-.05, -.62, -.8), 'fr': (.05, -.62, -.8), 'al': (-.6, -.7, .3), 'ar': (.6, -.7, .3), 'el': (.9, .7, .1), 'er': (-.9, .7, .1), 'cl': .22, 'cr': .22, 'nl': (.35, -1, 0), 'nr': (-.35, -1, 0)}
def P(**k): return {**BASE, **k}
def idle(t):
    b = sin(2 * pi * t / 3); w = sin(2 * pi * t / 3 + 1); return P(root=(.012 * w, 0, -.085 + .006 * b), spine=(0, 10 - 1.5 * b, 0), chest=(0, 13 - 2.6 * b, 0), head=(5 * w, -14 + 2 * b, 0), jaw=4 + 3 * b, hl=(.50 + .012 * b, -.30, .97 + .014 * b), hr=(-.50 - .012 * b, -.30, .97 + .014 * b), cl=.22 + .06 * w, cr=.22 - .06 * w)
CLIPS['idle'] = (3.0, idle)
def beastly(g, run):
    T_, f = g
    def h(t):
        o = f(t); ph = 2 * pi * t / T_; sw = cos(ph)
        o['pel'] = (-9 * sw, 8 + 6 * run, 0); o['spine'] = (6 * sw, 12 + 4 * run, 0); o['chest'] = (12 * sw, 14 + 2 * run, 3 * sw); o['neck'] = (-4 * sw, -10 - 5 * run, 0); o['head'] = (-5 * sw, -16 - 7 * run, 0); o['jaw'] = 4 + 9 * run + 2 * cos(2 * ph)
        for s, sg, k in (('l', 1, -sw), ('r', -1, sw)):
            o[f'h{s}'] = (sg * (.48 - .05 * k), -.26 - (.22 + .06 * run) * k, .98 + .07 * run + .06 * abs(k)); o[f'f{s}'] = (-sg * .06, -.75 - .25 * k, -.6 + .3 * k); o[f'a{s}'] = (-sg * .6, -.5, .5); o[f'e{s}'] = (sg * .9, .8, .1); o[f'c{s}'] = .20; o[f'n{s}'] = (sg * .3, -1, 0)
        return o
    return T_, h
CLIPS['walk'] = beastly(gait(1.24, .60, .74, .11, .16, dict(run=False, y=.02, z=-.105, bob=.024, bp=pi, lean=3)), 0)
CLIPS['run'] = beastly(gait(.70, .40, 1.02, .24, .13, dict(run=True, y=.04, z=-.115, bob=.040, bp=.5, lean=14)), 1)
KB = {k: BASE[k] for k in BASE if k != 'space'}; W0 = P(space='world', hl=(.50, -.42, 1.02), hr=(-.50, -.42, 1.02))
# ---- the claw: reared back with both arms high, then torn down across; wind-up to .80, the blow at .98 ----
CLIPS['claw'] = keys(W0, (0, {}),
    (.45, dict(root=(-.02, .08, -.06), pel=(-22, -4, 0), spine=(-10, -6, 0), chest=(-16, -8, 0), neck=(16, 0, 0), head=(24, -6, 0), jaw=20, hr=(-.50, .02, 1.86), fr=(.1, -.45, .9), ar=(.9, -.3, .1), er=(-1, .5, .2), cr=.12, hl=(.52, -.20, 1.62), fl=(-.1, -.6, .8), al=(-.9, -.3, .2), el=(1, .4, 0), cl=.12)),
    (.80, dict(root=(-.02, .10, -.07), pel=(-26, -6, 0), chest=(-20, -10, 0), jaw=27, hr=(-.52, .06, 1.90))),
    (.98, dict(**feet((.20, -.40, 6), (-.20, .16, -30, 0, 16)), root=(0, -.22, -.20), pel=(14, 14, 0), spine=(10, 14, 0), chest=(16, 16, 0), neck=(-10, -14, 0), head=(-16, -18, 0), jaw=34, hr=(-.02, -.94, 1.00), fr=(.35, -.72, -.55), ar=(.5, -.5, .7), er=(-.9, .4, .1), hl=(.38, -.70, 1.12), fl=(-.2, -.8, -.4), al=(-.5, -.5, .6))),
    (1.12, dict(pel=(24, 14, 0), chest=(24, 16, 0), hr=(.30, -.74, .74), fr=(.75, -.4, -.55), jaw=22)),
    (1.30, {}))
# ---- fire: the breath drawn in, chest swelling and head thrown back, to 1.0; then breathed out, head thrust forward ----
BLOW = dict(**feet((.23, -.26, 18), (-.23, .20, -30)), root=(0, -.06, -.17), pel=(0, 10, 0), spine=(0, 16, 0), chest=(0, 18, 0), neck=(0, -6, 0), head=(0, -22, 0), jaw=38,
    hl=(.66, .02, 1.20), hr=(-.66, .02, 1.20), fl=(.55, -.55, -.5), fr=(-.55, -.55, -.5), al=(-.3, -.8, .5), ar=(.3, -.8, .5), el=(.7, 1, .3), er=(-.7, 1, .3), cl=.05, cr=.05)
CLIPS['inhale'] = keys(W0, (0, {}), (.40, dict(root=(0, .03, -.13), spine=(0, 14, 0), chest=(0, 12, 0), head=(0, -6, 0), jaw=10)),
    (.86, dict(**feet((.22, -.18, 18), (-.22, .15, -28)), root=(0, .10, -.10), pel=(0, -5, 0), spine=(0, -9, 0), chest=(0, -15, 0), neck=(0, -10, 0), head=(0, -24, 0), jaw=24, hl=(.60, .02, 1.34), hr=(-.60, .02, 1.34), fl=(.2, -.5, .8), fr=(-.2, -.5, .8), al=(-.9, -.4, .1), ar=(.9, -.4, .1), cl=.35, cr=.35)), (.97, {}), (1.12, BLOW))
_, _at = CLIPS['inhale']
def breathe(t):
    o = dict(_at(1.12)); a, b, c = sin(2 * pi * t / .8), sin(4 * pi * t / .8 + .7), sin(6 * pi * t / .8); o['chest'] = (2.2 * a, 18 + 1.2 * b, 0); o['head'] = (3.0 * a, -22 + 1.3 * c, 0); o['jaw'] = 38 + 3 * b; o['root'] = (.006 * a, -.06, -.17 + .005 * c); o['hl'] = (.66, .02 + .012 * b, 1.20 + .012 * c); o['hr'] = (-.66, .02 - .012 * b, 1.20 - .012 * c); return o
CLIPS['breathe'] = (.8, breathe)
# ---- a roar at the first sight of the yatri ----
roar = dict(root=(0, .02, -.12), pel=(0, 0, 0), spine=(0, -4, 0), chest=(0, -8, 0), neck=(0, -4, 0), head=(0, -14, 0), jaw=38, hl=(.78, -.18, 1.34), hr=(-.78, -.18, 1.34), fl=(.4, -.4, .8), fr=(-.4, -.4, .8), al=(-.8, -.5, .2), ar=(.8, -.5, .2), cl=.12, cr=.12)
CLIPS['roar'] = keys(W0, (0, {}), (.22, dict(root=(0, 0, -.18), spine=(0, 20, 0), chest=(0, 20, 0), head=(0, -4, 0), jaw=4)), (.48, roar), (.62, dict(head=(7, -14, 0))), (.76, dict(head=(-7, -14, 0))), (.90, dict(head=(4, -14, 0), jaw=34)), (1.25, {k: W0[k] for k in W0 if k != 'space'}))
def dazed(t):
    a, b = sin(2 * pi * t / 1.4), cos(2 * pi * t / 1.4); return P(space='world', **feet((.23, -.12, 20), (-.24, .12, -28)), root=(.045 * a, .03 + .01 * b, -.17), pel=(4 * a, 12, 3 * a), spine=(3 * a, 18, 3 * a), chest=(4 * b, 18, 4 * a), neck=(5 * a, 14, 0), head=(9 * b, 16, 7 * a), jaw=18 + 3 * a, hl=(.42 + .05 * a, -.52, .66), hr=(-.42 + .05 * a, -.52, .66), fl=(0, -.2, -1), fr=(0, -.2, -1), al=(-.5, -.8, .1), ar=(.5, -.8, .1), cl=.3, cr=.3)
CLIPS['dazed'] = (1.4, dazed)
kn = {}
for s, sg in (('l', 1), ('r', -1)): kn.update({f'k{s}': (sg * .20, .40, .115), f't{s}': (0, .72, -.70), f'u{s}': (0, -.70, -.72), f'n{s}': (sg * .25, -1, -.25), f'b{s}': 0})
CLIPS['fall'] = keys(W0, (0, {}), (.16, dict(root=(0, .08, -.10), spine=(0, -8, 0), chest=(0, -12, 0), head=(0, -18, 0), jaw=34, hl=(.62, -.10, 1.30), hr=(-.62, -.10, 1.30))), (.50, dict(root=(0, .06, -.30), spine=(0, 8, 0), chest=(0, 8, 0), head=(0, 4, 0), hl=(.52, -.24, .95), hr=(-.52, -.24, .95), **{f'{a}{s}': v for s, sg in (('l', 1), ('r', -1)) for a, v in (('k', (sg * .20, .22, .24)), ('t', (0, -.12, -1)), ('u', (0, -1, .12)), ('b', 35))})),
    (.80, dict(**kn, root=(0, .04, -.385), pel=(0, 10, 0), spine=(0, 20, 0), chest=(0, 16, 0), neck=(0, 16, 0), head=(0, 20, 0), jaw=14, hl=(.40, -.34, .60), hr=(-.40, -.34, .60), fl=(0, -.3, -1), fr=(0, -.3, -1))), (1.6, dict(root=(0, .02, -.40), pel=(0, 16, 0), spine=(0, 30, 0), chest=(0, 24, 0), hl=(.30, -.66, .28), hr=(-.30, -.66, .28), fl=(0, -.9, -.35), fr=(0, -.9, -.35), al=(-1, 0, 0), ar=(1, 0, 0), jaw=8)), (2.2, {}))
mouth = V((0, H['jaw'].y * 0 + min(v.co.y for v in bpy.data.objects['rakshasa'].data.vertices if abs(v.co.x) < .01 and abs(v.co.z - 1.585) < .03) + .03, 1.578))
tail = src[src.index('# ---- written to the skeleton'):].replace("('idle', 'walk', 'run', 'meditate', 'tapas')", "('idle', 'walk', 'run', 'breathe', 'dazed')").replace("arm['rigInfo'] = json.dumps(dict(events=EV, grip={s: dict(at=gl(GRIP[s]), y=gl(HAND[s][1]), z=gl(HAND[s][0]), palm=gl(HAND[s][2])) for s in 'lr'}))", "arm['rigInfo'] = json.dumps(dict(mouth=gl(mouth)))").replace('/hero.glb', '/rakshasa.glb').replace('/hero.blend', '/rakshasa.blend')
exec(tail)
# ---- a look at his poses ----
import bpy
sc = bpy.context.scene; [bpy.data.objects.remove(o) for o in list(bpy.data.objects) if o.type in ('CAMERA', 'LIGHT')]
cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3.4; sc.collection.objects.link(sun); sun.rotation_euler = Vector((-1.2, 2, -2)).to_track_quat('-Z', 'Y').to_euler()
sc.render.engine = 'CYCLES'; sc.cycles.samples = 8; sc.view_settings.view_transform = 'Standard'; sc.render.resolution_x, sc.render.resolution_y = 380, 420; cam.data.sensor_fit = 'VERTICAL'; cam.data.lens = 42
bpy.ops.mesh.primitive_plane_add(size=9)
for n, (clip, t, side) in enumerate((('idle', 0, 0), ('walk', .2, 1), ('run', .1, 1), ('claw', .8, 0), ('claw', .98, 0), ('claw', 1.12, 1), ('inhale', .9, 1), ('breathe', .2, 1), ('breathe', .2, 0), ('roar', .55, 0), ('dazed', .3, 0), ('fall', 1.9, 1))):
    arm.animation_data.action = bpy.data.actions[clip]; sl = bpy.data.actions[clip].slots
    if len(sl): arm.animation_data.action_slot = sl[0]
    sc.frame_set(round(t * FPS)); a = (-1.6, -4.6, 1.5) if not side else (-4.6, -1.6, 1.4); cam.location = a; cam.rotation_euler = (Vector((0, -.1, 1.05)) - Vector(a)).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{S}/ra_{n:02d}.png'; bpy.ops.render.render(write_still=True)
