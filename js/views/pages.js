import { LOKAS, REALMS, ALL_REALMS, lokaById } from '../data/lokas.js';
import { GRAHAS, KETU, ALL_GRAHAS, grahaById } from '../data/grahas.js';
import { DEVATAS, GROUPS, devataById } from '../data/devatas.js';
import { DVIPAS, BEYOND, VARSHAS, MERU } from '../data/bhumandala.js';
import { YUGAS, SCALE, kaliElapsed } from '../data/kala.js';
import { SOURCES } from '../data/sources.js';
import { versesFor, VERSES } from '../data/verses.js';
import { celestialBg, halo, jyotishaChakra, mandalaSvg } from '../art/celestial.js';
import { emblem } from '../art/emblems.js';
import { lokaScene } from '../art/lokaScenes.js';

export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const num = (n) => n.toLocaleString('en-IN');
const big = (n) => n >= 1e12 ? (n / 1e12).toLocaleString('en', { maximumFractionDigits: 2 }) + ' trillion' : n >= 1e9 ? (n / 1e9).toLocaleString('en', { maximumFractionDigits: 2 }) + ' billion' : n >= 1e6 ? (n / 1e6).toLocaleString('en', { maximumFractionDigits: 2 }) + ' million' : num(n);
const sources = (ids) => `<section><h2>Sources</h2><ul class="sources">${ids.map((id) => SOURCES[id]).filter(Boolean).map((s) => `<li><a href="${s.url}" target="_blank" rel="noopener">${esc(s.title)}</a> — ${esc(s.note)}</li>`).join('')}</ul></section>`;
// A verse: Devanagari first, the romanization on request, then Lokdharshan's own translation.
const nl = (s) => esc(s).replace(/\n/g, '<br>');
export const verseBlock = (v) => `<figure class="verse" id="${v.id}">
  <figcaption><a href="${v.url}" target="_blank" rel="noopener">${esc(v.ref)}</a>
    <span class="verse-tools"><button class="vt" data-iast="${v.id}" aria-expanded="false">Romanized</button><button class="vt" data-speak="${v.id}" hidden>Listen</button></span></figcaption>
  <blockquote lang="sa" class="dev">${nl(v.dev)}</blockquote>
  <p class="iast" lang="sa-Latn" hidden>${nl(v.iast)}</p>
  <p class="trans">${esc(v.en)}</p>${v.note ? `<p class="vnote">${esc(v.note)}</p>` : ''}</figure>`;
export const versesSection = (key, title = 'In the scriptures') => { const vs = versesFor(key); return vs.length ? `<section class="verses"><h2>${title}</h2>${vs.map(verseBlock).join('')}</section>` : ''; };
const tierName = { urdhva: 'Upper world', bhu: 'The middle world', adho: 'Lower world (bila-svarga)', beyond: 'Beyond the egg', between: 'Between the worlds', beneath: 'Beneath the worlds' };
const orbBg = ([a, b]) => `radial-gradient(circle at 35% 30%, ${a}, ${b} 75%)`;
// a shape on a map that is pressed like a button (main.js gives it Enter and Space)
const pick = (name) => `tabindex="0" role="button" aria-label="${esc(name)}"`;
// with reduced motion asked for, the SVG's own (SMIL) animations are left out: CSS cannot stop them
const still = () => typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
const vName = (id) => VARSHAS.find((v) => v.id === id)?.name || id;
const devataCard = (d) => `<a class="card" href="${d.link || '#/devata/' + d.id}">${emblem(d.emblem)}<h3>${esc(d.name)}</h3><span class="sa">${d.sa}</span><p>${esc(d.role)}</p></a>`;

// ---------------------------------------------------------------- Lokas (list)
export function lokasView() {
  const tier = (L, extra = '', lvl = L.level) => `<a class="tier ${extra}" href="#/loka/${L.id}" style="--c:${L.colors[0]}"><span class="disc" style="background:${orbBg(L.colors)}"></span><div><h3>${esc(L.name)} <span class="sa">${L.sa}</span></h3><p>${esc(L.epithet)}</p></div><span class="lvl">${lvl}</span></a>`;
  const up = LOKAS.filter((l) => l.tier === 'urdhva'), bhu = LOKAS.filter((l) => l.tier === 'bhu'), down = LOKAS.filter((l) => l.tier === 'adho');
  return `${celestialBg(81, ['#3A2A7A', '#1A3A8A', '#8A5A1A'])}<div class="page fade-in">
    <header class="page-head"><p class="kicker">Chaturdasha bhuvana · the fourteen worlds</p><h1>The lokas</h1>
    <p>The Puranas stack fourteen worlds along the axis of the cosmic egg: our own Bhurloka and the six above it make the seven upper worlds, and seven more lie below. The higher worlds are reached by merit, austerity and devotion. The lower ones are not hells but bila-svargas, subterranean heavens lit by jewels. Choose a world to enter it.</p></header>
    <div class="tower">
      ${tier({ ...lokaById('vaikuntha'), epithet: 'Beyond the shell of the egg, the eternal abode of Vishnu' }, 'beyond', '∞')}
      <div class="tower-divider">Six higher worlds · Urdhva lokas</div>${up.map((l) => tier(l)).join('')}
      ${tier({ ...lokaById('dhruvaloka'), epithet: 'The pole star, pivot of the heavens, at the top of Svarloka' }, 'beyond', '★')}
      <div class="tower-divider">The middle world</div>${bhu.map((l) => tier(l, 'earth')).join('')}
      <div class="tower-divider">Seven lower worlds · Patalas</div>${down.map((l) => tier(l, 'deep')).join('')}
      <div class="tower-divider">Beneath</div>${['pitriloka', 'ananta', 'garbhodaka'].map((id) => tier(lokaById(id), 'deep', '')).join('')}
    </div></div>`;
}

