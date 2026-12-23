# The astras: each modelled with its grip at the origin, its shaft along +Z, its edge toward -Y (glTF: +Y and +Z).
import bpy, sys, math, bmesh
from mathutils import Vector, Matrix
S = sys.argv[sys.argv.index('--') + 1]; bpy.ops.wm.read_factory_settings(use_empty=True)
lin = lambda h: tuple((c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))) + (1,)
MATS = {'steel': ('#dfe4ea', .34, .55), 'gold': ('#d9a441', .3, 1), 'wood': ('#6e4226', .5, 0), 'leather': ('#4a2a1a', .75, 0), 'cloth': ('#b3261e', .85, 0), 'feather': ('#efe7da', .9, 0), 'glow': ('#ffcf6a', .3, .6)}
def mat(n):
    m = bpy.data.materials.get(n)
    if not m:
        m = bpy.data.materials.new(n); m.use_nodes = True; p = next(x for x in m.node_tree.nodes if x.type == 'BSDF_PRINCIPLED'); h, r, k = MATS[n]
        p.inputs['Base Color'].default_value = lin(h); p.inputs['Roughness'].default_value = r; p.inputs['Metallic'].default_value = k
    return m
def obj(v, f, m, smooth=True):
    me = bpy.data.meshes.new('p'); me.from_pydata(v, [], f); o = bpy.data.objects.new('p', me); bpy.context.collection.objects.link(o); me.materials.append(mat(m))
    bm = bmesh.new(); bm.from_mesh(me); bmesh.ops.recalc_face_normals(bm, faces=bm.faces); bm.to_mesh(me); bm.free()
    for p in me.polygons: p.use_smooth = smooth
    return o
def lathe(prof, m, n=14, c=Vector(), R=Matrix.Identity(3), smooth=True):
    v = [c + R @ Vector((r * math.cos(2 * math.pi * k / n), r * math.sin(2 * math.pi * k / n), z)) for r, z in prof for k in range(n)]
    f = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(prof) - 1) for k in range(n)]
    f += [tuple(range(n))[::-1], tuple((len(prof) - 1) * n + k for k in range(n))]; return obj(v, f, m, smooth)
def pipe(pts, rad, m, n=8, flat=1):
    v, f = [], []
    for i, p in enumerate(pts):
        d = (pts[min(i + 1, len(pts) - 1)] - pts[max(i - 1, 0)]).normalized(); x = Vector((1, 0, 0)); y = d.cross(x).normalized(); r = rad(i / (len(pts) - 1)) if callable(rad) else rad
        v += [p + (x * math.cos(2 * math.pi * k / n) * flat + y * math.sin(2 * math.pi * k / n)) * r for k in range(n)]
    f = [(i * n + k, i * n + (k + 1) % n, (i + 1) * n + (k + 1) % n, (i + 1) * n + k) for i in range(len(pts) - 1) for k in range(n)] + [tuple(range(n))[::-1], tuple((len(pts) - 1) * n + k for k in range(n))]
    return obj(v, f, m)
def blade(line, width, thick, m='steel'):
    """a blade along a curve in the YZ plane: a diamond section, its edge at -Y"""
    v, f = [], []; N = len(line)
    for i, p in enumerate(line):
        t = i / (N - 1); w, h = width(t), thick * (1 - .6 * t); d = (line[min(i + 1, N - 1)] - line[max(i - 1, 0)]).normalized(); y = Vector((1, 0, 0)).cross(d).normalized(); y = y if y.y < 0 else -y
        v += [p + y * w * .62, p + Vector((h, 0, 0)), p - y * w * .38, p - Vector((h, 0, 0))]
    f = [(i * 4 + k, i * 4 + (k + 1) % 4, (i + 1) * 4 + (k + 1) % 4, (i + 1) * 4 + k) for i in range(N - 1) for k in range(4)] + [(0, 1, 2, 3), tuple((N - 1) * 4 + k for k in range(4))]; return obj(v, f, m, False)
