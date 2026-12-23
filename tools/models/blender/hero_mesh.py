# The hero's body and wardrobe: every garment a separate mesh on one shared skeleton. Faces -Y (glTF +Z), metres.
# blender --background --python hero_mesh.py -- <work folder holding body.blend>
import bpy, sys, math, bmesh
from mathutils import Matrix, Vector
from mathutils.bvhtree import BVHTree
from mathutils.kdtree import KDTree
S = sys.argv[sys.argv.index('--') + 1]
bpy.ops.wm.open_mainfile(filepath=S + '/body.blend')
ob = bpy.data.objects['Human']; rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
for m in ob.modifiers:
    if m.type == 'MASK': m.show_viewport = m.show_render = False
em = ob.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
co = [ob.matrix_world @ v.co for v in em.vertices]
POLY = [tuple(p.vertices) for p in ob.data.polygons]
SB = {b.name: (rig.matrix_world @ b.head_local, rig.matrix_world @ b.tail_local) for b in rig.data.bones}

# ---- the skeleton: MPFB's game rig, its four fingers merged into one pair of bones a hand ----
MAP = {'Root': 'pelvis', 'pelvis': 'pelvis', 'spine_01': 'spine', 'spine_02': 'spine', 'spine_03': 'chest', 'neck_01': 'neck', 'head': 'head'}
for s in 'lr':
    MAP.update({f'clavicle_{s}': f'clavicle_{s}', f'upperarm_{s}': f'upperarm_{s}', f'lowerarm_{s}': f'forearm_{s}', f'hand_{s}': f'hand_{s}', f'thigh_{s}': f'thigh_{s}', f'calf_{s}': f'shin_{s}', f'foot_{s}': f'foot_{s}', f'ball_{s}': f'toe_{s}'})
    for f in ('index', 'middle', 'ring', 'pinky'): MAP.update({f'{f}_01_{s}': f'fingers_{s}', f'{f}_02_{s}': f'tips_{s}', f'{f}_03_{s}': f'tips_{s}'})
    MAP.update({f'thumb_0{i}_{s}': f'thumb_{s}' for i in (1, 2, 3)})
mean = lambda v: sum(v, Vector()) / len(v)
B = {'pelvis': (None, SB['pelvis'][0], SB['spine_01'][0]), 'spine': ('pelvis', SB['spine_01'][0], SB['spine_03'][0]), 'chest': ('spine', SB['spine_03'][0], SB['neck_01'][0]),
     'neck': ('chest', SB['neck_01'][0], SB['head'][0]), 'head': ('neck', SB['head'][0], SB['head'][1])}
for s in 'lr':
    k1 = mean([SB[f'{f}_01_{s}'][0] for f in ('index', 'middle', 'ring', 'pinky')]); k2 = mean([SB[f'{f}_02_{s}'][0] for f in ('index', 'middle', 'ring', 'pinky')]); k3 = mean([SB[f'{f}_03_{s}'][1] for f in ('index', 'middle', 'ring', 'pinky')])
    B.update({f'clavicle_{s}': ('chest', *SB[f'clavicle_{s}']), f'upperarm_{s}': (f'clavicle_{s}', SB[f'upperarm_{s}'][0], SB[f'lowerarm_{s}'][0]), f'forearm_{s}': (f'upperarm_{s}', SB[f'lowerarm_{s}'][0], SB[f'hand_{s}'][0]),
              f'hand_{s}': (f'forearm_{s}', SB[f'hand_{s}'][0], k1), f'fingers_{s}': (f'hand_{s}', k1, k2), f'tips_{s}': (f'fingers_{s}', k2, k3), f'thumb_{s}': (f'hand_{s}', SB[f'thumb_01_{s}'][0], SB[f'thumb_03_{s}'][1]),
              f'thigh_{s}': ('pelvis', SB[f'thigh_{s}'][0], SB[f'calf_{s}'][0]), f'shin_{s}': (f'thigh_{s}', SB[f'calf_{s}'][0], SB[f'foot_{s}'][0]), f'foot_{s}': (f'shin_{s}', SB[f'foot_{s}'][0], SB[f'ball_{s}'][0]), f'toe_{s}': (f'foot_{s}', *SB[f'ball_{s}'])})
gn = {g.index: g.name for g in ob.vertex_groups}; W, G = [], []
for v in ob.data.vertices:
    w, g = {}, set()
    for x in v.groups:
        if x.weight > 0:
            n = gn[x.group]
            if n in MAP: w[MAP[n]] = w.get(MAP[n], 0) + x.weight
            else: g.add(n)
    W.append(w); G.append(g)
part = lambda name: {i for i, g in enumerate(G) if name in g}
body = part('body') - part('helper-genital'); tights = part('helper-tights'); skirt = part('helper-skirt')
faces_of = lambda ids: [p for p in POLY if all(i in ids for i in p)]
def normals(ids):
    n = {i: Vector() for i in ids}
    for p in faces_of(ids):
        a, b, c = (co[i] for i in p[:3]); d = (b - a).cross(c - a)
        for i in p: n[i] += d
    return {i: v.normalized() for i, v in n.items()}