// ---------------------------------------------------------------- Loka (enter a world)
export function lokaView(id) {
  const L = lokaById(id); if (!L) return notFound();
  const i = LOKAS.indexOf(L), up = i > 0 ? LOKAS[i - 1] : null, down = i >= 0 && i < LOKAS.length - 1 ? LOKAS[i + 1] : null;
  // a ruler may be a graha (Rahu in Bhuvarloka): it is shown as one, linking to its own page
  const asCard = (g) => g && { name: g.name, sa: g.sa, emblem: g.emblem, role: g.kind, link: '#/graha/' + g.id };
  const rulers = (L.rulers || []).map((r) => devataById(r) || asCard(grahaById(r))).filter(Boolean);
  const also = DEVATAS.filter((d) => d.abode.includes(L.id) && !L.rulers?.includes(d.id));
  const links = { bhur: ['#/bhumandala', 'Explore Bhu-mandala and Mount Meru'], bhuvar: ['#/grahas', 'See the Sun, Moon and grahas'], svar: ['#/grahas', 'See the heavenly bodies and Dhruva'], dhruvaloka: ['#/graha/dhruva', 'Dhruva among the grahas'] }[L.id];
  const mini = `<nav class="minimap" aria-label="All worlds"><h3>Journey</h3>${LOKAS.map((l) => `${l.id === 'bhur' ? '<div class="earth-line"></div>' : ''}<a href="#/loka/${l.id}" class="${l.id === L.id ? 'on' : ''}" style="--c:${l.colors[0]}"><i style="width:${l.tier === 'bhu' ? 40 : 26 + Math.abs(l.level) * 2}px;background:${orbBg(l.colors)}"></i>${esc(l.name)}</a>${l.id === 'bhur' ? '<div class="earth-line"></div>' : ''}`).join('')}
    <div class="earth-line" style="opacity:.2"></div>${REALMS.map((l) => `<a href="#/loka/${l.id}" class="${l.id === L.id ? 'on' : ''}" style="--c:${l.colors[0]}"><i style="width:20px;background:${orbBg(l.colors)}"></i>${esc(l.name)}</a>`).join('')}</nav>`;
  return `${celestialBg(ALL_REALMS.indexOf(L) + 91, [L.colors[1], '#1A2A6A', L.colors[0]])}<div class="fade-in loka-page"><div class="hero">${lokaScene(L)}<div class="hero-text"><div class="crumbs"><a href="#/lokas">Lokas</a> / ${esc(tierName[L.tier])}</div><div class="sa">${L.sa}</div><h1>${esc(L.name)}</h1><p class="epithet">${esc(L.epithet)}</p></div></div>
    <div class="page"><div class="loka-grid"><article class="loka-main">
      <div class="facts">
        <div class="fact"><b>Where</b><span>${esc(L.position)}</span></div>
        ${L.distance ? `<div class="fact"><b>Distance</b><span>${esc(L.distance)}</span></div>` : ''}
        <div class="fact"><b>At dissolution</b><span>${esc(L.fate)}</span></div>
        ${L.aka?.length ? `<div class="fact"><b>Also called</b><span>${L.aka.map(esc).join(', ')}</span></div>` : ''}
      </div>
      <section><h2>About ${esc(L.name)}</h2>${L.overview.map((p) => `<p>${esc(p)}</p>`).join('')}</section>
      <section><h2>Who dwells here</h2><ul class="list">${L.inhabitants.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>
      ${rulers.length || also.length ? `<section><h2>Devatas and rulers</h2><div class="dweller-cards">${[...rulers, ...also].map(devataCard).join('')}</div></section>` : ''}
      <section><h2>Wonders</h2><ul class="list">${L.wonders.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></section>
      ${L.stories?.length ? `<section><h2>Stories</h2>${L.stories.map((s) => `<div class="story"><h3>${esc(s.title)}</h3><p>${esc(s.text)}</p></div>`).join('')}</section>` : ''}
      ${versesSection(L.id)}
      ${sources(L.sources)}
    </article>
    <aside><div class="aside-sticky">
      <div class="stepnav">${up ? `<a href="#/loka/${up.id}"><small>↑ Ascend</small>${esc(up.name)}</a>` : '<span></span>'}${down ? `<a href="#/loka/${down.id}"><small>↓ Descend</small>${esc(down.name)}</a>` : '<span></span>'}</div>
      <a class="btn gold" href="#/explore/${L.id}">Walk through ${esc(L.name)} in 3D</a>
      <a class="btn" href="#/?focus=${L.id}">See it in the Brahmanda</a>
      ${links ? `<a class="btn" href="${links[0]}">${esc(links[1])}</a>` : ''}
      ${mini}
    </div></aside></div></div></div>`;
}

// ---------------------------------------------------------------- Grahas
export function grahasView() {
  const list = [...GRAHAS].reverse();
  const row = (G) => `<a class="hrow" href="#/graha/${G.id}"><span class="orb" style="--c:${G.colors[0]};background:${orbBg(G.colors)}"></span><div><h3>${esc(G.name)} <span class="sa" style="color:var(--gold);font-size:16px">${G.sa}</span></h3><span class="muted" style="font-size:14px">${esc(G.kind)}</span></div>
    <span class="h">${G.above ? num(G.above) : '—'}<small>yojanas above Bhu-mandala</small></span></a>`;
  return `${celestialBg(11, ['#2A2A8A', '#123A7A', '#8A5A1A'])}<div class="page fade-in"><header class="page-head"><p class="kicker">Jyotiṣa-cakra · the wheel of lights</p><h1>Grahas &amp; stars</h1>
    <p>The Bhagavata Purana (5.21–5.23) stacks the heavenly bodies above the Earth: the Sun at one lakh yojanas, the Moon one lakh above it, then the nakshatras and five planets, two lakh apart. Above them come the Seven Sages and finally Dhruva, the pole star, around which everything turns.</p></header>
    ${jyotishaChakra(GRAHAS)}
    <h2 style="margin:44px 0 16px">The ladder of heights</h2>
    <div class="heights-list">${list.map(row).join('')}</div>
    <h2 style="margin:40px 0 14px">The ninth graha</h2><div class="heights-list">${row({ ...KETU, above: 0 })}</div>
    <p class="note" style="margin-top:28px">Heights are the Bhagavata’s, in yojanas. The texts give them as the layout of a sacred cosmos, not as measurements comparable with modern astronomy, and commentators read them in different ways.</p></div>`;
}
export function grahaView(id) {
  const G = grahaById(id); if (!G) return notFound();
  const i = ALL_GRAHAS.indexOf(G), prev = ALL_GRAHAS[i - 1], next = ALL_GRAHAS[i + 1];
  const facts = [['Height', G.position], ['Day', G.day], ['Gem', G.gem], ['Metal', G.metal], ['Colour', G.color], ['Vahana', G.vahana]].filter(([, v]) => v && v !== '—');
  return `${celestialBg(i + 21, [G.colors[1], '#1A2A6A', G.colors[0]])}<div class="page fade-in"><div class="crumbs"><a href="#/grahas">Grahas</a> / ${esc(G.kind)}</div>
    <div class="graha-hero"><div class="orb-stage" style="--c:${G.colors[0]}">${halo(420, G.colors[0], 'orb-halo')}<span class="orb-ring r1"></span><span class="orb-ring r2"></span>
      <div class="graha-orb" style="background:${orbBg(G.colors)};box-shadow:0 0 120px ${G.colors[0]}88, 0 0 40px ${G.colors[0]}aa, inset -30px -30px 60px rgba(0,0,0,.35)">${emblem(G.emblem)}</div></div>
      <div><div class="sa" style="color:var(--gold);font-size:26px">${G.sa}</div><h1>${esc(G.name)}</h1><p class="epithet" style="font-family:var(--display);font-style:italic;font-size:24px;margin:4px 0 0">${esc(G.kind)}</p></div></div>
    <div class="loka-grid"><article class="loka-main"><div class="facts">${facts.map(([k, v]) => `<div class="fact"><b>${k}</b><span>${esc(v)}</span></div>`).join('')}</div>
      <section><h2>About</h2>${G.about.map((p) => `<p>${esc(p)}</p>`).join('')}</section>${versesSection(G.id)}${sources(G.sources)}</article>
      <aside><div class="aside-sticky"><div class="stepnav">${prev ? `<a href="#/graha/${prev.id}"><small>← Lower</small>${esc(prev.name)}</a>` : '<span></span>'}${next ? `<a href="#/graha/${next.id}"><small>Higher →</small>${esc(next.name)}</a>` : '<span></span>'}</div>
        <a class="btn gold" href="#/?focus=${G.loka || 'g:' + G.id}">See it in the Brahmanda</a>${G.loka ? `<a class="btn" href="#/loka/${G.loka}">Enter ${esc(lokaById(G.loka).name)}</a>` : ''}</div></aside></div></div>`;
}

