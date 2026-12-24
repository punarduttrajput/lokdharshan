# Straw laid over every roof of thatch: reads the thatched parts of the kits already in models/arch (the village's houses,
# shed, granary and stack, Kapila's hut, the rishi's shed) and makes, for each, tufts of straw lying down its slopes and
# hanging over its eaves (thatch_kit.glb, a part <kit>__<part> each; js/scene/arch.js puts them on).
#   blender --background --python thatch.py -- <work folder>      then node thatch.mjs <work folder>
import os, sys; sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from kit import *
HERE = os.path.dirname(os.path.abspath(__file__)); random.seed(12); U = random.uniform
mat = bpy.data.materials.new('thatch_tuft'); keep = []
for kit in ('house_kit', 'village_kit', 'story_kit', 'yajna_kit'):
    had = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=os.path.abspath(f'{HERE}/../../../models/arch/{kit}.glb')); new = [o for o in bpy.data.objects if o not in had]
    parts = {}
    for o in new:
        if o.type != 'MESH' or not any(m and m.name.split('.')[0] == 'thatch' for m in o.data.materials): continue
        top = o
        while top.parent and top.parent in new and top.parent.parent: top = top.parent
        parts.setdefault(top.name.split('.')[0], (top, []))[1].append(o)
    for name, (top, obs) in parts.items():
        inv = top.matrix_world.inverted(); v, f, uv, col, nn = [], [], [], [], []
        def card(p, d, n, w, L, tone):
            """a tuft from p, hanging along d, its face to n"""
            x = d.cross(n).normalized() * w * .5; i = len(v); v.extend([p - x, p + x, p + x + d * L, p - x + d * L]); f.append((i, i + 1, i + 2, i + 3)); a, b = (0, 1) if U(0, 1) < .5 else (1, 0); uv.append([(a, 1), (b, 1), (b, 0), (a, 0)]); col.extend([(tone,) * 3] * 2 + [(tone * .92,) * 3] * 2); nn.extend([n] * 4)
        for o in obs:
            M = inv @ o.matrix_world; bm = bmesh.new(); bm.from_mesh(o.data); bm.transform(M); bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=.002); bm.normal_update()
            ok = {i for i, m in enumerate(o.data.materials) if m and m.name.split('.')[0] == 'thatch'}; ups = {q for q in bm.faces if q.material_index in ok and q.normal.z > .22 and q.calc_area() > 1e-4}; big = sum(q.calc_area() for q in ups); size = .62 if big > 20 else .45
            for q in ups:
                n = q.normal; d = V((n.x * n.z, n.y * n.z, n.z * n.z - 1)); 
                if d.length < .05: continue
                d.normalize(); A = q.calc_area() * (4.8 if size > .5 else 10); num = int(A) + (U(0, 1) < A % 1); T = [q.verts[k].co for k in range(len(q.verts))]
                for _ in range(num):
                    k = random.randrange(1, len(T) - 1); a, b = sorted((U(0, 1), U(0, 1))); p = T[0] * a + T[k] * (b - a) + T[k + 1] * (1 - b); e = (d + n * U(.03, .13)).normalized(); card(p + n * .012 - d * size * .3, e, (n + d * -.05).normalized(), size * U(.8, 1.25), size * U(.95, 1.45), U(.72, 1.06))
                for e in q.edges:
                    if any(g in ups for g in e.link_faces if g != q): continue
                    a, b = e.verts[0].co, e.verts[1].co; m = (a + b) / 2; L = (b - a).length; low = (m - q.calc_center_median()).dot(d) > .12 * L ** .5 * .3 and abs((b - a).normalized().dot(d)) < .55
                    if not low and abs((b - a).normalized().dot(d)) < .55: continue
                    s = max(1, round(L / (size * .42)))
                    for k in range(s):
                        p = a.lerp(b, (k + U(.1, .9)) / s)
                        if low:
                            for r in range(2): g = (d * U(.5, 1) + V((0, 0, -U(.4, 1.0)))).normalized(); card(p - g * size * .35 + n * (.02 + .02 * r), g, (n + V((0, 0, .1))).normalized(), size * U(.7, 1.15), size * U(.55, .85), U(.55, .95))
                        else: card(p + n * .03 - d * size * .4, d, n, size * .8, size * .9, U(.6, 1))
            bm.free()
        me = bpy.data.meshes.new(name); me.from_pydata([tuple(p) for p in v], [], f); me.materials.append(mat); ul = me.uv_layers.new(name='UV'); ul.data.foreach_set('uv', [x for q in uv for u in q for x in u]); ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); ca.data.foreach_set('color', [x for c in col for x in (*c, 1)]); me.color_attributes.active_color = ca; me.normals_split_custom_set_from_vertices([tuple(n) for n in nn])
        o = bpy.data.objects.new(f'{kit}__{name}', me); bpy.context.scene.collection.objects.link(o); keep.append(o); print('RESULT', o.name, len(f) * 2, 'tris')
bpy.ops.object.select_all(action='DESELECT'); [o.select_set(True) for o in keep]
bpy.ops.export_scene.gltf(filepath=f'{OUT}/thatch_kit.glb', export_format='GLB', export_vertex_color='ACTIVE', export_animations=False, export_yup=True, use_selection=True)