def kd_of(ids):
    k = KDTree(len(ids)); [k.insert(co[i], i) for i in ids]; k.balance(); return k
def near(k, p, n=6):
    f = k.find_n(p, n); tot = sum(1 / (d + .004) for _, _, d in f); acc = {}
    for _, i, d in f:
        for b, x in W[i].items(): acc[b] = acc.get(b, 0) + x / (d + .004) / tot
    return acc
arm_w = lambda i: sum(x for b, x in W[i].items() if b.startswith(('upperarm', 'forearm', 'hand', 'fingers', 'tips', 'thumb')))
bvh = lambda ids: BVHTree.FromPolygons(co, faces_of(ids))

# ---- materials: named by what they are, so the game can recolour them ----
MATS = {'skin': ('#ffffff', .62, 0), 'eye': ('#ffffff', .25, 0), 'hair': ('#17110f', .75, 0), 'beard': ('#2a211d', .85, 0), 'cloth': ('#ece0c4', .9, 0), 'trim': ('#c8641e', .8, 0), 'gold': ('#d9a441', .32, 1), 'bronze': ('#9a6a3c', .42, 1), 'leather': ('#5a3520', .7, 0),
        'gem': ('#b3202a', .12, .1), 'bead': ('#5a2e16', .55, 0), 'thread': ('#f3ead2', .8, 0), 'wood': ('#8a5a34', .6, 0), 'steel': ('#c9ced6', .25, 1), 'feather': ('#efe7da', .9, 0)}
lin = lambda h: tuple((c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))) + (1,)
def mat(name, base=None):
    m = bpy.data.materials.get(name)
    if not m:
        h, r, k = MATS[base or name]; m = bpy.data.materials.new(name); m.use_nodes = True; p = next(n for n in m.node_tree.nodes if n.type == 'BSDF_PRINCIPLED')
        p.inputs['Base Color'].default_value = lin(h); p.inputs['Roughness'].default_value = r; p.inputs['Metallic'].default_value = k; m.use_backface_culling = False
    return m
OUT = []
def raw(name, verts, faces, weights, mats, colour=None, sharp=False):
    """mats: a material name, or a function of the face number; colour: vertex number -> rgba (white if none)"""
    me = bpy.data.meshes.new(name); me.from_pydata(verts, [], faces); o = bpy.data.objects.new(name, me); bpy.context.collection.objects.link(o)
    names = [mats] * len(faces) if isinstance(mats, str) else [mats(n) for n in range(len(faces))]; order = list(dict.fromkeys(names))
    for n in order: me.materials.append(mat(n, n.split('_')[0]))
    for b in B: o.vertex_groups.new(name=b)
    for k, w in enumerate(weights):
        for b, x in w.items(): o.vertex_groups[b].add([k], x, 'REPLACE')
    for p, n in zip(me.polygons, names): p.use_smooth = not sharp; p.material_index = order.index(n)
    ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT')
    for i in range(len(verts)): ca.data[i].color = colour(i) if colour else (1, 1, 1, 1)
    OUT.append(o); return o
def mod(o, kind, **k):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; m = o.modifiers.new('m', kind)
    for a, b in k.items(): setattr(m, a, b)
    bpy.ops.object.modifier_apply(modifier='m')
def join(name, objs):
    bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in objs]; bpy.context.view_layer.objects.active = objs[0]; bpy.ops.object.join()
    for o in objs[1:]: OUT.remove(o)
    objs[0].name = name; return objs[0]
def surface(name, ids, faces, shape, mats, colour=None, smooth=0):
    order = sorted({i for p in faces for i in p}); new = {v: i for i, v in enumerate(order)}; pts = [shape(i) for i in order]
    if smooth:
        nb = [set() for _ in order]
        for p in faces:
            for a, b in zip(p, p[1:] + p[:1]): nb[new[a]].add(new[b]); nb[new[b]].add(new[a])
        for _ in range(smooth): pts = [p * .5 + mean([pts[j] for j in nb[i]]) * .5 for i, p in enumerate(pts)]
    return raw(name, pts, [tuple(new[i] for i in p) for p in faces], [W[i] for i in order], (lambda n: mats(faces[n])) if callable(mats) else mats, (lambda k: colour(order[k])) if colour else None)
cen = lambda p: mean([co[i] for i in p])

# ---- the skin: one mesh in four materials, so what a garment covers can be switched off ----
SKIN, LIP, NAIL = lin('#8a5a3c'), lin('#74402f'), lin('#a87a60')
def skin_col(i):
    g = G[i]; c = LIP if 'lips' in g else NAIL if 'fingernails' in g or 'toenails' in g else SKIN; k = 1
    if 'ears' in g: k = .95
    return tuple(x * k for x in c[:3]) + (1,)