// ---------------------------------------------------------------- Devatas
export function devatasView(filter = 'all') {
  const groups = ['all', ...Object.keys(GROUPS).filter((g) => DEVATAS.some((d) => d.group === g))];
  const list = DEVATAS.filter((d) => filter === 'all' || d.group === filter);
  return `${celestialBg(5, ['#4A2A7A', '#1A3A7A', '#8A5A1A'])}<div class="page fade-in"><header class="page-head"><p class="kicker">Devatas and beings of the worlds</p><h1>Devatas</h1>
    <p>The gods, guardians, sages, nagas and asuras who live in each realm. Each is shown by a traditional emblem: the weapon, instrument or sign they carry.</p></header>
    <div class="filters" role="group" aria-label="Show">${groups.map((g) => `<button type="button" data-filter="${g}" class="${g === filter ? 'on' : ''}" aria-pressed="${g === filter}">${g === 'all' ? 'All' : GROUPS[g]}</button>`).join('')}</div>
    <div class="cards">${list.map((d) => `<a class="card devata-card" href="${d.link || '#/devata/' + d.id}"><span class="em-halo">${halo(92, '#F2B544')}${emblem(d.emblem)}</span><h3>${esc(d.name)}</h3><span class="sa">${d.sa}</span><p>${esc(d.role)}</p>
      <div class="meta">${d.abode.map(lokaById).filter(Boolean).slice(0, 3).map((l) => `<span class="chip gold">${esc(l.name)}</span>`).join('')}</div></a>`).join('')}</div></div>`;
}
export function devataView(id) {
  const d = devataById(id); if (!d) return notFound();
  const abodes = d.abode.map(lokaById).filter(Boolean);
  const facts = [['Consort', d.consort], ['Vahana', d.vahana], ['Group', GROUPS[d.group]]].filter(([, v]) => v && v !== '—');
  return `${celestialBg(DEVATAS.indexOf(d) + 41, ['#4A2A7A', '#1A3A7A', '#8A5A1A'])}<div class="page fade-in"><div class="crumbs"><a href="#/devatas">Devatas</a> / ${esc(GROUPS[d.group])}</div>
    <div class="devata-hero"><div class="seal-stage particle-host" id="particleStage" data-devata="${d.id}"><span class="seal-rays"></span>${halo(330, '#F2B544', 'seal-halo')}<div class="seal">${emblem(d.emblem)}</div>
      <button class="reform-btn" data-reform hidden aria-label="Gather the particles again">Gather again</button></div><div><div class="sa" style="color:var(--gold);font-size:26px">${d.sa}</div><h1>${esc(d.name)}</h1><p style="font-family:var(--display);font-style:italic;font-size:24px;margin:4px 0 0">${esc(d.role)}</p></div></div>
    <div class="loka-grid"><article class="loka-main"><div class="facts">${facts.map(([k, v]) => `<div class="fact"><b>${k}</b><span>${esc(v)}</span></div>`).join('')}</div>
      <section><h2>About</h2>${d.about.map((p) => `<p>${esc(p)}</p>`).join('')}${d.imageCredit ? `<p class="vnote" style="font-size:13px;color:var(--muted)">${esc(d.imageCredit)}</p>` : ''}</section>
      <section><h2>Attributes</h2><ul class="list">${d.attributes.map((a) => `<li>${esc(a)}</li>`).join('')}</ul></section>${sources(d.sources)}</article>
      <aside><div class="aside-sticky"><div class="minimap"><h3>Abode</h3>${abodes.map((l) => `<a href="#/loka/${l.id}"><i style="width:22px;background:${orbBg(l.colors)}"></i>${esc(l.name)}</a>`).join('')}</div>
      ${abodes[0] ? `<a class="btn gold" href="#/loka/${abodes[0].id}">Enter ${esc(abodes[0].name)}</a>` : ''}${d.link ? `<a class="btn" href="${d.link}">Open in Grahas</a>` : ''}</div></aside></div></div>`;
}

