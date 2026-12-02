import { worldFor, NARAKAS } from '../data/worlds.js';
import { esc, notFound } from './pages.js';

// The overlay on a walkable world: where you are, the card for the station in front of you, and the path.
export function exploreView(id) {
  const W = worldFor(id); if (!W) return notFound();
  return `<div class="world-stage" id="worldStage" aria-hidden="true"></div>
  <div class="world-ui">
    <div class="world-head"><a class="world-back" href="${W.back}">‹ Leave ${esc(W.name)}</a><p class="kicker">Loka yatra · find the sacred places</p><h1>${esc(W.name)} <span class="sa">${W.sa}</span></h1>
      <div class="world-tools"><span class="world-found" id="worldFound"></span><button class="world-narrate" data-narrate aria-pressed="false" title="Read each place aloud as you reach it">Narrate</button><button class="world-narrate" data-sound aria-pressed="false" title="Sounds of the world" hidden>Sound</button><button class="world-narrate world-pilgrim" data-pilgrim title="Walk as a man or a woman" hidden></button></div></div>
    <section class="world-card" id="worldCard" aria-label="About this place"></section>
    <section class="world-strip" id="worldStrip" aria-live="polite"></section>
    <p class="world-hint">Drag to look around · scroll or pinch to zoom</p>
    <div class="world-loading" id="worldLoading"><span class="spin"></span>Entering ${esc(W.name)}…</div>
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
    <div class="ws-act"><button class="btn gold" data-wread>Read</button><button class="ws-x" data-wclose aria-label="Dismiss">×</button></div>`;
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
