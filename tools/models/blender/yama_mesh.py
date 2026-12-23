# Yama, as Savitri saw him (Mahabharata, Vana Parva 281: red robes, a crown, a great dark body, red eyes, the noose in his
# hand): the hero's modeller (hero_mesh.py) on a heavier body, in the crown, the warrior's dhoti, the shawl and gold; with a
# moustache, more gold, and larger ornaments. He is made to sit on his buffalo (yama_anim.py, mahisha.py).
# The body is brought to the hero's height, so that every measure in his scripts holds. Faces -Y (glTF +Z), metres.
# blender --background --python yama_mesh.py -- <work folder holding yama_body.blend>
import os
HERE = os.path.dirname(os.path.abspath(__file__)); src = open(HERE + '/hero_mesh.py', encoding='utf8').read(); sv = open(HERE + '/savitri_mesh.py', encoding='utf8').read(); NAME = 'yama'
exec(sv[sv.index('cut = lambda'):sv.index('MATS.update')])  # (his body, at the hero's height)
MATS.update({'cloth': ('#8e1420', .85, 0), 'trim': ('#d9a02e', .5, .4), 'eye': ('#ffffff', .25, 0)})
whole = src[src.index('# ---- the skin: one mesh'):src.index('# the quiver, across the back')]
for a, b in (("'#8a5a3c'", "'#3c5247'"), ("'#74402f'", "'#4a2f30'"), ("'#a87a60'", "'#7a8a78'"), ("'#e9e4da'", "'#f0d8b8'"), ("'#1d120c'", "'#a8200c'"), ('h = .0032', 'h = .0052'),
             # (only the hair of the lip is left of the beard)
             ('return c.z < lz - .012 + max(0, a - .022) * 1.05 or (.007 < c.z - lz < .017 and a < .030 and c.y < ly + .02)', 'return .005 < c.z - lz < .018 and a < .032 and c.y < ly + .022')):
    assert whole.count(a) == 1, a; whole = whole.replace(a, b)
exec(whole)
got = {o.name: o for o in OUT}; keep = ['body', 'lower_veer', 'upper_uttariya', 'acc_gold', 'head_mukut', 'acc_beard']; parts = [got[k] for k in keep]; HD = {'head': 1}
def rod(pts, rad, m, w=HD, seg=8):
    v, f, n = [], [], len(pts)
    for k, p in enumerate(pts):
        d = (pts[min(n - 1, k + 1)] - pts[max(0, k - 1)]).normalized(); x = d.cross(Vector((0, 1, 0)) if abs(d.y) < .9 else Vector((0, 0, 1))).normalized(); y = d.cross(x); r = rad(k / (n - 1)) if callable(rad) else rad
        for q in range(seg): a = 2 * math.pi * q / seg; v.append(p + (x * math.cos(a) + y * math.sin(a)) * r)
    for k in range(n - 1):
        for q in range(seg): f.append((k * seg + q, k * seg + (q + 1) % seg, (k + 1) * seg + (q + 1) % seg, (k + 1) * seg + q))
    return raw('rod', v, f, [w] * len(v), m)
bez = lambda a, b, c, d, n: [a * (1 - t) ** 3 + b * 3 * t * (1 - t) ** 2 + c * 3 * t * t * (1 - t) + d * t ** 3 for t in (k / (n - 1) for k in range(n))]
for sg in (1, -1):  # the moustache, its ends curled up
    X = lambda x, y, z: Vector((sg * x, y, z)); a = Vector((sg * .004, ly - .004, lz + .013)); parts.append(rod(bez(a, a + X(.026, -.008, -.002), a + X(.044, .012, -.022), a + X(.070, .020, .022), 14), lambda t: .0085 * (1 - t) ** .8 + .0008, 'hair'))
    ids = [i for i in part('ears') if co[i].x * sg > 0]; e = min((co[i] for i in ids), key=lambda p: p.z) + X(.006, -.002, -.018)  # great rings in his ears
    parts.append(rod([e + Vector((0, .020 * math.cos(b), .020 * math.sin(b))) for b in (2 * math.pi * k / 16 for k in range(17))], .0052, 'gold')); parts.append(ball(e + Vector((0, 0, -.026)), .0085, (1, 1, 1.2), 'gem', 8, 6))
# more gold: a broad collar of plates, a second pair of rings on each arm, a jewelled belt
cen_ = lambda a, drop, wide: (math.sin(a) * wide, drop)
for k in range(-6, 7):
    a = k * .22; x = math.sin(a) * .128; z = B['neck'][1].z - .018 - .075 * math.cos(a) ** 2; h = tNeck.ray_cast(Vector((x, -.6, z)), Vector((0, 1, 0)), 1)
    if h[0]: parts.append(ball(h[0] + h[1] * .003, .0165, (1, .55, 1.35), 'gold', 10, 7)); parts.append(ball(h[0] + h[1] * .012, .0065, (1, .7, 1.2), 'gem', 7, 5))
for s in 'lr': parts += [ring('r', f'upperarm_{s}', .52, .004, .020, 'gold', arms[s]), ring('r', f'forearm_{s}', .80, .004, .020, 'gold', arms[s])]
wz = max(p.co.z for p in got['lower_veer'].data.vertices); parts.append(tube('belt', wz + .004, wz - .046, lambda r, k: 'gold', rows=2, cols=56, flare=0, pleat=0, gap=.034, lift=.010)); fy = -(reach(tB, 0, wz - .02) + .052); parts += [ball(Vector((0, fy, wz - .022)), .036, (1.15, .32, 1), 'gold', 14, 9), ball(Vector((0, fy - .011, wz - .022)), .015, (1.1, .5, 1.2), 'gem', 9, 7)]
rk = join(NAME, parts); [bpy.data.objects.remove(o) for o in list(OUT) if o is not rk]; OUT[:] = [rk]
exec(src[src.index('# ---- shade baked into'):].replace("'/hero_mesh.blend'", f"'/{NAME}_mesh.blend'").replace(".data.armatures.new('hero')", f".data.armatures.new('{NAME}')").replace(".50 if o.name == 'body' else .32", '.40').replace('distance = .22', 'distance = .15'))
exec(open(HERE + '/look.py', encoding='utf8').read()); look(rk, 'ym')