// ---------------------------------------------------------------- Bhu-mandala
export function bhumandalaView(tab = 'dvipas') {
  return `${celestialBg(61, ['#1A4A6A', '#2A2A7A', '#8A6A1A'])}<div class="page fade-in"><header class="page-head"><p class="kicker">Bhu-mandala · the earthly disc</p><h1>Seven islands, seven seas</h1>
    <p>Mount Meru stands at the centre of Jambudvipa. Around it, island-continents and oceans alternate in rings, each dvipa twice as wide as the last, out to a land of gold and the Lokaloka mountain at the edge of light (SB 5.16–5.20). Click any ring.</p></header>
    <div class="tabs" role="group" aria-label="Map"><button type="button" data-tab="dvipas" class="${tab === 'dvipas' ? 'on' : ''}" aria-pressed="${tab === 'dvipas'}">Seven dvipas</button><button type="button" data-tab="jambu" class="${tab === 'jambu' ? 'on' : ''}" aria-pressed="${tab === 'jambu'}">Jambudvipa &amp; Meru</button></div>
    <div class="bm-wrap"><div>${tab === 'dvipas' ? dvipaMap() : jambuMap()}</div><div class="bm-panel" id="bmPanel">${tab === 'dvipas' ? dvipaInfo('jambu') : varshaInfo('ilavrita')}</div></div>
    <p class="note" style="margin-top:28px">Rings are drawn wider than true scale so that the inner dvipas stay visible. In the texts each dvipa is twice as wide as the one inside it, so Pushkara is 64 times the width of Jambudvipa.</p>
    <div class="loka-main" style="max-width:820px;margin-top:40px">${versesSection('bhumandala')}</div></div>`;
}
function dvipaMap() {
  const C = 400; let r = 34, rings = [];
  rings.push({ id: 'jambu', kind: 'land', r0: 0, r1: r, fill: DVIPAS[0].land });
  DVIPAS.forEach((d, i) => {
    if (i > 0) { const w = 18 + i * 3; rings.push({ id: d.id, kind: 'land', r0: r, r1: r + w, fill: d.land }); r += w; }
    const ow = 10 + i * 2.2; rings.push({ id: d.id, kind: 'ocean', r0: r, r1: r + ow, fill: d.oceanColor }); r += ow;
  });
  rings.push({ id: 'kanchani', kind: 'beyond', r0: r, r1: r + 16, fill: '#E8C25A' }); r += 16;
  rings.push({ id: 'lokaloka', kind: 'beyond', r0: r, r1: r + 12, fill: '#6B5A45' }); r += 12;
  const ringName = (x) => (x.kind === 'ocean' ? 'Ocean of ' + DVIPAS.find((d) => d.id === x.id).ocean : (DVIPAS.find((d) => d.id === x.id) || BEYOND.find((b) => b.id === x.id)).name);
  const arc = (x) => `<circle class="ring" ${pick(ringName(x))} data-ring="${x.id}" data-kind="${x.kind}" cx="${C}" cy="${C}" r="${((x.r0 + x.r1) / 2).toFixed(1)}" fill="none" stroke="${x.fill}" stroke-width="${(x.r1 - x.r0).toFixed(1)}"><title>${esc(ringName(x))}</title></circle>`;
  // celestial layers: stars in the unlit region beyond Lokaloka, shimmering seas, a radiant Meru,
  // and the Sun's chariot running along the Manasottara mountain in Pushkaradvipa (SB 5.21.13)
  let seed = 9; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const stars = Array.from({ length: 140 }, () => { let x, y; do { x = rnd() * 800; y = rnd() * 800; } while (Math.hypot(x - C, y - C) < r + 22); return `<circle class="cel-tw" style="animation-delay:${(rnd() * 4).toFixed(1)}s" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(0.5 + rnd() * rnd() * 1.8).toFixed(1)}" fill="#fff" opacity="${(0.4 + rnd() * 0.6).toFixed(2)}"/>`; }).join('');
  const glints = rings.filter((x) => x.kind === 'ocean').map((x, i) => `<circle class="sea-glint" style="animation-duration:${14 + i * 4}s" cx="${C}" cy="${C}" r="${((x.r0 + x.r1) / 2).toFixed(1)}" fill="none" stroke="#FFFFFF" stroke-width="${((x.r1 - x.r0) * 0.3).toFixed(1)}" stroke-dasharray="2 ${(9 + i * 2)}" stroke-linecap="round" opacity=".35" pointer-events="none"/>`).join('');
  const push = rings.find((x) => x.id === 'pushkara' && x.kind === 'land'), mr = (push.r0 + push.r1) / 2;
  const lok = rings.find((x) => x.id === 'lokaloka');
  return `<svg class="bm-map" viewBox="0 0 800 800" role="group" aria-label="Map of the seven dvipas">
    <defs><radialGradient id="bmMeru"><stop offset="0" stop-color="#FFF8E1"/><stop offset=".25" stop-color="#FFE7A8" stop-opacity=".8"/><stop offset="1" stop-color="#F2B544" stop-opacity="0"/></radialGradient>
      <radialGradient id="bmSun"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".3" stop-color="#FFD27A"/><stop offset="1" stop-color="#FF9A3A" stop-opacity="0"/></radialGradient>
      <filter id="bmGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <g pointer-events="none">${stars}<g transform="translate(${C} ${C})" opacity=".2">${mandalaSvg(r + 26, '#FFE2A8')}</g></g>
    <circle cx="${C}" cy="${C}" r="${r + 30}" fill="#05081a" opacity=".55"/>${rings.slice(1).reverse().map(arc).join('')}
    <circle cx="${C}" cy="${C}" r="${lok.r0.toFixed(1)}" fill="none" stroke="#FFE7A8" stroke-width="2" opacity=".55" filter="url(#bmGlow)" pointer-events="none"/>
    ${glints}
    <circle class="ring" ${pick(DVIPAS[0].name)} data-ring="jambu" data-kind="land" cx="${C}" cy="${C}" r="34" fill="${DVIPAS[0].land}"/>
    <g pointer-events="none"><circle class="ch-pulse" cx="${C}" cy="${C - 4}" r="30" fill="url(#bmMeru)"/>
      <g class="bm-rays" opacity=".5">${Array.from({ length: 16 }, (_, i) => `<path d="M${C} ${C - 4} l0 -24" stroke="#FFE7A8" stroke-width=".8" transform="rotate(${i * 22.5} ${C} ${C - 4})"/>`).join('')}</g>
      <path d="M${C - 7} ${C + 6} L${C - 11} ${C - 14} H${C + 11} L${C + 7} ${C + 6}Z" fill="#F2B544" filter="url(#bmGlow)"/>
      <path d="M${C} ${C - 6 - 8} V${C - r - 34}" stroke="#F2B544" stroke-width=".6" stroke-dasharray="3 4" opacity=".5"/>
      <text x="${C}" y="${C - 20}" fill="#FFE7A8" font-size="11" text-anchor="middle" font-family="Eczar">Meru</text>
      <circle cx="${C}" cy="${C}" r="${mr.toFixed(1)}" fill="none" stroke="#FFD27A" stroke-width="1.2" stroke-dasharray="1 5" opacity=".7"/>
      <g${still() ? ` transform="translate(${(C + mr).toFixed(1)} ${C})"` : ''}>${still() ? '' : `<animateMotion dur="36s" repeatCount="indefinite" path="M${C + mr} ${C} a${mr} ${mr} 0 1 1 ${-2 * mr} 0 a${mr} ${mr} 0 1 1 ${2 * mr} 0"/>`}
        <circle r="16" fill="url(#bmSun)"/><circle r="5" fill="#FFF8E1"/><text y="-12" fill="#FFE7A8" font-size="10" text-anchor="middle" font-family="Eczar" class="ch-label">Surya</text></g>
      <text x="${C}" y="${(C + lok.r1 + 14).toFixed(0)}" class="ch-label ch-faint" style="text-anchor:middle">beyond Lokaloka: the unlit (aloka)</text></g></svg>`;
}
export function dvipaInfo(id, kind = 'land') {
  // an unknown ring (a hand-typed #/bhumandala?ring=) shows Jambudvipa
  const b = BEYOND.find((x) => x.id === id), d = DVIPAS.find((x) => x.id === id) || (b ? null : DVIPAS[0]);
  if (b) return `<p class="kicker">Beyond the seven</p><div class="sa">${b.sa}</div><h2>${esc(b.name)}</h2><p class="muted" style="margin-top:12px">${esc(b.note)}</p>`;
  if (kind === 'ocean') return `<p class="kicker">Ocean around ${esc(d.name)}</p><h2>${esc(d.ocean)}</h2><dl><dt>Width</dt><dd>${num(d.width)} yojanas, as wide as the dvipa it rings</dd><dt>Surrounds</dt><dd>${esc(d.name)}</dd></dl>`;
  return `<p class="kicker">Dvipa ${DVIPAS.indexOf(d) + 1} of 7</p><div class="sa">${d.sa}</div><h2>${esc(d.name)}</h2><p class="muted" style="margin-top:10px">${esc(d.note)}</p>
    <dl><dt>Width</dt><dd>${num(d.width)} yojanas</dd><dt>Great tree</dt><dd>${esc(d.tree)}</dd><dt>First ruler</dt><dd>${esc(d.ruler)}</dd><dt>Ocean</dt><dd>${esc(d.ocean)}</dd></dl>
    ${d.id === 'jambu' ? '<button class="btn gold" data-tab="jambu" style="margin-top:18px">Open Jambudvipa</button>' : ''}`;
}
function jambuMap() {
  // Jambudvipa per SB 5.16: three varshas north of Ilavrita, three south, Bhadrashva east, Ketumala west.
  const C = 400, R = 330, band = 52;
  const north = ['uttarakuru', 'hiranmaya', 'ramyaka'], south = ['harivarsha', 'kimpurusha', 'bharata'];
  const fills = ['#5E9A64', '#6FAF6A', '#7FBF73', '#8BC97B', '#7FBF73', '#6FAF6A', '#5E9A64'];
  const clip = `<clipPath id="jclip"><circle cx="${C}" cy="${C}" r="${R}"/></clipPath>`;
  let rows = '', y = C - R;
  const order = [...north, 'mid', ...south];
  const heights = [band * 1.5, band, band, 0, band, band, band * 1.5];
  const midH = 2 * R - heights.reduce((a, b) => a + b, 0);
  order.forEach((id, i) => {
    const h = id === 'mid' ? midH : heights[i];
    if (id === 'mid') {
      rows += `<rect class="ring" ${pick(vName('ketumala'))} data-varsha="ketumala" x="${C - R}" y="${y}" width="${R * 0.62}" height="${h}" fill="#7BAF8E"/><rect class="ring" ${pick(vName('bhadrashva'))} data-varsha="bhadrashva" x="${C + R * 0.38}" y="${y}" width="${R * 0.62}" height="${h}" fill="#7BAF8E"/>
        <rect class="ring" ${pick(vName('ilavrita'))} data-varsha="ilavrita" x="${C - R * 0.38}" y="${y}" width="${R * 0.76}" height="${h}" fill="#A8D08A"/>`;
    } else rows += `<rect class="ring" ${pick(vName(id))} data-varsha="${id}" x="${C - R}" y="${y}" width="${2 * R}" height="${h}" fill="${fills[i]}"/>`;
    if (i < order.length - 1) rows += `<rect x="${C - R}" y="${y + h - 3}" width="${2 * R}" height="6" fill="#4B3A22" opacity=".8" pointer-events="none"/>`;
    y += h;
  });
  const name = (id, x, yy) => `<text x="${x}" y="${yy}" fill="#0B1A0E" font-size="15" font-weight="600" text-anchor="middle" font-family="Eczar" pointer-events="none" aria-hidden="true">${esc(vName(id))}</text>`;
  let ly = C - R, labels = '';
  order.forEach((id, i) => { const h = id === 'mid' ? midH : heights[i]; if (id !== 'mid') labels += name(id, C, ly + h / 2 + (id === 'uttarakuru' ? 14 : id === 'bharata' ? -8 : 5)); ly += h; });
  labels += name('ketumala', C - R * 0.72, C + 5) + name('bhadrashva', C + R * 0.72, C + 5);
  const meru = `<g pointer-events="none"><circle cx="${C}" cy="${C}" r="40" fill="#F2B544"/><circle cx="${C}" cy="${C}" r="26" fill="#FFE7A8"/><circle cx="${C}" cy="${C}" r="10" fill="#F2B544"/>
    ${MERU.buttresses.map((b, i) => { const a = [0, 90, 180, 270][i] * Math.PI / 180 - Math.PI / 2 + Math.PI / 2; const pos = { East: [1, 0], South: [0, 1], West: [-1, 0], North: [0, -1] }[b.dir]; return `<circle cx="${C + pos[0] * 56}" cy="${C + pos[1] * 56}" r="9" fill="#C98930"/>`; }).join('')}
    <text x="${C}" y="${C + 62 + 20}" fill="#0B1A0E" font-size="13" font-weight="700" text-anchor="middle" font-family="Eczar">Ilavrita · Meru</text></g>`;
  const ocean = `<circle cx="${C}" cy="${C}" r="${R + 30}" fill="#4F7BD6" opacity=".9"/><circle class="sea-glint" style="animation-duration:20s" cx="${C}" cy="${C}" r="${R + 15}" fill="none" stroke="#fff" stroke-width="8" stroke-dasharray="2 12" stroke-linecap="round" opacity=".3" pointer-events="none"/>`;
  // The Ganga falls on Meru and parts into four rivers, one to each quarter (SB 5.17).
  const rivers = [['Sita', 1, 0], ['Alakananda', 0, 1], ['Chakshu', -1, 0], ['Bhadra', 0, -1]].map(([n, dx, dy], i) =>
    `<path class="river-flow" style="animation-delay:-${i}s" d="M${C + dx * 46} ${C + dy * 46} Q${C + dx * 170 + dy * 150} ${C + dy * 170 - dx * 150} ${C + dx * (R + 10) + dy * 95} ${C + dy * (R + 10) - dx * 95}" fill="none" stroke="#DFF3FF" stroke-width="3.5" stroke-dasharray="10 8" stroke-linecap="round" filter="url(#jGlow)"/>
     <text x="${C + dx * 175 + dy * 128}" y="${C + dy * 175 - dx * 128 - 8}" class="ch-label" style="font-size:11px;fill:#EAF6FF">${n}</text>`).join('');
  let seed = 4; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const stars = Array.from({ length: 90 }, () => { let x, y; do { x = rnd() * 800; y = rnd() * 800; } while (Math.hypot(x - C, y - C) < R + 40); return `<circle class="cel-tw" style="animation-delay:${(rnd() * 4).toFixed(1)}s" cx="${x.toFixed(0)}" cy="${y.toFixed(0)}" r="${(0.5 + rnd() * 1.4).toFixed(1)}" fill="#fff"/>`; }).join('');
  const glow = `<g pointer-events="none"><circle class="ch-pulse" cx="${C}" cy="${C}" r="90" fill="url(#jMeru)"/>
    <g class="bm-rays" opacity=".45">${Array.from({ length: 24 }, (_, i) => `<path d="M${C} ${C - 44} l0 -46" stroke="#FFF4D6" stroke-width="1" transform="rotate(${i * 15} ${C} ${C})"/>`).join('')}</g></g>`;
  return `<svg class="bm-map" viewBox="0 0 800 800" role="group" aria-label="Map of Jambudvipa"><defs>${clip}
    <radialGradient id="jMeru"><stop offset="0" stop-color="#FFF8E1" stop-opacity=".9"/><stop offset=".45" stop-color="#FFE7A8" stop-opacity=".35"/><stop offset="1" stop-color="#F2B544" stop-opacity="0"/></radialGradient>
    <filter id="jGlow" x="-20%" y="-20%" width="140%" height="140%"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <g pointer-events="none">${stars}<g transform="translate(${C} ${C})" opacity=".22">${mandalaSvg(R + 62, '#FFE2A8')}</g></g>
    ${ocean}<g clip-path="url(#jclip)">${rows}${labels}<g pointer-events="none">${rivers}</g></g>${glow}${meru}
    <text x="${C}" y="${C - R - 8}" fill="#DDE6FF" font-size="12" text-anchor="middle" font-family="Eczar" pointer-events="none">NORTH</text><text x="${C}" y="${C + R + 20}" fill="#DDE6FF" font-size="12" text-anchor="middle" font-family="Eczar" pointer-events="none">SOUTH · Lavana ocean</text></svg>`;
}
export function varshaInfo(id) {
  // an unknown varsha shows Ilavrita, Meru's own
  const v = VARSHAS.find((x) => x.id === id) || VARSHAS.find((x) => x.id === 'ilavrita') || VARSHAS[0]; id = v.id;
  const extra = id === 'ilavrita' ? `<dl><dt>Meru</dt><dd>${num(MERU.height)} yojanas high, ${num(MERU.below)} below ground; ${num(MERU.top)} wide at the summit, ${num(MERU.base)} at the foot</dd>
    <dt>Summit</dt><dd>${esc(MERU.summit)}</dd><dt>Buttresses</dt><dd>${MERU.buttresses.map((b) => `${b.name} (${b.dir}, ${b.tree.toLowerCase()})`).join('; ')}</dd><dt>Rivers</dt><dd>${MERU.rivers.join('; ')}</dd></dl>` : '';
  return `<p class="kicker">Varsha of Jambudvipa</p><h2>${esc(v.name)}</h2><p class="muted" style="margin-top:10px">${esc(v.note)}</p>${extra}${id === 'bharata' ? '<a class="btn gold" href="#/loka/bhur" style="margin-top:18px">Enter Bhurloka</a>' : ''}`;
}

