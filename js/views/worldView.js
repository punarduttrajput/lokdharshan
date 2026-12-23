import { worldFor, NARAKAS } from '../data/worlds.js';
import { esc, notFound } from './pages.js';
import { t } from '../i18n/index.js';

// The overlay on a walkable world: where you are, the card for the station in front of you, and the path.
export function exploreView(id) {
  const W = worldFor(id); if (!W) return notFound();
  // (not aria-hidden: the walk's buttons and the enemy panel live in the stage; the world hides its own canvas)
  return `<div class="world-stage" id="worldStage"></div>
  <div class="world-ui">
    <div class="world-head"><a class="world-back" href="${W.back}">‹ ${esc(t('Leave {name}', { name: W.name }))}</a><p class="kicker">${t('Loka yatra · find the sacred places')}</p><h1>${esc(W.name)} <span class="sa">${W.sa}</span></h1>
      <div class="world-tools"><span class="world-found" id="worldFound"></span><button class="world-narrate world-next-btn" data-wnext hidden>${t('What next?')}</button><button class="world-narrate" data-narrate aria-pressed="false" title="${t('Read each place aloud as you reach it')}">${t('Narrate')}</button><button class="world-narrate" data-sound aria-pressed="false" title="${t('Sounds of the world')}" hidden>${t('Sound')}</button><button class="world-narrate world-pilgrim" data-pilgrim title="${t('Who walks, their clothes and astra (B)')}" hidden></button></div></div>
    <section class="world-card" id="worldCard" aria-label="${t('About this place')}"></section>
    <section class="world-strip" id="worldStrip" aria-live="polite"></section>
    <p class="world-hint">${t('Drag to look around · scroll or pinch to zoom')}</p>
    <div class="world-loading" id="worldLoading"><span class="spin"></span>${esc(t('Entering {name}…', { name: W.name }))}</div>
  </div>`;
}

export function stationCard(id, i) {
  const s = worldFor(id).stations[i];
  const pitGrid = s.kind === 'narakas' ? `<div class="pit-grid">${NARAKAS.map((k) => `<button data-naraka="${k.i}" title="${esc(k.name)}">${k.i + 1}</button>`).join('')}</div>` : '';
  return `<p class="kicker">${esc(s.kicker)}</p>
    <h2>${esc(s.title)}</h2>${s.sa ? `<div class="sa">${s.sa}</div>` : ''}
    ${(s.text || []).map((p) => `<p>${esc(p)}</p>`).join('')}
    ${s.list ? `<ul class="list">${s.list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    ${pitGrid}
    ${s.link ? `<div class="row"><a class="btn" href="${s.link[0]}">${esc(s.link[1])}</a></div>` : ''}`;
}

// The slim strip shown on reaching a place: its name and a first line; the full text opens on Read.
export function stationStrip(id, i) {
  const s = worldFor(id).stations[i], first = (s.text?.[0] || '').match(/^.*?[.!?](\s|$)/)?.[0] || s.text?.[0] || '';
  return `<div class="ws-text"><p class="kicker">${esc(s.kicker)}</p>
    <h2>${esc(s.title)}${s.sa ? ` <span class="sa">${s.sa}</span>` : ''}</h2>
    <p class="ws-line" id="wsLine">${esc(first.trim())}</p></div>
    <div class="ws-act"><button class="btn gold" data-wread>${t('Read')}</button><button class="ws-x" data-wclose aria-label="${t('Dismiss')}">×</button></div>`;
}

// Everything the narrator reads at a place, sentence by sentence.
export function stationSentences(id, i) {
  const s = worldFor(id).stations[i];
  return [s.title + '.', ...(s.text || []), ...(s.list || [])].join(' ').match(/[^.!?]+[.!?]*/g)?.map((x) => x.trim()).filter(Boolean) || [];
}

export function narakaCard(i) {
  const k = NARAKAS[i];
  return `<p class="kicker">Naraka ${i + 1} of ${NARAKAS.length} · ${esc(k.meaning)}</p>
    <h2>${esc(k.name)}</h2><div class="sa">${k.sa}</div>
    <div class="naraka-facts"><div><b>Who comes here</b><span>${esc(k.deed)}</span></div><div><b>What they meet</b><span>${esc(k.there)}</span></div></div>
    <p class="vnote">From the Bhagavata Purana, canto 5, chapter 26. The stay lasts only until the result of the deed is spent.</p>
    <div class="row"><button class="btn" data-pitstep="-1" aria-label="Previous naraka">‹ ${esc(NARAKAS[(i + 27) % 28].name)}</button><button class="btn" data-pitstep="1" aria-label="Next naraka">${esc(NARAKAS[(i + 1) % 28].name)} ›</button></div>
    <div class="row"><button class="btn gold" data-wpits>All twenty-eight</button></div>`;
}
