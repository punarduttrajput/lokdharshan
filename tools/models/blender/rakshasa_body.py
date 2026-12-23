# The rakshasa's own body, from MPFB (CC0): as muscular and heavy as it goes. rakshasa_mesh.py turns it into him.
import bpy, sys, json
S = sys.argv[sys.argv.index('--') + 1]
bpy.ops.object.select_all(action='SELECT'); bpy.ops.object.delete()
from bl_ext.user_default.mpfb.services.humanservice import HumanService
from bl_ext.user_default.mpfb.services.targetservice import TargetService
macro = TargetService.get_default_macro_info_dict()
macro.update(gender=1.0, age=0.62, muscle=1.0, weight=0.72, proportions=0.55, height=0.55, race=dict(asian=0.35, caucasian=0.45, african=0.2))
ob = HumanService.create_human(macro_detail_dict=macro)
rig = HumanService.add_builtin_rig(ob, 'game_engine')
bpy.context.view_layer.update()
print('RESULT object', ob.name, 'verts', len(ob.data.vertices), 'polys', len(ob.data.polygons), 'dims', [round(v, 3) for v in ob.dimensions], 'mods', [(m.name, m.type) for m in ob.modifiers])
bones = {b.name for b in rig.data.bones}
cnt = {g.index: 0 for g in ob.vertex_groups}
for v in ob.data.vertices:
    for g in v.groups: cnt[g.group] += g.weight > 0
print('RESULT helper groups', {g.name: cnt[g.index] for g in ob.vertex_groups if g.name not in bones and not g.name.startswith('joint-')})
print('RESULT bones', json.dumps({b.name: [b.parent.name if b.parent else None, [round(c, 3) for c in rig.matrix_world @ b.head_local], [round(c, 3) for c in rig.matrix_world @ b.tail_local]] for b in rig.data.bones}))
print('RESULT uv', [u.name for u in ob.data.uv_layers], 'materials', [m.name for m in ob.data.materials], 'shapekeys', len(ob.data.shape_keys.key_blocks) if ob.data.shape_keys else 0)
bpy.ops.wm.save_as_mainfile(filepath=S + '/rak_body.blend')
