// Run: node tests/i18n.test.mjs
// Hindi and Tamil for the text inside a life: every string the life's code can show has an entry in both, each
// entry keeps its holes ({0}, {1}…), and text made at run time is found through its pattern.
import { pathToFileURL, fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const { tx, normKey } = await import(pathToFileURL(root + '/js/i18n/index.js'));
const { lifeKeys, uiKeys } = await import(pathToFileURL(root + '/tools/i18n-keys.mjs'));
const D = { hi: { ...(await import(pathToFileURL(root + '/js/i18n/life.hi.js'))).default, ...(await import(pathToFileURL(root + '/js/i18n/hi.js'))).default },
  ta: { ...(await import(pathToFileURL(root + '/js/i18n/life.ta.js'))).default, ...(await import(pathToFileURL(root + '/js/i18n/ta.js'))).default } };
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };

const keys = await lifeKeys();
const holes = (s) => (s.match(/\{\d+\}/g) || []).sort().join('');
for (const l of ['hi', 'ta']) {
  const missing = keys.filter((k) => !D[l][k]);
  ok(!missing.length, `${l}: all ${keys.length} strings of a life have an entry${missing.length ? ` (missing ${missing.length}: ${missing.slice(0, 5).map((m) => JSON.stringify(m)).join(', ')})` : ''}`);
  const bad = Object.entries(D[l]).filter(([k, v]) => holes(k) !== holes(v));
  ok(!bad.length, `${l}: every entry keeps its holes${bad.length ? ` (${bad.slice(0, 5).map(([k]) => JSON.stringify(k)).join(', ')})` : ''}`);
  const latin = Object.entries(D[l]).filter(([, v]) => !/[ऀ-ॿ஀-௿]/.test(v) && /[a-z]{4}/.test(v.replace(/\{\d+\}/g, '')));
  const ui = [...uiKeys()].filter(([k]) => !D[l][k]);
  ok(!ui.length, `${l}: every t('…') of the interface has an entry${ui.length ? ` (missing ${ui.length}: ${ui.slice(0, 5).map(([k, f]) => `${JSON.stringify(k)} in ${f}`).join(', ')})` : ''}`);
  ok(latin.length < 15, `${l}: entries are in ${l === 'hi' ? 'Devanagari' : 'Tamil script'} (${latin.length} in Latin letters only${latin.length ? `: ${latin.slice(0, 4).map(([k]) => k).join(', ')}` : ''})`);
}

// text made at run time: a whole sentence, one with names in its holes, marks and stops around it, parts joined by ·
const script = { hi: /[ऀ-ॿ]/, ta: /[஀-௿]/ };
for (const l of ['hi', 'ta']) {
  const cases = ['Your life goes on', 'You protected the village from a rakshasa', '+6 punya', '✦ Bow to the Earth', 'Youth · 20 yrs',
    'Krodha overcome by Kshama', 'You had darshan of Vishnu at Brahma muhurta', 'Opening your eyes in Bhurloka…', 'Hunger 40%'];
  for (const s of cases) { const r = tx(s, l); ok(r !== s && script[l].test(r) && !/\{\d\}/.test(r), `${l}: “${s}” → “${r}”`); }
  ok(tx('Life 3 · A forest ashram', l).includes('3'), `${l}: numbers in the holes are kept`);
  // a sentence with its own entry is not taken apart by a short pattern ("{0} at {1}"), marks or no marks
  for (const s of ['○ A guest at the door', 'Reach: be at once at any tirtha where you have had darshan.', 'Sit in tapas at Shiva’s shrine, undisturbed, until the first siddhi comes.']) {
    const r = tx(s, l), want = tx(normKey(s), l); ok(r.includes(want) && !/[A-Za-z]{3}/.test(r), `${l}: “${s}” is found whole → “${r}”`); }
  ok(script[l].test(tx('Shukla Panchami', l)) && !/[A-Za-z]/.test(tx('Shukla Panchami', l)), `${l}: two names side by side → “${tx('Shukla Panchami', l)}”`);
  ok(!/।।|\.\./.test(tx('Rakshasas raid the village of huts. Go there and protect its people.', l)), `${l}: a sentence's stop is not doubled`);
}
ok(tx('Your life goes on', 'en') === 'Your life goes on', 'en: left as it is');
ok(tx('Something the game never says', 'hi') === 'Something the game never says', 'hi: text with no entry stays English');

console.log(fails ? `\n${fails} FAILED` : '\nall passed');
process.exit(fails ? 1 : 0);
