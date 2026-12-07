import { summary, today, streak } from '../game/yatra.js';
import { emblem } from '../art/emblems.js';
import { esc } from './pages.js';

// The title screen: the entry to the game, over the slowly turning Brahmanda. The yatri's standing, the
// main menu (continue the walk, choose a world, explore the egg freely, the games, the library) and a few
// settings. The menu is driven by mouse, touch or keyboard (arrows and Enter).
const KEYS = { sound: 'lokdharshan.sound', pilgrim: 'lokdharshan.pilgrim', narrate: 'lokdharshan.narrate', gfx: 'lokdharshan.gfx' };
const GFX = ['auto', 'low', 'high'];
const get = (k) => { try { return localStorage.getItem(KEYS[k]); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem(KEYS[k], v); } catch { /* the choice lasts this visit */ } };
const setting = {
  sound: () => (get('sound') === '0' ? 'Off' : 'On'),
  pilgrim: () => (get('pilgrim') === 'woman' ? 'Woman' : 'Man'),
  narrate: () => (get('narrate') === '1' ? 'On' : 'Off'),
  gfx: () => ({ low: 'Low', high: 'High' }[get('gfx')] || 'Auto'),
};
const egg = `<svg viewBox="0 0 120 150" aria-hidden="true"><defs>
  <linearGradient id="tEgg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF4D6"/><stop offset=".5" stop-color="#F2B544"/><stop offset="1" stop-color="#9C5F14"/></linearGradient>
  <radialGradient id="tGlow"><stop offset="0" stop-color="#F2B544" stop-opacity=".45"/><stop offset="1" stop-color="#F2B544" stop-opacity="0"/></radialGradient>
  <clipPath id="tClip"><path d="M60 8C34 8 18 44 18 76s19 64 42 64 42-32 42-64S86 8 60 8z"/></clipPath></defs>
  <circle cx="60" cy="80" r="60" fill="url(#tGlow)"/>
  <g clip-path="url(#tClip)">${[28, 40, 52, 64, 76, 88, 100, 112, 124].map((y, k) => `<path d="M0 ${y}h120" stroke="#FFE7A8" stroke-width="${k === 4 ? 2.2 : 1}" opacity="${k === 4 ? 0.95 : 0.4}"/>`).join('')}
    <path d="M60 0v150" stroke="#F2B544" stroke-width="1.4" opacity=".6"/></g>
  <path d="M60 8C34 8 18 44 18 76s19 64 42 64 42-32 42-64S86 8 60 8z" fill="none" stroke="url(#tEgg)" stroke-width="4"/>
</svg>`;

