import { LOKAS, lokaById } from '../data/lokas.js';
import { grahaById } from '../data/grahas.js';
import { esc } from './pages.js';

// The overlay on top of the 3D Brahmanda: intro, the ladder of worlds, and the card for the focused realm.
export function cosmosOverlay() {
  const btn = (id, name, color) => `<button data-focus="${id}"><i style="background:${color}"></i>${esc(name)}</button>`;
  return `<div class="cosmos-ui">
    <div class="intro fade-in"><p class="kicker">Brahmanda · the cosmic egg</p><h1>Lokdharshan</h1>
      <p>The universe of the Puranas: fourteen worlds strung on the axis of Mount Meru inside a golden egg, with the Sun, Moon and stars turning between them. Drag to orbit, scroll to zoom, and click any world to approach it.</p></div>
    <nav class="ladder" aria-label="Fly to a world">
      ${btn('vaikuntha', 'Vaikuntha', '#8FC4FF')}<div class="sep"></div>
      ${LOKAS.filter((l) => l.tier === 'urdhva').map((l) => btn(l.id, l.name, l.colors[0])).join('')}
      ${btn('dhruvaloka', 'Dhruva', '#fff')}${btn('g:surya', 'Surya', '#FFD27A')}${btn('g:chandra', 'Chandra', '#EEF2FF')}<div class="sep"></div>
      ${LOKAS.filter((l) => l.tier !== 'urdhva').map((l) => btn(l.id, l.name, l.colors[0])).join('')}<div class="sep"></div>
      ${btn('pitriloka', 'Pitriloka', '#C9A0FF')}${btn('ananta', 'Ananta Shesha', '#E8F4FF')}${btn('garbhodaka', 'Garbhodaka', '#7FB2FF')}
    </nav>
    <div class="focus-card" id="focusCard" aria-live="polite"></div>
    <div class="zoom-ctl"><button data-zoom="0.8" aria-label="Zoom in">+</button><button data-zoom="1.25" aria-label="Zoom out">−</button><button data-reset aria-label="Reset view">⟲</button></div>
    <div class="hint">Drag to orbit · scroll to zoom · click a world</div>
  </div>`;
}

export function focusCard(id) {
  if (!id) return '';
  if (id.startsWith('g:')) {
    const G = grahaById(id.slice(2));
    return `<p class="kicker">${esc(G.kind)}</p><div class="sa">${G.sa}</div><h2>${esc(G.name)}</h2><p>${esc(G.position)}</p><p>${esc(G.about[0])}</p>
      <div class="row"><a class="btn gold" href="#/graha/${G.id}">Learn about ${esc(G.name)}</a><button class="btn" data-reset>Back to the egg</button></div>`;
  }
  const L = lokaById(id);
  if (!L) return '';
  return `<p class="kicker">${esc(L.epithet)}</p><div class="sa">${L.sa}</div><h2>${esc(L.name)}</h2><p>${esc(L.overview[0])}</p>
    <div class="row"><a class="btn gold" href="#/explore/${L.id}">Walk through it in 3D</a><a class="btn" href="#/loka/${L.id}">Read about ${esc(L.name)}</a><button class="btn" data-reset>Back to the egg</button></div>`;
}