// ---------------------------------------------------------------- Kala
export function kalaView(sel = 'kali') {
  if (!YUGAS.some((y) => y.id === sel)) sel = YUGAS.some((y) => y.id === 'kali') ? 'kali' : YUGAS[0].id; // an unknown ?yuga= shows the Kali yuga
  const total = YUGAS.reduce((a, y) => a + y.years, 0), C = 220, R = 170, w = 46;
  let a0 = -90;
  const segs = YUGAS.map((y) => { const a1 = a0 + (y.years / total) * 360, p = (a) => [C + R * Math.cos(a * Math.PI / 180), C + R * Math.sin(a * Math.PI / 180)], s = p(a0 + 0.8), e = p(a1 - 0.8), large = a1 - a0 > 180 ? 1 : 0, mid = (a0 + a1) / 2;
    const out = `<path class="seg ${y.id === sel ? 'on' : ''}" ${pick(y.name)} data-yuga="${y.id}" d="M${s[0].toFixed(1)} ${s[1].toFixed(1)} A${R} ${R} 0 ${large} 1 ${e[0].toFixed(1)} ${e[1].toFixed(1)}" stroke="${y.color}" stroke-width="${w}" fill="none"><title>${y.name}</title></path>
      <text x="${(C + (R + w / 2 + 22) * Math.cos(mid * Math.PI / 180)).toFixed(1)}" y="${(C + (R + w / 2 + 22) * Math.sin(mid * Math.PI / 180) + 4).toFixed(1)}" fill="#DDE6FF" font-size="13" text-anchor="middle" font-family="Eczar" pointer-events="none">${y.name.split(' ')[0]}</text>`;
    a0 = a1; return out; }).join('');
  const Y = YUGAS.find((y) => y.id === sel), el = kaliElapsed();
  // Around the wheel: the 27 nakshatras and the 12 rashis turn in opposite directions, and a hand of
  // light sweeps the ages, the way the Bhagavata pictures time as a wheel that never stops (SB 5.22.2).
  const spin = (dur, rev) => still() ? '' : `<animateTransform attributeName="transform" type="rotate" from="${rev ? 360 : 0} ${C} ${C}" to="${rev ? 0 : 360} ${C} ${C}" dur="${dur}s" repeatCount="indefinite"/>`;
  const nak = Array.from({ length: 27 }, (_, i) => { const a = (i / 27) * Math.PI * 2; return `<circle class="cel-tw" style="animation-delay:${(i * 0.21).toFixed(2)}s" cx="${(C + Math.cos(a) * 252).toFixed(1)}" cy="${(C + Math.sin(a) * 252).toFixed(1)}" r="${i % 9 ? 1.8 : 3}" fill="#DDE6FF" filter="url(#kGlow)"/>`; }).join('');
  const rashi = Array.from({ length: 12 }, (_, i) => { const a = (i / 12) * Math.PI * 2, x1 = C + Math.cos(a) * 232, y1 = C + Math.sin(a) * 232, x2 = C + Math.cos(a) * 244, y2 = C + Math.sin(a) * 244, am = a + Math.PI / 12;
    return `<path d="M${x1.toFixed(1)} ${y1.toFixed(1)} L${x2.toFixed(1)} ${y2.toFixed(1)}" stroke="#F2B544" stroke-width="1.4"/><circle cx="${(C + Math.cos(am) * 238).toFixed(1)}" cy="${(C + Math.sin(am) * 238).toFixed(1)}" r="2" fill="#F2B544" opacity=".7"/>`; }).join('');
  const maxLog = Math.log10(SCALE[SCALE.length - 1].years), minLog = Math.log10(SCALE[0].years) - 0.8;
  return `${celestialBg(71, ['#3A2A7A', '#4A1A5A', '#8A5A1A'])}<div class="page fade-in"><header class="page-head"><p class="kicker">Kala · cosmic time</p><h1>The wheel of ages</h1>
    <p>Time in the Puranas turns in cycles within cycles. Four yugas make a mahayuga; a thousand mahayugas make one day of Brahma; Brahma lives a hundred years of such days. Click a yuga.</p></header>
    <div class="kala-wrap"><svg class="yuga-wheel" viewBox="-44 -44 528 528" role="group" aria-label="Yuga wheel">
      <defs><filter id="kGlow" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
        <radialGradient id="kCore"><stop offset="0" stop-color="#2A2A6A"/><stop offset="1" stop-color="#0B1030"/></radialGradient>
        <linearGradient id="kHand" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#FFE7A8" stop-opacity="0"/><stop offset="1" stop-color="#FFF8E1"/></linearGradient></defs>
      <g pointer-events="none"><circle cx="${C}" cy="${C}" r="252" fill="none" stroke="#8FA6FF" stroke-opacity=".25"/><g>${spin(240)}${nak}</g>
        <circle cx="${C}" cy="${C}" r="238" fill="none" stroke="#F2B544" stroke-opacity=".25"/><g>${spin(180, true)}${rashi}</g></g>
      <g class="yuga-glow" filter="url(#kGlow)">${segs}</g>
      <circle cx="${C}" cy="${C}" r="${R - w / 2 - 10}" fill="url(#kCore)" stroke="rgba(242,181,68,.4)"/>
      <g pointer-events="none" opacity=".35"><g transform="translate(${C} ${C})">${mandalaSvg(R - w / 2 - 16, '#FFE2A8')}</g></g>
      <g pointer-events="none">${spin(60)}<path d="M${C} ${C} L${C + R + w / 2 + 6} ${C}" stroke="url(#kHand)" stroke-width="2.5" stroke-linecap="round"/><circle cx="${C + R + w / 2 + 6}" cy="${C}" r="5" fill="#FFF8E1" filter="url(#kGlow)"/></g>
      <circle cx="${C}" cy="${C}" r="5" fill="#FFE7A8" filter="url(#kGlow)" pointer-events="none"/>
      <text x="${C}" y="${C - 8}" fill="#FFE7A8" font-size="30" text-anchor="middle" font-family="Eczar" font-weight="600" class="kala-num">4,320,000</text><text x="${C}" y="${C + 18}" fill="#D9C09A" font-size="13" text-anchor="middle" font-family="Eczar" class="kala-num">years in one mahayuga</text></svg>
      <div id="yugaInfo">${yugaInfo(Y)}</div></div>
    <h2 style="margin:56px 0 8px">The great scale</h2><p class="muted">Each bar is drawn on a logarithmic scale: every step to the right is ten times longer.</p>
    <table class="scale-table">${SCALE.map((s) => `<tr><td><b>${esc(s.name)}</b><small>${esc(s.note)}</small><i class="scale-bar" style="--w:${(((Math.log10(s.years) - minLog) / (maxLog - minLog)) * 100).toFixed(1)}%"></i></td><td>${big(s.years)} years</td></tr>`).join('')}</table>
    <h2 style="margin:56px 0 8px">Where are we now?</h2><p class="muted">By the traditional reckoning, counting Kali Yuga from 3102 BCE.</p>
    <div class="now glow-facts"><div class="fact"><b>Brahma’s life</b><span>Year 51, day 1</span></div><div class="fact"><b>Kalpa</b><span>Shveta-Varaha</span></div><div class="fact"><b>Manvantara</b><span>7th · Vaivasvata</span></div>
      <div class="fact"><b>Mahayuga</b><span>28th</span></div><div class="fact"><b>Kali Yuga elapsed</b><span>${num(el)} years</span></div><div class="fact"><b>Kali Yuga remaining</b><span>${num(432000 - el)} years</span></div></div>
    <div class="loka-main" style="max-width:820px;margin-top:48px">${versesSection('kala')}</div>
    ${sources(['vp-1.3', 'sb-3.11', 'wiki-cosmo'])}</div>`;
}
export function yugaInfo(Y) {
  return `<p class="kicker">${esc(Y.aka || 'Yuga')}</p><div class="sa" style="color:var(--gold);font-size:22px">${Y.sa}</div><h2>${esc(Y.name)}</h2>
    <div class="legs" aria-label="Dharma stands on ${Y.dharma} of 4 legs">${[1, 2, 3, 4].map((k) => `<i class="${k > Y.dharma ? 'off' : ''}"></i>`).join('')}<span class="muted" style="align-self:center;margin-left:8px;font-size:14px">Dharma on ${Y.dharma} of 4 legs</span></div>
    <p style="color:#CFD6F2;font-size:17px">${esc(Y.note)}</p><div class="facts" style="margin:16px 0 0"><div class="fact"><b>Human years</b><span>${num(Y.years)}</span></div><div class="fact"><b>Divine years</b><span>${num(Y.divine)} (incl. dawn and dusk)</span></div></div>`;
}

