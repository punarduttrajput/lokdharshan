// The interface in English, Hindi or Tamil. Strings are looked up by their English text, so a string with no
// translation yet simply stays English. Content (station texts, devata pages) is English for now; only the
// interface, the guide's lines, the enemy instructions and the calendar are translated.
// The Hindi and Tamil files are drafts that need a native speaker's review before they are final.
// The text inside a life (js/life, js/data/janma.js) is translated as it reaches the page: watchText() looks each
// text node up by its English text (tx), so that code stays English and the server's copy of the rules is untouched.
import hi from './hi.js';
import ta from './ta.js';
import lifeHi from './life.hi.js';
import lifeTa from './life.ta.js';

const KEY = 'lokdharshan.lang';
// the interface's own entries win over the life's where both have a string
const DICT = { hi: { ...lifeHi, ...hi }, ta: { ...lifeTa, ...ta } };
export const LANGS = [['en', 'English'], ['hi', 'हिन्दी'], ['ta', 'தமிழ்']];
export const lang = () => { try { const l = localStorage.getItem(KEY); return DICT[l] ? l : 'en'; } catch { return 'en'; } };

// t('Opens at {n} punya', { n: 250 }); names passed in vars are translated too, where the dictionary has them
export function t(s, vars) {
  const d = DICT[lang()], out = (d && d[s]) || s;
  return vars ? out.replace(/\{(\w+)\}/g, (_, k) => { const v = vars[k]; return v == null ? '' : typeof v === 'string' && d?.[v] ? d[v] : v; }) : out;
}

