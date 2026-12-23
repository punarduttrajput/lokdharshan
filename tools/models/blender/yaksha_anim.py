# How the yaksha of the lake moves, on the rakshasa's solver (rakshasa_anim.py). He keeps his place: his feet, his hips and
# the mace planted by him never stir, and his right hand rests on it.
#   idle  stands and breathes · halt  "Stop! This lake is mine": his palm raised · speak  asks his questions
#   nod   the answer was right · shake  it was not · bless  "Drink, and be refreshed"
# blender --background --python yaksha_anim.py -- <work folder holding yaksha_mesh.blend>
import os, sys
HERE = os.path.dirname(os.path.abspath(__file__)); KIND = 'yaksha'
src = open(HERE + '/anim.py', encoding='utf8').read(); rk = open(HERE + '/rakshasa_anim.py', encoding='utf8').read(); spi = open(HERE + '/spirit_anim.py', encoding='utf8').read()
def cut(a, b): i = rk.index(a); return rk[i:rk.index(b, i)]
exec(cut("exec(src[:src.index('# ---- standing", 'STAND = feet').replace('/rak_mesh.blend', '/yaksha_mesh.blend').replace('F = 1.34', 'F = 1.08'))
exec(cut('STAND = feet', "CLIPS['idle'] ="))
CLIPS.clear()
MACE = V((-.45, -.20, .985))  # the top of the mace (yaksha_mesh.py)
SW = lambda t, T_, p=0: sin(2 * pi * t / T_ + p)
Y0 = P(space='world', **feet((.15, -.05, 24), (-.15, .03, -20)), root=(0, 0, -.012), pel=(0, 0, 0), spine=(0, -1, 0), chest=(0, -3, 0), neck=(0, 2, 0), head=(0, 1, 0), jaw=0,
       hr=tuple(MACE + V((.0, 0, -.004))), fr=(.10, -1, -.22), ar=palm('r', (.10, -1, -.22), (0, .22, -1)), er=(-1, .55, -.1), cr=.42,
       hl=(.300, -.115, .985), fl=(-.42, -.62, -.66), al=palm('l', (-.42, -.62, -.66), (-.80, .20, .30)), el=(1, .35, 0), cl=.30)
def idle(t):
    b, w = SW(t, 4), SW(t, 8, 1); return {**Y0, 'spine': (0, -1 - .8 * b, 0), 'chest': (0, -3 - 1.6 * b, 0), 'head': (7 * w, 1 + 1.4 * b, 1.5 * w)}
CLIPS['idle'] = (8.0, idle)
UP = dict(hl=(.27, -.52, 1.42), fl=(.05, -.12, 1), al=palm('l', (.05, -.12, 1), (0, -1, -.12)), el=(1, .1, -.6), cl=.04)
K0 = {k: v for k, v in Y0.items() if k != 'space'}
CLIPS['halt'] = keys(Y0, (0, {}), (.45, dict(UP, chest=(-5, -6, 0), head=(3, -5, 0), jaw=9)), (.70, dict(jaw=3)), (.95, dict(jaw=11, head=(-2, -3, 0))), (1.25, dict(jaw=4)), (1.55, dict(jaw=9)), (1.9, dict(jaw=1, head=(0, 0, 0))), (2.5, {}), (3.2, K0))
def speak(t):  # his free hand turned up before him, marking the words
    a, b = SW(t, 3), SW(t, 1.5, .8); f = (-.10 + .10 * a, -.86, .40 + .14 * b); return {**Y0, 'hl': (.30 + .02 * a, -.46 - .02 * b, 1.16 + .03 * b), 'fl': f, 'al': palm('l', f, (-.35, -.25, .9)), 'el': (1, .6, -.3), 'cl': .22 + .06 * b,
        'spine': (0, 1, 0), 'chest': (-3 * a, -1 - .8 * b, 0), 'head': (5 * a, 5 + 2 * b, 2 * a), 'jaw': 3.5 + 2.6 * SW(t, .5) + 1.6 * SW(t, .75, 1)}
CLIPS['speak'] = (3.0, speak); S0 = {k: v for k, v in speak(0).items() if k != 'space'}
CLIPS['nod'] = keys(speak(0), (0, {}), (.28, dict(head=(0, 17, 0), chest=(0, 2, 0), jaw=0)), (.52, dict(head=(0, 1, 0))), (.78, dict(head=(0, 14, 0))), (1.05, dict(head=(0, 3, 0))), (1.5, S0))
CLIPS['shake'] = keys(speak(0), (0, {}), (.25, dict(head=(17, 4, 0), jaw=0)), (.55, dict(head=(-17, 4, 0))), (.85, dict(head=(13, 5, 0))), (1.12, dict(head=(-7, 5, 0))), (1.6, S0))
CLIPS['bless'] = keys(Y0, (0, {}), (.6, dict(UP, hl=(.25, -.46, 1.50), chest=(0, -1, 0), head=(0, 9, 3), jaw=2)), (1.0, dict(jaw=7)), (1.4, dict(jaw=2)), (1.8, dict(jaw=6)), (2.3, dict(jaw=1)), (3.4, dict(head=(0, 7, -2))), (4.2, K0))
exec("LZ = H['jaw'].z - .055\nmouth = V((0, min(v.co.y for v in bpy.data.objects['rakshasa'].data.vertices if abs(v.co.x) < .012 and abs(v.co.z - LZ) < .03) + .02, LZ))")
t0 = rk[rk.index('tail = src'):rk.index('# ---- a look at his poses')].replace("('idle', 'walk', 'run', 'breathe', 'dazed')", "('idle', 'speak')").replace('/rakshasa.glb', '/yaksha.glb').replace('/rakshasa.blend', '/yaksha.blend'); exec(t0)
look = rk[rk.index('# ---- a look at his poses'):]; a = look.index('for n, (clip')
exec(look[:a] + "for n, (clip, t, side) in enumerate((('idle', 1, 0), ('idle', 1, 1), ('halt', .95, 0), ('speak', .5, 0), ('nod', .28, 1), ('bless', 1.4, 0))):" + look[look.index('):\n', a) + 2:].replace("f'{S}/ra_{n:02d}.png'", "f'{S}/yaksha_a{n}.png'").replace('Vector((0, -.1, 1.05))', 'Vector((0, -.1, 1.08))'))