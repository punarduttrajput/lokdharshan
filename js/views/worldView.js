import { worldFor, NARAKAS } from '../data/worlds.js';
import { esc, notFound } from './pages.js';

// The overlay on a walkable world: where you are, the card for the station in front of you, and the path.
export function exploreView(id) {
  const W = worldFor(id); if (!W) return notFound();
  return `<div class="world-stage" id="worldStage" aria-hidden="true"></div>
  <div class="world-ui">
    <div class="world-head"><a class="world-back" href="${W.back}">‹ Leave ${esc(W.name)}</a><p class="kicker">Loka yatra · a walk through</p><h1>${esc(W.name)} <span class="sa">${W.sa}</span></h1></div>
    <section class="world-card" id="worldCard" aria-live="polite"></section>
    <nav class="world-nav" aria-label="Stations on the path">
      <button class="wn-step" data-wstep="-1" aria-label="Previous station">‹</button>
      <div class="world-dots">${W.stations.map((s, i) => `<button data-wgo="${i}" aria-label="${esc(s.title)}" title="${esc(s.title)}"><i></i></button>`).join('')}</div>
      <button class="wn-step" data-wstep="1" aria-label="Next station">›</button>
    </nav>
    <p class="world-hint">Drag to look around · scroll or pinch to zoom · ← → to walk</p>
    <div class="world-loading" id="worldLoading"><span class="spin"></span>Entering ${esc(W.name)}…</div>
  </div>`;
}

export function stationCard(id, i) {
  const W = worldFor(id), s = W.stations[i], n = W.stations.length;
  const pitGrid = s.kind === 'narakas' ? `<div class="pit-grid">${NARAKAS.map((k) => `<button data-naraka="${k.i}" title="${esc(k.name)}">${k.i + 1}</button>`).join('')}</div>` : '';
  return `<p class="kicker">${i + 1} / ${n} · ${esc(s.kicker)}</p>
    <h2>${esc(s.title)}</h2>${s.sa ? `<div class="sa">${s.sa}</div>` : ''}
    ${(s.text || []).map((p) => `<p>${esc(p)}</p>`).join('')}
    ${s.list ? `<ul class="list">${s.list.map((x) => `<li>${esc(x)}</li>`).join('')}</ul>` : ''}
    ${pitGrid}
    <div class="row">${i < n - 1 ? `<button class="btn gold" data-wstep="1">Walk on: ${esc(W.stations[i + 1].title)}</button>` : `<a class="btn gold" href="${W.back}">Return to ${esc(W.name)}</a>`}
      ${s.link ? `<a class="btn" href="${s.link[0]}">${esc(s.link[1])}</a>` : ''}</div>`;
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
