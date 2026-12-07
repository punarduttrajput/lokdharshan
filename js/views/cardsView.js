import { DEVATAS, GROUPS } from '../data/devatas.js';
import { lokaById } from '../data/lokas.js';
import { SOURCES } from '../data/sources.js';
import { darshanOf, today } from '../game/yatra.js';
import { emblem } from '../art/emblems.js';
import { esc } from './pages.js';
import { t, lang } from '../i18n/index.js';

// Darshan cards (#/cards): one card for every devata, won by their darshan (met on a walk, or on their page).
// A card not yet won shows only an outline and where they dwell. A won card turns over for a little more of
// their story and where it is told. Each family of beings has its own colour.
const GC = { trimurti: '#F2B544', devi: '#ff8fb1', deva: '#8fc4ff', dikpala: '#7fd6c2', graha: '#ffd27a', rishi: '#c9a0ff', naga: '#6ec6ff', asura: '#e58aa6', avatara: '#9cd68a', other: '#e0b64a' };
export function cardsView() {
  const all = DEVATAS, won = all.filter((d) => darshanOf(d.id)).length, T = today();
  const home = (d) => d.abode.map(lokaById).find(Boolean);
  const card = (d) => {
    const m = darshanOf(d.id), h = home(d), c = GC[d.group] || '#F2B544';
    if (!m) return `<li><div class="dcard locked" style="--c:${c}" aria-label="${esc(t('{name}: not yet met', { name: d.name }))}">
      ${d.image ? `<span class="dc-shadow" style="background-image:url('${d.image}')"></span>` : ''}
      <span class="dc-em" aria-hidden="true">${emblem(d.emblem)}</span>
      <span class="dc-name">?<small>${h ? esc(t('Dwells in {name}', { name: h.name })) : t('Not yet met')}</small></span>
      ${d.id === T.id ? `<span class="dc-today">${t('Today')}</span>` : ''}</div></li>`;
    const src = (d.sources || []).map((s) => SOURCES[s]).filter(Boolean).slice(0, 2);
    return `<li><div class="dcard" role="button" tabindex="0" style="--c:${c}" aria-pressed="false" aria-label="${esc(t('{name} card: turn over', { name: d.name }))}">
      <span class="dc-face dc-front">
        ${d.image ? `<img src="${d.image}" alt="" loading="lazy">` : `<span class="dc-big" aria-hidden="true">${emblem(d.emblem)}</span>`}
        <span class="dc-em" aria-hidden="true">${emblem(d.emblem)}</span>
        <span class="dc-name">${esc(d.name)} <span class="sa">${d.sa}</span><small>${esc(d.role)}</small></span>
      </span>
      <span class="dc-face dc-back">
        <span class="dc-sa">${d.sa}</span>
        <span class="dc-about">${esc(d.about[0])}</span>
        ${src.length ? `<span class="dc-src">${src.map((s) => esc(s.title)).join(' · ')}</span>` : ''}
        <span class="dc-met">${lang() === 'en' ? `${m.walk ? 'Met' : 'Seen'} ${esc(m.where.toLowerCase().startsWith('on') ? m.where[0].toLowerCase() + m.where.slice(1) : m.where)}` : t(m.walk ? 'Met on a walk' : 'Seen on their page')} · ${new Date(m.at).toLocaleDateString()}</span>
        <a class="dc-more" href="#/devata/${d.id}">${esc(t('Read about {name} ›', { name: d.name }))}</a>
      </span></div></li>`;
  };
  const groups = Object.entries(GROUPS).map(([g, name]) => { const ds = all.filter((d) => d.group === g); if (!ds.length) return '';
    return `<section class="dc-group"><h2>${esc(name)} <small>${ds.filter((d) => darshanOf(d.id)).length} / ${ds.length}</small></h2><ul class="dc-grid">${ds.map(card).join('')}</ul></section>`; }).join('');
  return `<section class="cards-page fade-in" aria-label="${t('Darshan cards')}">
    <header class="wsl-head">
      <a class="wsl-back" href="#/">‹ ${t('Title')}</a>
      <div><p class="kicker">${t('Your collection')}</p><h1>${t('Darshan cards')}</h1></div>
      <div class="wsl-punya"><b>${won}<small style="font-size:16px"> / ${all.length}</small></b>${t('cards')}</div>
    </header>
    <p class="dc-intro">${t('Each devata you meet on a walk, or sit with on their page, gives you their card. Tap a card to turn it over.')}
      ${t('Today’s darshan is')} <a href="#/devata/${T.id}">${esc(T.devata.name)}</a> (${esc(t(T.whyKey, T.whyVars))}).</p>
    ${groups}
  </section>`;
}

export function mountCards(root) {
  const turn = (b) => { const on = b.getAttribute('aria-pressed') !== 'true'; b.setAttribute('aria-pressed', String(on)); b.classList.toggle('flipped', on); };
  root?.addEventListener('click', (e) => {
    if (e.target.closest('.dc-more')) return; // the link inside a turned card still goes
    const b = e.target.closest('.dcard[role="button"]'); if (b) turn(b);
  });
  root?.addEventListener('keydown', (e) => {
    const b = e.target.closest?.('.dcard[role="button"]');
    if (b && e.target === b && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); turn(b); }
  });
}
