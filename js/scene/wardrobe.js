// The wardrobe: a panel beside the yatri where the player chooses who walks (the hero, the sage, a man, a woman), what
// the hero wears, his colours, and the astra in his hand. What is chosen is put on at once and kept (hero.js attire).
// Used by the free walks (main.js) and by a life (js/life/live.js). B opens and closes it; R takes up the next astra.
import { attire, WARDROBE, WEAPONS } from './hero.js';
import { t } from '../i18n/index.js';

const NAMES = {
  hero: 'Hero', sage: 'Sage', man: 'Man', woman: 'Woman',
  none: 'None', talwar: 'Talwar', dhanush: 'Dhanush', chakra: 'Chakra', bhala: 'Bhala', gada: 'Gada', trishul: 'Trishul',
  dhoti: 'Long dhoti', veer: 'Warrior dhoti', uttariya: 'Uttariya', kurta: 'Kurta', kavach: 'Kavach',
  shikha: 'Topknot', jata: 'Jata', pagri: 'Pagri', mukut: 'Mukut', janeu: 'Sacred thread', mala: 'Rudraksha mala', gold: 'Gold ornaments', beard: 'Beard',
  meditate: 'Meditation', tapas: 'Arms raised in tapas',
};
const SHADES = { cloth: ['#ece0c4', '#e8a02c', '#d4601c', '#a81e30', '#2c5a9c', '#2e6e4a', '#4a2c60', '#2a2622'], trim: ['#c8641e', '#d8a83a', '#8e1c2c', '#1f3f7a', '#1e5a40', '#f0e6d0'], skin: ['#e0b088', '#b87c50', '#8a5a3c', '#5e3a26', '#4a6fa5'] };
const typing = () => /input|textarea|select/i.test(document.activeElement?.tagName);

// pilgrim: the yatri (yatri.js); hold(on): the world waits while a life's player dresses; onKind(k): who walks has changed;
// camera: on a phone, where the panel covers the lower half, the view is lifted so that the yatri stands above it
export function createWardrobe(parent, pilgrim, { hold = null, onKind = null, camera = null } = {}) {
  const el = document.createElement('section'); el.className = 'wardrobe'; el.hidden = true; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', t('Attire')); parent.appendChild(el);
  let last = null;
  const chip = (row, v, on, multi) => `<button type="button" data-wr="${row}" data-v="${v}" aria-pressed="${on}">${t(NAMES[v])}</button>`;
  const row = (title, body) => `<div class="wr-row"><b>${title}</b><div>${body}</div></div>`;
  const shades = (k, now) => SHADES[k].map((c) => `<button type="button" class="wr-dot" style="--c:${c}" data-wr="${k}" data-v="${c}" aria-label="${c}" aria-pressed="${c === now}"></button>`).join('') + `<label class="wr-dot wr-any" title="${t('Any colour')}"><input type="color" data-any="${k}" value="${now}" aria-label="${t('Any colour')}"></label>`;
  function draw() {
    const a = attire(), kind = pilgrim.choice(), hero = kind === 'hero', at = document.activeElement?.dataset, back = el.contains(document.activeElement) && at?.wr ? [at.wr, at.v] : null, top = el.scrollTop;
    el.innerHTML = `<header><h2>${t('Attire')}</h2><button type="button" class="wr-x" data-wrx aria-label="${t('Close')}">×</button></header>`
      + row(t('Walk as'), ['hero', 'sage', 'man', 'woman'].map((k) => chip('kind', k, k === kind)).join(''))
      + (hero ? row(t('Astra in hand'), WEAPONS.map((k) => chip('hold', k, k === a.hold)).join(''))
        + row(t('Below the waist'), WARDROBE.lower.map((k) => chip('lower', k, k === a.lower)).join(''))
        + row(t('Above the waist'), WARDROBE.upper.map((k) => chip('upper', k, k === a.upper)).join(''))
        + row(t('Head'), WARDROBE.head.map((k) => chip('head', k, k === a.head)).join(''))
        + row(t('Ornaments'), WARDROBE.acc.map((k) => chip('acc', k, a.acc.includes(k))).join(''))
        + row(t('Cloth'), shades('cloth', a.cloth)) + row(t('Border'), shades('trim', a.trim)) + row(t('Skin'), shades('skin', a.skin))
        + row(t('Seat in tapas'), ['meditate', 'tapas'].map((k) => chip('pose', k, k === a.pose)).join('')) : `<p>${t('Clothes and astras are the hero’s to change.')}</p>`);
    el.scrollTop = top; if (back) el.querySelector(`[data-wr="${back[0]}"][data-v="${back[1]}"]`)?.focus({ preventScroll: true });
  }
  function set(k, v) {
    if (k === 'kind') { pilgrim.setKind(v); onKind?.(v); draw(); return; }
    const a = attire(); if (k === 'acc') a.acc = a.acc.includes(v) ? a.acc.filter((x) => x !== v) : [...a.acc, v]; else a[k] = v;
    pilgrim.wear(a); draw(); if (k === 'hold' && !el.hidden) pilgrim.blow({ quick: false }); // (shown in use, once)
  }
  const lift = (on) => { if (!camera) return; if (on && matchMedia('(max-width: 640px) and (orientation: portrait)').matches) camera.setViewOffset(1, 1, 0, 0.24, 1, 1); else if (camera.view?.enabled) camera.clearViewOffset(); };
  function open(on = el.hidden) { if (on !== el.hidden) return; if (on) { last = document.activeElement; draw(); } el.hidden = !on; hold?.(on); lift(on); document.body.classList.toggle('dressing', on); if (on) el.querySelector('.wr-x').focus({ preventScroll: true }); else last?.focus?.({ preventScroll: true }); }
  el.addEventListener('click', (e) => { e.stopPropagation(); if (e.target.closest('[data-wrx]')) { open(false); return; } const b = e.target.closest('[data-wr]'); if (b) set(b.dataset.wr, b.dataset.v); });
  el.addEventListener('input', (e) => { const k = e.target.dataset?.any; if (k) { const a = attire(); a[k] = e.target.value; pilgrim.wear(a); } });
  el.addEventListener('change', (e) => { if (e.target.dataset?.any) draw(); });
  const onKey = (e) => {
    if (e.repeat || e.ctrlKey || e.metaKey || e.altKey) return;
    if (!el.hidden && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); open(false); return; }
    if (typing()) return;
    if (e.code === 'KeyB') open();
    else if (e.code === 'KeyR' && pilgrim.hero()) { const a = attire(); a.hold = WEAPONS[(WEAPONS.indexOf(a.hold) + 1) % WEAPONS.length]; pilgrim.wear(a); if (!el.hidden) draw(); }
  };
  addEventListener('keydown', onKey, true);
  return { open, get shown() { return !el.hidden; }, dispose() { removeEventListener('keydown', onKey, true); document.body.classList.remove('dressing'); if (!el.hidden) { hold?.(false); lift(false); } el.remove(); } };
}
