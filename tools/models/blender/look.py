# Pictures of a dressed figure while it is being made: look(object, prefix) from the front, the back and near the face;
# poses(armature, [(clip, seconds, side)], prefix) for its movements. Exec'd by savitri_*.py, yama_*.py and mahisha.py.
def stage(objs, w=520, h=760):
    sc = bpy.context.scene; sc.render.engine = 'CYCLES'; sc.cycles.samples = 14; sc.cycles.use_denoising = True; sc.view_settings.view_transform = 'Standard'; sc.render.resolution_x, sc.render.resolution_y = w, h
    for o in [o for o in bpy.data.objects if o.type in ('CAMERA', 'LIGHT')]: bpy.data.objects.remove(o)
    cam = bpy.data.objects.new('cam', bpy.data.cameras.new('cam')); sc.collection.objects.link(cam); sc.camera = cam; cam.data.sensor_fit = 'VERTICAL'; sun = bpy.data.objects.new('sun', bpy.data.lights.new('sun', 'SUN')); sun.data.energy = 3.2; sc.collection.objects.link(sun); sun.rotation_euler = Vector((-1.2, 2, -2)).to_track_quat('-Z', 'Y').to_euler() if False else Vector((1.0, 1.7, -1.8)).to_track_quat('-Z', 'Y').to_euler()
    w_ = sc.world = bpy.data.worlds.get('look') or bpy.data.worlds.new('look'); w_.use_nodes = True; next(n for n in w_.node_tree.nodes if n.type == 'BACKGROUND').inputs[0].default_value = (.55, .62, .74, 1)
    for m in {m for o in objs for m in o.data.materials}:
        nt = m.node_tree; b = next(n for n in nt.nodes if n.type == 'BSDF_PRINCIPLED')
        if not b.inputs['Base Color'].links: at = nt.nodes.new('ShaderNodeVertexColor'); at.layer_name = 'Color'; mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'; mx.blend_type = 'MULTIPLY'; mx.inputs[0].default_value = 1; mx.inputs[6].default_value = b.inputs['Base Color'].default_value; nt.links.new(at.outputs[0], mx.inputs[7]); nt.links.new(mx.outputs[2], b.inputs['Base Color'])
    return sc, cam
def shot(sc, cam, a, at, lens, name): cam.location = a; cam.data.lens = lens; cam.rotation_euler = (Vector(at) - Vector(a)).to_track_quat('-Z', 'Y').to_euler(); sc.render.filepath = f'{S}/{name}.png'; bpy.ops.render.render(write_still=True)
def look(o, pre):
    sc, cam = stage([o])
    for n, (a, at, lens) in enumerate((((-1.5, -4.3, 1.3), (0, 0, .87), 46), ((2.0, 3.9, 1.5), (0, 0, .87), 46), ((-.42, -1.05, 1.62), (0, -.03, 1.55), 50))): shot(sc, cam, a, at, lens, f'{pre}_{n}')
def poses(arm, objs, L, pre, dist=4.6, at=(0, -.05, .9), lens=44, w=380, h=460):
    sc, cam = stage(objs, w, h); FP = sc.render.fps
    for n, (clip, t, side) in enumerate(L):
        act = bpy.data.actions[clip]; arm.animation_data.action = act
        if len(act.slots): arm.animation_data.action_slot = act.slots[0]
        sc.frame_set(round(t * FP)); d = [(-.35, -1, .16), (-1, -.3, .12), (.5, .95, .2)][side]; shot(sc, cam, tuple(q + x * dist for q, x in zip(at, d)), at, lens, f'{pre}_{n:02d}')
