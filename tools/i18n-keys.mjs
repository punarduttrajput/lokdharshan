// The English text inside a life, as keys for js/i18n/life.hi.js and life.ta.js.
// Reads the life's source, takes every string and template literal (a template's ${…} becomes {0}, {1}… in order),
// splits it at HTML tags (each piece is one text node on the page), and normalises it as js/i18n does at run time.
//   node tools/i18n-keys.mjs            → prints the keys as JSON
//   import { lifeKeys } from here       → the same list (tests/i18n.test.mjs checks the dictionaries against it)
//   import { uiKeys } from here         → the t('…') literals of the rest of js/, checked the same way
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { normKey } from '../js/i18n/index.js';

const ROOT = new URL('../', import.meta.url);
export const LIFE_FILES = [
  'js/life/live.js', 'js/life/karma.js', 'js/life/animals.js', 'js/life/astra.js', 'js/life/tithi.js', 'js/life/siddhi.js',
  'js/life/daynight.js', 'js/life/system.js', 'js/life/sites.js', 'js/life/soul.js', 'js/life/monsters.js', 'js/data/janma.js',
  'js/life/merit.js', 'js/life/fx.js', 'js/life/kinds.js', 'js/scene/weather.js',
  'js/life/quests.js', 'js/life/questFish.js', 'js/life/questFire.js', 'js/life/questDove.js', 'js/life/questHerbs.js', 'js/life/questSavitri.js', 'js/life/questLotus.js',
];

