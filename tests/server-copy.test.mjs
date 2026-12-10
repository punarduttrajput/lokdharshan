// Run: node tests/server-copy.test.mjs
// The judge and birth functions are deployed with a trimmed copy of js/data/janma.js (supabase/deploy/js/data/janma.js,
// uploaded at the path js/data/janma.js). It must say exactly what the game's own file says about every choice.
import { pathToFileURL, fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const real = await import(pathToFileURL(root + '/js/data/janma.js')), copy = await import(pathToFileURL(root + '/supabase/deploy/js/data/janma.js'));
let bad = 0; const eq = (a, b, m) => { if (JSON.stringify(a ?? null) !== JSON.stringify(b ?? null)) { bad++; console.log('FAIL', m, JSON.stringify(a), '≠', JSON.stringify(b)); } };
eq(real.SITUATIONS.map((s) => s.id), copy.SITUATIONS.map((s) => s.id), 'situation ids');
for (const S of real.SITUATIONS) { const C = copy.SITUATIONS.find((x) => x.id === S.id); eq(S.options.length, C?.options.length, `${S.id}: options`); S.options.forEach((o, k) => { for (const f of ['g', 'tags', 'wrong', 'ripu', 'note']) eq(o[f], C?.options[k]?.[f], `${S.id}#${k}.${f}`); }); }
eq(real.YAKSHA.map((q) => [q.id, q.a[0]]), copy.YAKSHA.map((q) => [q.id, q.a[0]]), 'the yaksha’s questions');
eq(real.LAST.options.map((o) => [o.id, o.ripu]), copy.LAST.options.map((o) => [o.id, o.ripu]), 'last thoughts');
eq(Object.entries(real.ENDINGS).map(([k, v]) => [k, !!v.returns]), Object.entries(copy.ENDINGS).map(([k, v]) => [k, !!v.returns]), 'endings');
console.log(bad ? `FAIL ${bad} differences: update supabase/deploy/js/data/janma.js and redeploy` : 'ok   the server copy of janma.js matches the game');
process.exit(bad ? 1 : 0);
