# Turns a picture into a textured 3D model with TRELLIS (MIT; the Space trellis-community/TRELLIS on Hugging Face),
# through Gradio's queue API in one session: start_session -> preprocess_image -> generate_and_extract_glb, then
# downloads the GLB as <out dir>/<picture name>_trellis.glb.
#   python -I tools/models/trellis.py tools/models/ref/nandi.webp tools/models/ref
# The Space runs on shared free GPUs: without an account the daily allowance is small. With a Hugging Face access
# token in the environment (HF_TOKEN, a read-only token is enough) it uses that account's larger allowance. The token
# is only sent to the Space, in the Authorization header, and is never written anywhere.
import json, sys, time, uuid, urllib.request, mimetypes, os

B = 'https://trellis-community-trellis.hf.space/gradio_api'
UA = {'User-Agent': 'lokdharshan-asset-tool', **({'Authorization': 'Bearer ' + os.environ['HF_TOKEN']} if os.environ.get('HF_TOKEN') else {})}
SH = uuid.uuid4().hex[:11]
img, out = sys.argv[1], sys.argv[2]

def post(path, body, ctype='application/json'):
    req = urllib.request.Request(B + path, data=body, headers={**UA, 'Content-Type': ctype}, method='POST')
    with urllib.request.urlopen(req, timeout=120) as r: return json.loads(r.read())

def upload(p):
    bnd = uuid.uuid4().hex
    data = open(p, 'rb').read()
    body = (f'--{bnd}\r\nContent-Disposition: form-data; name="files"; filename="{os.path.basename(p)}"\r\n'
            f'Content-Type: {mimetypes.guess_type(p)[0] or "image/png"}\r\n\r\n').encode() + data + f'\r\n--{bnd}--\r\n'.encode()
    return post('/upload', body, f'multipart/form-data; boundary={bnd}')[0]

def run(fn, data, trigger):
    j = post('/queue/join', json.dumps({'data': data, 'event_data': None, 'fn_index': fn, 'trigger_id': trigger, 'session_hash': SH}).encode())
    eid = j['event_id']
    req = urllib.request.Request(f'{B}/queue/data?session_hash={SH}', headers=UA)
    with urllib.request.urlopen(req, timeout=900) as r:
        for raw in r:
            line = raw.decode('utf8', 'replace').strip()
            if not line.startswith('data:'): continue
            m = json.loads(line[5:])
            if m.get('event_id') not in (None, eid): continue
            msg = m.get('msg')
            if msg in ('estimation', 'process_starts'): print(fn, msg, m.get('rank', ''), flush=True)
            if msg == 'process_completed':
                if not m.get('success'): raise SystemExit(f'fn {fn} failed: {json.dumps(m.get("output"))[:600]}')
                return m['output']['data']

run(4, [], 0)
path = upload(img)
f = {'path': path, 'url': f'{B}/file={path}', 'meta': {'_type': 'gradio.FileData'}, 'orig_name': os.path.basename(img), 'mime_type': mimetypes.guess_type(img)[0] or 'image/png'}
pre = run(8, [f], 6)[0]
print('preprocessed', json.dumps(pre)[:160], flush=True)
t0 = time.time()
res = run(11, [pre, [], False, 1234, 7.5, 12, 3.0, 12, 'stochastic', 0.95, 1024], None)
print('generated in', round(time.time() - t0), 's', flush=True)
glb = next((x for x in res if isinstance(x, dict) and str(x.get('path', '')).endswith('.glb')), None) or res[-1]
url = glb.get('url') or f"{B}/file={glb['path']}"
with urllib.request.urlopen(urllib.request.Request(url, headers=UA), timeout=300) as r: buf = r.read()
open(os.path.join(out, os.path.splitext(os.path.basename(img))[0] + '_trellis.glb'), 'wb').write(buf)
print('saved', len(buf), 'bytes')
