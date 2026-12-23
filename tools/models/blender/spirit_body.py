# The bodies of the bhuta, the vetala, the chhayagraha and the yaksha, from MPFB (CC0); spirit_mesh.py and yaksha_mesh.py
# turn each into what it is.
# blender --background --python spirit_body.py -- <work folder> <bhuta|vetala|chhaya|yaksha>
import sys, os
KIND = sys.argv[sys.argv.index('--') + 2]
LOOK = {'bhuta': dict(gender=1.0, age=.62, muscle=.18, weight=.02, proportions=.42, height=.50), 'vetala': dict(gender=1.0, age=.82, muscle=.42, weight=0., proportions=.40, height=.62), 'chhaya': dict(gender=0., age=.50, muscle=.78, weight=.45, proportions=.55, height=.60), 'yaksha': dict(gender=1.0, age=.60, muscle=.62, weight=.96, proportions=.55, height=.55)}[KIND]
src = open(os.path.dirname(os.path.abspath(__file__)) + '/rakshasa_body.py', encoding='utf8').read(); a = src.index('macro.update('); b = src.index('\n', a)
exec(src[:a] + 'macro.update(race=dict(asian=.35, caucasian=.35, african=.3), **LOOK)' + src[b:].replace('/rak_body.blend', f'/{KIND}_body.blend'))
