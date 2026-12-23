# Savitri's movements, on the hero's solver (anim.py): standing, walking, sitting on her heels beside her husband, and
# standing with joined palms while she speaks with Yama.
# blender --background --python savitri_anim.py -- <work folder holding savitri_mesh.blend>
import os
HERE = os.path.dirname(os.path.abspath(__file__)); src = open(HERE + '/anim.py', encoding='utf8').read(); NAME = 'savitri'
exec(src[:src.index('# ---- standing, walking, running')].replace('/hero_mesh.blend', f'/{NAME}_mesh.blend').replace("objects['hero']", "objects[NAME] if bpy.data.objects[NAME].type == 'ARMATURE' else next(o for o in bpy.data.objects if o.type == 'ARMATURE')").replace("bpy.data.objects['body']", "next(o for o in bpy.data.objects if o.type == 'MESH')"))
AN = H['foot_l'].z; HIP = H['thigh_l'].z
BASE = {**BASE, 'hl': (.262, -.045, .805), 'hr': (-.262, -.045, .805), 'el': (.45, 1, 0), 'er': (-.45, 1, 0), **feet((.072, .0, 6), (-.072, .0, -6))}
exec(src[src.index('def idle(t)'):src.index('def gait(')].replace('.285', '.262').replace('.815', '.805').replace('-.035', '-.045'))
exec(src[src.index('def gait('):src.index("CLIPS['walk']")])
w0 = gait(1.06, .60, .66, .055, .050, dict(run=False, y=.0, z=-.030, bob=.011, bp=pi, lean=2))
def walk_(t):
    o = w0[1](t); sw = cos(2 * pi * t / 1.06)
    for s, sg, k in (('l', 1, -sw), ('r', -1, sw)): o[f'h{s}'] = (sg * (.262 - .012 * k), -.065 - .11 * k, .812 + .03 * k * k); o[f'f{s}'] = (sg * .04, -.18 - .24 * k, -1); o[f'a{s}'] = (-sg * .12, -1, .1 - .24 * k)
    return o
CLIPS['walk'] = (1.06, walk_)
J = dict(hl=(.019, -.235, 1.185), hr=(-.019, -.235, 1.185), fl=(-.05, -.30, 1), fr=(.05, -.30, 1), al=palm('l', (-.05, -.30, 1), (-1, 0, 0)), ar=palm('r', (.05, -.30, 1), (1, 0, 0)), el=(1, .35, -.5), er=(-1, .35, -.5), cl=.02, cr=.02)
def plead(t): b = sin(2 * pi * t / 3.2); return P(**{**J, 'spine': (0, 3 - .5 * b, 0), 'chest': (0, 2 - 1.2 * b, 0), 'neck': (0, -2, 0), 'head': (1.5 * sin(2 * pi * t / 3.2 + 1), -10 + b, 0)})  # (he is high above her)
CLIPS['plead'] = (3.2, plead)
SIT = dict(space='world', root=(0, .06, -(HIP - .225)), pel=(0, 2, 0), hl=(.075, -.27, .318), hr=(-.075, -.27, .318), fl=(-.55, -.80, -.10), fr=(.55, -.80, -.10), al=palm('l', (-.55, -.80, -.10), (0, 0, -1)), ar=palm('r', (.55, -.80, -.10), (0, 0, -1)), el=(.8, .6, 0), er=(-.8, .6, 0), cl=.15, cr=.15)
for s, sg in (('l', 1), ('r', -1)): SIT.update({f'k{s}': (sg * .075, .115, .085), f't{s}': (-sg * .18, 1, -.10), f'u{s}': (0, -.10, -1), f'n{s}': (sg * .10, -1, .15), f'b{s}': 0})
def sit(t): b = sin(2 * pi * t / 4.4); return P(**{**SIT, 'spine': (0, 6 - .7 * b, 0), 'chest': (0, 5 - 1.2 * b, 0), 'neck': (0, 9, 0), 'head': (2 * sin(2 * pi * t / 4.4 + 1), 12 + b, 0)})
CLIPS['sit'] = (4.4, sit)
tail = src[src.index('# ---- written to the skeleton'):].replace("('idle', 'walk', 'run', 'meditate', 'tapas')", "tuple(CLIPS)").replace("dict(events=EV, grip=", "dict(grip=").replace('/hero.glb', f'/{NAME}.glb').replace('/hero.blend', f'/{NAME}.blend')
exec(tail)
exec(open(HERE + '/look.py', encoding='utf8').read()); poses(arm, [o for o in bpy.data.objects if o.type == 'MESH'], [('idle', 0, 0), ('walk', .1, 1), ('walk', .35, 1), ('walk', .6, 0), ('plead', 0, 0), ('plead', 0, 1), ('sit', 0, 0), ('sit', 0, 1), ('sit', 0, 2)], 'sva')