def done(name, parts, **props):
    bpy.ops.object.select_all(action='DESELECT'); [p.select_set(True) for p in parts]; bpy.context.view_layer.objects.active = parts[0]; bpy.ops.object.join(); parts[0].name = parts[0].data.name = name
    for k, v in props.items(): parts[0][k] = v
    print('RESULT', name, sum(len(p.vertices) - 2 for p in parts[0].data.polygons)); return parts[0]
V = Vector
# talwar: a curved sabre, disc pommel
line = [V((0, .10 * (i / 16) ** 2.1, .075 + .74 * i / 16)) for i in range(17)]
done('talwar', [blade(line, lambda t: .040 * (1 - max(0, t - .8) / .2 * .92) + .004 * math.sin(t * 3), .0042), lathe([(.014, -.065), (.017, -.03), (.0185, 0), (.017, .03), (.013, .06)], 'leather'), lathe([(.004, -.09), (.012, -.088), (.012, -.078), (.040, -.076), (.042, -.070), (.036, -.064), (.012, -.062)], 'gold', 20),
      lathe([(.012, .055), (.022, .062), (.022, .072), (.014, .082)], 'gold'), pipe([V((0, -.052 + .104 * i / 8, .067)) for i in range(9)], lambda t: .009 - .004 * math.sin(math.pi * t) + .003 * (t < .1 or t > .9), 'gold')])
# bhala: a two-metre spear held a little behind its middle
leaf = lambda t: .058 * math.sin(math.pi * min(1, .12 + t * .88)) ** .8 * (1 - t) ** .25 + .001
def head(z0, L, w=1): return blade([V((0, 0, z0 + L * i / 14)) for i in range(15)], lambda t: leaf(t) * w, .008)
done('bhala', [lathe([(.012, -.80), (.0135, -.4), (.0135, .6), (.012, .98)], 'wood', 10), lathe([(.002, -.90), (.013, -.82), (.015, -.80), (.013, -.76)], 'gold', 10), lathe([(.013, .90), (.018, .93), (.022, .97), (.014, 1.0), (.011, 1.04)], 'gold'), head(1.02, .27), lathe([(.015, -.09), (.0165, -.08), (.0165, .08), (.015, .09)], 'leather', 10)]
     + [pipe([V((.012 * math.cos(a), .012 * math.sin(a), .92)), V((.030 * math.cos(a), .030 * math.sin(a), .885)), V((.034 * math.cos(a), .034 * math.sin(a), .82))], .0055, 'cloth', 5) for a in [k * .785 for k in range(8)]])
# trishul
def prong(s): return blade([V((0, s * (.085 * math.sin(math.pi * min(1, t * .62)) + .02 * t), .86 + .30 * t)) for t in [i / 14 for i in range(15)]], lambda t: .022 * (1 - t) ** .5 + .003, .007, 'gold')
done('trishul', [lathe([(.012, -.80), (.0135, -.4), (.0135, .6), (.012, .84)], 'wood', 10), lathe([(.002, -.88), (.014, -.82), (.013, -.76)], 'gold', 10), lathe([(.013, .76), (.026, .80), (.017, .83), (.030, .86), (.014, .90)], 'gold'), prong(1), prong(-1), blade([V((0, 0, .86 + .38 * i / 14)) for i in range(15)], lambda t: leaf(t) * .7, .008, 'gold'), lathe([(.015, -.09), (.0165, -.08), (.0165, .08), (.015, .09)], 'leather', 10)])
# gada: a ribbed, bulbous mace
o = lathe([(.012, .40), (.045, .43), (.088, .47), (.108, .53), (.108, .58), (.088, .64), (.045, .68), (.022, .70), (.026, .715), (.012, .745), (.002, .77)], 'gold', 32)
for v in o.data.vertices:
    a = math.atan2(v.co.y, v.co.x); r = math.hypot(v.co.x, v.co.y)
    if r > .04: k = 1 + .07 * math.cos(a * 8); v.co.x *= k; v.co.y *= k