along = {s: ((B[f'upperarm_{s}'][1]), (B[f'upperarm_{s}'][2] - B[f'upperarm_{s}'][1])) for s in 'lr'}
def arm_t(p):  # how far down the upper arm (0 shoulder .. 1 elbow)
    s = 'l' if p.x > 0 else 'r'; h, d = along[s]; return (p - h).dot(d) / d.length_squared
WAIST = 1.045
def region(p):
    c = cen(p); a = mean_arm = sum(arm_w(i) for i in p) / len(p)
    if a > .5: return 'skin_arm' if arm_t(c) < .80 else 'skin'
    if c.z > WAIST - .03 and c.z < 1.405 and a <= .5: return 'skin_torso'
    if .50 < c.z <= WAIST - .03 and a < .1: return 'skin_hip'
    return 'skin'
bf = faces_of(body); skin = surface('body', body, bf, lambda i: co[i], region, skin_col)
g = skin.vertex_groups.new(name='_dec'); order = sorted({i for p in bf for i in p})
for k, i in enumerate(order):
    if not (W[i].get('head', 0) > .4): g.add([k], 1, 'REPLACE')
mod(skin, 'DECIMATE', ratio=.40, vertex_group='_dec', use_symmetry=True, symmetry_axis='X'); skin.vertex_groups.remove(skin.vertex_groups['_dec'])
eyeC = {s: mean([co[i] for i in part(f'helper-{s}-eye')]) for s in 'lr'}; face = bvh(body); parts = []
WHITE, IRIS = lin('#e9e4da'), lin('#1d120c')
for s, k in (('l', 1), ('r', -1)):
    e = eyeC[s]; ids = part(f'helper-{s}-eye')
    parts.append(surface('eye', ids, faces_of(ids), lambda i: co[i], 'eye', lambda i, e=e: IRIS if co[i].y < e.y and math.hypot(co[i].x - e.x, co[i].z - e.z) < .0062 else WHITE))
    v, f = [], []
    for n in range(7):
        u = n / 6; x = abs(e.x) - .021 + .047 * u; z = e.z + .0215 + .0055 * math.sin(math.pi * min(1, u * .85 + .1)) - .004 * u; h = .0032 * (1 - .75 * u) + .0008
        for dz in (-h, h): v.append(face.ray_cast(Vector((k * x, -.5, z + dz)), Vector((0, 1, 0)))[0] + Vector((0, -.0022, 0)))
        if n: q = 2 * n; f.append((q - 2, q, q + 1, q - 1) if k > 0 else (q - 1, q + 1, q, q - 2))
    parts.append(raw('brow', v, f, [{'head': 1}] * len(v), 'hair'))
join('body', [skin] + parts)

# ---- tubes: skirts of cloth from the waist, as wide as the hips and legs beneath, pleated ----
kS, kT = kd_of(skirt), kd_of(tights); legs = {i for i in body if arm_w(i) == 0}; tS, tB = bvh(skirt), bvh(legs); szT, szB = max(co[i].z for i in skirt), min(co[i].z for i in skirt)
D = lambda a: Vector((math.sin(a), -math.cos(a), 0))  # a = 0 is forward
def reach(t, a, z, lim=.6):
    h = t.ray_cast(Vector((0, 0, z)) + D(a) * lim, -D(a), lim); return lim - h[3] if h[0] else 0
def tube(name, top, hem, mats, rows=10, cols=72, flare=0., pleat=.016, gap=.016, lift=.0, cut=None):
    ang = [2 * math.pi * k / cols for k in range(cols)]; ang = [a - .45 * math.sin(a) for a in ang]; v, w, f = [], [], []
    for r in range(rows + 1):
        t = r / rows; z = top - t * (top - hem); zs = max(szB, min(z, szT - .02))
        base = [max(reach(tS, a, zs) * (1 - .05 * t), reach(tB, a, z) + gap) for a in ang]
        for _ in range(4): base = [max(b, (base[k - 1] + 2 * b + base[(k + 1) % cols]) / 4) for k, b in enumerate(base)]
        for a, b in zip(ang, base):
            fr = max(0, math.cos(a)) ** 4; q = b + lift + flare * t + t ** .5 * (pleat * fr * math.sin(a * 22) + .35 * pleat * (1 - fr) * math.sin(a * 9 + t * 2)) + 1.6 * pleat * fr * t ** .7 + (.005 if r <= 1 else 0)
            p = D(a) * q + Vector((0, 0, z)); v.append(p); w.append(near(kS, Vector((p.x, p.y, zs))))
    for r in range(rows):
        for k in range(cols):
            if cut and cut(r, k): continue
            q = (k + 1) % cols; f.append((r * cols + k, (r + 1) * cols + k, (r + 1) * cols + q, r * cols + q))
    keep = [(r, k) for r in range(rows) for k in range(cols) if not (cut and cut(r, k))]
    return raw(name, v, f, w, lambda n: mats(*keep[n]))
