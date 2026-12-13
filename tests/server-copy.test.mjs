// Run: node tests/server-copy.test.mjs
// The judge and birth functions are deployed with trimmed copies of js/data/janma.js, worlds.js and ripus.js
// (supabase/deploy/js/data/*.js, written by supabase/deploy/build.mjs and uploaded at the paths js/data/*.js). They
// must say exactly what the game's own files say about everything the judge reads.
import { readFileSync } from 'node:fs';
import { pathToFileURL, fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const imp = (p) => import(pathToFileURL(root + p));
const real = await imp('/js/data/janma.js'), copy = await imp('/supabase/deploy/js/data/janma.js');
let bad = 0; const eq = (a, b, m) => { if (JSON.stringify(a ?? null) !== JSON.stringify(b ?? null)) { bad++; console.log('FAIL', m, JSON.stringify(a), '≠', JSON.stringify(b)); } };
eq(real.SITUATIONS.map((s) => s.id), copy.SITUATIONS.map((s) => s.id), 'situation ids');
// (text too: the judge matches the oldest lives' choices by it)
for (const S of real.SITUATIONS) { const C = copy.SITUATIONS.find((x) => x.id === S.id); eq(S.options.length, C?.options.length, `${S.id}: options`); S.options.forEach((o, k) => { for (const f of ['text', 'g', 'tags', 'wrong', 'ripu', 'note']) eq(o[f], C?.options[k]?.[f], `${S.id}#${k}.${f}`); }); }
eq(real.YAKSHA.map((q) => [q.id, q.a[0]]), copy.YAKSHA.map((q) => [q.id, q.a[0]]), 'the yaksha’s questions');
eq(real.LAST.options.map((o) => [o.id, o.ripu]), copy.LAST.options.map((o) => [o.id, o.ripu]), 'last thoughts');
eq(Object.entries(real.ENDINGS).map(([k, v]) => [k, !!v.returns]), Object.entries(copy.ENDINGS).map(([k, v]) => [k, !!v.returns]), 'endings');

// the worlds a life walks: the shrines (darshan) and places the judge accepts
const { WALKED } = await imp('/js/life/judge.js');
const rw = await imp('/js/data/worlds.js'), cw = await imp('/supabase/deploy/js/data/worlds.js');
for (const id of WALKED) { const R = rw.worldFor(id), C = cw.worldFor(id); eq(R?.name, C?.name, `${id}: name`); eq(R?.stations.map((s) => [s.id, s.kind, s.title]), C?.stations.map((s) => [s.id, s.kind, s.title]), `${id}: stations`); }
// the inner enemies (overcome)
const rr = await imp('/js/data/ripus.js'), cr = await imp('/supabase/deploy/js/data/ripus.js');
eq(rr.RIPUS.map((r) => [r.id, r.name, r.virtue]), cr.RIPUS.map((r) => [r.id, r.name, r.virtue]), 'ripus');

// and the files are what the build writes now
const { copies } = await imp('/supabase/deploy/build.mjs');
for (const [f, src] of Object.entries(await copies())) eq(readFileSync(root + '/supabase/deploy/js/data/' + f, 'utf8').replace(/\r\n/g, '\n'), src, `supabase/deploy/js/data/${f} is not what build.mjs writes`);
console.log(bad ? `FAIL ${bad} differences: run node supabase/deploy/build.mjs and redeploy both functions` : 'ok   the server copies of janma.js, worlds.js and ripus.js match the game');
process.exit(bad ? 1 : 0);
