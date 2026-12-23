# Yama astride his buffalo, on the hero's solver (anim.py). His seat on the saddle is the origin of the file. In his right
# hand the rod of his law (danda), its foot on the stirrup; from his left hangs the noose, and the soul lies in it (the
# place of the soul, at rest, is in rigInfo; it moves with hand_l).
#   ride     sitting, moved by the buffalo's walk          halt   sitting still, looking down at her who follows
#   grant    the left hand lowered, the noose held out; once, 2 s
# blender --background --python yama_anim.py -- <work folder holding yama_mesh.blend>
import os
HERE = os.path.dirname(os.path.abspath(__file__)); src = open(HERE + '/anim.py', encoding='utf8').read(); NAME = 'yama'
exec(src[:src.index('# ---- standing, walking, running')].replace('/hero_mesh.blend', f'/{NAME}_mesh.blend').replace("objects['hero']", "objects[NAME] if bpy.data.objects[NAME].type == 'ARMATURE' else next(o for o in bpy.data.objects if o.type == 'ARMATURE')").replace("bpy.data.objects['body']", "next(o for o in bpy.data.objects if o.type == 'MESH')"))
HIP = H['thigh_l'].z; SEAT = .115  # (the hip joints this far above the saddle)
R0 = dict(space='world', root=(0, .02, SEAT - HIP), pel=(0, -3, 0), spine=(0, 3, 0), chest=(0, 0, 0), neck=(0, 3, 0), head=(0, 2, 0),
    kl=(.492, -.10, -.50), kr=(-.492, -.10, -.50), tl=(.34, -1, -.10), tr=(-.34, -1, -.10), ul=(.0, -.10, 1), ur=(.0, -.10, 1), nl=(.95, -1, .55), nr=(-.95, -1, .55), bl=0, br=0,
    hr=(-.50, -.38, .335), fr=(.18, -1, .02), ar=(.04, .05, 1), er=(-.75, .75, -.25), cr=1, hl=(.36, -.44, .43), fl=(-.12, -1, .06), al=(-.03, .04, 1), el=(.75, .75, -.25), cl=1)
BASE = {**BASE, **R0}
def P(**k): return {**BASE, **k}
def ride(t):  # one walk of the buffalo: two rolls of the back to a cycle
    ph = 2 * pi * t / 1.1; r, q = sin(ph), sin(2 * ph); return P(root=(.016 * r, .02 + .010 * q, SEAT - HIP + .008 * q), pel=(2 * r, -3 + 1.5 * q, 2.2 * r), spine=(-1.5 * r, 3 - 1.2 * q, -1.6 * r), chest=(-1 * r, -.8 * q, -1.2 * r), head=(0, 2 + .8 * q, .6 * r), hr=(-.50 + .012 * r, -.38, .335 + .010 * q), hl=(.36 + .012 * r, -.44, .43 + .014 * q))
CLIPS['ride'] = (1.1, ride)
def halt(t): b = sin(2 * pi * t / 4); w = sin(2 * pi * t / 4 + 1); return P(spine=(0, 5 - .6 * b, 0), chest=(0, 3 - 1.5 * b, 0), neck=(0, 9, 0), head=(2 * w, 13 + b, 0), hl=(.36, -.44, .43 + .006 * b))
CLIPS['halt'] = (4.0, halt)
h0 = halt(0); CLIPS['grant'] = keys(h0, (0, {}), (.7, dict(hl=(.30, -.60, .30), fl=(-.10, -1, -.12), spine=(0, 9, 0), chest=(0, 7, 0), head=(0, 10, 0))), (1.4, {}), (2.0, {k: h0[k] for k in ('hl', 'fl', 'spine', 'chest', 'head')}))
CLIPS['grant'] = (2.0, CLIPS['grant'][1])

