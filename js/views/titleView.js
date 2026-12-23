import { soul as soulState, reset as resetSoul } from '../life/soul.js';
import { esc } from './pages.js';
import { accountChip, watchChip, openAccount } from './accountView.js';
import { t, lang, langName, nextLang, setLang } from '../i18n/index.js';
import { lowData, setLowData } from '../scene/gfx.js';

// "Install app": the browser's install offer (beforeinstallprompt, caught in main.js) kept until it is used. The button
// shows only while there is one: never if the browser does not offer it, or once the game is installed.
let installEv = null;
export function setInstallPrompt(ev) {
  installEv = ev;
  document.querySelectorAll('[data-install]').forEach((b) => { b.hidden = !ev; });
}

// The title screen: the entry to the game, over the slowly turning Brahmanda. The yatri's standing, the
// main menu (continue the walk, choose a world, explore the egg freely, the games, the library) and a few
// settings. The menu is driven by mouse, touch or keyboard (arrows and Enter).
const KEYS = { sound: 'lokdharshan.sound', pilgrim: 'lokdharshan.pilgrim', narrate: 'lokdharshan.narrate', gfx: 'lokdharshan.gfx' };
const GFX = ['auto', 'low', 'high'];
const get = (k) => { try { return localStorage.getItem(KEYS[k]); } catch { return null; } };
const set = (k, v) => { try { localStorage.setItem(KEYS[k], v); } catch { /* the choice lasts this visit */ } };
// each setting's value (in English, as stored and compared) and the label shown for it
const setting = {
  sound: () => (get('sound') === '0' ? 'Off' : 'On'),
  pilgrim: () => ({ sage: 'Sage', man: 'Man', woman: 'Woman' }[get('pilgrim')] || 'Hero'),
  narrate: () => (get('narrate') === '1' ? 'On' : 'Off'),
  gfx: () => ({ low: 'Low', high: 'High' }[get('gfx')] || 'Auto'),
  lowdata: () => (lowData() ? 'On' : 'Off'),
  lang: () => langName(),
};
const shown = (k) => (k === 'lang' ? setting.lang() : t(setting[k]()));
// the settings are folded behind a gear; kept open across a redraw (a change of language draws the screen again)
let settingsOpen = false;
const GEAR = '<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"><path d="M10.3 2.5h3.4l.5 2.6a7.5 7.5 0 0 1 1.9 1.1l2.5-.9 1.7 2.9-2 1.7a7.6 7.6 0 0 1 0 2.2l2 1.7-1.7 2.9-2.5-.9a7.5 7.5 0 0 1-1.9 1.1l-.5 2.6h-3.4l-.5-2.6a7.5 7.5 0 0 1-1.9-1.1l-2.5.9-1.7-2.9 2-1.7a7.6 7.6 0 0 1 0-2.2l-2-1.7 1.7-2.9 2.5.9a7.5 7.5 0 0 1 1.9-1.1z"/><circle cx="12" cy="12" r="3"/></svg>';
const egg = `<svg viewBox="0 0 120 150" aria-hidden="true"><defs>
  <linearGradient id="tEgg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFF4D6"/><stop offset=".5" stop-color="#F2B544"/><stop offset="1" stop-color="#9C5F14"/></linearGradient>
  <radialGradient id="tGlow"><stop offset="0" stop-color="#F2B544" stop-opacity=".45"/><stop offset="1" stop-color="#F2B544" stop-opacity="0"/></radialGradient>
  <clipPath id="tClip"><path d="M60 8C34 8 18 44 18 76s19 64 42 64 42-32 42-64S86 8 60 8z"/></clipPath></defs>
  <circle cx="60" cy="80" r="60" fill="url(#tGlow)"/>
  <g clip-path="url(#tClip)">${[28, 40, 52, 64, 76, 88, 100, 112, 124].map((y, k) => `<path d="M0 ${y}h120" stroke="#FFE7A8" stroke-width="${k === 4 ? 2.2 : 1}" opacity="${k === 4 ? 0.95 : 0.4}"/>`).join('')}
    <path d="M60 0v150" stroke="#F2B544" stroke-width="1.4" opacity=".6"/></g>
  <path d="M60 8C34 8 18 44 18 76s19 64 42 64 42-32 42-64S86 8 60 8z" fill="none" stroke="url(#tEgg)" stroke-width="4"/>
</svg>`;

