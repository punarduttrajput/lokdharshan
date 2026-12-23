# The bodies of Savitri and of Yama, from MPFB (CC0); savitri_mesh.py and yama_mesh.py dress them.
# blender --background --python savitri_body.py -- <work folder> <savitri|yama>
import sys, os
KIND = sys.argv[sys.argv.index('--') + 2]
LOOK = {'savitri': dict(gender=0., age=.50, muscle=.45, weight=.50, proportions=.68, height=.52), 'yama': dict(gender=1.0, age=.60, muscle=.84, weight=.62, proportions=.60, height=.58)}[KIND]
src = open(os.path.dirname(os.path.abspath(__file__)) + '/rakshasa_body.py', encoding='utf8').read(); a = src.index('macro.update('); b = src.index('\n', a)
exec(src[:a] + 'macro.update(race=dict(asian=.40, caucasian=.45, african=.15), **LOOK)' + src[b:].replace('/rak_body.blend', f'/{KIND}_body.blend'))