# ---- what his hands hold, built at rest where the fists are, and moved wholly by them ----
import bmesh
me0 = next(o for o in bpy.data.objects if o.type == 'MESH'); lin = lambda h: tuple((c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))) + (1,)
def held(name, s, tubes):
    """tubes: [(points in the fist's own frame (along the shaft, along the fingers, out of the palm), radius f(t) or number, material, closed)]"""
    f, a, p = HAND[s]; o0 = GRIP[s]; w = lambda q: o0 + a * q[0] + f * q[1] + p * q[2]; v, F, mi, names = [], [], [], []
    for pts, rad_, m, seg in tubes:
        if m not in names: names.append(m)
        n0, n = len(v), len(pts); X = None
        for k, q in enumerate(pts):
            d = (V(pts[min(n - 1, k + 1)]) - V(pts[max(0, k - 1)])).normalized(); X = (d.cross(V((0, 0, 1)) if abs(d.z) < .8 else V((0, 1, 0))) if X is None else X - d * X.dot(d)).normalized(); Y_ = d.cross(X); r = rad_(k / (n - 1)) if callable(rad_) else rad_
            for i in range(seg): b = 2 * pi * i / seg; v.append(w(V(q) + (X * cos(b) + Y_ * sin(b)) * r))
        for k in range(n - 1):
            for i in range(seg): F.append((n0 + k * seg + i, n0 + k * seg + (i + 1) % seg, n0 + (k + 1) * seg + (i + 1) % seg, n0 + (k + 1) * seg + i)); mi.append(names.index(m))
        F += [tuple(n0 + i for i in range(seg))[::-1], tuple(n0 + (n - 1) * seg + i for i in range(seg))]; mi += [names.index(m)] * 2
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], F); bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free(); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    for m in names: me.materials.append(bpy.data.materials[m])
    for q, i in zip(me.polygons, mi): q.material_index = i; q.use_smooth = True
    ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); [setattr(c, 'color', (.92, .92, .92, 1)) for c in ca.data]; o.vertex_groups.new(name=f'hand_{s}').add(range(len(v)), 1, 'REPLACE'); o.parent = arm; o.modifiers.new('Armature', 'ARMATURE').object = arm; return o
L_ = lambda a, b, n: [(a + (b - a) * k / (n - 1), 0, 0) for k in range(n)]
def bead(c, r, m, sq=1.): return ([(c + r * sq * x, 0, 0) for x in (-1, -.8, -.4, 0, .4, .8, 1)], lambda t: max(.002, r * math.sqrt(max(0, 1 - (2 * t - 1) ** 2 * 1.0)) if t not in (0, 1) else .002), m, 12)
held('danda', 'r', [(L_(-.66, .78, 24), lambda t: .0165 + .004 * abs(sin(t * 40)), 'gold' if False else 'gold', 9), bead(.86, .062, 'gold', 1.15), bead(.955, .034, 'gem'), bead(.775, .034, 'gold', .5), bead(-.67, .030, 'gold'), bead(.13, .026, 'gem', .6), bead(-.13, .026, 'gem', .6)]
     + [([(.80 + .115 * k / 5, .062 * cos(b) * sin(pi * (.12 + .76 * k / 5)) * 1.15, .062 * sin(b) * sin(pi * (.12 + .76 * k / 5)) * 1.15) for k in range(6)], .008, 'gem', 5) for b in (2 * pi * j / 8 for j in range(8))])
NR, ND = .150, .29  # the noose: a rope down from the fist, and its loop
twist = lambda t: .0088 + .0018 * sin(t * 210)
held('pasha', 'l', [([(.07 - .22 * k / 12, .008 * sin(k * .5), 0) for k in range(13)], twist, 'gold', 7), ([(-ND + NR * cos(b), NR * sin(b), .010 * sin(2 * b)) for b in (2 * pi * k / 48 for k in range(49))], lambda t: .0098 + .0020 * sin(t * 420), 'gold', 7), ([(-.150 - .012 * cos(b) * 0 + .018 * cos(b), .020 * sin(b), 0) for b in (2 * pi * k / 14 for k in range(15))], .010, 'gold', 6)])
f, a, p = HAND['l']; SOUL = GRIP['l'] - a * ND
tail = src[src.index('# ---- written to the skeleton'):].replace("('idle', 'walk', 'run', 'meditate', 'tapas')", "('ride', 'halt')").replace("arm['rigInfo'] = json.dumps(dict(events=EV, grip={s: dict(at=gl(GRIP[s]), y=gl(HAND[s][1]), z=gl(HAND[s][0]), palm=gl(HAND[s][2])) for s in 'lr'}))", "arm['rigInfo'] = json.dumps(dict(soul=gl(SOUL)))").replace('/hero.glb', f'/{NAME}.glb').replace('/hero.blend', f'/{NAME}.blend')
assert 'soul=gl' in tail; exec(tail)
exec(open(HERE + '/look.py', encoding='utf8').read()); poses(arm, [o for o in bpy.data.objects if o.type == 'MESH'], [('ride', 0, 0), ('ride', 0, 1), ('ride', .3, 2), ('halt', 1, 0), ('grant', .9, 0), ('grant', .9, 1)], 'yma', 4.2, (0, -.1, .35))