tube('lower_dhoti', szT - .004, .22, lambda r, k: 'trim' if r in (0, 10) else 'cloth', rows=11)
nT = normals(tights)

# ---- the warrior's dhoti: tucked between the legs, full at the thigh and gathered below the knee, with a sash ----
def veer(i):
    p = co[i]; s = 1 if p.x > 0 else -1; b = 'l' if s > 0 else 'r'; h, k = B[f'thigh_{b}'][1], B[f'shin_{b}'][1]; e = B[f'shin_{b}'][2]
    u = (1.0 - p.z) / (1.0 - .33); u = max(0, min(1, u)); full = math.sin(math.pi * min(1, max(0, u)) ** 1.15) ; ax = h.lerp(k, max(0, min(1, (h.z - p.z) / (h.z - k.z)))) if p.z > k.z else k.lerp(e, (k.z - p.z) / (k.z - e.z))
    a = math.atan2(p.y - ax.y, p.x - ax.x); return p + nT[i] * (.010 + .034 * full + .007 * full * math.sin(a * 9 + p.z * 14)) + Vector((0, 0, -.018 * full))
vf = [p for p in faces_of(tights) if .33 < cen(p).z < WAIST - .005 and max(arm_w(i) for i in p) < .05]
low = min(cen(p).z for p in vf)
veer_o = surface('veer', tights, vf, veer, lambda p: 'trim' if cen(p).z < low + .045 or cen(p).z > WAIST - .035 else 'cloth', smooth=1)
v, w, f = [], [], []  # the pleated end that falls in front
for r in range(9):
    t = r / 8; z = WAIST - .02 - t * .50; half = .035 + .055 * t ** .8
    y0 = max(reach(tB, a, max(z, .80)) for a in (-.6, -.3, 0, .3, .6)) + .058
    for c in range(9):
        u = c / 4 - 1; p = Vector((u * half, -(y0 + .010 * math.cos(u * 14) + .02 * t), z)); v.append(p); l = .5 + .5 * u; g = .30 * t; w.append({'pelvis': 1 - g, 'thigh_l': g * l, 'thigh_r': g * (1 - l)})
for r in range(8):
    for c in range(8): q = r * 9 + c; f.append((q, q + 9, q + 10, q + 1))