// ---- a small tokenizer: enough of JavaScript to find its strings ----
const REGEX_AFTER = /[(,=:[!&|?{};+\-*%<>~^]$|\b(return|typeof|case|in|of|void|delete|throw|new)$/;
export function strings(src) {
  const out = []; let i = 0, prev = '';
  function template() { // at the char after `; returns { text, holes }
    let text = '', holes = 0;
    while (i < src.length) {
      const c = src[i];
      if (c === '\\') { text += src[i + 1]; i += 2; continue; }
      if (c === '`') { i++; return text; }
      if (c === '$' && src[i + 1] === '{') { i += 2; text += `\u0000${holes++}\u0000`; code(1); continue; }
      text += c; i++;
    }
    return text;
  }
  function quoted(q) { let s = ''; while (i < src.length && src[i] !== q) { if (src[i] === '\\') { const n = src[i + 1]; s += n === 'n' ? '\n' : n === 'u' ? String.fromCharCode(parseInt(src.slice(i + 2, i + 6), 16)) : n; i += n === 'u' ? 6 : 2; continue; } s += src[i++]; } i++; return s; }
  function code(depth) { // in a template's ${…} (depth 1): until its closing }; at the top (depth 0): to the end
    const inHole = depth > 0;
    while (i < src.length) {
      const c = src[i];
      if (c === '/' && src[i + 1] === '/') { while (i < src.length && src[i] !== '\n') i++; continue; }
      if (c === '/' && src[i + 1] === '*') { i = src.indexOf('*/', i + 2) + 2; continue; }
      if (c === '\'' || c === '"') { i++; out.push(quoted(c)); prev = 'str'; continue; }
      if (c === '`') { i++; out.push(template()); prev = 'str'; continue; }
      if (c === '/' && REGEX_AFTER.test(prev.trimEnd() || '(')) { // a regex literal
        i++; let cls = false; while (i < src.length) { const d = src[i]; if (d === '\\') { i += 2; continue; } if (d === '[') cls = true; else if (d === ']') cls = false; else if (d === '/' && !cls) break; i++; } i++;
        while (/[a-z]/i.test(src[i])) i++; prev = 'regex'; continue;
      }
      if (c === '{') depth++;
      if (c === '}') { depth--; if (depth === 0 && inHole) { i++; return; } }
      if (!/\s/.test(c)) prev = (prev + c).slice(-12); else prev += ' ';
      i++;
    }
  }
  code(0);
  return out;
}

// what is not text for a person to read
const CODE = /^(#|\.|\/|img\/|url\(|https?:|[a-z]+[-_:][a-z]|data-|--|[a-z]+\.[a-z]+$)/;
const CLASSES = new Set(['after light']); // class names passed as strings (live.js show())
const KEEP_LOWER = new Set(['punya', 'papa', 'arpana', 'pride', 'tapas', 'tejas', 'prana', 'jnana', 'bhakti', 'life', 'lives', 'yrs', 'once']);
function pieces(raw) {
  // HTML tags out; a hole inside a tag goes with the tag
  return raw.split(/<[^>]*>/).map((p) => {
    let n = 0; const map = {};
    const s = p.replace(/\u0000(\d+)\u0000/g, (_, k) => { map[k] ??= n++; return `{${map[k]}}`; });
    return s.replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&');
  });
}
export async function lifeKeys() {
  const keys = new Map();
  for (const f of LIFE_FILES) {
    const src = readFileSync(new URL(f, ROOT), 'utf8');
    for (const raw of strings(src)) for (const p of pieces(raw)) {
      let k = normKey(p);
      // a key that opened on a hole and then lost its lead stays whole ("{0} punya", not "punya")
      if (!/[A-Za-z]/.test(k.replace(/\{\d+\}/g, ''))) continue; // only holes and marks: nothing to translate
      if (/[<>=;]|=>|\$\{|\bfunction\b|\(\)|\w\(/.test(k)) continue; // code or markup
      if (CLASSES.has(k) || CODE.test(k) || /^[a-z][a-zA-Z0-9]*$/.test(k) && !KEEP_LOWER.has(k)) continue; // ids, classes, paths, words used as names
      if (/^[A-Z][a-z]*[A-Z]/.test(k) && !k.includes(' ')) continue; // camelCase
      if (/[ऀ-ॿ]/.test(k) && !/[A-Za-z]{3}/.test(k)) continue; // Sanskrit
      if (/^[0-9a-f]{6}$|^\d+d$|_|\/|^[A-Z]$|^[\w.]+:\w|^[\w-]+\.\w+(\.\w+)*$|, a\./.test(k)) continue; // colours, animation clips, paths, keys, ids
      // a hole's numbering starts at 0 in each key
      const seen = {}; let n = 0; k = k.replace(/\{(\d+)\}/g, (_, d) => `{${seen[d] ??= n++}}`);
      if (!keys.has(k)) keys.set(k, f);
    }
  }
  for (const k of await dataKeys()) if (!keys.has(k)) keys.set(k, 'data');
  return [...keys.keys()].sort();
}
// the interface outside a life: every literal passed to t('…') in js/ (the dictionaries themselves aside), looked up
// whole as t() does, so each needs an entry of its own in hi.js / ta.js (or the life's dictionaries)
export function uiKeys() {
  const walk = (d) => readdirSync(new URL(d, ROOT), { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(`${d}${e.name}/`) : e.name.endsWith('.js') ? [d + e.name] : []));
  const keys = new Map();
  for (const f of walk('js/').filter((f) => !f.startsWith('js/i18n/'))) {
    for (const m of readFileSync(new URL(f, ROOT), 'utf8').matchAll(/(?<![\w.$])t\(\s*(['"])((?:\\.|(?!\1).)*)\1/g)) {
      const k = m[2].replace(/\\(.)/g, '$1'); if (/[A-Za-z]/.test(k) && !keys.has(k)) keys.set(k, f);
    }
  }
  return keys; // key → the first file that uses it
}

// the names that fill a sentence's holes (a devata, a world, an inner enemy and its virtue), and the narakas the
// court names, from the data files the life reads
async function dataKeys() {
  const [{ DEVATAS }, { LOKAS }, { RIPUS }, { NARAKAS }] = await Promise.all(['devatas', 'lokas', 'ripus', 'worlds'].map((f) => import(new URL(`js/data/${f}.js`, ROOT))));
  const out = [];
  for (const d of DEVATAS || []) out.push(d.name);
  for (const l of LOKAS || []) out.push(l.name);
  for (const r of RIPUS || []) out.push(r.name, r.meaning, r.virtue, r.virtueMeaning);
  for (const n of NARAKAS || []) out.push(n.name, n.meaning, n.deed);
  // the places of the worlds a life walks: their titles (the ledger and the strip name them; their texts stay English)
  const { worldFor } = await import(new URL('js/data/worlds.js', ROOT));
  for (const id of ['bhur', 'bhuvar', 'sutala', 'patala', 'vaikuntha', 'satya']) for (const s of worldFor(id)?.stations || []) out.push(s.title);
  return out.filter(Boolean).map(normKey).filter((k) => /[A-Za-z]/.test(k));
}

if (process.argv[1] === fileURLToPath(import.meta.url)) console.log(JSON.stringify(await lifeKeys(), null, 1));
