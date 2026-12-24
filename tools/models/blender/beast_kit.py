# What the animals are made with (beasts.py; the pattern is mahisha.py): sweeps melted into one skin, coloured point by point;
# a skeleton whose legs are four bones each (fa..fd before, ha..hd behind); gaits solved so that every foot is planted,
# carried back under the body, lifted and brought forward. Real size, facing -Y (glTF +Z).
import os, sys, json; HERE = os.path.dirname(os.path.abspath(__file__)); sys.path.insert(0, HERE)
from kit import *
S = OUT; U = random.uniform; UPZ = (0, 0, 1); FPS = 30
MAT.update({'hide': ((1, 1, 1), 0, .8, None), 'horn': ((1, 1, 1), 0, .5, None), 'hoof': ((1, 1, 1), 0, .6, None), 'hair': ((1, 1, 1), 0, .8, None), 'eye': ((1, 1, 1), 0, .16, None), 'ivory': ((1, 1, 1), 0, .35, None), 'cloth': ((1, 1, 1), 0, .85, None), 'gold': ((.88, .62, .20), .75, .34, None), 'flower': ((1, 1, 1), 0, .7, None)})
def at(vals, t): q = max(0, min(1, t)) * (len(vals) - 1); i = min(int(q), len(vals) - 2); u = q - i; u = u * u * (3 - 2 * u); a, b = vals[i], vals[i + 1]; return tuple(x + (y - x) * u for x, y in zip(a, b)) if isinstance(a, tuple) else a + (b - a) * u
SW = lambda pts, rad, n=26, seg=18, up=UPZ, shape=None: sweep(spl(pts, n), lambda t: at(rad, t), seg, up=up, shape=shape)
FW = (0, -1, 0)
def mod(o, kind, **k):
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active = o; m = o.modifiers.new('m', kind)
    for a, b in k.items(): setattr(m, a, b)
    bpy.ops.object.modifier_apply(modifier='m')
def skin(flesh, colour, voxel=.014, tris=9000, smooth=8, tweak=None):
    """the pieces melted into one; colour(p, n) for each point. Returns the shape and a tree to cast rays at"""
    g = join(flesh); me = bpy.data.meshes.new('skin'); me.from_pydata(g.v, [], g.f); sk = bpy.data.objects.new('skin', me); bpy.context.scene.collection.objects.link(sk); mod(sk, 'REMESH', mode='VOXEL', voxel_size=voxel, use_smooth_shade=True); mod(sk, 'SMOOTH', factor=.6, iterations=smooth)
    if tweak:
        for v in sk.data.vertices: v.co = v.co + tweak(v.co)
    mod(sk, 'DECIMATE', ratio=min(1, tris / sum(len(p.vertices) - 2 for p in sk.data.polygons))); sk.data.update(); v, n = [q.co.copy() for q in sk.data.vertices], [q.normal.copy() for q in sk.data.vertices]; f = [tuple(p.vertices) for p in sk.data.polygons]; bpy.data.objects.remove(sk)
    return Geo(v, f, [colour(p, q) for p, q in zip(v, n)]), BVHTree.FromPolygons(v, f)
def seg_(p, a, b): d = b - a; t = max(0, min(1, (p - a).dot(d) / d.length_squared)); return (p - a - d * t).length
def weigh(B, p, wide, rule):
    w = {}
    for k, (_, a, b) in B.items():
        if k.startswith(('ear', 'tail')) or not rule(k, p): continue
        w[k] = (max(.02, seg_(p, a, b)) / wide.get(k.split('_')[0], .06)) ** -5
    t = sum(w.values()) or 1; return {k: x / t for k, x in w.items() if x / t > .01} or {'barrel': 1}