// ---- text made at run time: looked up whole, or by a pattern with {0}, {1}… in it ----
// A key is the English text with its leading marks (✦ ‹ + ×) and closing stops taken off; tools/i18n-keys.mjs makes
// the list of keys from the code with this same function, so the two agree.
const LEAD = /^[^\p{L}\p{N}{]+/u, TRAIL = /[\s.,:;…!?]+$/u;
// (a key hint at the end, "Strike (F)", stays as it is)
export const normKey = (s) => s.replace(/\s+/g, ' ').trim().replace(LEAD, '').replace(TRAIL, '').replace(/\s*\([A-Z0-9–-]{1,5}\)$/, '').replace(TRAIL, '');
const PAT = {}, MEMO = {};
function patterns(l) {
  return (PAT[l] ||= Object.keys(DICT[l]).filter((k) => /\{\d+\}/.test(k)).map((k) => {
    const names = []; const re = k.split(/(\{\d+\})/).map((p) => { const m = p.match(/^\{(\d+)\}$/); if (m) { names.push(m[1]); return '(.+?)'; } return p.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'); }).join('');
    // a pattern with little of its own text ("{0} at {1}") may only take short pieces, so it cannot swallow a sentence
    const own = k.replace(/\{\d+\}/g, '').replace(/[^A-Za-z]/g, '').length;
    return { re: new RegExp(`^${re}$`, 'su'), names, to: DICT[l][k], weight: k.replace(/\{\d+\}/g, '').length, max: own < 8 ? 24 : Infinity };
  }).sort((a, b) => b.weight - a.weight));
}
// a whole string, as it is: (a name may come lowercased into a sentence: "a rakshasa")
function exact(s, d) { if (d[s]) return d[s]; const up = s[0].toUpperCase() + s.slice(1); return up !== s && d[up] ? d[up] : null; }
function core(s, l, depth) {
  const d = DICT[l], hit = exact(s, d); if (hit) return hit;
  if (depth > 3) return null;
  for (const p of patterns(l)) { const m = s.match(p.re); if (m && m.slice(1).every((v) => v.length <= p.max)) return p.to.replace(/\{(\d+)\}/g, (_, n) => { const v = m[p.names.indexOf(n) + 1]; return v == null ? '' : tx(v, l, depth + 1); }); }
  if (s.includes(' · ')) { const parts = s.split(' · '); if (parts.length > 1) { const out = parts.map((x) => tx(x, l, depth + 1)); if (out.some((x, i) => x !== parts[i])) return out.join(' · '); } }
  // a few names side by side ("Shukla Panchami"), each known
  const w = s.split(' '); if (w.length > 1 && w.length <= 3) { const out = w.map((x) => exact(x, d)); if (out.every(Boolean)) return out.join(' '); }
  return null;
}
// tx('You protected the village from a rakshasa') → the same sentence in the chosen language, or as it was
export function tx(s, l = lang(), depth = 0) {
  if (l === 'en' || !DICT[l] || typeof s !== 'string' || !/[A-Za-z]/.test(s)) return s;
  if (depth === 0 && /[ऀ-ॿ஀-௿]/.test(s)) return s; // already in Hindi or Tamil
  const memo = (MEMO[l] ||= new Map()); if (depth === 0 && memo.has(s)) return memo.get(s);
  const lead = s.match(/^\s*/)[0], trail = s.match(/\s*$/)[0], body = s.trim();
  // whole, then without its marks and stops; a pattern is tried only after both have no entry of their own
  const k = normKey(body), d = DICT[l];
  const wrap = (r) => { const i = body.indexOf(k); let after = body.slice(i + k.length); if (/[।.]$/.test(r)) after = after.replace(/^\./, ''); else if (l === 'hi') after = after.replace(/^\./, '।'); return body.slice(0, i) + r + after; };
  let out = exact(body, d) ?? (k && k !== body && body.includes(k) && exact(k, d) != null ? wrap(exact(k, d)) : null);
  if (out == null) out = core(body, l, depth);
  if (out == null && k && k !== body && body.includes(k)) { const r = core(k, l, depth); if (r != null) out = wrap(r); }
  // a title cut short with … ("Mount Meru, the golden axis of t…"): the one entry it begins, cut as short
  if (out == null && body.endsWith('…') && k.length >= 12) {
    const full = Object.keys(d).filter((x) => x.startsWith(k)); if (full.length === 1) { const r = d[full[0]]; out = r.length > k.length + 2 ? `${r.slice(0, k.length).trimEnd()}…` : r; }
  }
  if (out == null) { out = body; if (depth === 0 && MISSED.size < 500) MISSED.add(body); } // (a sample is enough to find the gaps)
  out = lead + out + trail;
  if (depth === 0) { if (memo.size > 4000) memo.clear(); memo.set(s, out); }
  return out;
}
// what was shown in English for want of an entry (for finding gaps: window.__i18nMissed in the console)
const MISSED = new Set();
if (typeof window !== 'undefined') window.__i18nMissed = MISSED;

// the page is watched while a language other than English is chosen: new text, and changed text, is put through tx.
// Sanskrit (lang="sa", .sa, .dev), code, fields and anything the views translate themselves (data-i18n) are left alone.
const SKIP = 'script,style,noscript,textarea,input,code,kbd,[lang="sa"],.sa,.dev,[data-i18n],[data-noi18n]';
const ATTRS = ['title', 'aria-label', 'placeholder'];
// what was written in place of each text and attribute, and the English it was made from, so a change of language
// starts again from the English (labels that stay on the page, like the Brahmanda's, would otherwise keep the old one)
const wrote = new WeakMap(), src = new WeakMap(), aWrote = new WeakMap(), aSrc = new WeakMap();
function fixAttr(el, a) {
  const v = el.getAttribute(a); if (!v || !/[A-Za-z]/.test(v) || aWrote.get(el)?.[a] === v) return;
  const out = tx(v); if (out === v) return;
  aSrc.set(el, { ...aSrc.get(el), [a]: v }); aWrote.set(el, { ...aWrote.get(el), [a]: out }); el.setAttribute(a, out);
}
function fix(node) {
  if (node.nodeType === 3) {
    const p = node.parentElement; if (!p || p.closest(SKIP)) return;
    const v = node.data; if (wrote.get(node) === v || !/[A-Za-z]/.test(v)) return;
    const out = tx(v); wrote.set(node, out); if (out !== v) { src.set(node, v); node.data = out; } else src.delete(node);
  } else if (node.nodeType === 1) {
    if (node.closest(SKIP)) return;
    ATTRS.forEach((a) => fixAttr(node, a));
    const it = document.createTreeWalker(node, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
    for (let n = it.nextNode(); n; n = it.nextNode()) { if (n.nodeType === 3) fix(n); else if (!n.matches(SKIP)) ATTRS.forEach((a) => fixAttr(n, a)); }
  }
}
// a change of language: everything translated goes back to its English (where the page has not changed it since),
// then, unless the choice is English, into the new language
function refresh(root = document.body) {
  const en = lang() === 'en', it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT);
  for (let n = it.nextNode(); n; n = it.nextNode()) {
    if (n.nodeType === 3) {
      const eng = src.get(n); if (eng != null && wrote.get(n) === n.data) n.data = eng;
      src.delete(n); wrote.delete(n); if (!en) fix(n);
    } else {
      const s = aSrc.get(n), w = aWrote.get(n); aSrc.delete(n); aWrote.delete(n);
      if (s) for (const a in s) if (w?.[a] === n.getAttribute(a)) n.setAttribute(a, s[a]);
      if (!en && !n.closest(SKIP)) ATTRS.forEach((a) => fixAttr(n, a));
    }
  }
}
let watcher = null;
export function watchText(root = document.body) {
  if (watcher || typeof MutationObserver === 'undefined') return;
  watcher = new MutationObserver((list) => {
    if (lang() === 'en') return;
    for (const m of list) {
      if (m.type === 'characterData') fix(m.target);
      else if (m.type === 'attributes') { if (!m.target.closest(SKIP)) fixAttr(m.target, m.attributeName); }
      else m.addedNodes.forEach(fix);
    }
  });
  watcher.root = root;
  watcher.observe(root, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  if (lang() !== 'en') fix(root);
}

export function setLang(l) {
  try { localStorage.setItem(KEY, l); } catch { /* lasts this visit */ }
  applyLang();
  if (watcher) refresh(watcher.root);
}
export const nextLang = () => LANGS[(LANGS.findIndex(([k]) => k === lang()) + 1) % LANGS.length][0];
export const langName = (l = lang()) => LANGS.find(([k]) => k === l)[1];

// the voice for the chosen language: hi-IN and ta-IN exist on Android and Windows; English (India) otherwise
export const speechLang = () => ({ hi: 'hi-IN', ta: 'ta-IN' }[lang()] || 'en-IN');
export function voiceFor(code = speechLang()) {
  if (!('speechSynthesis' in window)) return null;
  const v = speechSynthesis.getVoices(), base = code.slice(0, 2);
  return v.find((x) => x.lang.replace('_', '-').toLowerCase() === code.toLowerCase()) || v.find((x) => x.lang.toLowerCase().startsWith(base)) || null;
}

// the page outside the views: <html lang>, the top bar and the search box, and the fonts for the script
const FONTS = { ta: 'family=Arima:wght@400;500;600;700&family=Tiro+Tamil:ital@0;1' }; // (Hindi is written in the page's own faces, which carry Devanagari)
export function applyLang() {
  const l = lang();
  document.documentElement.lang = l;
  if (FONTS[l] && !document.getElementById('font-' + l)) {
    const link = document.createElement('link'); link.id = 'font-' + l; link.rel = 'stylesheet';
    link.href = `https://fonts.googleapis.com/css2?${FONTS[l]}&display=swap`; document.head.appendChild(link);
  }
  document.querySelectorAll('[data-i18n]').forEach((el) => { el.dataset.i18n ||= el.textContent.trim(); el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-ph]').forEach((el) => { el.dataset.i18nPh ||= el.placeholder; el.placeholder = t(el.dataset.i18nPh); });
  document.querySelectorAll('[data-i18n-label]').forEach((el) => { el.dataset.i18nLabel ||= el.getAttribute('aria-label'); el.setAttribute('aria-label', t(el.dataset.i18nLabel)); });
}
