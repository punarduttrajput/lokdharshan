// The map of a walkable world, in place of a guide that walks the yatri: a small round map in the corner, north up,
// with the yatri at its centre, and the whole land when it is opened (a tap on it, or M). It is drawn from the land
// itself (its heights, waters and climates) and starts hidden: the land shows only where the yatri has been, and a
// place is on the map once it has been seen. What is still to be done is marked: the next place, and the sites of
// the missions open now (given by the life, live.js).
// What has been seen is kept in this browser, per world, apart from the life and the yatra: it is only a map.
import { t, tx } from '../i18n/index.js';

const STORE = 'lokdharshan.map.';
const G = 64; // the cells of the fog, across the map
const REVEAL = 75; // metres seen round the yatri
const TEX = 256; // the land's picture, across

export function createWorldMap({ container, world, real, bounds, spots, titles, Y, nextPlace = () => -1, aim = (i) => spots[i], marks = () => [], onDiscover, extraPanel }) {
  const B = bounds || real.bounds || { x: 0, z: 0, r: 330 }, x0 = B.x - B.r, z0 = B.z - B.r, S = B.r * 2;
  const toU = (x) => (x - x0) / S, toV = (z) => (z - z0) / S;
  // ---- what has been seen: the fog's cells and the places found ----
  const key = STORE + world.id;
  let fog = new Uint8Array(G * G), found = new Set();
  try {
    const s = JSON.parse(localStorage.getItem(key) || 'null');
    if (s?.fog) { const b = atob(s.fog); for (let i = 0; i < Math.min(b.length, fog.length); i++) fog[i] = b.charCodeAt(i); }
    (s?.found || []).forEach((id) => found.add(id));
  } catch { /* storage blocked or old */ }
  let dirty = false, saveT = 0;
  const save = () => { dirty = false; try { localStorage.setItem(key, JSON.stringify({ fog: btoa(String.fromCharCode(...fog)), found: [...found] })); } catch { /* storage full or blocked */ } };
  const seen = (x, z) => { const i = Math.floor(toU(x) * G), j = Math.floor(toV(z) * G); return i >= 0 && j >= 0 && i < G && j < G && fog[j * G + i] > 0; };
  const ids = titles.map((_, i) => spots[i].id ?? i);

  // ---- the land's picture, made a few rows at a time once the world is up ----
  const land = document.createElement('canvas'); land.width = land.height = TEX;
  const lc = land.getContext('2d'), img = lc.createImageData(TEX, TEX); let row = 0;
  // (the ground's cached heights where the world has them: the full shape costs a dozen octaves of noise a point)
  const WL = real.waterLevel ?? -1e9, H = real.heightFast || ((x, z) => real.height(x, z));
  const mix = (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  const sm = (a, b, x) => { const q = Math.max(0, Math.min(1, (x - a) / (b - a))); return q * q * (3 - 2 * q); };
  const DEEP = [22, 48, 72], SHAL = [52, 104, 128], LOW = [74, 104, 52], MID = [118, 118, 76], ROCK = [128, 120, 108], SNOW = [236, 240, 244], STRAW = [160, 142, 92], LUSH = [46, 86, 40], FROST = [170, 182, 172];
  // rows painted until the frame's few milliseconds are spent (at most n), and only those rows sent to the canvas
  function paintRows(n, ms = 3) {
    const d = S / TEX, e = d * 0.8, r0 = row, end = performance.now() + ms;
    for (let k = 0; k < n && row < TEX && (k === 0 || performance.now() < end); k++, row++) {
      const z = z0 + (row + 0.5) * d;
      for (let col = 0; col < TEX; col++) {
        const x = x0 + (col + 0.5) * d, h = H(x, z); let c;
        if (h < WL) c = mix(SHAL, DEEP, sm(0, 6, WL - h));
        else {
          c = mix(LOW, MID, sm(2, 18, h)); c = mix(c, ROCK, sm(16, 40, h));
          const cz = real.climate?.(x, z);
          if (cz) { c = mix(c, LUSH, (cz.wet || 0) * 0.5); c = mix(c, STRAW, (cz.arid || 0) * 0.6); c = mix(c, FROST, ((cz.cold || 0) + (cz.alpine || 0)) * 0.4); }
          c = mix(c, SNOW, sm(48 - 30 * ((cz?.himavan || 0) + (cz?.alpine || 0)), 60 - 30 * ((cz?.himavan || 0) + (cz?.alpine || 0)), h));
          // the hills lit from the north-west, so the land's shape shows
          const sh = Math.max(-1, Math.min(1, ((H(x - e, z - e) - H(x + e, z + e)) / e) * 0.35));
          c = c.map((v) => v * (1 + sh * 0.45));
          if (h < WL + 0.6) c = mix(c, [196, 182, 140], 0.45); // the shore's sand
        }
        const o = (row * TEX + col) * 4; img.data[o] = c[0]; img.data[o + 1] = c[1]; img.data[o + 2] = c[2]; img.data[o + 3] = 255;
      }
    }
    if (row > r0) lc.putImageData(img, 0, 0, 0, r0, TEX, row - r0);
  }
  // ---- the fog over it: a small picture, softened as it is drawn larger ----
  const fogC = document.createElement('canvas'); fogC.width = fogC.height = G; const fc = fogC.getContext('2d'), fimg = fc.createImageData(G, G);
  const paintFog = () => { for (let i = 0; i < G * G; i++) { const o = i * 4; fimg.data[o] = 30; fimg.data[o + 1] = 15; fimg.data[o + 2] = 9; fimg.data[o + 3] = fog[i] ? 0 : 236; } fc.putImageData(fimg, 0, 0); };
  paintFog();

  // ---- the small map ----
  const mini = document.createElement('button'); mini.type = 'button'; mini.className = 'wmap-mini';
  mini.setAttribute('aria-label', t('Open the map')); mini.title = t('Map (M)');
  const mc = document.createElement('canvas'); mini.appendChild(mc); container.appendChild(mini);
  const m2 = mc.getContext('2d');
  // ---- the whole map, opened over the world ----
  const full = document.createElement('div'); full.className = 'wmap-full'; full.hidden = true;
  full.innerHTML = `<div class="wmap-card" role="dialog" aria-modal="true" aria-label="${t('Map of {name}', { name: world.name })}">
    <header class="wmap-head"><div><p class="kicker">${t('Map')}</p><h2>${world.name} <span class="sa">${world.sa || ''}</span></h2></div>
      <button type="button" class="wmap-x" aria-label="${t('Close the map')}">✕</button></header>
    <div class="wmap-body"><canvas class="wmap-canvas"></canvas><aside class="wmap-side"><p class="wmap-found"></p><ul class="wmap-list"></ul><div class="wmap-extra"></div></aside></div>
    <p class="wmap-hint muted">${t('The map fills in as you walk. M or Esc closes it.')}</p></div>`;
  document.body.appendChild(full); // (over everything the life puts on screen)
  const fcv = full.querySelector('.wmap-canvas'), f2 = fcv.getContext('2d');
  let focus = null; // a mark to show, when the map is opened on one (a mission's "Show on the map")

  const arrow = (g, x, y, ang, r, col) => { g.save(); g.translate(x, y); g.rotate(ang); g.beginPath(); g.moveTo(0, -r); g.lineTo(r * 0.72, r * 0.8); g.lineTo(0, r * 0.42); g.lineTo(-r * 0.72, r * 0.8); g.closePath();
    g.fillStyle = col; g.shadowColor = 'rgba(0,0,0,.6)'; g.shadowBlur = 4; g.fill(); g.lineWidth = Math.max(1, r * 0.14); g.strokeStyle = '#1a1206'; g.stroke(); g.restore(); };
  const dot = (g, x, y, r, fill, ring) => { g.beginPath(); g.arc(x, y, r, 0, 6.283); g.fillStyle = fill; g.fill(); if (ring) { g.lineWidth = Math.max(1, r * 0.35); g.strokeStyle = ring; g.stroke(); } };
  const markCol = { site: '#7fd8ff', cow: '#f2e7c8', item: '#ffd77a', ride: '#ffb0c8', foe: '#ff5a3a' };
  // the yatri faces (sin h, cos h) in x and z; on the map x runs right and z down, so the arrow turns by π − h
  const FACE = "Eczar, Arima, Georgia, serif";
  const yAng = () => Math.PI - (Y.heading || 0);

  function drawMini(time) {
    const px = Math.round(mini.clientWidth * Math.min(2, devicePixelRatio || 1)); if (!px) return;
    if (mc.width !== px) { mc.width = mc.height = px; }
    const g = m2, R = px / 2, view = 260, k = px / view; // metres across
    g.clearRect(0, 0, px, px); g.save(); g.beginPath(); g.arc(R, R, R, 0, 6.283); g.clip();
    g.fillStyle = '#1a0d08'; g.fillRect(0, 0, px, px);
    const sx = (x) => R + (x - Y.pos.x) * k, sz = (z) => R + (z - Y.pos.z) * k;
    g.imageSmoothingEnabled = true;
    g.drawImage(land, sx(x0), sz(z0), S * k, S * k); g.drawImage(fogC, sx(x0), sz(z0), S * k, S * k);
    drawMarks(g, sx, sz, Math.max(3, px * 0.035), time, false, R);
    arrow(g, R, R, yAng(), px * 0.07, '#ffe7a8');
    g.restore();
    g.beginPath(); g.arc(R, R, R - 1, 0, 6.283); g.lineWidth = 2; g.strokeStyle = 'rgba(255,231,168,.55)'; g.stroke();
    g.fillStyle = 'rgba(255,231,168,.9)'; g.font = `600 ${Math.round(px * 0.09)}px ${FACE}`; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(t('N'), R, px * 0.03);
  }
  // the places found, the next place, and the missions' sites; on the small map, what lies beyond its edge is shown
  // at the edge as an arrow toward it (only the next place and the sites)
  function drawMarks(g, sx, sz, r, time, labels, R) {
    const want = nextPlace(), pulse = 0.5 + 0.5 * Math.sin(time * 4); let byWay = false;
    const edge = (x, y, col) => { if (!R) return [x, y, false]; const dx = x - R, dy = y - R, d = Math.hypot(dx, dy), lim = R - r * 1.8; if (d <= lim) return [x, y, false]; return [R + (dx / d) * lim, R + (dy / d) * lim, true, Math.atan2(dy, dx) + Math.PI / 2, col]; };
    const taken = []; // [x, y, half its width, half its height]: what a name may not cover (the marks, the yatri, the names before it)
    const keep = (x, y, q = r * 1.5) => taken.push([x, y, q, q]); if (labels) keep(sx(Y.pos.x), sz(Y.pos.z), r * 2.6);
    // the next place: where to walk to reach it (the foot of its climb, the boat to it), when that is not the place itself
    if (want >= 0 && spots[want]) { const A = aim(want), s = spots[want];
      if (A && Math.hypot(A.x - s.x, A.z - s.z) > 3) { const [x, y, out, ang] = edge(sx(A.x), sz(A.z));
        if (out) arrow(g, x, y, ang, r * 1.3, '#ffd77a');
        else { g.beginPath(); g.arc(x, y, r * (1.6 + pulse * 0.8), 0, 6.283); g.lineWidth = Math.max(1.5, r * 0.4); g.strokeStyle = `rgba(255,215,122,${0.5 + pulse * 0.5})`; g.stroke(); dot(g, x, y, r * 0.8, '#ffd77a', '#1a1206'); }
        byWay = true; } }
    const names = []; // [text, x, y, what it stands clear of]: written after every mark is drawn
    titles.forEach((title, i) => {
      const s = spots[i], isNext = i === want, known = found.has(ids[i]);
      if (!known && !isNext) return;
      let [x, y, out, ang] = edge(sx(s.x), sz(s.z));
      if (out && (!isNext || byWay)) return;
      if (labels) keep(x, y);
      if (out) { arrow(g, x, y, ang, r * 1.3, '#ffd77a'); return; }
      if (isNext && !byWay) { g.beginPath(); g.arc(x, y, r * (1.6 + pulse * 0.8), 0, 6.283); g.lineWidth = Math.max(1.5, r * 0.4); g.strokeStyle = `rgba(255,215,122,${0.5 + pulse * 0.5})`; g.stroke(); }
      dot(g, x, y, r, known ? '#ffd77a' : 'rgba(255,215,122,.35)', '#1a1206');
      if (labels && (known || isNext)) names[isNext ? 'unshift' : 'push']([known ? title : t('A place not yet found'), x, y]); // (the next place has first choice of room)
    });
    for (const m of marks()) {
      if (m.hidden && !seen(m.x, m.z)) continue;
      let [x, y, out, ang] = edge(sx(m.x), sz(m.z));
      const col = markCol[m.kind] || '#7fd8ff';
      if (out) { if (m.kind === 'site') arrow(g, x, y, ang, r * 1.1, col); continue; }
      if (m.kind === 'site') { g.save(); g.translate(x, y); g.rotate(Math.PI / 4); g.fillStyle = col; g.strokeStyle = '#0b1a24'; g.lineWidth = Math.max(1, r * 0.3); g.fillRect(-r, -r, r * 2, r * 2); g.strokeRect(-r, -r, r * 2, r * 2); g.restore(); }
      else dot(g, x, y, r * (m.kind === 'item' ? 0.7 : 0.8), col, '#1a1206');
      if (labels) keep(x, y);
      if (labels && m.label) names.push([m.label, x, y]);
    }
    for (const [text, x, y] of names) label(g, text, x, y, r, taken);
    if (focus) { const x = sx(focus.x), y = sz(focus.z); g.beginPath(); g.arc(x, y, r * (2.4 + pulse), 0, 6.283); g.lineWidth = Math.max(2, r * 0.45); g.strokeStyle = '#7fd8ff'; g.stroke(); }
  }
  // a name is written above its mark, or below or beside it where that is free, and left out where nothing is (every
  // name is in the list beside the map)
  function label(g, text, x, y, r, taken) {
    text = tx(text); // (a name from the life's own text, in the reader's language)
    if (text.length > 30) text = text.slice(0, 28).trim() + '…'; // (the whole name is in the list beside the map)
    g.font = `600 ${Math.round(r * 2.6)}px ${FACE}`; g.textAlign = 'center'; g.textBaseline = 'middle';
    const half = g.measureText(text).width / 2 + 4, W = g.canvas.width, h = r * 1.45, cx = (v) => Math.max(half, Math.min(W - half, v));
    // (each spot is the middle of the name's box, h half its height)
    const spot = [[cx(x), y - r * 1.6 - h], [cx(x), y + r * 1.6 + h], [x + half + r * 1.6, y], [x - half - r * 1.6, y], [x + half + r, y - r * 1.4 - h], [x - half - r, y - r * 1.4 - h], [x + half + r, y + r * 1.4 + h], [x - half - r, y + r * 1.4 + h]].find(([a, b]) => a - half >= 0 && a + half <= W && b - h >= 0 && b + h <= W && !taken.some(([p, q, w, v]) => Math.abs(a - p) < half + w && Math.abs(b - q) < h + v));
    if (!spot) return; [x, y] = spot; taken.push([x, y, half, h]);
    g.lineWidth = Math.max(2, r * 0.9); g.strokeStyle = 'rgba(28,12,6,.92)'; g.strokeText(text, x, y); g.fillStyle = '#fff3d6'; g.fillText(text, x, y);
  }
  function drawFull(time) {
    const css = fcv.clientWidth; const px = Math.round(css * Math.min(2, devicePixelRatio || 1)); if (!px) return;
    if (fcv.width !== px) { fcv.width = fcv.height = px; }
    const g = f2, k = px / S, sx = (x) => (x - x0) * k, sz = (z) => (z - z0) * k;
    g.fillStyle = '#1a0d08'; g.fillRect(0, 0, px, px); g.imageSmoothingEnabled = true;
    g.drawImage(land, 0, 0, px, px); g.drawImage(fogC, 0, 0, px, px);
    drawMarks(g, sx, sz, Math.max(4, px * 0.009), time, true, 0);
    arrow(g, sx(Y.pos.x), sz(Y.pos.z), yAng(), px * 0.022, '#ffe7a8');
    g.fillStyle = 'rgba(255,231,168,.9)'; g.font = `600 ${Math.round(px * 0.03)}px ${FACE}`; g.textAlign = 'center'; g.textBaseline = 'top'; g.fillText(t('N'), px / 2, px * 0.012);
  }
  function fillSide() {
    const n = titles.length, k = ids.filter((id) => found.has(id)).length, want = nextPlace();
    full.querySelector('.wmap-found').textContent = t('{k} of {n} places found', { k, n });
    full.querySelector('.wmap-list').innerHTML = titles.map((title, i) => found.has(ids[i]) || i === want
      ? `<li class="${i === want ? 'next' : ''}">${i === want ? '◎' : '✦'} ${esc(found.has(ids[i]) ? title : t('A place not yet found'))}${i === want ? ` <small>${t('next')}</small>` : ''}</li>` : '').join('');
    const ex = full.querySelector('.wmap-extra'); ex.innerHTML = extraPanel?.() || '';
  }
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  let isOpen = false;
  function open(mark = null) { focus = mark; isOpen = true; full.hidden = false; Y.mapOpen = true; Y.keys?.clear(); fillSide(); drawFull(performance.now() / 1000); full.querySelector('.wmap-x').focus({ preventScroll: true }); }
  function close() { isOpen = false; full.hidden = true; focus = null; Y.mapOpen = false; }
  mini.addEventListener('click', () => open());
  full.querySelector('.wmap-x').addEventListener('click', close);
  full.addEventListener('pointerdown', (e) => { if (e.target === full) close(); });
  const onKey = (e) => {
    if (/input|textarea|select/i.test(document.activeElement?.tagName)) return;
    if (e.key === 'Escape' && isOpen) { e.preventDefault(); close(); }
    else if ((e.key === 'm' || e.key === 'M') && !e.repeat && !e.ctrlKey && !e.metaKey) { e.preventDefault(); isOpen ? close() : open(); }
  };
  addEventListener('keydown', onKey);

  // ---- each frame: the land drawn on, the fog lifted round the yatri, places found, the maps redrawn ----
  const coarse = matchMedia('(pointer: coarse)').matches; let miniT = -1, fullT = -1, revealT = -1, ready = 0, t0 = -1;
  function update(time) {
    if (t0 < 0) t0 = time;
    if (row < TEX) { paintRows(time - ready > 0.5 ? 12 : 0); if (!ready) ready = time; }
    if (time - revealT > 0.3) {
      revealT = time; let changed = false;
      const ci = toU(Y.pos.x) * G, cj = toV(Y.pos.z) * G, cr = (REVEAL / S) * G;
      for (let j = Math.floor(cj - cr); j <= Math.ceil(cj + cr); j++) for (let i = Math.floor(ci - cr); i <= Math.ceil(ci + cr); i++) {
        if (i < 0 || j < 0 || i >= G || j >= G || fog[j * G + i]) continue;
        if (Math.hypot(i + 0.5 - ci, j + 0.5 - cj) <= cr) { fog[j * G + i] = 1; changed = true; }
      }
      if (changed) { paintFog(); dirty = true; }
      titles.forEach((title, i) => { const s = spots[i]; if (found.has(ids[i]) || Math.hypot(s.x - Y.pos.x, s.z - Y.pos.z) > REVEAL + (s.r || 0)) return; found.add(ids[i]); dirty = true; if (time - t0 > 2) onDiscover?.(i, title); }); // (not the place the walk starts at)
      if (dirty && time - saveT > 3) { saveT = time; save(); }
    }
    if (time - miniT > (coarse ? 0.25 : 0.12) && !isOpen) { miniT = time; drawMini(time); }
    if (isOpen && time - fullT > 0.1) { fullT = time; drawFull(time); }
  }
  return {
    update, open, close, get isOpen() { return isOpen; }, found: (i) => found.has(ids[i]), seen,
    dispose() { if (dirty) save(); removeEventListener('keydown', onKey); mini.remove(); full.remove(); },
  };
}
