// Lila: the page of small 3D games, and the full-screen stage they play in. The scenes live in
// js/scene/lila.js and load (with Three.js) only when a game is opened.
import { esc } from '../views/pages.js';
import * as yatra from './yatra.js';
import { titleCard } from '../views/titleCard.js';

const PUNYA = 15;
export const GAMES = [
  { id: 'meru', title: 'Meru pradakshina', sa: 'मेरु प्रदक्षिणा', line: 'Walk three circuits around Mount Meru, keeping it on your right, and light the lamps along the path.', how: 'Tap Walk to set out, or hold the → key.' },
  { id: 'dhruva', title: 'Dhruva darshan', sa: 'ध्रुव दर्शन', line: 'The night sky wheels around one star that never moves. Find it.', how: 'Drag to look around and tap a star, or use the arrow keys and Enter.' },
  { id: 'brahmanda', title: 'Build the Brahmanda', sa: 'ब्रह्माण्ड', line: 'The worlds have come loose. Set each back on the axis of Meru, upward from our earth and then downward.', how: 'Tap the world that comes next, or Tab to it and press Enter.' },
];

export function lilaView() {
  return `<div class="page fade-in lila-page">
    ${yatra.tabs('lila')}
    <header class="page-head"><p class="kicker">Lila · divine play</p><h1>Lila</h1>
      <p>Three small journeys in 3D. There is no score to beat and no clock: each asks only for a little attention, and the first time you complete one it adds ${PUNYA} punya.</p></header>
    <div class="lila-cards">${GAMES.map((g) => { const done = yatra.knows('l:' + g.id);
      return `<article class="lila-card ${done ? 'done' : ''}" data-game="${g.id}"><div class="lc-art" aria-hidden="true">${ART[g.id]}</div>
        <div class="lc-body"><div class="sa">${g.sa}</div><h2>${esc(g.title)}</h2><p>${esc(g.line)}</p><small class="muted">${esc(g.how)}</small>
        <div class="row"><button class="btn gold" data-lila="${g.id}">${done ? 'Play again' : 'Begin'}</button>${done ? '<span class="chip gold">Completed ✦</span>' : ''}</div></div></article>`; }).join('')}</div>
  </div>`;
}