done('gada', [o, lathe([(.013, -.12), (.016, -.08), (.0165, .1), (.0145, .30), (.016, .41)], 'gold', 12), lathe([(.004, -.17), (.024, -.15), (.026, -.13), (.014, -.115)], 'gold'), lathe([(.018, -.09), (.0185, .08)], 'leather', 12), lathe([(.016, .33), (.028, .35), (.028, .365), (.016, .385)], 'gold')])
# chakra: a serrated ring, spokes and a hub, in the YZ plane; the hand is at its rim (the grip is the origin)
C, n = V((0, -.115, 0)), 72; v, f = [], []
for k in range(n):
    a = 2 * math.pi * k / n; d = V((0, math.cos(a), math.sin(a))); t = (k % 6) / 6; out = .128 + .026 * t
    v += [C + d * .098, C + d * .112 + V((.0055, 0, 0)), C + d * out, C + d * .112 - V((.0055, 0, 0))]
f = [(k * 4 + q, k * 4 + (q + 1) % 4, ((k + 1) % n) * 4 + (q + 1) % 4, ((k + 1) % n) * 4 + q) for k in range(n) for q in range(4)]
RX = Matrix.Rotation(math.pi / 2, 3, 'Y'); sp = []
for k in range(8): a = math.pi / 4 * k; d = V((0, math.cos(a), math.sin(a))); sp.append(blade([C + d * (.022 + .080 * i / 4) for i in range(5)], lambda t: .010 - .005 * math.sin(math.pi * t), .003, 'gold'))
o = done('chakra', [obj(v, f, 'steel', False), lathe([(.004, -.012), (.020, -.008), (.026, 0), (.020, .008), (.004, .012)], 'glow', 18, C, RX)] + sp); o['cy'] = .115
# dhanush: a recurved bow; the shape key draws it (tips come back and together)
def limb(p, k): return p + V((0, 1, 0)) * (.125 * k * abs(p.z / .66) ** 2.2) - V((0, 0, 1)) * (.055 * k * (p.z / .66) * abs(p.z / .66))
curve = lambda t: V((0, .150 * abs(t) ** 1.5 * (1.30 - .62 * abs(t) ** 3), .66 * t))
pts = [curve(-1 + 2 * i / 40) for i in range(41)]; tipz = pts[-1]
parts = [pipe(pts, lambda t: .0165 - .010 * abs(2 * t - 1) ** 1.4, 'wood', 8, 1.25), lathe([(.018, -.075), (.021, -.05), (.021, .05), (.018, .075)], 'leather', 12)]
for s in (1, -1):
    parts += [lathe([(.021, .07 * s), (.025, .08 * s), (.021, .095 * s)], 'gold', 12)]
    for u in (.45, .72): p = curve(u * s); parts.append(lathe([(.0165 - .009 * u, -.010), (.0195 - .009 * u, 0), (.0165 - .009 * u, .010)], 'gold', 10, p, Matrix.Rotation(-s * .32 * u, 3, 'X')))
    parts.append(lathe([(.002, -.014), (.009, -.004), (.009, .006), (.002, .016)], 'gold', 10, curve(s)))
o = done('dhanush', parts); o.shape_key_add(name='Basis'); k = o.shape_key_add(name='draw')
for i, v in enumerate(o.data.vertices): k.data[i].co = limb(v.co, 1)
a, b = tipz, limb(tipz, 1); o['tip'] = [a.x, a.z, -a.y]; o['tipDrawn'] = [b.x, b.z, -b.y]
# the arrow: nock at the origin, flying along +Z
fl = []
for q in range(3): d = V((math.cos(2.094 * q), math.sin(2.094 * q), 0)); fl.append(obj([V((0, 0, .03)), d * .020 + V((0, 0, .02)), d * .020 + V((0, 0, .085)), V((0, 0, .12))], [(0, 1, 2, 3)], 'feather', False))
done('arrow', [lathe([(.0042, 0), (.0042, .78)], 'wood', 6), blade([V((0, 0, .77 + .075 * i / 6)) for i in range(7)], lambda t: .022 * (1 - t) ** .7 + .001, .004)] + fl)
bpy.ops.object.select_all(action='SELECT'); bpy.ops.export_scene.gltf(filepath=S + '/astras.glb', export_format='GLB', export_extras=True, export_morph=True)
