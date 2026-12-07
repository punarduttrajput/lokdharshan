import { summary, worldState } from '../game/yatra.js';
import { lokaById } from '../data/lokas.js';
import { RIPU_WORLDS } from '../data/ripus.js';
import { esc } from './pages.js';
import { t } from '../i18n/index.js';

// The world select (#/worlds): every walkable world as a tile, laid out as the egg stands, the heavens above,
// the earth in the middle, the patalas and the waters below. Each tile shows how much of it is found and,
// for a closed one, what opens it. The world to continue in is marked.
const BANDS = [
  ['Above', 'The heavens, reached by punya', ['vaikuntha', 'satya', 'tapa', 'jana', 'mahar', 'svar', 'dhruvaloka', 'bhuvar']],
  ['Earth', 'Where every yatra begins', ['bhur', 'pitriloka']],
  ['Below', 'The seven patalas and the waters, reached by descending', ['atala', 'vitala', 'sutala', 'talatala', 'mahatala', 'rasatala', 'patala', 'ananta', 'garbhodaka']],
];
const lock = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 018 0v3"/></svg>';

export function worldSelectView() {
  const Y = summary(), go = Y.go?.id;
  const tile = (id) => {
    const w = worldState(id); if (!w) return '';
    const L = lokaById(id), c = L?.colors[0] || '#F2B544', pct = Math.round((w.k / w.n) * 100), foes = RIPU_WORLDS[id]?.length || 0;
    const cls = ['wsel', w.open ? '' : 'closed', w.done ? 'done' : '', id === go ? 'next' : ''].join(' ');
    return `<li><a class="${cls}" href="#/explore/${id}" style="--c:${c};--p:${w.open ? pct : 0}">
      ${id === go ? `<span class="wsel-tag">${t('Continue')}</span>` : ''}
      <span class="wsel-orb" aria-hidden="true"><i></i>${w.open ? '' : lock}</span>
      <span class="wsel-name">${esc(w.name)}<span class="sa">${w.sa}</span></span>
      <small class="wsel-state">${w.done ? '✦ ' : ''}${esc(w.state)}${w.open && foes ? ` · ${t('{k}/{n} enemies', { k: w.enemies, n: foes })}` : ''}</small>
    </a></li>`;
  };
  return `<section class="world-select fade-in" aria-label="${t('Choose a world')}">
    <header class="wsl-head">
      <a class="wsl-back" href="#/">‹ ${t('Title')}</a>
      <div><p class="kicker">${t('Loka yatra')}</p><h1>${t('Choose a world')}</h1></div>
      <div class="wsl-punya"><b>${Y.punya}</b> ${t('punya')}<small>${Y.next ? esc(t('{n} to {name}', { n: Y.toNext, name: Y.next.name })) : t('Summit reached')}</small></div>
    </header>
    ${BANDS.map(([name, sub, ids]) => `<section class="wsl-band"><h2>${t(name)} <small>${t(sub)}</small></h2><ul>${ids.map(tile).join('')}</ul></section>`).join('')}
    <p class="wsl-foot"><a href="#/yatra">${t('Your full yatra: darshans, enemies, saving your progress ›')}</a></p>
  </section>`;
}