// small line drawings for the cards
const ART = {
  meru: `<svg viewBox="0 0 120 90"><ellipse cx="60" cy="70" rx="50" ry="13" fill="none" stroke="currentColor" stroke-dasharray="3 4" opacity=".7"/><path d="M48 70 L42 22 H78 L72 70 Z" fill="currentColor" opacity=".25" stroke="currentColor"/><path d="M45 44h30M44 33h32M47 57h26" stroke="currentColor" opacity=".6"/><circle cx="104" cy="66" r="3.5" fill="currentColor"/><path d="M96 80 l8 -3" stroke="currentColor"/></svg>`,
  dhruva: `<svg viewBox="0 0 120 90"><circle cx="60" cy="42" r="2.8" fill="currentColor"/>${[12, 22, 33].map((r) => `<circle cx="60" cy="42" r="${r}" fill="none" stroke="currentColor" opacity="${0.7 - r / 60}" stroke-dasharray="2 5"/>`).join('')}${[[86, 22], [92, 30], [95, 39], [94, 49], [104, 56], [110, 50], [108, 41]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1.6" fill="currentColor"/>`).join('')}<path d="M0 84 Q20 76 36 82 T72 80 T120 82 V90 H0Z" fill="currentColor" opacity=".25"/></svg>`,
  brahmanda: `<svg viewBox="0 0 120 90"><ellipse cx="60" cy="45" rx="27" ry="40" fill="none" stroke="currentColor" opacity=".7"/><path d="M60 5v80" stroke="currentColor"/>${[-24, -16, -8, 0, 8, 16, 24].map((y, i) => `<ellipse cx="60" cy="${45 + y}" rx="${16 - Math.abs(y) / 4}" ry="2.4" fill="currentColor" opacity="${i === 3 ? 0.9 : 0.45}"/>`).join('')}<ellipse cx="102" cy="30" rx="10" ry="2.4" fill="currentColor" opacity=".45" transform="rotate(-18 102 30)"/><ellipse cx="18" cy="60" rx="10" ry="2.4" fill="currentColor" opacity=".45" transform="rotate(14 18 60)"/></svg>`,
};

// ---- the stage ----
let open = null;
// `fromRoute`: the router is already re-rendering. Otherwise a completed game refreshes the page's cards.
export function closeLila(fromRoute = false) {
  if (!open) return;
  const { completed } = open;
  open.game?.dispose(); open.el.remove(); removeEventListener('keydown', open.onKey); document.body.classList.remove('lila-open');
  open.back?.focus?.(); open = null;
  if (!fromRoute && completed && location.hash.startsWith('#/lila')) dispatchEvent(new HashChangeEvent('hashchange'));
}
export function mountLila(root) {
  root?.addEventListener('click', (e) => { const b = e.target.closest('[data-lila]'); if (b) play(b.dataset.lila, b); });
}
function play(id, back) {
  closeLila();
  const G = GAMES.find((g) => g.id === id); if (!G) return;
  const el = document.createElement('div');
  el.className = 'lila-overlay'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', G.title);
  el.innerHTML = `<div class="lila-stage"></div>
    <div class="lh-top"><div><p class="kicker">Lila · ${esc(G.title)}</p><p class="lh-status" aria-live="polite"></p></div><button class="btn lh-close" data-lh="close">Leave</button></div>
    <div class="lh-card" hidden></div><p class="lh-hint" aria-live="polite"></p><div class="lh-controls"></div>
    <div class="lh-done" hidden></div><div class="lh-loading"><span class="spin"></span>Preparing ${esc(G.title)}…</div>`;
  document.body.appendChild(el); document.body.classList.add('lila-open');
  const $ = (s) => el.querySelector(s);
  let hintT, cardT;
  const hud = {
    controlsEl: $('.lh-controls'),
    status: (t) => { $('.lh-status').textContent = t; },
    hint: (t) => { const h = $('.lh-hint'); h.textContent = t; h.classList.add('show'); clearTimeout(hintT); hintT = setTimeout(() => h.classList.remove('show'), 6000); },
    card: (html) => { const c = $('.lh-card'); c.innerHTML = html; c.hidden = false; c.classList.remove('show'); void c.offsetWidth; c.classList.add('show'); clearTimeout(cardT); cardT = setTimeout(() => c.classList.remove('show'), 9000); },
    controls: (html) => { $('.lh-controls').innerHTML = html; },
    done: ({ title, sa, text }) => {
      if (open !== me) return; // a journey already closed (or replaced by a new one) completes nothing
      const gained = yatra.learn('l:' + id, PUNYA); if (open) open.completed = true;
      $('.lh-controls').innerHTML = ''; $('.lh-hint').classList.remove('show'); $('.lh-card').classList.remove('show'); hud.status(title);
      const d = $('.lh-done'); d.hidden = false;
      d.innerHTML = `<p class="kicker">Lila complete</p>${sa ? `<div class="sa">${sa}</div>` : ''}<h2>${esc(title)}</h2><p>${esc(text)}</p>${gained ? `<p class="pr-gain">+${PUNYA} punya</p>` : ''}
        <div class="row"><button class="btn gold" data-lh="again">Again</button><button class="btn" data-lh="close">Return</button></div>`;
      d.querySelector('[data-lh="again"]').focus({ preventScroll: true });
    },
  };
  const onKey = (e) => { if (e.key === 'Escape') closeLila(); };
  addEventListener('keydown', onKey);
  open = { el, onKey, back, game: null };
  const me = open;
  el.addEventListener('click', (e) => { const a = e.target.closest('[data-lh]')?.dataset.lh; if (a === 'close') closeLila(); else if (a === 'again') play(id, back); });
  $('[data-lh="close"]').focus({ preventScroll: true });
  import('../scene/lila.js').then((m) => {
    if (open !== me) return;
    me.game = m[id]($('.lila-stage'), hud);
    $('.lh-loading').classList.add('done');
    titleCard(el, { kicker: 'Lila', title: G.title, sa: G.sa, line: G.line });
  }).catch((err) => { console.error(err); $('.lh-loading').innerHTML = 'This needs a WebGL browser and an internet connection to load Three.js.'; });
}