join('lower_veer', [veer_o, raw('fall', v, f, w, lambda n: 'trim' if n // 8 == 7 else 'cloth')])

# ---- things that go round the trunk on a slant: the shawl, the thread, the strap ----
trunk = {i for i in tights if arm_w(i) < .45 and co[i].z > .9}; kTr, tTr = kd_of(trunk), bvh(trunk)
tNeck = bvh({i for i in body if arm_w(i) < .5 and co[i].z > .9})
def loop(name, lo, hi, half, mats, off=.012, ripple=0., cols=56, rows=4, thick=0., tree=None):
    e1 = (hi - lo).normalized(); e2 = Vector((0, -1, 0)); c = (lo + hi) / 2; n = e1.cross(e2).normalized(); tree = tree or tTr; v, w, f = [], [], []; last = [.2] * (rows + 1)
    R = []
    for k in range(cols):
        a = 2 * math.pi * k / cols; d = e1 * math.cos(a) + e2 * math.sin(a); R.append([])
        for r in range(rows + 1):
            o = c + n * half * (2 * r / rows - 1) + d * .6; h = tree.ray_cast(o, -d, .6); last[r] = .6 - h[3] if h[0] else last[r]; R[-1].append(last[r])
    for _ in range(3): R = [[max(R[k][r], (R[k - 1][r] + 2 * R[k][r] + R[(k + 1) % cols][r]) / 4) for r in range(rows + 1)] for k in range(cols)]
    for k in range(cols):
        a = 2 * math.pi * k / cols; d = e1 * math.cos(a) + e2 * math.sin(a)
        for r in range(rows + 1):
            u = 2 * r / rows - 1; p = c + n * half * u + d * (R[k][r] + off + ripple * (r % 2) + ripple * .5 * math.sin(a * 7 + r)); v.append(p); w.append(near(kTr, p, 5))
    m = rows + 1
    for k in range(cols):
        for r in range(rows): q = ((k + 1) % cols) * m; f.append((k * m + r, q + r, q + r + 1, k * m + r + 1))
    o = raw(name, v, f, w, lambda i: mats(i % rows));
    if thick: mod(o, 'SOLIDIFY', thickness=thick, offset=0)
    return o
hipR, shL = Vector((-.15, 0, 1.03)), Vector((.115, .01, 1.445))
sh = loop('sh', hipR, shL, .085, lambda r: 'trim' if r in (0, 7) else 'cloth', off=.022, ripple=.007, rows=8, cols=64)
v, w, f = [], [], []  # its end, falling behind the left shoulder
for r in range(10):
    t = r / 9; z = 1.44 - .52 * t
    for c in range(7):
        u = c / 3 - 1; x = .12 + u * (.06 + .02 * t); h = tTr.ray_cast(Vector((x, .6, max(z, 1.0))), Vector((0, -1, 0)), .8); y = (h[0].y if h[0] else .10); p = Vector((x, max(y, .06 + .05 * min(1, t * 4)) + .034 + .008 * (c % 2), z)); v.append(p); w.append(near(kTr, p, 5))
for r in range(9):
    for c in range(6): q = r * 7 + c; f.append((q, q + 1, q + 8, q + 7))
join('upper_uttariya', [sh, raw('tail', v, f, w, lambda n: 'trim' if n // 6 == 8 else 'cloth')])
loop('acc_janeu', hipR + Vector((.0, 0, .02)), shL - Vector((.02, 0, 0)), .003, lambda r: 'thread', off=.005, rows=1, thick=.004)

# ---- the kurta: the trunk and sleeves lifted off the skin, and a skirt to the knee ----
kf = [p for p in faces_of(tights) if cen(p).z > WAIST - .06 and ((sum(arm_w(i) for i in p) / len(p) <= .5) or arm_t(cen(p)) < .97)]
def kurta(i): p = co[i]; a = min(1, arm_w(i)); return p + nT[i] * (.014 + .012 * a * max(0, min(1, arm_t(p))) + .004 * math.sin(p.z * 40 + p.x * 25) * (1 - a))
zk = max(cen(p).z for p in kf)
ku = surface('ku', tights, kf, kurta, lambda p: 'trim' if (sum(arm_w(i) for i in p) / len(p) > .5 and arm_t(cen(p)) > .88) or cen(p).z > zk - .018 else 'cloth', smooth=1)
join('upper_kurta', [ku, tube('kt', WAIST + .02, .60, lambda r, k: 'trim' if r in (0, 8) else 'cloth', rows=9, cols=56, flare=.035, pleat=.009, gap=.024, lift=.012)])

# ---- the kavacha: a breastplate, shoulder guards, a studded belt and a skirt of leather straps ----
af = [p for p in faces_of(tights) if WAIST - .02 < cen(p).z < 1.415 and max(arm_w(i) for i in p) < .30]
def plate(i): p = co[i]; q = p + nT[i] * .020; return q
zt, zb = max(cen(p).z for p in af), min(cen(p).z for p in af)
pl = surface('pl', tights, af, plate, lambda p: 'gold' if cen(p).z > zt - .03 or cen(p).z < zb + .035 else 'bronze', smooth=3); mod(pl, 'SOLIDIFY', thickness=.006, offset=1)
pads = []
for s, k in (('l', 1), ('r', -1)):
    h = B[f'upperarm_{s}'][1]; d = (B[f'upperarm_{s}'][2] - h).normalized(); side = Vector((0, 1, 0)); up = side.cross(d) * k
    if up.z < 0: up = -up
    for layer in range(3):
        v, f = [], []; c = h + d * (.005 + .045 * layer)
        for r in range(4):
            for n in range(11):
                a = math.pi * (n / 10 - .5) * 1.12; rad = .080 - .004 * layer + .006 * r; v.append(c + d * (.022 * r - .016) + (up * math.cos(a) + side * math.sin(a)) * rad * (1 - .05 * (3 - r) ** 1.5 / 2))
        for r in range(3):
            for n in range(10): q = r * 11 + n; f.append((q, q + 1, q + 12, q + 11))
        x = .15 + .35 * layer; o = raw('pad', v, f, [{f'upperarm_{s}': x, f'clavicle_{s}': 1 - x}] * len(v), lambda n: 'gold' if n // 10 == 2 else 'bronze'); mod(o, 'SOLIDIFY', thickness=.004, offset=0); pads.append(o)
st = tube('st', WAIST + .015, .74, lambda r, k: 'gold' if r == 0 or r == 5 else 'leather', rows=6, cols=64, flare=.03, pleat=.0, gap=.034, lift=.034, cut=lambda r, k: r > 0 and k % 4 == 3)
join('upper_kavach', [pl, st] + pads)

# ---- ornaments and beads ----
def ring(name, bone, t, off, wide, m, tree, cols=20, w=None):
    _, h, e = B[bone]; d = (e - h).normalized(); c = h.lerp(e, t); x = d.orthogonal().normalized(); y = d.cross(x); v, f = [], []; last = .04
    rad = []
    for k in range(cols):
        a = 2 * math.pi * k / cols; q = x * math.cos(a) + y * math.sin(a); hit = tree.ray_cast(c, q, .2); last = hit[3] if hit[0] else last; rad.append(last)
    for k in range(cols):
        a = 2 * math.pi * k / cols; q = x * math.cos(a) + y * math.sin(a)
        for r in range(6): b = 2 * math.pi * r / 6; v.append(c + q * (rad[k] + off + .004 * math.cos(b)) + d * wide * math.sin(b))
    for k in range(cols):
        for r in range(6): n = (k + 1) % cols * 6; f.append((k * 6 + r, n + r, n + (r + 1) % 6, k * 6 + (r + 1) % 6))
    return raw(name, v, f, [w or {bone: 1}] * len(v), m)
arms = {s: bvh({i for i in body if W[i].get(f'forearm_{s}', 0) + W[i].get(f'upperarm_{s}', 0) + W[i].get(f'hand_{s}', 0) > .3}) for s in 'lr'}
orn = [ring('r', f'{b}_{s}', t, .003, wd, 'gold', arms[s]) for s in 'lr' for b, t, wd in (('forearm', .90, .014), ('upperarm', .62, .012))]
def beads(name, lo, hi, size, n, m, big=None, tree=None):
    e1 = (hi - lo).normalized(); e2 = Vector((0, -1, 0)); c = (lo + hi) / 2; out = []; tree = tree or tNeck
    bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1); bv = [x.co.copy() for x in bm.verts]; bm.verts.index_update(); bff = [tuple(x.index for x in q.verts) for q in bm.faces]; bm.free(); v, f, w, ms = [], [], [], []
    for k in range(n):
        a = 2 * math.pi * k / n; d = (e1 * math.cos(a) + e2 * math.sin(a)); r = 0; h = tree.ray_cast(c + d * .5, -d, .5); r = .5 - h[3] if h[0] else .1; s = size * (big if big and abs(a - math.pi) < math.pi / n else 1); p = c + d * (r + s * .8); ww = near(kTr, p, 5); o = len(v)
        v += [p + x * s for x in bv]; f += [tuple(o + i for i in q) for q in bff]; w += [ww] * len(bv)
    return raw(name, v, f, w, m)
# (slanted from the nape down to the breastbone)
nape, breast = Vector((0, .035, 1.475)), Vector((0, -.10, 1.30))
def necklace(name, drop, size, n, m, big):
    v, f, w = [], [], []; bm = bmesh.new(); bmesh.ops.create_icosphere(bm, subdivisions=1, radius=1); bv = [x.co.copy() for x in bm.verts]; bm.verts.index_update(); bff = [tuple(x.index for x in q.verts) for q in bm.faces]; bm.free()
    for k in range(n):
        a = 2 * math.pi * k / n; fr = .5 + .5 * math.cos(a); x = math.sin(a) * (.082 + .02 * (1 - abs(2 * fr - 1))); z = 1.475 - drop * fr ** 1.6 - .012; y0 = -1 if fr > .35 else 1
        h = tNeck.ray_cast(Vector((x, .6 * y0, z)), Vector((0, -y0, 0)), 1); y = h[0].y if h[0] else 0; s = size * (big if k == 0 else 1); p = Vector((x, y + y0 * s * .9, z)); o = len(v); v += [p + q * s for q in bv]; f += [tuple(o + i for i in q) for q in bff]; w += [near(kTr, p, 5)] * len(bv)
    return raw(name, v, f, w, m)
join('acc_gold', orn + [necklace('n1', .13, .008, 44, 'gold', 2.4)])
necklace('acc_mala', .24, .0095, 54, 'bead', 1.6)

# ---- the head: hair, the topknot, matted locks, a turban, a crown, a beard ----
sc = part('scalp'); edge = set()
for p in POLY:
    ins = [i for i in p if i in sc]
    if ins and len(ins) < len(p): edge |= set(ins)
hc = mean([co[i] for i in sc]) - Vector((0, 0, .04)); top = max((co[i] for i in sc), key=lambda p: p.z)
def cap(name, d=.011, m='hair'): o = surface(name, sc, faces_of(sc), lambda i: co[i] + (co[i] - hc).normalized() * (.0015 if i in edge else d), m); return o
def ball(c, r, sq=(1, 1, 1), m='hair', seg=10, rings=7, twist=0):
    bm = bmesh.new(); bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=rings, radius=1); bm.verts.index_update()
    v = [c + Vector((x.co.x * r * sq[0], x.co.y * r * sq[1], x.co.z * r * sq[2])) for x in bm.verts]; f = [tuple(x.index for x in q.verts) for q in bm.faces]; bm.free(); return raw('b', v, f, [{'head': 1}] * len(v), m)
join('head_shikha', [cap('c', .008), ball(top + Vector((0, .055, -.004)), .028, (1, 1.1, .9))])
def torus(c, R, r, tilt=0, m='hair', cols=22, rows=7, sq=1., wob=0.):
    v, f = [], []
    for k in range(cols):
        a = 2 * math.pi * k / cols; d = Vector((math.cos(a), sq * math.sin(a), 0))
        for q in range(rows): b = 2 * math.pi * q / rows; rr = r * (1 + wob * math.sin(a * 5 + q)); v.append(c + Matrix.Rotation(tilt, 3, 'X') @ (d * (R + rr * math.cos(b)) + Vector((0, 0, rr * math.sin(b)))))
    for k in range(cols):
        for q in range(rows): n = (k + 1) % cols * rows; f.append((k * rows + q, n + q, n + (q + 1) % rows, k * rows + (q + 1) % rows))
    return raw('t', v, f, [{'head': 1}] * len(v), m)
def locks(n=15, length=.26, wdt=.016):
    """long hair down the back and behind the shoulders: tapering strands"""
    v, f, w = [], [], []; back = bvh({i for i in body if arm_w(i) < .5 and co[i].z > 1.1})
    for k in range(n):
        a = math.pi * (k / (n - 1) - .5) * 1.15; x = math.sin(a) * .078; o = len(v)
        for r in range(8):
            t = r / 7; z = hc.z + .02 - t * length; h = back.ray_cast(Vector((x * (1 + .25 * t), .5, z)), Vector((0, -1, 0)), .6); y = max(h[0].y if h[0] else .02, .0 + .07 * math.cos(a)) + .016
            rad = wdt * (1 - .65 * t ** 2); c = Vector((x * (1 + .25 * t), y + .004 * math.sin(k * 2 + r), z)); hw = max(0, 1 - t * 1.5)
            for q in range(5): b = 2 * math.pi * q / 5; v.append(c + Vector((rad * math.cos(b), rad * .8 * math.sin(b), 0))); w.append({'head': hw, 'neck': (1 - hw) * .5, 'chest': (1 - hw) * .5})
        for r in range(7):
            for q in range(5): i = o + r * 5; f.append((i + q, i + 5 + q, i + 5 + (q + 1) % 5, i + (q + 1) % 5))
    return raw('l', v, f, w, 'hair')
join('head_jata', [cap('c'), locks(15, .30)] + [torus(top + Vector((0, .02, -.002 + .021 * i)), .040 - .009 * i, .015, .12 * i, wob=.1) for i in range(4)] + [ball(top + Vector((0, .016, .088)), .017)] + [torus(top + Vector((0, .02, .012)), .052, .006, 0, 'bead')])
hr = max((co[i] - hc).length for i in sc)
wind = [torus(Vector((hc.x, hc.y + .004 * i, eyeC['l'].z + .040 + .019 * i)), .086 - .0016 * i * i, .020, (-.16 if i % 2 else .05), 'cloth', cols=26, sq=1.16, wob=.05) for i in range(5)]
join('head_pagri', [cap('c')] + wind + [ball(Vector((0, hc.y + .008, eyeC['l'].z + .118)), .062, (1, 1.15, .55), 'cloth', 14, 8), ball(Vector((0, hc.y - .115, eyeC['l'].z + .088)), .013, (1, .6, 1.3), 'gem'), torus(Vector((0, hc.y - .113, eyeC['l'].z + .088)), .015, .0035, math.pi / 2, 'gold', 14, 5)])
def revolve(c, prof, m, cols=28, sq=1.14, wave=0):
    v, f = [], []
    for r, (R, z) in enumerate(prof):
        for k in range(cols): a = 2 * math.pi * k / cols; u = max(0, -math.sin(a)); v.append(c + Vector((R * math.cos(a), sq * R * math.sin(a), z * (1 + wave * u ** 3) + (.007 * (k % 2) if r == len(prof) // 2 else 0))))
    for r in range(len(prof) - 1):
        for k in range(cols): q = (k + 1) % cols; f.append((r * cols + k, r * cols + q, (r + 1) * cols + q, (r + 1) * cols + k))
    return raw('v', v, f, [{'head': 1}] * len(v), m)
cc = Vector((0, hc.y + .004, eyeC['l'].z + .046))
join('head_mukut', [cap('c'), locks(13, .24), revolve(cc, [(.086, 0), (.091, .006), (.088, .02), (.092, .026), (.090, .055), (.078, .058), (.074, .095), (.066, .100), (.056, .135), (.034, .165), (.014, .180), (.016, .192), (.001, .212)], 'gold', wave=.10), torus(cc + Vector((0, 0, .004)), .089, .005, 0, 'gold', 28, 6, 1.14)]
     + [ball(cc + Vector((math.sin(a) * .092, -math.cos(a) * .106, .036)), .0085 if a else .013, (1, .7, 1.2), 'gem', 8, 6) for a in (0, .5, -.5, 1.0, -1.0)])
lips = part('lips'); lz, ly = mean([co[i] for i in lips]).z, min(co[i].y for i in lips); chin = min((co[i] for i in body if W[i].get('head', 0) > .6 and abs(co[i].x) < .02 and co[i].y < ly + .03), key=lambda p: p.z); nB = normals(body)
def bearded(p):
    c = cen(p); a = abs(c.x)
    if any(i in lips or 'ears' in G[i] for i in p) or min(W[i].get('head', 0) for i in p) < .25 or c.y > .005 or c.z < chin.z - .012: return False
    return c.z < lz - .012 + max(0, a - .022) * 1.05 or (.007 < c.z - lz < .017 and a < .030 and c.y < ly + .02)
bdf = [p for p in bf if bearded(p)]
def beard(i): p = co[i]; fr = max(0, min(1, (ly + .07 - p.y) / .07)); lowr = max(0, min(1, (lz - .008 - p.z) / .03)); return p + nB[i] * (.004 + .006 * lowr) + Vector((-p.x * .5 * fr * lowr, -.004 * fr * lowr, -.075 * fr * lowr))
o = surface('acc_beard', body, bdf, beard, 'beard', smooth=1); print('RESULT beard faces', len(bdf))
# the quiver, across the back from the right shoulder, on a strap
ax = Vector((-.30, .02, .95)).normalized(); base = Vector((.075, .165, 1.06)); x = ax.orthogonal().normalized(); y = ax.cross(x); v, f, ms = [], [], []
prof = [(.001, 0), (.040, 0), (.043, .02), (.043, .05), (.046, .40), (.052, .42), (.052, .45), (.044, .45), (.040, .30)]
for R_, z in prof:
    for k in range(14): a = 2 * math.pi * k / 14; v.append(base + ax * z + (x * math.cos(a) + y * math.sin(a)) * R_)
for r in range(len(prof) - 1):
    for k in range(14): q = (k + 1) % 14; f.append((r * 14 + k, r * 14 + q, (r + 1) * 14 + q, (r + 1) * 14 + k)); ms.append('gold' if r in (1, 2, 5) else 'leather')
qv = [raw('q', v, f, [{'chest': 1}] * len(v), lambda n: ms[n])]
for n in range(6):
    a = n * 1.05; c = base + (x * math.cos(a) + y * math.sin(a)) * (.024 if n else 0); v, f = [], []
    for z in (.35, .56):
        for k in range(4): b = math.pi / 2 * k; v.append(c + ax * z + (x * math.cos(b) + y * math.sin(b)) * .0035)
    f = [(k, (k + 1) % 4, 4 + (k + 1) % 4, 4 + k) for k in range(4)]; qv.append(raw('s', v, f, [{'chest': 1}] * 8, 'wood')); v, f = [], []
    for k in range(3):
        b = 2.094 * k; d = x * math.cos(b) + y * math.sin(b); i = len(v); v += [c + ax * .48, c + ax * .49 + d * .016, c + ax * .545 + d * .016, c + ax * .555]; f.append((i, i + 1, i + 2, i + 3))
    qv.append(raw('s', v, f, [{'chest': 1}] * len(v), 'feather'))
qv.append(loop('strap', Vector((.15, 0, 1.06)), Vector((-.10, .01, 1.435)), .014, lambda r: 'leather', off=.026, rows=2, thick=.004))
join('acc_quiver', qv)

# ---- shade baked into the vertices (ambient occlusion), each piece by itself ----
scn = bpy.context.scene; scn.render.engine = 'CYCLES'; scn.cycles.device = 'CPU'; scn.cycles.samples = 48
scn.world = scn.world or bpy.data.worlds.new('w'); scn.world.light_settings.distance = .22
for o in bpy.data.objects: o.hide_render = True
for o in OUT:
    if len(o.data.vertices) == 0: continue
    bpy.ops.object.select_all(action='DESELECT'); o.hide_render = False; o.select_set(True); bpy.context.view_layer.objects.active = o
    me = o.data; ao = me.color_attributes.new('ao', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = me.color_attributes['ao']; bpy.ops.object.bake(type='AO', target='VERTEX_COLORS')
    a, c = me.color_attributes['ao'], me.color_attributes['Color']; low = .50 if o.name == 'body' else .32
    for i in range(len(me.vertices)): k = low + (1 - low) * min(1, a.data[i].color[0] * 1.12); q = c.data[i].color; c.data[i].color = (q[0] * k, q[1] * k, q[2] * k, 1)
    me.color_attributes.remove(me.color_attributes['ao']); me.color_attributes.active_color = me.color_attributes['Color']; me.color_attributes.render_color_index = 0; o.hide_render = True

# ---- the armature ----
ad = bpy.data.armatures.new('hero'); arm = bpy.data.objects.new('hero', ad); bpy.context.collection.objects.link(arm); bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
for n, (p, h, t) in B.items():
    e = ad.edit_bones.new(n); e.head, e.tail = h, t if (t - h).length > .01 else h + Vector((0, 0, .05))
    if p: e.parent = ad.edit_bones[p]
bpy.ops.object.mode_set(mode='OBJECT')
tot = {}
for o in OUT:
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; bpy.ops.object.vertex_group_limit_total(limit=4); bpy.ops.object.vertex_group_normalize_all(lock_active=False)
    o.parent = arm; m = o.modifiers.new('Armature', 'ARMATURE'); m.object = arm; o.hide_render = False; tot[o.name] = sum(len(p.vertices) - 2 for p in o.data.polygons)
    if any(not v.groups for v in o.data.vertices): print('RESULT unweighted', o.name)
for o in list(bpy.data.objects):
    if o is not arm and o not in OUT: bpy.data.objects.remove(o)
print('RESULT tris', tot, 'bones', len(B)); bpy.ops.wm.save_as_mainfile(filepath=S + '/hero_mesh.blend')