def build(name, items, B, wide, rule, tailw, near=.4):
    """one mesh of all the parts (shape, material, bone or None for the skin's weights, smoothing angle), shaded, weighed, its skeleton"""
    v, f, mi, col, wts, sharp, names = [], [], [], [], [], [], []
    for g, m, w, ang in items:
        if m not in names: names.append(m)
        n = len(v); v += g.v; f += [tuple(i + n for i in q) for q in g.f]; mi += [names.index(m)] * len(g.f); col += g.c or [WHITE] * len(g.v); sharp += [ang] * len(g.f)
        for p in g.v:
            if w is None: wts.append(weigh(B, p, wide, rule))
            elif w == 'tail': wts.append(tailw(p))
            else: wts.append({w: 1})
    me = bpy.data.meshes.new(name); me.from_pydata(v, [], f); ob = bpy.data.objects.new(name, me); bpy.context.scene.collection.objects.link(ob)
    for m in names: me.materials.append(make(m)); bpy.data.materials[m].use_backface_culling = False
    me.polygons.foreach_set('material_index', mi); me.polygons.foreach_set('use_smooth', [True] * len(f)); me.update(); bm = bmesh.new(); bm.from_mesh(me); bm.faces.ensure_lookup_table()
    for e in bm.edges:
        if len(e.link_faces) == 2: e.smooth = e.calc_face_angle(0) < math.radians(sharp[e.link_faces[0].index])
    bm.to_mesh(me); bm.free(); N = [x.normal.copy() for x in me.vertices]; whole = BVHTree.FromPolygons(v, f); ca = me.color_attributes.new('Color', 'FLOAT_COLOR', 'POINT'); me.color_attributes.active_color = ca
    dirs = [V((math.sqrt(u) * math.cos(a), math.sqrt(u) * math.sin(a), math.sqrt(1 - u))) for u, a in (((k + .5) / 26, k * 2.39996) for k in range(26))]
    own = [0] * len(v)
    for q, j in zip(f, mi):
        for i in q: own[i] = j
    for i, p in enumerate(v):
        m = N[i].to_track_quat('Z', 'Y').to_matrix(); s = sum(1 if h[0] is None else (h[3] / near) * .6 for h in (whole.ray_cast(p + N[i] * .012, m @ d, near) for d in dirs)) / 26; ca.data[i].color = (*[x * (1 - (.7 if names[own[i]] != 'hair' else .30) * (1 - s)) for x in col[i]], 1)
    ad = bpy.data.armatures.new(name + '_rig'); arm = bpy.data.objects.new(name + '_rig', ad); bpy.context.scene.collection.objects.link(arm); bpy.context.view_layer.objects.active = arm; bpy.ops.object.mode_set(mode='EDIT')
    for k, (p, h, t) in B.items():
        e = ad.edit_bones.new(k); e.head, e.tail = h, t
        if p: e.parent = ad.edit_bones[p]
    bpy.ops.object.mode_set(mode='OBJECT')
    for b in B: ob.vertex_groups.new(name=b)
    for i, w in enumerate(wts):
        for b, x in w.items(): ob.vertex_groups[b].add([i], x, 'REPLACE')
    bpy.ops.object.select_all(action='DESELECT'); ob.select_set(True); bpy.context.view_layer.objects.active = ob; bpy.ops.object.vertex_group_limit_total(limit=4); bpy.ops.object.vertex_group_normalize_all(lock_active=False); ob.parent = arm; ob.modifiers.new('Armature', 'ARMATURE').object = arm
    print('RESULT tris', sum(len(p.vertices) - 2 for p in me.polygons), 'verts', len(v), names)

    return arm, ob
# ---- the gaits ----
Rx = lambda a: Matrix.Rotation(a, 4, 'X'); Ry = lambda a: Matrix.Rotation(a, 4, 'Y'); Rz = lambda a: Matrix.Rotation(a, 4, 'Z'); about = lambda p, M: Matrix.Translation(p) @ M @ Matrix.Translation(-p); ang = lambda d: math.atan2(d.z, d.y)
def leg(B, D, s, k, foot, pitch, swing, side):
    """k: 'f' or 'h'; foot: where the fetlock is to be; swing: how far the upper bone turns; side: which way the middle joint bends (-1 forward)"""
    a, b, c, d = (f'{k}{x}_{s}' for x in 'abcd'); D[a] = D[B[a][0]] @ about(B[a][1], Rx(swing)); st = D[a] @ B[b][1]; l1, l2 = (B[b][2] - B[b][1]).length, (B[c][2] - B[c][1]).length
    v = V((0, foot.y - st.y, foot.z - st.z)); L = max(abs(l1 - l2) + .01, min((l1 + l2) * .9995, v.length)); v = v.normalized() * L; ca_ = math.acos(max(-1, min(1, (l1 * l1 + L * L - l2 * l2) / (2 * l1 * L)))); base = ang(v); best = None
    for sg in (1, -1):
        u = V((0, math.cos(base + sg * ca_), math.sin(base + sg * ca_))) * l1
        if best is None or u.y * side > best.y * side: best = u
    mid = st + best; end = st + v; r1, r2 = B[b][2] - B[b][1], B[c][2] - B[c][1]
    D[b] = Matrix.Translation(st) @ Rx(ang(best) - ang(r1)) @ Matrix.Translation(-B[b][1]); D[c] = Matrix.Translation(mid) @ Rx(ang(end - mid) - ang(r2)) @ Matrix.Translation(-B[c][1]); D[d] = Matrix.Translation(end) @ Rx(pitch) @ Matrix.Translation(-B[d][1])
