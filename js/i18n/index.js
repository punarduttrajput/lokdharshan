// The interface in English, Hindi or Tamil. Strings are looked up by their English text, so a string with no
// translation yet simply stays English. Content (station texts, devata pages) is English for now; only the
// interface, the guide's lines, the enemy instructions and the calendar are translated.
// The Hindi and Tamil files are drafts that need a native speaker's review before they are final.
import hi from './hi.js';
import ta from './ta.js';

const KEY = 'lokdharshan.lang';
const DICT = { hi, ta };
export const LANGS = [['en', 'English'], ['hi', 'हिन्दी'], ['ta', 'தமிழ்']];
export const lang = () => { try { const l = localStorage.getItem(KEY); return DICT[l] ? l : 'en'; } catch { return 'en'; } };

// t('Opens at {n} punya', { n: 250 }); names passed in vars are translated too, where the dictionary has them
export function t(s, vars) {
  const d = DICT[lang()], out = (d && d[s]) || s;
  return vars ? out.replace(/\{(\w+)\}/g, (_, k) => { const v = vars[k]; return v == null ? '' : typeof v === 'string' && d?.[v] ? d[v] : v; }) : out;
}

export function setLang(l) {
  try { localStorage.setItem(KEY, l); } catch { /* lasts this visit */ }
  applyLang();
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
const FONTS = { hi: 'family=Noto+Sans+Devanagari:wght@400;500;600', ta: 'family=Noto+Sans+Tamil:wght@400;500;600&family=Noto+Serif+Tamil:wght@500;600' };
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