// ---------------------------------------------------------------- About
// audio/*.mp3: CC0 recordings from Freesound (the files are its 128 kbps previews)
const SOUND_CREDITS = [
  ['Shankha', 'Shankh Sound', 'rsn267', 746592], ['Ghanta', 'Ghanta-Leather-Mallet', 'the_very_Real_Horst', 274316],
  ['Rivers', 'Ambiance Stream Calm Loop', 'Nox_Sound', 548373], ['Waterfall', 'Waterfall', 'lohmann333', 432798],
  ['Birds', 'Forest birds, ambient seamless loop', 'Magnesus', 723913], ['Wind', 'Looping Gentle Wind Ambience', 'dhallcomposer', 697217],
  ['Ocean', 'Ambiance Ocean Ribeira Grande Loop', 'Nox_Sound', 829629], ['Fire', 'Ambiance Fire Bushes Loop', 'Nox_Sound', 564621],
  ['The drone of the deeper worlds', 'Textured Low Drone', 'kkenny101', 871189], ['Dissolving into light', 'Shine Chime', 'Qvantor', 879797],
  ['Finding a sacred place', 'E flat Tibetan singing bowl struck', 'mttvn', 535950], ['Gold', 'coin 1', 'robbeman', 495643],
];
export function aboutView() {
  // The emblem of the app: the golden womb, Hiranyagarbha, floating at the heart of a turning mandala.
  const egg = `<div class="about-emblem" aria-hidden="true"><svg viewBox="-160 -160 320 320">
    <defs><radialGradient id="abGlow"><stop offset="0" stop-color="#FFE7A8" stop-opacity=".55"/><stop offset=".5" stop-color="#F2B544" stop-opacity=".15"/><stop offset="1" stop-color="#F2B544" stop-opacity="0"/></radialGradient>
      <linearGradient id="abEgg" x1="0" y1="0" x2=".8" y2="1"><stop offset="0" stop-color="#FFF8E1"/><stop offset=".4" stop-color="#F2B544"/><stop offset="1" stop-color="#8A5414"/></linearGradient>
      <filter id="abBlur" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="3" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <circle r="150" fill="url(#abGlow)"/>
    <g opacity=".75">${mandalaSvg(150, '#F2B544')}</g>
    <g class="about-egg"><path d="M0 -62 C-34 -62 -48 -18 -48 12 C-48 42 -27 62 0 62 C27 62 48 42 48 12 C48 -18 34 -62 0 -62Z" fill="url(#abEgg)" filter="url(#abBlur)"/>
      ${[-36, -20, -4, 12, 28, 44].map((y, k) => `<path d="M${-Math.sqrt(Math.max(0, 1 - ((y - 4) / 58) ** 2)) * 44} ${y} H${Math.sqrt(Math.max(0, 1 - ((y - 4) / 58) ** 2)) * 44}" stroke="#7A4A10" stroke-width="${k === 3 ? 1.6 : 0.8}" opacity=".5"/>`).join('')}
      <path d="M-22 -40 C-32 -24 -36 -6 -34 10" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".55" fill="none"/></g></svg></div>`;
  return `${celestialBg(101, ['#3A2A7A', '#4A1A5A', '#8A6A1A'])}<div class="page fade-in prose"><header class="page-head about-head">${egg}<p class="kicker">About</p><h1>Lokdharshan</h1><p><span class="sa" style="color:var(--gold)">लोकदर्शन</span>, "a vision of the worlds". It is a guide to the cosmos as the Hindu Puranas describe it.</p></header>
    <h2>How it is made</h2><p>Every loka, graha and devata page is written from the Puranas, chiefly the Bhagavata Purana (Canto 5) and the Vishnu Purana (Book 2), and lists its sources. In lists, devatas are shown by their traditional emblems: the weapons, instruments and signs they carry. On each devata’s page their form gathers out of particles of light and resolves into an AI-generated illustration prompted with their traditional iconography. These are artistic impressions: the objects they hold may not always match the texts.</p>
    <h2>Your yatra</h2><p>Lokdharshan can be read freely, page by page. It can also be walked as a pilgrimage: each station you walk in a 3D world, each devata you meet and each page you sit with gathers punya. As the Puranas say, the higher worlds are reached by merit, so their walks open as your punya grows; the lower worlds open as you descend through them one by one, starting from our own Bhurloka. Every page stays readable at any time.</p>
    <p><a href="#/prashna">Prashna</a> asks questions drawn from these pages, and <a href="#/lila">Lila</a> offers three short journeys in 3D. Your progress is kept only in this browser; on the <a href="#/yatra">Yatra</a> page you can save a copy and restore it on another device.</p>
    <h2>The verses</h2><p>Loka, graha and time pages quote the Sanskrit verses they draw on. The Devanagari and IAST romanization follow the standard text of the Bhagavata Purana, Bhagavad Gita and Rig Veda. The English renderings are Lokdharshan’s own, made from the Sanskrit and kept close to it. Each reference links to the full verse with word-for-word meanings.</p>
    ${versesSection('about', 'The golden womb')}
    <h2>Where the texts differ</h2><ul>
      <li>The Vishnu Purana names the lower worlds Atala, Vitala, Nitala, Gabhastimat, Mahatala, Sutala and Patala. Lokdharshan follows the Bhagavata’s order.</li>
      <li>Distances to the upper lokas come from the Vishnu Purana. The Bhagavata focuses on the heights of the grahas.</li>
      <li>The order of the outer oceans, the names of the Seven Sages and some rulers vary between Puranas and editions.</li>
      <li>Yojanas are a traditional measure whose length varies. Read the figures as describing a sacred cosmos, not as measurements comparable with modern astronomy.</li></ul>
    <h2>All sources</h2><ul class="sources">${Object.values(SOURCES).map((s) => `<li><a href="${s.url}" target="_blank" rel="noopener">${esc(s.title)}</a> — ${esc(s.note)}</li>`).join('')}</ul>
    <h2>Sounds of the walks</h2><p>The sounds heard in the 3D worlds are field recordings shared on <a href="https://freesound.org" target="_blank" rel="noopener">Freesound</a> under CC0 (public domain). With thanks to the recordists:</p>
    <ul class="sources">${SOUND_CREDITS.map(([what, title, who, id]) => `<li>${esc(what)}: <a href="https://freesound.org/s/${id}/" target="_blank" rel="noopener">${esc(title)}</a> by ${esc(who)}</li>`).join('')}</ul>
    <p>The ground of the walks uses photographed surfaces from <a href="https://polyhaven.com" target="_blank" rel="noopener">Poly Haven</a>, also CC0, toned to each world’s own colours:</p>
    <ul class="sources">${[['Grass', 'leafy_grass', 'Charlotte Baglioni'], ['Earth and paths', 'forrest_ground_01', 'Rob Tuytel'], ['Sand', 'coast_sand_01', 'Rob Tuytel'], ['Rock', 'rock_face_03', 'Dario Barresi and Rico Cilliers']]
      .map(([what, id, who]) => `<li>${what}: <a href="https://polyhaven.com/a/${id}" target="_blank" rel="noopener">${id}</a> by ${who}</li>`).join('')}</ul>
    <p>The trees, pines, bushes, ferns, flowers, grasses and rocks are from the <a href="https://quaternius.com" target="_blank" rel="noopener">Stylized Nature MegaKit</a> by Quaternius, through <a href="https://poly.pizza" target="_blank" rel="noopener">Poly Pizza</a>, also CC0. Their textures were resized and recompressed for the web; in the heavens and caverns their leaves take each world’s colour.</p>
    <p>The skies are photographed skies from Poly Haven (CC0), each turned so its sun stands where the world’s does, colour-graded to the world, and used to light it as well:</p>
    <ul class="sources">${[['Bhurloka', 'kloppenheim_06_puresky', 'Kloppenheim 06', 'Greg Zaal and Jarod Guest'], ['Bhuvarloka', 'kloofendal_38d_partly_cloudy_puresky', 'Kloofendal 38d Partly Cloudy', 'Greg Zaal and Jarod Guest'],
      ['Svarloka', 'kloofendal_48d_partly_cloudy_puresky', 'Kloofendal 48d Partly Cloudy', 'Greg Zaal and Jarod Guest'], ['Maharloka', 'kloofendal_misty_morning_puresky', 'Kloofendal Misty Morning', 'Greg Zaal'],
      ['Janaloka', 'qwantani_dusk_2_puresky', 'Qwantani Dusk 2', 'Greg Zaal and Jarod Guest'], ['Tapoloka', 'industrial_sunset_puresky', 'Industrial Sunset', 'Jarod Guest and Sergej Majboroda'],
      ['Satyaloka', 'qwantani_late_afternoon_puresky', 'Qwantani Late Afternoon', 'Greg Zaal and Jarod Guest'], ['Dhruvaloka', 'qwantani_night_puresky', 'Qwantani Night', 'Greg Zaal and Jarod Guest'],
      ['Vaikuntha', 'kloofendal_43d_clear_puresky', 'Kloofendal 43d Clear', 'Greg Zaal'], ['Pitriloka', 'wasteland_clouds_puresky', 'Wasteland Clouds', 'Jarod Guest and Sergej Majboroda'],
      ['Ananta Shesha', 'qwantani_dusk_1_puresky', 'Qwantani Dusk 1', 'Greg Zaal and Jarod Guest'], ['Garbhodaka', 'rosendal_park_sunset_puresky', 'Rosendal Park Sunset', 'Dimitrios Savva and Jarod Guest']]
      .map(([where, id, name, who]) => `<li>${where}: <a href="https://polyhaven.com/a/${id}" target="_blank" rel="noopener">${name} (Pure Sky)</a> by ${who}</li>`).join('')}</ul>
    <p>The caverns of the lower worlds have no sky: they are lit by the jewels in their vaults.</p>
    <p>The rakshasas who hunt the forest edges, and Baka in his grove, are a sculpted, horned rakshasa made for Lokdharshan, likewise given a skeleton and his prowl, blows and stagger by the game itself; the other monsters are smoke and embers.</p>
    <p>The pilgrim you walk as is a hero whose clothes, colours and astra are yours to choose: made in <a href="https://www.blender.org" target="_blank" rel="noopener">Blender</a> on a body from <a href="https://static.makehumancommunity.org/mpfb.html" target="_blank" rel="noopener">MPFB</a> (CC0). You can also walk as the saffron sage, with his staff and chakra: a sculpted figure made for Lokdharshan, rigged and given his walk, bow and seat with <a href="https://mesh2motion.org" target="_blank" rel="noopener">Mesh2Motion</a>. With the Pilgrim button you can walk instead as Quaternius's animated <a href="https://poly.pizza/m/HMnuH5geEG" target="_blank" rel="noopener">Man</a> or <a href="https://poly.pizza/m/9kF7eTDbhO" target="_blank" rel="noopener">Woman</a> (CC0), re-dressed in saffron and cream.</p>
    <p>The creatures of Bhurloka in the story game are Quaternius's animated ${[['Cow', '5XSc2Fka3F'], ['Bull', 'a8PIIYwF7r'], ['Deer', 'T6Cs7tmMHJ'], ['Stag', 'tQdzbZ1Cmw'], ['Horse', 'qvTrSG9pZF'], ['Snake', 'x9x0viZs8V']].map(([n, id]) => `<a href="https://poly.pizza/m/${id}" target="_blank" rel="noopener">${n}</a>`).join(', ')} (CC0), with their spare animations removed. The <a href="https://poly.pizza/m/a27MA0rXyyj" target="_blank" rel="noopener">Elephant</a> and the <a href="https://poly.pizza/m/5A3w06FXUup" target="_blank" rel="noopener">Tiger</a> are by Poly by Google, under <a href="https://creativecommons.org/licenses/by/3.0/" target="_blank" rel="noopener">CC-BY 3.0</a>, through Poly Pizza; the elephant’s texture was resized.</p> <p>The yaksha who keeps the lake was made in Blender on a body from MPFB (CC0), as the rakshasa was.</p> <p>The birds of the worlds (parrots, swans, cranes, doves, peacocks and eagles), the fish and the dolphins were made for this site in Blender.</p>
    <p class="note">Lokdharshan is a learning tool. For practice and interpretation, consult a teacher of your own tradition.</p></div>`;
}