export function titleView() {
  const Y = summary(), T = today(), S = streak();
  const item = (href, label, sub, attrs = '') => `<li><a class="tm-item" href="${href}" ${attrs}><span class="tm-mark" aria-hidden="true"></span><span class="tm-label">${label}</span>${sub ? `<small>${sub}</small>` : ''}</a></li>`;
  const go = Y.go;
  const first = !Y.started ? item('#/explore/bhur', 'Begin yatra', 'Start on the earth, at the foot of Meru', 'data-primary')
    : go ? item(`#/explore/${go.id}`, 'Continue yatra', `${esc(go.name)} <span class="sa">${go.sa}</span> · ${go.k ? `${go.k} of ${go.n} places found` : 'not yet walked'}`, 'data-primary')
    : Y.shut ? item(`#/explore/${Y.shut.id}`, 'Continue yatra', `Next: ${esc(Y.shut.name)} <span class="sa">${Y.shut.sa}</span> · still closed`, 'data-primary')
    : item('#/yatra', 'Your yatra', 'Every world walked: see all you have gathered', 'data-primary');
  return `<section class="title-screen" aria-label="Lokdharshan">
    <div class="ts-vignette" aria-hidden="true"></div>
    <header class="ts-hud">
      <div class="ts-rank" style="--c:${Y.rank.colors[0]}">
        <span class="ts-orb" aria-hidden="true"></span>
        <div><small>${Y.started ? 'You dwell in' : 'Your yatra begins in'}</small><b>${esc(Y.rank.name)} <span class="sa">${Y.rank.sa}</span></b>
          <div class="ts-punya"><span class="ts-bar" role="progressbar" aria-valuenow="${Y.pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${Y.next ? `Toward ${esc(Y.next.name)}` : 'Summit reached'}"><i style="width:${Y.pct}%"></i></span><span><b>${Y.punya}</b> punya${Y.next ? ` · ${Y.toNext} to ${esc(Y.next.name)}` : ''}</span></div></div>
      </div>
      <div class="ts-right"><dl class="ts-stats">
        <div><dt>Worlds</dt><dd>${Y.worlds}<small>/${Y.worldsTotal}</small></dd></div>
        <div><dt>Darshans</dt><dd>${Y.met}<small>/${Y.metTotal}</small></dd></div>
        <div><dt>Enemies</dt><dd>${Y.enemies}<small>/${Y.enemiesTotal}</small></dd></div>
        ${S > 0 ? `<div class="ts-streak" title="Days in a row with punya gathered"><dt>Streak</dt><dd><span class="ts-flame" aria-hidden="true"></span>${S}<small> ${S === 1 ? 'day' : 'days'}</small></dd></div>` : ''}
      </dl>
      <a class="ts-today ${T.done ? 'done' : ''}" href="#/devata/${T.id}" style="--c:${T.devata.glow || '#F2B544'}">
        <span class="ts-today-em" aria-hidden="true">${emblem(T.devata.emblem)}</span>
        <span><small>Today · ${esc(T.why)}</small><b>${T.done ? 'Darshan done:' : 'Darshan of'} ${esc(T.devata.name)} <span class="sa">${T.devata.sa}</span></b></span>
        <span class="ts-today-p">${T.done ? '✓' : '+10'}</span>
      </a></div>
    </header>
    <div class="ts-main">
      <div class="ts-title">
        <div class="ts-egg">${egg}</div>
        <p class="ts-kicker">A pilgrimage through the Puranic cosmos</p>
        <h1>Lokdharshan</h1>
        <div class="ts-dev" lang="sa">लोकदर्शन</div>
      </div>
      <nav class="ts-menu" aria-label="Main menu"><ul>
        ${first}
        ${item('#/worlds', 'Choose a world', 'Nineteen worlds: walk the open ones, unlock the rest')}
        ${item('#/?explore', 'Explore the Brahmanda', 'The cosmic egg in 3D, to turn and fly through', 'data-explore')}
        ${item('#/prashna', 'Prashna', 'Questions and orderings, for punya')}
        ${item('#/cards', 'Darshan cards', `Your collection: ${Y.met} of ${Y.metTotal} devatas met`)}
        ${item('#/lila', 'Lila', 'Three short journeys: Meru, Dhruva, the egg')}
        ${item('#/lokas', 'Library', 'Every loka, graha and devata to read')}
      </ul></nav>
      <div class="ts-settings" role="group" aria-label="Settings">
        <button data-ts="pilgrim" aria-label="Walk as">Pilgrim <b>${setting.pilgrim()}</b></button>
        <button data-ts="sound" aria-label="Sound">Sound <b>${setting.sound()}</b></button>
        <button data-ts="narrate" aria-label="Narration of each place">Narration <b>${setting.narrate()}</b></button>
        <button data-ts="gfx" aria-label="Graphics quality: Auto, Low for older phones, or High" title="Low: fewer trees, no shadows, for older phones">Graphics <b>${setting.gfx()}</b></button>
      </div>
    </div>
    <footer class="ts-foot"><span class="ts-press"><kbd>↑</kbd><kbd>↓</kbd> choose · <kbd>Enter</kbd> select</span><a href="#/about">About &amp; credits</a></footer>
  </section>`;
}

// the title screen's own controls: settings, Explore (lifts the screen off the Brahmanda), keyboard menu
export function mountTitle(root, { onExplore, onSound = () => {}, onMove = () => {} }) {
  if (!root) return () => {};
  const items = [...root.querySelectorAll('.tm-item')];
  let at = 0;
  const mark = (i, focus = true) => {
    const was = at; at = (i + items.length) % items.length;
    if (at !== was) onMove(); // a soft chime as the selection moves
    items.forEach((a, k) => a.classList.toggle('sel', k === at)); if (focus) items[at].focus({ preventScroll: true });
  };
  mark(0, false);
  items.forEach((a, k) => a.addEventListener('pointerenter', () => mark(k, false)));
  items.forEach((a, k) => a.addEventListener('focus', () => mark(k, false)));
  root.addEventListener('click', (e) => {
    const s = e.target.closest('[data-ts]');
    if (s) {
      const k = s.dataset.ts;
      if (k === 'sound') { set('sound', setting.sound() === 'On' ? '0' : '1'); onSound(setting.sound() === 'On'); }
      if (k === 'pilgrim') set('pilgrim', setting.pilgrim() === 'Man' ? 'woman' : 'man');
      if (k === 'narrate') set('narrate', setting.narrate() === 'On' ? '0' : '1');
      if (k === 'gfx') set('gfx', GFX[(GFX.indexOf(setting.gfx().toLowerCase()) + 1) % GFX.length]);
      s.querySelector('b').textContent = setting[k]();
      return;
    }
    if (e.target.closest('[data-explore]')) { e.preventDefault(); onExplore(); }
  });
  const onKey = (e) => {
    if (!root.isConnected) { removeEventListener('keydown', onKey); return; }
    if (document.querySelector('dialog[open]') || /input|textarea|select/i.test(document.activeElement?.tagName)) return;
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); mark(at + (e.key === 'ArrowDown' ? 1 : -1)); }
    else if (e.key === 'Enter' && !e.target.closest?.('a, button')) { e.preventDefault(); items[at].click(); }
  };
  addEventListener('keydown', onKey);
  return () => removeEventListener('keydown', onKey);
}