smooth = lambda x: (lambda t: t * t * (3 - 2 * t))(max(0, min(1, x)))
def pose(B, G, clip, t):
    """G: how this animal goes: walk and run = (seconds, metres, share of the time a foot is down, when each foot lands, how high it is lifted);
    side: how its knees bend; low: how far neck and head go down to graze; more(D, clip, ph): what only it has (a trunk)"""
    T, stride, stance, offs, lift = G['walk'] if clip == 'Walk' else G['run'] if clip == 'Gallop' else (G.get(clip, 4.0), 0, 1, None, 0)
    k = 1 if clip == 'Walk' else 0; r = 1 if clip == 'Gallop' else 0; go = k + r; ph = 2 * pi * t / T; s1, s2 = math.sin(ph), math.sin(2 * ph); z = G['size']; D = {}
    e = smooth(min(t, T - t) / .9) if clip == 'Eating' else 1 if clip == 'Idle_Headlow' else 0; low = e * (1 if clip == 'Eating' else .32); chew = math.sin(t * 2 * pi * 1.0) * (clip == 'Eating')
    D['barrel'] = Matrix.Translation((.010 * s1 * k * z, 0, (.011 * math.sin(2 * ph + .6) * k + .003 * s1 * (not go) + G.get('leap', .05) * math.sin(ph + .5) * r - .016 * go - G.get('stoop', 0) * low) * z)) @ about(B['barrel'][1], Ry(.02 * s1 * k) @ Rx(.008 * s2 * k + G.get('rock', .07) * math.sin(ph) * r))
    fx = G.get('flex', .10) * r; D['chest'] = D['barrel'] @ about(B['chest'][1], Rz(.03 * s1 * k) @ Rx(-.010 * s2 * k + fx * math.sin(ph + 2.2) + G.get('bow', .03) * low)); D['hips'] = D['barrel'] @ about(B['hips'][1], Rz(.035 * s1 * k) @ Rx(.010 * s2 * k - fx * math.sin(ph + 2.2)))
    nod = (G.get('nod', .05) * math.sin(2 * ph + 1.9) * k + .025 * s1 * (not go) + .07 * math.sin(ph + 2.6) * r); a1, a2, a3 = G['low']; turn = (.12 * math.sin(ph + 1) if clip == 'Idle' else .10 * math.sin(ph * 2) * e if clip == 'Eating' else -.03 * s1 * k)
    D['neck'] = D['chest'] @ about(B['neck'][1], Rx(nod + G.get('reach', .1) * r + a1 * low) @ Rz(turn)); D['nape'] = D['neck'] @ about(B['nape'][1], Rx(a2 * low + nod * .3 + .04 * r) @ Rz(turn * .6)); D['head'] = D['nape'] @ about(B['head'][1], Rx(-nod * .6 + a3 * low - .05 * r + .02 * chew) @ Rz(turn * .5) @ Ry(.04 * chew))
    for n in [b for b in B if b.startswith('tail')]: i = int(n[4:]); D[n] = D[B[n][0]] @ about(B[n][1], (Ry((.08 + .05 * i) * math.sin(ph - i * .7)) if go else Ry((.08 + .06 * i) * math.sin(ph * (2 if T < 5 else 3) - i * .7) * (.3 + .7 * max(0, s1)))) @ Rx(-G.get('tailup', .22) * r + G.get('tailcurl', 0) * (i > 1)))
    for s, sg in (('l', 1), ('r', -1)):
        if f'ear_{s}' in B: D[f'ear_{s}'] = D['head'] @ about(B[f'ear_{s}'][1], G['ear'](sg, ph, go) if 'ear' in G else Ry(sg * (.08 * math.sin(2 * ph + sg) if go else .28 * max(0, math.sin(ph * 3 + sg)) ** 6)))
        for q in 'hf':
            R_ = B[f'{q}d_{s}'][1]; sd_ = G['side'][q == 'h']; up = (B[f'{q}d_{s}'][1] - B[f'{q}a_{s}'][1]).length
            if not go: leg(B, D, s, q, R_, 0, 0, sd_); continue
            u = (t / T - offs[(q, s)]) % 1; reach = stance * stride
            if u < stance: x = u / stance; y = reach * (x - .5); h = .035 * lift * max(0, (x - .82) / .18) ** 2; pit = .7 * max(0, (x - .80) / .20) ** 1.5
            else: x = (u - stance) / (1 - stance); g = x * x * (3 - 2 * x); y = reach * (.5 - g); h = .035 * lift * (1 - x) ** 2 + lift * math.sin(pi * x) ** 1.2; pit = .7 * (1 - x) ** .8 * (1 + .6 * math.sin(pi * x)) - .18 * math.sin(pi * max(0, x - .5) * 2)
            leg(B, D, s, q, R_ + V((0, y - .015 * z, h)), pit * G.get('pitch', 1), (y / up) * G['swing'][q == 'h'] * (1.25 if r else 1) + (.10 if q == 'f' else -.10) * math.sin(pi * max(0, (u - stance) / (1 - stance))), sd_)
    if 'more' in G: G['more'](D, clip, ph, t, e)
    return D