export function notFound() { return `<div class="page"><h1>Not found</h1><p class="muted">That world isn’t on the map. <a href="#/lokas">See all lokas</a>.</p></div>`; }

// ---------------------------------------------------------------- search index
export function searchIndex() {
  const items = [];
  ALL_REALMS.forEach((l) => items.push({ t: l.name, sub: l.epithet, sa: l.sa, href: '#/loka/' + l.id, em: 'lotusFull', k: [l.name, l.sa, ...(l.aka || []), l.epithet, ...(l.inhabitants || [])].join(' ') }));
  ALL_GRAHAS.forEach((g) => items.push({ t: g.name, sub: g.kind, sa: g.sa, href: '#/graha/' + g.id, em: g.emblem, k: [g.name, g.sa, g.kind, g.day].join(' ') }));
  DEVATAS.forEach((d) => items.push({ t: d.name, sub: d.role, sa: d.sa, href: d.link || '#/devata/' + d.id, em: d.emblem, k: [d.name, d.sa, d.role, d.vahana, d.consort, ...d.attributes].join(' ') }));
  DVIPAS.forEach((d) => items.push({ t: d.name, sub: 'Dvipa · ocean of ' + d.ocean, sa: d.sa, href: '#/bhumandala?ring=' + d.id, em: 'earth', k: [d.name, d.sa, d.ocean, d.tree].join(' ') }));
  VARSHAS.forEach((v) => items.push({ t: v.name, sub: 'Varsha of Jambudvipa', sa: '', href: '#/bhumandala?tab=jambu&varsha=' + v.id, em: 'compass', k: v.name + ' ' + v.note }));
  YUGAS.forEach((y) => items.push({ t: y.name, sub: 'Yuga · ' + num(y.years) + ' years', sa: y.sa, href: '#/kala?yuga=' + y.id, em: 'chakra', k: y.name + ' ' + y.note }));
  VERSES.forEach((v) => { const k = v.for[0], href = lokaById(k) ? '#/loka/' + k : grahaById(k) ? '#/graha/' + k : '#/' + k;
    items.push({ t: v.ref, sub: v.en.slice(0, 90) + '…', sa: '', href, em: 'book', k: [v.ref, v.iast, v.en].join(' ') }); });
  items.push({ t: 'Mount Meru', sub: 'The golden axis of the world', sa: 'मेरु', href: '#/bhumandala?tab=jambu&varsha=ilavrita', em: 'earth', k: 'meru sumeru brahmapuri mountain' });
  return items;
}