// The landing page is the janma (GAME_PLAN.md 3.1): the soul's state, and the one thing to do next — be born,
// return to the life being lived, or go with Yama's messengers. The library, the worlds and the games are no longer
// menus here; their content returns inside the story.
const ENDS = { vaikuntha: 'Vaikuntha', brahmaloka: 'Satyaloka', svarga: 'Svarga', naraka: 'Naraka', bhur: 'Bhurloka', grace: 'Grace' };
// the save is the browser's to change: every number in it is made a number before it reaches the page
const N = (v) => Number(v) || 0;
export function titleView() {
  const S = soulState(), L = S.life, last = S.last;
  const item = (href, label, sub, attrs = '') => `<li><a class="tm-item" href="${href}" ${attrs}><span class="tm-mark" aria-hidden="true"></span><span class="tm-label">${label}</span>${sub ? `<small>${sub}</small>` : ''}</a></li>`;
  const first = L && !L.cause ? item('#/life/live', t('Return to your life'), `${t('Life')} ${N(L.n)} · ${esc(L.place)} · ${Math.floor(N(L.age))} ${t('years')}`, 'data-primary')
    : L ? item('#/life/court', t('Go with Yama’s messengers'), `${t('Life')} ${N(L.n)} ${t('has ended')}`, 'data-primary')
    : last ? item('#/life', t('Be born again'), `${t('After life')} ${N(last.n)} · ${esc(ENDS[last.end] || '')}`, 'data-primary')
    : item('#/life?first', t('Be born'), t('Begin as a soul, born into Bhurloka'), 'data-primary');
  const ends = Object.keys(S.endings || {}).length;
  const status = L && !L.cause ? [`${t('Life')} ${N(L.n)}`, esc(L.place)] : L ? [`${t('Life')} ${N(L.n)}`, t('Your life has ended')] : last ? [`${t('After life')} ${N(last.n)}`, `${esc(ENDS[last.end] || '')}`] : [t('A soul'), t('not yet born')];
  const prana = L ? Math.max(0, Math.min(100, (N(L.prana) / (N(L.pranaMax) || 1)) * 100)) : 0;
  return `<section class="title-screen" aria-label="Lokdharshan">
    <div class="ts-vignette" aria-hidden="true"></div>
    <header class="ts-hud">
      <div class="ts-rank" style="--c:#F2B544">
        <span class="ts-orb" aria-hidden="true"></span>
        <div><small>${status[0]}</small><b>${status[1]}</b>
          ${L && !L.cause ? `<div class="ts-punya"><span class="ts-bar" role="progressbar" aria-valuenow="${Math.round(prana)}" aria-valuemin="0" aria-valuemax="100" aria-label="${t('Prana')}"><i style="width:${prana}%"></i></span><span><b>${N(L.punya)}</b> ${t('punya')} · <b>${N(L.papa)}</b> ${t('papa')}</span></div>` : ''}</div>
      </div>
      <div class="ts-right"><dl class="ts-stats">
        <div><dt>${t('Lives')}</dt><dd>${N(S.lives) + (L?.cause ? 1 : 0)}</dd></div>
        <div><dt>${t('Endings')}</dt><dd>${ends}<small>/6</small></dd></div>
      </dl>${accountChip()}</div>
    </header>
    <div class="ts-main">
      <div class="ts-title">
        <div class="ts-egg">${egg}</div>
        <p class="ts-kicker">${t('One soul, born again and again in the Puranic cosmos')}</p>
        <h1>Lokdharshan</h1>
        <div class="ts-dev" lang="sa">लोकदर्शन</div>
      </div>
      <nav class="ts-menu" aria-label="${t('Main menu')}"><ul>
        ${first}
        ${S.lives || L ? item('#/', t('Begin again as a new soul'), t('Forget every life so far, and start from the first birth'), 'data-newsoul role="button"') : ''}
      </ul></nav>
      <div class="ts-set${settingsOpen ? ' open' : ''}">
      <button type="button" class="ts-gear" data-tsgear aria-expanded="${settingsOpen}" aria-controls="tsSettings" aria-label="${t('Settings')}" title="${t('Settings')}">${GEAR}</button>
      <div class="ts-settings" id="tsSettings" role="group" aria-label="${t('Settings')}"${settingsOpen ? '' : ' hidden'}>
        <button data-ts="pilgrim" aria-label="${t('Walk as')}">${t('Pilgrim')} <b>${shown('pilgrim')}</b></button>
        <button data-ts="sound" aria-label="${t('Sound')}">${t('Sound')} <b>${shown('sound')}</b></button>
        <button data-ts="gfx" aria-label="${t('Graphics quality: Auto, Low for older phones, or High')}" title="${t('Low: fewer trees, no shadows, for older phones')}">${t('Graphics')} <b>${shown('gfx')}</b></button>
        <button data-ts="lowdata" aria-label="${t('Low data')}" title="${t('Low data: no background sound loops and lighter scenery, to save mobile data')}">${t('Low data')} <b>${shown('lowdata')}</b></button>
        <button data-ts="lang" aria-label="Language · भाषा · மொழி" title="${lang() === 'en' ? 'हिन्दी, தமிழ்' : t('Draft translation: the place texts are still in English')}">${t('Language')} <b>${shown('lang')}</b></button>
      </div></div>
    </div>
    <footer class="ts-foot"><button type="button" class="ts-install" data-install${installEv ? '' : ' hidden'}>${t('Install app')}</button><span class="ts-press"><kbd>↑</kbd><kbd>↓</kbd> ${t('choose')} · <kbd>Enter</kbd> ${t('select')}</span><a href="#/about">${t('About & credits').replace('&', '&amp;')}</a></footer>
  </section>`;
}