def clips(name, arm, ob, B, G, names, info=None, views=None, poser=None):
    ad = arm.data; bpy.context.scene.render.fps = FPS; poser = poser or (lambda c, t: pose(B, G, c, t))
    order = []
    def go(b): order.append(b.name); [go(c) for c in b.children]
    [go(b) for b in ad.bones if not b.parent]; R = {b.name: b.matrix_local.copy() for b in ad.bones}; arm.animation_data_create()
    for clip in names:
        dur = G['walk'][0] if clip == 'Walk' else G['run'][0] if clip == 'Gallop' else G.get(clip, 4.0); act = bpy.data.actions.new(clip); arm.animation_data.action = act; prev = {}; n = round(dur * FPS)
        for fr in range(n + 1):
            D = poser(clip, dur * (fr % n) / n)
            for b in order:
                Dp = D[B[b][0]] if B[b][0] else Matrix.Identity(4); M = R[b].inverted() @ Dp.inverted() @ D[b] @ R[b]; pb = arm.pose.bones[b]; q = M.to_quaternion()
                if b in prev and prev[b].dot(q) < 0: q.negate()
                prev[b] = q.copy(); pb.rotation_mode = 'QUATERNION'; pb.rotation_quaternion = q; pb.keyframe_insert('rotation_quaternion', frame=fr)
                if not B[b][0] or 'free' in G: pb.location = M.to_translation(); pb.keyframe_insert('location', frame=fr)
                if 'scale' in G and b in G['scale']: pb.scale = G['scale'][b](clip, dur * (fr % n) / n); pb.keyframe_insert('scale', frame=fr)
    arm.animation_data.action = None
    for pb in arm.pose.bones: pb.rotation_quaternion = (1, 0, 0, 0); pb.location = (0, 0, 0); pb.scale = (1, 1, 1)
    arm['rigInfo'] = json.dumps(dict(stride=G['walk'][1], walk=G['walk'][0], run=G['run'][1] / G['run'][0], **(info or {}))); bpy.ops.object.select_all(action='SELECT')
    bpy.ops.export_scene.gltf(filepath=f'{S}/{name}.glb', export_format='GLB', export_animation_mode='ACTIONS', export_extras=True, export_vertex_color='ACTIVE', export_optimize_animation_size=True, export_texcoords=False, export_all_influences=False)
    if views: exec(open(HERE + '/look.py', encoding='utf8').read(), dict(globals())); g = dict(globals()); exec(open(HERE + '/look.py', encoding='utf8').read(), g); g['poses'](arm, [ob], *views)