// the title screen's own controls: settings, Explore (lifts the screen off the Brahmanda), keyboard menu
export function mountTitle(root, { onExplore, onSound = () => {}, onMove = () => {}, onLang = () => {} }) {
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
  // the settings, folded behind the gear: it opens and closes them; Escape or a click elsewhere closes them
  const gearBox = root.querySelector('.ts-set'), gear = root.querySelector('[data-tsgear]'), panel = root.querySelector('#tsSettings');
  const openSettings = (on) => {
    if (!gear) return;
    settingsOpen = on; panel.hidden = !on; gearBox.classList.toggle('open', on); gear.setAttribute('aria-expanded', String(on));
  };
  const onDocDown = (e) => { if (!root.isConnected) { removeEventListener('pointerdown', onDocDown); return; } if (settingsOpen && !gearBox.contains(e.target)) openSettings(false); };
  addEventListener('pointerdown', onDocDown);
  root.addEventListener('click', (e) => {
    if (e.target.closest('[data-tsgear]')) { openSettings(!settingsOpen); if (settingsOpen) panel.querySelector('button')?.focus({ preventScroll: true }); return; }
    const s = e.target.closest('[data-ts]');
    if (s) {
      const k = s.dataset.ts;
      if (k === 'lang') { setLang(nextLang()); onLang(); return; } // the whole screen is drawn again in the new language
      if (k === 'sound') { set('sound', setting.sound() === 'On' ? '0' : '1'); onSound(setting.sound() === 'On'); }
      if (k === 'pilgrim') { const K = ['Hero', 'Sage', 'Man', 'Woman']; set('pilgrim', K[(K.indexOf(setting.pilgrim()) + 1) % 4].toLowerCase()); }
      if (k === 'narrate') set('narrate', setting.narrate() === 'On' ? '0' : '1');
      if (k === 'gfx') set('gfx', GFX[(GFX.indexOf(setting.gfx().toLowerCase()) + 1) % GFX.length]);
      if (k === 'lowdata') setLowData(!lowData());
      s.querySelector('b').textContent = shown(k);
      return;
    }
    if (e.target.closest('[data-install]')) { const ev = installEv; if (ev) { setInstallPrompt(null); ev.prompt(); ev.userChoice?.catch(() => {}); } return; } // (an offer can be shown once)
    if (e.target.closest('[data-acct]')) { openAccount(); return; }
    if (e.target.closest('[data-explore]')) { e.preventDefault(); onExplore(); }
    // a new soul: every life, ending and boon is forgotten (asked first: it cannot be undone)
    if (e.target.closest('[data-newsoul]')) { e.preventDefault(); if (confirm(t('Forget every life of this soul and begin again? This cannot be undone.'))) { resetSoul(); onLang(); } }
  });
  const onKey = (e) => {
    if (!root.isConnected) { removeEventListener('keydown', onKey); return; }
    if (document.querySelector('dialog[open]') || /input|textarea|select/i.test(document.activeElement?.tagName)) return;
    if (e.key === 'Escape' && settingsOpen) { openSettings(false); gear.focus({ preventScroll: true }); return; }
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); mark(at + (e.key === 'ArrowDown' ? 1 : -1)); }
    else if (e.key === 'Enter' && !e.target.closest?.('a, button')) { e.preventDefault(); items[at].click(); }
    else if (e.key === ' ' && e.target.matches?.('a.tm-item[role="button"]')) { e.preventDefault(); e.target.click(); } // a link acting as a button presses with Space too
  };
  addEventListener('keydown', onKey);
  const unwatch = watchChip(root);
  return () => { removeEventListener('keydown', onKey); removeEventListener('pointerdown', onDocDown); unwatch(); };
}
