// Painted SVG illustrations, one per realm, 1200×520. Each is built from layered light: a graded sky,
// haze between depth planes, turbulence-shaped clouds and rock, volumetric light shafts, lit and shadowed
// architecture, reflections, and a film grain over the whole. Animation is CSS only (see .scene).

const W = 1200, H = 520;
const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const f = (n) => (+n).toFixed(1);

// ---------- a per-scene registry of gradients and filters ----------
function ctxFor(id, seed) {
  let n = 0; const defs = [];
  const uid = (p) => `${id}-${p}${n++}`;
  const stops = (s) => s.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}" stop-opacity="${a}"/>`).join('');
  return {
    id, defs,
    lg(s, x1 = 0, y1 = 0, x2 = 0, y2 = 1) { const k = uid('l'); defs.push(`<linearGradient id="${k}" x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}">${stops(s)}</linearGradient>`); return `url(#${k})`; },
    rg(s, cx = 0.5, cy = 0.5, r = 0.5, fx, fy) { const k = uid('r'); defs.push(`<radialGradient id="${k}" cx="${cx}" cy="${cy}" r="${r}"${fx != null ? ` fx="${fx}" fy="${fy}"` : ''}>${stops(s)}</radialGradient>`); return `url(#${k})`; },
    filters: `
      <filter id="${id}-cloud" x="-20%" y="-50%" width="140%" height="200%"><feTurbulence type="fractalNoise" baseFrequency="0.012 0.03" numOctaves="5" seed="${seed}"/><feDisplacementMap in="SourceGraphic" scale="70" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="2.2"/></filter>
      <filter id="${id}-rock" x="-5%" y="-20%" width="110%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.035" numOctaves="4" seed="${seed + 3}"/><feDisplacementMap in="SourceGraphic" scale="22" xChannelSelector="R" yChannelSelector="G"/></filter>
      <filter id="${id}-blur8"><feGaussianBlur stdDeviation="8"/></filter>
      <filter id="${id}-blur24" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="24"/></filter>
      <filter id="${id}-glow" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <filter id="${id}-nebula" x="-30%" y="-30%" width="160%" height="160%"><feTurbulence type="fractalNoise" baseFrequency="0.006" numOctaves="4" seed="${seed + 7}"/><feDisplacementMap in="SourceGraphic" scale="160" xChannelSelector="R" yChannelSelector="B"/><feGaussianBlur stdDeviation="14"/></filter>
      <filter id="${id}-grain" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves="2" seed="${seed}" stitchTiles="stitch"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .09 0"/></filter>
      <filter id="${id}-ripple" x="0" y="-20%" width="100%" height="140%"><feTurbulence type="fractalNoise" baseFrequency="0.002 0.09" numOctaves="2" seed="${seed + 11}"/><feDisplacementMap in="SourceGraphic" scale="16" xChannelSelector="R" yChannelSelector="G"/><feGaussianBlur stdDeviation="1.5"/></filter>
      <pattern id="${id}-scales" width="16" height="12" patternUnits="userSpaceOnUse"><path d="M0 12 Q8 0 16 12" fill="none" stroke="#000" stroke-opacity=".28" stroke-width="1.4"/></pattern>`,
  };
}

// ---------- shared painting helpers ----------
const sky = (x, top, mid, bottom, light, lx = 0.5, ly = 0.4) => `<rect width="${W}" height="${H}" fill="${x.lg([[0, top], [0.55, mid], [1, bottom]])}"/>` +
  `<rect width="${W}" height="${H}" fill="${x.rg([[0, light, 0.85], [0.25, light, 0.35], [1, light, 0]], lx, ly, 0.75)}"/>`;
const nebula = (x, r, cols, op = 0.5) => `<g filter="url(#${x.id}-nebula)" opacity="${op}">${cols.map((c) => `<ellipse cx="${f(r() * W)}" cy="${f(r() * H * 0.6)}" rx="${f(160 + r() * 260)}" ry="${f(50 + r() * 90)}" fill="${c}" transform="rotate(${f(-20 + r() * 40)} 600 260)"/>`).join('')}</g>`;
const stars = (x, r, n, y1 = H, col = '#fff') => {
  let s = '';
  for (let i = 0; i < n; i++) {
    const cx = r() * W, cy = r() * y1, big = r() < 0.08, rad = big ? 1.4 + r() * 1.2 : 0.4 + r() * r() * 1.4;
    s += `<circle class="${big ? 'tw' : ''}" style="animation-delay:${f(r() * 4)}s" cx="${f(cx)}" cy="${f(cy)}" r="${f(rad)}" fill="${col}" opacity="${f(0.35 + r() * 0.6)}"${big ? ` filter="url(#${x.id}-glow)"` : ''}/>`;
  }
  return s;
};
// Clouds: a shadow layer under a lit layer, both torn into shape by turbulence.
const clouds = (x, r, n, y, lit, shade, op = 0.9, spread = 50) => {
  const blobs = Array.from({ length: n }, () => { const cx = r() * (W + 200) - 100, w = 140 + r() * 260, cy = y + (r() - 0.5) * spread; return [cx, cy, w]; });
  const layer = (dy, col) => blobs.map(([cx, cy, w]) => `<ellipse cx="${f(cx)}" cy="${f(cy + dy)}" rx="${f(w / 2)}" ry="${f(w / 6.5)}" fill="${col}"/><ellipse cx="${f(cx - w / 6)}" cy="${f(cy + dy - w / 11)}" rx="${f(w / 3.6)}" ry="${f(w / 7)}" fill="${col}"/><ellipse cx="${f(cx + w / 7)}" cy="${f(cy + dy - w / 9)}" rx="${f(w / 4.5)}" ry="${f(w / 8)}" fill="${col}"/>`).join('');
  return `<g class="drift" style="animation-delay:-${f(r() * 30)}s" opacity="${op}" filter="url(#${x.id}-cloud)"><g>${layer(10, shade)}</g><g>${layer(0, lit)}</g></g>`;
};
// A mountain range: rough-edged silhouette, lit from above, fading into haze at its foot.
const range = (x, r, y, amp, top, foot, step = 46, snow) => {
  let d = `M-40 ${H} L-40 ${y}`, peaks = [];
  for (let px = -40; px <= W + step; px += step) { const py = y - r() * amp; d += ` L${px} ${f(py)}`; if (snow && py < y - amp * 0.72) peaks.push([px, py]); }
  return `<g filter="url(#${x.id}-rock)"><path d="${d} L${W + 40} ${H}Z" fill="${x.lg([[0, top], [1, foot]])}"/>${peaks.map(([px, py]) => `<path d="M${px - 16} ${f(py + 22)} L${px} ${f(py)} L${px + 18} ${f(py + 24)} Q${px} ${f(py + 14)} ${px - 16} ${f(py + 22)}Z" fill="${snow}" opacity=".9"/>`).join('')}</g>`;
};
const haze = (x, y, h, col, op = 0.6) => `<rect x="0" y="${y}" width="${W}" height="${h}" fill="${x.lg([[0, col, 0], [0.5, col, op], [1, col, 0]])}"/>`;
const shafts = (x, cx, cy, n, spread, len, col, op = 0.22, dir = 90) => {
  let s = '';
  for (let i = 0; i < n; i++) {
    const a = (dir - spread / 2 + (spread * (i + 0.5)) / n + (Math.sin(i * 7.3) * spread) / (n * 3)) * Math.PI / 180, w = 0.012 + (Math.cos(i * 3.1) + 1) * 0.012;
    s += `<path d="M${cx} ${cy} L${f(cx + Math.cos(a - w) * len)} ${f(cy + Math.sin(a - w) * len)} L${f(cx + Math.cos(a + w) * len)} ${f(cy + Math.sin(a + w) * len)}Z" fill="${col}" opacity="${f(op * (0.5 + ((i * 37) % 10) / 20))}"/>`;
  }
  return `<g filter="url(#${x.id}-blur8)" class="breathe" style="transform-origin:${cx}px ${cy}px">${s}</g>`;
};
// Architecture with a lit face, a shadowed face, glowing openings and a burnished dome.
const palace = (x, px, py, s, o) => {
  const w = 80 * s, h = 64 * s, lit = o.stone, shade = o.shade, gold = o.gold, glow = o.glow;
  const body = x.lg([[0, lit], [0.55, lit], [0.56, shade], [1, shade]], 0, 0, 1, 0);
  const dome = x.rg([[0, '#FFF8E1'], [0.35, gold], [1, o.goldDeep]], 0.35, 0.3, 0.8);
  const arch = (ax, aw, ah) => `<path d="M${f(ax - aw)} 0 V${f(-ah * 0.6)} Q${f(ax)} ${f(-ah * 1.05)} ${f(ax + aw)} ${f(-ah * 0.6)} V0Z" fill="${glow}"/>`;
  const pillars = Array.from({ length: 6 }, (_, i) => { const qx = -w / 2 + (w / 5) * i; return `<rect x="${f(qx - 2.2 * s)}" y="${f(-h)}" width="${f(4.4 * s)}" height="${f(h)}" fill="${i < 3 ? '#fff' : '#000'}" opacity="${i < 3 ? 0.18 : 0.15}"/>`; }).join('');
  const minaret = (mx) => `<rect x="${f(mx - 5 * s)}" y="${f(-h - 34 * s)}" width="${f(10 * s)}" height="${f(h + 34 * s)}" fill="${body}"/><path d="M${f(mx - 8 * s)} ${f(-h - 34 * s)} Q${f(mx)} ${f(-h - 62 * s)} ${f(mx + 8 * s)} ${f(-h - 34 * s)}Z" fill="${dome}"/>`;
  return `<g transform="translate(${f(px)} ${f(py)})">
    <ellipse cx="0" cy="${f(4 * s)}" rx="${f(w * 0.9)}" ry="${f(8 * s)}" fill="#000" opacity=".35" filter="url(#${x.id}-blur8)"/>
    ${[0, 1, 2].map((k) => `<rect x="${f(-w / 2 - (12 - k * 4) * s)}" y="${f(-(3 - k) * 4 * s)}" width="${f(w + (24 - k * 8) * s)}" height="${f(4 * s)}" fill="${k % 2 ? shade : lit}"/>`).join('')}
    ${minaret(-w / 2 - 6 * s)}${minaret(w / 2 + 6 * s)}
    <rect x="${f(-w / 2)}" y="${f(-h - 12 * s)}" width="${f(w)}" height="${f(h)}" fill="${body}"/>${`<g transform="translate(0 ${f(-12 * s)})">${pillars}</g>`}
    <rect x="${f(-w / 2 - 4 * s)}" y="${f(-h - 18 * s)}" width="${f(w + 8 * s)}" height="${f(7 * s)}" fill="${gold}"/>
    <g transform="translate(0 ${f(-12 * s)})" filter="url(#${x.id}-glow)">${arch(0, 11 * s, 40 * s)}${arch(-w * 0.3, 6 * s, 26 * s)}${arch(w * 0.3, 6 * s, 26 * s)}</g>
    <path d="M${f(-w * 0.42)} ${f(-h - 18 * s)} C${f(-w * 0.42)} ${f(-h - 74 * s)} ${f(w * 0.42)} ${f(-h - 74 * s)} ${f(w * 0.42)} ${f(-h - 18 * s)}Z" fill="${dome}"/>
    <path d="M${f(-w * 0.2)} ${f(-h - 30 * s)} C${f(-w * 0.18)} ${f(-h - 58 * s)} ${f(-w * 0.04)} ${f(-h - 64 * s)} 0 ${f(-h - 64 * s)}" stroke="#fff" stroke-opacity=".55" stroke-width="${f(2.5 * s)}" fill="none"/>
    <path d="M0 ${f(-h - 62 * s)} V${f(-h - 88 * s)}" stroke="${gold}" stroke-width="${f(2.6 * s)}"/><circle cx="0" cy="${f(-h - 90 * s)}" r="${f(4 * s)}" fill="${glow}" filter="url(#${x.id}-glow)"/>
  </g>`;
};
const water = (x, y, top, deep, op = 1) => `<rect x="0" y="${y}" width="${W}" height="${H - y}" fill="${x.lg([[0, top], [1, deep]])}" opacity="${op}"/>` +
  `<g filter="url(#${x.id}-ripple)" opacity=".55">${Array.from({ length: 14 }, (_, i) => `<path d="M0 ${f(y + 6 + i * i * 1.3)} H${W}" stroke="#fff" stroke-opacity="${f(0.25 - i * 0.012)}" stroke-width="${f(0.8 + i * 0.12)}"/>`).join('')}</g>`;
const reflect = (x, y, inner, op = 0.35) => `<g transform="translate(0 ${2 * y}) scale(1 -1)" opacity="${op}" filter="url(#${x.id}-ripple)">${inner}</g>`;
const gem = (x, gx, gy, s, col, hi = '#fff') => `<g class="tw" style="animation-delay:${f((gx * 7 + gy) % 3)}s"><circle cx="${f(gx)}" cy="${f(gy)}" r="${f(s * 4)}" fill="${x.rg([[0, col, 0.55], [1, col, 0]])}"/>
  <path d="M${f(gx)} ${f(gy - s)} L${f(gx + s * 0.85)} ${f(gy - s * 0.2)} L${f(gx)} ${f(gy + s)} L${f(gx - s * 0.85)} ${f(gy - s * 0.2)}Z" fill="${col}"/><path d="M${f(gx)} ${f(gy - s)} L${f(gx + s * 0.85)} ${f(gy - s * 0.2)} L${f(gx)} ${f(gy - s * 0.05)} L${f(gx - s * 0.85)} ${f(gy - s * 0.2)}Z" fill="${hi}" opacity=".65"/><path d="M${f(gx)} ${f(gy - s * 0.05)} L${f(gx + s * 0.85)} ${f(gy - s * 0.2)} L${f(gx)} ${f(gy + s)}Z" fill="#000" opacity=".22"/></g>`;
const gems = (x, r, n, x0, x1, y0, y1, cols) => Array.from({ length: n }, () => gem(x, x0 + r() * (x1 - x0), y0 + r() * (y1 - y0), 3 + r() * 7, cols[Math.floor(r() * cols.length)])).join('');
// Cavern ceiling: hanging rock, lit along its lower edge.
const ceiling = (x, r, col, rim) => { let d = 'M-20 -10 L-20 70'; for (let px = -20; px <= W + 40; px += 30) d += ` L${px} ${f(30 + r() * 70)} L${px + 15} ${f(r() < 0.25 ? 110 + r() * 70 : 20 + r() * 40)}`; d += ` L${W + 20} -10Z`; return `<g filter="url(#${x.id}-rock)"><path d="${d}" fill="${x.lg([[0, col], [0.8, col], [1, rim]])}"/></g>`; };
const floor = (x, r, y, col, rim) => range(x, r, y, 26, rim, col, 36);
// A naga hood: scaled, shaded, crowned with a jewel that lights its surroundings.
const hood = (x, hx, hy, s, body, belly, jewel) => {
  const g = x.lg([[0, belly], [0.45, body], [1, '#000']], 0, 0, 1, 0);
  return `<g transform="translate(${f(hx)} ${f(hy)}) scale(${f(s)})">
    <path d="M-6 0 C-16 50 18 80 0 140" stroke="${body}" stroke-width="30" fill="none" stroke-linecap="round"/><path d="M-6 0 C-16 50 18 80 0 140" stroke="url(#${x.id}-scales)" stroke-width="30" fill="none"/>
    <path d="M0 6 C-38 -6 -42 -64 -22 -96 C-12 -112 12 -112 22 -96 C42 -64 38 -6 0 6Z" fill="${g}"/><path d="M0 6 C-38 -6 -42 -64 -22 -96 C-12 -112 12 -112 22 -96 C42 -64 38 -6 0 6Z" fill="url(#${x.id}-scales)"/>
    <path d="M0 0 C-14 -16 -16 -54 -8 -80 C-4 -86 4 -86 8 -80 C16 -54 14 -16 0 0Z" fill="${belly}" opacity=".55"/>
    <circle cx="0" cy="-66" r="22" fill="${x.rg([[0, jewel, 0.9], [1, jewel, 0]])}"/><circle class="tw" cx="0" cy="-66" r="6.5" fill="${jewel}" filter="url(#${x.id}-glow)"/><circle cx="-2" cy="-68" r="2" fill="#fff"/></g>`;
};
const lotus = (x, lx, ly, s, outer, inner, core = '#FFE7A8') => {
  const p1 = x.lg([[0, '#fff'], [0.6, inner], [1, outer]]), p2 = x.lg([[0, '#fff'], [1, inner]]);
  return `<g transform="translate(${f(lx)} ${f(ly)}) scale(${f(s)})">${[-75, -50, -25, 0, 25, 50, 75].map((a) => `<path d="M0 0 C-24 -30 -16 -76 0 -96 C16 -76 24 -30 0 0Z" fill="${p1}" transform="rotate(${a})"/><path d="M0 -6 V-84" stroke="${outer}" stroke-opacity=".4" stroke-width="1.2" transform="rotate(${a})"/>`).join('')}
    ${[-40, -13, 13, 40].map((a) => `<path d="M0 0 C-15 -24 -9 -58 0 -70 C9 -58 15 -24 0 0Z" fill="${p2}" transform="rotate(${a})"/>`).join('')}<ellipse cx="0" cy="-10" rx="16" ry="9" fill="${core}"/></g>`;
};
const tree = (x, r, tx, ty, s, trunk, leaf, fruit) => `<g transform="translate(${f(tx)} ${f(ty)}) scale(${f(s)})"><path d="M-8 0 C-6 -40 -12 -80 -2 -120 L4 -120 C10 -80 6 -40 10 0Z" fill="${trunk}"/>
  <g filter="url(#${x.id}-cloud)">${Array.from({ length: 9 }, (_, i) => `<circle cx="${f(Math.cos(i) * 46)}" cy="${f(-150 + Math.sin(i * 1.7) * 30)}" r="${f(36 + (i % 3) * 8)}" fill="${i % 2 ? leaf : '#000'}" opacity="${i % 2 ? 1 : 0.18}"/>`).join('')}</g>
  ${fruit ? Array.from({ length: 9 }, (_, i) => `<circle class="tw" style="animation-delay:${i * 0.4}s" cx="${f(Math.cos(i * 2.3) * 52)}" cy="${f(-150 + Math.sin(i * 1.9) * 34)}" r="5" fill="${fruit[i % fruit.length]}" filter="url(#${x.id}-glow)"/>`).join('') : ''}</g>`;
const flames = (x, r, n, x0, x1, y, h) => Array.from({ length: n }, (_, i) => {
  const fx = x0 + (x1 - x0) * (i + 0.5) / n, s = 0.6 + r() * 0.7;
  return `<g class="flicker" style="animation-delay:${f(r())}s;transform-origin:${f(fx)}px ${y}px" filter="url(#${x.id}-glow)"><path d="M${f(fx)} ${y} C${f(fx - 30 * s)} ${f(y - 40 * s)} ${f(fx - 8 * s)} ${f(y - h * 0.7 * s)} ${f(fx + 2)} ${f(y - h * s)} C${f(fx + 14 * s)} ${f(y - h * 0.6 * s)} ${f(fx + 30 * s)} ${f(y - 40 * s)} ${f(fx)} ${y}Z" fill="${x.lg([[0, '#FFFBEA'], [0.22, '#FFD27A'], [0.55, '#FF8A2A'], [1, '#C2410C', 0.15]], 0, 1, 0, 0)}"/><path d="M${f(fx)} ${y} C${f(fx - 10 * s)} ${f(y - 24 * s)} ${f(fx)} ${f(y - h * 0.4 * s)} ${f(fx)} ${f(y - h * 0.55 * s)} C${f(fx + 8 * s)} ${f(y - h * 0.3 * s)} ${f(fx + 10 * s)} ${f(y - 20 * s)} ${f(fx)} ${y}Z" fill="#FFFBEA"/></g>`;
}).join('');
const embers = (r, n, y0, col) => Array.from({ length: n }, () => `<circle class="rise" style="animation-delay:-${f(r() * 6)}s;animation-duration:${f(4 + r() * 5)}s" cx="${f(r() * W)}" cy="${f(y0 + r() * 40)}" r="${f(1 + r() * 2.4)}" fill="${col}"/>`).join('');
const finish = (x, vign = 0.7) => `<rect width="${W}" height="${H}" fill="${x.rg([[0.55, '#000', 0], [1, '#000', vign]], 0.5, 0.45, 0.75)}"/><rect width="${W}" height="${H}" filter="url(#${x.id}-grain)" opacity=".9" style="mix-blend-mode:overlay"/>`;

// ---------- the scenes ----------
const GOLD = { stone: '#FFF6E0', shade: '#D9C59A', gold: '#E9B44C', goldDeep: '#8A5414', glow: '#FFE7A8' };
const SCENES = {
  satya: (x, r) => sky(x, '#3A2A10', '#B8862E', '#FFE9B0', '#FFF8E1', 0.5, 0.55) + nebula(x, r, ['#FFF4D6', '#F2B544', '#FFD9A0'], 0.35) + stars(x, r, 70, 300, '#FFF4D6') +
    shafts(x, 600, 290, 40, 360, 900, '#FFF8E1', 0.28, 0) +
    `<circle cx="600" cy="290" r="260" fill="${x.rg([[0, '#FFFFFF', 1], [0.15, '#FFF4D6', 0.9], [0.5, '#F2B544', 0.25], [1, '#F2B544', 0]])}"/>` +
    [210, 160, 118].map((rr, i) => `<circle class="breathe" style="animation-delay:${i * 0.8}s;transform-origin:600px 290px" cx="600" cy="290" r="${rr}" fill="none" stroke="#FFF8E1" stroke-opacity="${0.18 + i * 0.12}" stroke-width="1.5"/>`).join('') +
    clouds(x, r, 9, 455, '#FFF6E0', '#D9A85A', 0.95, 40) + lotus(x, 600, 410, 2.3, '#E8A3B8', '#FFE3EC') + `<circle cx="600" cy="300" r="34" fill="#FFFFFF" filter="url(#${x.id}-glow)"/>` +
    clouds(x, r, 7, 505, '#FFFFFF', '#E3B66C', 1, 20) + finish(x, 0.45),
  tapa: (x, r) => sky(x, '#1C0E05', '#6B2F0C', '#E07A2A', '#FFB547', 0.5, 0.75) + stars(x, r, 60, 220, '#FFE9B8') + nebula(x, r, ['#FF8A3D', '#B23A0A'], 0.35) +
    range(x, r, 330, 120, '#5A2A0C', '#2A1205', 70, '#FFD9A0') + haze(x, 300, 140, '#E07A2A', 0.45) +
    range(x, r, 420, 40, '#3A1A08', '#160903', 40) + flames(x, r, 9, 120, 1080, 420, 150) + embers(r, 40, 420, '#FFD08A') +
    `<rect y="420" width="${W}" height="100" fill="${x.lg([[0, '#000', 0.2], [1, '#000', 0.85]])}"/>` + finish(x),
  jana: (x, r) => sky(x, '#0E1430', '#3C3C78', '#E6B97A', '#FFE7C2', 0.5, 0.7) + nebula(x, r, ['#9FA9FF', '#FFD9A0', '#C9A0FF'], 0.4) + stars(x, r, 140, 380, '#FFF4D6') +
    clouds(x, r, 10, 400, '#FFE9C6', '#8E7AB0', 0.75, 40) +
    [380, 520, 680, 820].map((cx, i) => { const cy = 240 + (i % 2) * 34; return `<g class="float" style="animation-delay:${i * 0.8}s"><circle cx="${cx}" cy="${cy}" r="90" fill="${x.rg([[0, '#FFF8E1', 0.75], [0.3, '#FFE7A8', 0.3], [1, '#FFE7A8', 0]])}"/><circle cx="${cx}" cy="${cy}" r="15" fill="#FFFFFF" filter="url(#${x.id}-glow)"/></g>`; }).join('') +
    clouds(x, r, 8, 480, '#FFF2DC', '#9F86B8', 1, 30) + finish(x, 0.55),
  mahar: (x, r) => sky(x, '#0D1A2E', '#3E5B7A', '#F2C27A', '#FFE2A8', 0.78, 0.35) + stars(x, r, 60, 260, '#FFF4D6') + shafts(x, 940, 120, 14, 70, 700, '#FFF0C8', 0.2, 130) +
    clouds(x, r, 8, 470, '#F6DDB0', '#5E6E8A', 0.85, 40) +
    [[230, 330, 1], [540, 255, 1.35], [880, 360, 0.95]].map(([ix, iy, s], i) => { const rock = x.lg([[0, '#8A6A42'], [1, '#2E2214']]); return `<g class="float" style="animation-delay:${i}s"><g filter="url(#${x.id}-rock)"><path d="M${ix - 140 * s} ${iy} Q${ix - 60 * s} ${iy + 120 * s} ${ix} ${iy + 150 * s} Q${ix + 60 * s} ${iy + 120 * s} ${ix + 140 * s} ${iy}Z" fill="${rock}"/></g>
      <path d="M${ix - 140 * s} ${iy} Q${ix} ${iy - 16 * s} ${ix + 140 * s} ${iy}" fill="#6E8F4E"/>${tree(x, r, ix + 80 * s, iy, 0.42 * s, '#4A3420', '#5E8A44')}
      <g transform="translate(${ix - 20 * s} ${iy})"><path d="M${-40 * s} 0 V${-36 * s} H${40 * s} V0Z" fill="${x.lg([[0, '#F2DDB0'], [0.5, '#F2DDB0'], [0.51, '#B89A66'], [1, '#B89A66']], 0, 0, 1, 0)}"/><path d="M${-52 * s} ${-34 * s} L0 ${-78 * s} L${52 * s} ${-34 * s}Z" fill="${x.lg([[0, '#C9A24A'], [1, '#6B4A1C']], 0, 0, 1, 1)}"/><rect x="${-9 * s}" y="${-26 * s}" width="${18 * s}" height="${26 * s}" fill="#FFB547" filter="url(#${x.id}-glow)"/></g></g>`; }).join('') +
    `<path class="flow" d="M560 300 C620 260 640 200 700 170" stroke="#FFE7A8" stroke-width="2" stroke-dasharray="4 10" fill="none" opacity=".6"/>` + clouds(x, r, 7, 505, '#FFF0D0', '#4A5A78', 0.95, 20) + finish(x),
  svar: (x, r) => sky(x, '#1B3A8A', '#6F9BEA', '#FCE6C0', '#FFFFFF', 0.5, 0.5) + shafts(x, 600, 60, 24, 70, 600, '#FFFFFF', 0.25, 90) +
    [470, 448, 426, 404].map((rr, i) => `<path d="M${600 - rr} 480 A${rr} ${rr * 0.78} 0 0 1 ${600 + rr} 480" fill="none" stroke="${['#FF8A7A', '#FFD27A', '#8FE0A4', '#8FB4FF'][i]}" stroke-width="13" opacity=".28" filter="url(#${x.id}-blur8)"/>`).join('') +
    clouds(x, r, 9, 360, '#FFFFFF', '#9DB4E4', 0.85, 60) +
    `<g>${palace(x, 360, 410, 1.25, GOLD)}${palace(x, 840, 410, 1.25, GOLD)}${palace(x, 600, 392, 1.9, GOLD)}</g>` +
    tree(x, r, 1050, 430, 1.1, '#6B4A2A', '#5FBF8A', ['#FFE08A', '#FF9A7A', '#FFFFFF']) + tree(x, r, 140, 440, 0.8, '#6B4A2A', '#7FD0A0', ['#FFE08A', '#FFC6E0']) +
    clouds(x, r, 9, 470, '#FFFFFF', '#AFC2EA', 1, 40) + clouds(x, r, 6, 515, '#FFFFFF', '#C9D6F2', 1, 10) + finish(x, 0.4),
  bhuvar: (x, r) => sky(x, '#2E6BB8', '#8EC3EE', '#E8F2FA', '#FFF6D8', 0.82, 0.18) +
    `<circle cx="985" cy="92" r="190" fill="${x.rg([[0, '#FFFFFF', 1], [0.12, '#FFF1B8', 0.95], [0.3, '#FFE08A', 0.35], [1, '#FFE08A', 0]])}"/>` + shafts(x, 985, 92, 20, 120, 900, '#FFF6D8', 0.2, 145) +
    clouds(x, r, 8, 150, '#FFFFFF', '#9EB8D8', 0.8, 50) +
    [230, 300, 370].map((y, i) => `<path class="flow" style="animation-duration:${6 + i * 2}s" d="M-40 ${y} C200 ${y - 40} 300 ${y + 40} 520 ${y} S900 ${y - 30} 1240 ${y}" fill="none" stroke="#FFFFFF" stroke-width="2.5" stroke-dasharray="90 70" opacity=".55" filter="url(#${x.id}-glow)"/>`).join('') +
    Array.from({ length: 6 }, () => { const sx = r() * W, sy = 210 + r() * 170; return `<g class="float" style="animation-delay:${f(r() * 3)}s"><path d="M${f(sx - 70)} ${f(sy + 6)} Q${f(sx - 30)} ${f(sy - 2)} ${f(sx)} ${f(sy)}" stroke="#FFF" stroke-width="3" opacity=".5" fill="none" filter="url(#${x.id}-blur8)"/><circle cx="${f(sx)}" cy="${f(sy)}" r="5" fill="#FFFBEA" filter="url(#${x.id}-glow)"/></g>`; }).join('') +
    range(x, r, 470, 50, '#5B7FA6', '#3A5878', 40) + haze(x, 420, 100, '#DCEAF6', 0.7) + clouds(x, r, 10, 480, '#FFFFFF', '#AFC6E0', 1, 40) + finish(x, 0.35),
  bhur: (x, r) => sky(x, '#0A1A3A', '#3A6A9A', '#F2C27A', '#FFE7A8', 0.5, 0.35) + stars(x, r, 40, 140) +
    range(x, r, 360, 60, '#4A6A8A', '#6A8AA0', 60, '#EEF4FA') + haze(x, 330, 80, '#F2C27A', 0.5) +
    [640, 530, 440, 360, 290, 230, 175].map((rx, i) => `<ellipse cx="600" cy="478" rx="${rx * 1.35}" ry="${f(rx * 0.17)}" fill="${i % 2 ? x.lg([[0, '#5C8AD8'], [1, '#24467E']]) : x.lg([[0, '#86B86E'], [1, '#3E6A3A']])}"/>`).join('') +
    `<ellipse cx="600" cy="478" rx="170" ry="28" fill="${x.lg([[0, '#9CCB78'], [1, '#4A7A3E']])}"/>` +
    `<g><path d="M562 478 L528 150 H672 L638 478Z" fill="${x.lg([[0, '#FFF0C0'], [0.45, '#F2B544'], [0.55, '#B9771F'], [1, '#6B3E0C']], 0, 0, 1, 0)}"/>${Array.from({ length: 9 }, (_, i) => { const y = 180 + i * 34, hw = 72 - (y - 150) * 0.104; return `<path d="M${f(600 - hw)} ${y} H${f(600 + hw)}" stroke="#5A3408" stroke-opacity=".35" stroke-width="2"/>`; }).join('')}
      <rect x="524" y="130" width="152" height="22" rx="3" fill="${x.lg([[0, '#FFF8E1'], [1, '#E9B44C']])}"/>${[535, 562, 589, 616, 643].map((tx) => `<path d="M${tx} 130 v-14 l11 -12 l11 12 v14Z" fill="${x.lg([[0, '#FFE7A8'], [1, '#B9771F']])}"/>`).join('')}<circle cx="600" cy="100" r="40" fill="${x.rg([[0, '#FFF8E1', 0.9], [1, '#FFF8E1', 0]])}"/></g>` +
    `<path class="flow" d="M600 100 C600 60 600 30 600 0" stroke="#DFF3FF" stroke-width="7" stroke-dasharray="14 10" fill="none" filter="url(#${x.id}-glow)"/>` +
    ['M560 478 C480 492 380 502 260 514', 'M640 478 C720 492 820 502 940 514', 'M588 486 C572 500 560 510 540 522', 'M612 486 C628 500 640 510 660 522'].map((d) => `<path class="flow" d="${d}" stroke="#DFF3FF" stroke-width="4" stroke-dasharray="20 12" fill="none" opacity=".85"/>`).join('') + finish(x, 0.5),
  atala: (x, r) => sky(x, '#06041A', '#1E1650', '#4A3A9A', '#B8A8FF', 0.5, 0.65) + ceiling(x, r, '#0A0720', '#3A2E8A') + gems(x, r, 30, 0, W, 50, 200, ['#C9B8FF', '#FFFFFF', '#8C7CF0', '#FFC6F0']) +
    shafts(x, 600, 470, 18, 120, 600, '#C9B8FF', 0.18, 270) +
    `<g>${palace(x, 380, 470, 1.4, { stone: '#B9AEF2', shade: '#5A4CA8', gold: '#C9B8FF', goldDeep: '#3A2E8A', glow: '#FFE7FF' })}${palace(x, 790, 470, 1.8, { stone: '#B9AEF2', shade: '#5A4CA8', gold: '#C9B8FF', goldDeep: '#3A2E8A', glow: '#FFE7FF' })}</g>` +
    Array.from({ length: 10 }, () => { const sx = r() * W, sy = 160 + r() * 220, s = 10 + r() * 14; return `<g class="spin-slow" style="transform-origin:${f(sx)}px ${f(sy)}px;animation-duration:${f(10 + r() * 14)}s" filter="url(#${x.id}-glow)"><path d="M${f(sx)} ${f(sy - s)} L${f(sx + s * 0.25)} ${f(sy - s * 0.25)} L${f(sx + s)} ${f(sy)} L${f(sx + s * 0.25)} ${f(sy + s * 0.25)} L${f(sx)} ${f(sy + s)} L${f(sx - s * 0.25)} ${f(sy + s * 0.25)} L${f(sx - s)} ${f(sy)} L${f(sx - s * 0.25)} ${f(sy - s * 0.25)}Z" fill="#EDE6FF" opacity=".55"/></g>`; }).join('') +
    floor(x, r, 490, '#05031A', '#2A2068') + finish(x),
  vitala: (x, r) => sky(x, '#0E0802', '#3E2608', '#9C6A1A', '#FFD27A', 0.5, 0.6) + ceiling(x, r, '#120A02', '#6B4A12') + gems(x, r, 22, 0, W, 50, 190, ['#FFE08A', '#F2B544', '#FFF4D6']) +
    shafts(x, 600, 60, 12, 40, 520, '#FFE08A', 0.18, 90) +
    `<g transform="translate(600 405)"><ellipse cx="0" cy="18" rx="150" ry="18" fill="#000" opacity=".4" filter="url(#${x.id}-blur8)"/><rect x="-110" y="0" width="220" height="22" rx="4" fill="${x.lg([[0, '#C99A3A'], [1, '#5A3A0A']])}"/><rect x="-90" y="-14" width="180" height="16" rx="3" fill="${x.lg([[0, '#E9C26A'], [1, '#7A4E12']])}"/>
      <path d="M-58 -14 Q-60 -120 0 -138 Q60 -120 58 -14Z" fill="${x.lg([[0, '#FFF0C0'], [0.4, '#E9B44C'], [0.6, '#A86A14'], [1, '#4A2A04']], 0, 0, 1, 0)}"/><path d="M-30 -40 Q-32 -110 0 -122" stroke="#fff" stroke-opacity=".5" stroke-width="4" fill="none"/>
      <g filter="url(#${x.id}-glow)"><path d="M0 -150 V-270" stroke="#FFE08A" stroke-width="7"/><path d="M-40 -258 C-40 -210 -20 -200 0 -200 C20 -200 40 -210 40 -258" stroke="#FFE08A" stroke-width="7" fill="none"/><path d="M0 -292 L-9 -268 H9Z M-40 -272 L-46 -254 H-34Z M40 -272 L34 -254 H46Z" fill="#FFE08A"/></g></g>` +
    `<g opacity=".95"><path class="flow" d="M-20 470 C200 430 380 520 600 470 S1000 420 1220 480 V520 H-20Z" fill="${x.lg([[0, '#FFE08A'], [0.5, '#E9A93A'], [1, '#7A4E12']])}"/></g>` +
    `<g filter="url(#${x.id}-ripple)">${Array.from({ length: 8 }, (_, i) => `<path class="flow" style="animation-duration:${3 + i}s" d="M-20 ${478 + i * 5} C200 ${440 + i * 5} 380 ${528 + i * 5} 600 ${478 + i * 5} S1000 ${430 + i * 5} 1220 ${488 + i * 5}" stroke="#FFF8E1" stroke-opacity=".5" stroke-width="1.5" stroke-dasharray="40 50" fill="none"/>`).join('')}</g>` + finish(x),
  sutala: (x, r) => sky(x, '#021412', '#0C3A36', '#2E8A7E', '#BFF5E6', 0.5, 0.6) + ceiling(x, r, '#021210', '#145A54') + gems(x, r, 28, 0, W, 50, 210, ['#BFF5E6', '#F2B544', '#FFFFFF']) +
    shafts(x, 600, 40, 16, 50, 560, '#BFF5E6', 0.16, 90) +
    `<g>${palace(x, 290, 460, 1.2, GOLD)}${palace(x, 910, 460, 1.2, GOLD)}${palace(x, 600, 452, 2.4, GOLD)}</g>` +
    `<g transform="translate(455 470)" filter="url(#${x.id}-glow)"><path d="M0 0 V-150" stroke="#FFF4D6" stroke-width="5"/><path d="M-66 -128 Q0 -190 66 -128 Q33 -138 0 -128 Q-33 -138 -66 -128Z" fill="${x.lg([[0, '#FFFFFF'], [1, '#E9D7A8']])}"/></g>` +
    water(x, 476, '#145A54', '#021412', 0.95) + reflect(x, 476, palace(x, 600, 452, 2.4, GOLD), 0.25) + finish(x),
  talatala: (x, r) => sky(x, '#10030A', '#3A0A20', '#8A2A4E', '#FFB0C8', 0.5, 0.5) + ceiling(x, r, '#12030A', '#5C1E36') +
    `<g opacity=".22">${Array.from({ length: 25 }, (_, i) => `<path d="M${i * 50} 0 V${H}" stroke="#FFB0C8" stroke-width=".8"/>`).join('')}${Array.from({ length: 11 }, (_, i) => `<path d="M0 ${i * 50} H${W}" stroke="#FFB0C8" stroke-width=".8"/>`).join('')}</g>` +
    [['#F2B544', '#7A4E12', 300], ['#E6ECF5', '#7A8494', 600], ['#8A909C', '#2E323A', 900]].map(([c1, c2, cx], i) => { const g = x.lg([[0, c1], [1, c2]], 0, 0, 1, 1); return `<g class="float" style="animation-delay:${i * 0.9}s"><circle cx="${cx}" cy="270" r="140" fill="${x.rg([[0, c1, 0.35], [1, c1, 0]])}"/>
      <ellipse cx="${cx}" cy="300" rx="96" ry="22" fill="${g}"/><path d="M${cx - 96} 300 Q${cx} 380 ${cx + 96} 300Z" fill="${c2}"/>${[-60, -36, -12, 12, 36, 60].map((dx, k) => `<rect x="${cx + dx - 9}" y="${300 - 40 - (k % 3) * 22}" width="18" height="${40 + (k % 3) * 22}" fill="${g}"/><path d="M${cx + dx - 11} ${300 - 40 - (k % 3) * 22} L${cx + dx} ${300 - 56 - (k % 3) * 22} L${cx + dx + 11} ${300 - 40 - (k % 3) * 22}Z" fill="${c1}"/>`).join('')}
      <rect x="${cx - 4}" y="${300 - 30}" width="8" height="12" fill="#FFF4D6" filter="url(#${x.id}-glow)"/></g>`; }).join('') +
    `<circle cx="600" cy="280" r="230" fill="none" stroke="#FFB0C8" stroke-width="1.5" stroke-dasharray="3 9" opacity=".5"/>` + floor(x, r, 490, '#0A0206', '#3A0A20') + finish(x),
  mahatala: (x, r) => sky(x, '#020A02', '#0E2A0C', '#3E7A30', '#C8F5B0', 0.5, 0.75) + ceiling(x, r, '#031002', '#22501E') + shafts(x, 600, 520, 14, 90, 520, '#C8F5B0', 0.14, 270) +
    [[180, 480, 0.95], [380, 492, 1.25], [600, 482, 1.6], [820, 492, 1.25], [1020, 480, 0.95]].map(([hx, hy, s], i) => `<g class="sway" style="animation-delay:${i * 0.5}s;transform-origin:${hx}px ${hy}px">${hood(x, hx, hy - 120 * s, s, '#2E6A26', '#A8D88A', '#E8FFB0')}</g>`).join('') +
    `<rect y="440" width="${W}" height="80" fill="${x.lg([[0, '#020A02', 0], [1, '#020A02', 0.95]])}"/>` + finish(x),
  rasatala: (x, r) => sky(x, '#120302', '#4A120A', '#C2410C', '#FFB38A', 0.5, 0.85) + ceiling(x, r, '#140402', '#5A1E10') +
    haze(x, 330, 160, '#F08A5D', 0.35) +
    [[170, 1.1], [400, 1.5], [700, 1.9], [980, 1.3]].map(([fx, s]) => { const g = x.lg([[0, '#8A3A1E'], [0.55, '#8A3A1E'], [0.56, '#3A0E06'], [1, '#3A0E06']], 0, 0, 1, 0); let battl = ''; for (let k = -3; k <= 2; k++) battl += `<rect x="${f(k * 20 * s)}" y="${f(-100 * s)}" width="${f(13 * s)}" height="${f(14 * s)}" fill="${g}"/>`; return `<g transform="translate(${fx} 480)"><path d="M${-62 * s} 0 L${-56 * s} ${-88 * s} H${56 * s} L${62 * s} 0Z" fill="${g}"/>${battl}<path d="M${-12 * s} 0 V${-34 * s} Q0 ${-48 * s} ${12 * s} ${-34 * s} V0Z" fill="#FFB38A" filter="url(#${x.id}-glow)"/>${[-36, 30].map((wx) => `<rect x="${f(wx * s)}" y="${f(-66 * s)}" width="${f(7 * s)}" height="${f(11 * s)}" fill="#FFD08A" opacity=".85"/>`).join('')}</g>`; }).join('') +
    embers(r, 46, 470, '#FFC08A') + floor(x, r, 495, '#0A0201', '#4A120A') + finish(x),
  patala: (x, r) => sky(x, '#01050F', '#06183A', '#155A9A', '#9EF0FF', 0.5, 0.6) + ceiling(x, r, '#020812', '#0C2A55') + gems(x, r, 38, 0, W, 50, 230, ['#9EF0FF', '#F2B544', '#FFFFFF', '#FF9A7A', '#B9F0C4']) +
    shafts(x, 600, 60, 20, 60, 560, '#9EF0FF', 0.15, 90) +
    `<g>${palace(x, 380, 455, 1.2, { stone: '#BFE6FF', shade: '#3A6EA8', gold: '#9EF0FF', goldDeep: '#0C2A55', glow: '#E8FBFF' })}${palace(x, 820, 455, 1.2, { stone: '#BFE6FF', shade: '#3A6EA8', gold: '#9EF0FF', goldDeep: '#0C2A55', glow: '#E8FBFF' })}${palace(x, 600, 446, 2.1, { stone: '#DFF3FF', shade: '#4A7EB8', gold: '#F2B544', goldDeep: '#6B3E0C', glow: '#FFF4D6' })}</g>` +
    [[140, 1.15], [1060, 1.15], [250, 0.8], [950, 0.8]].map(([hx, s], i) => `<g class="sway" style="animation-delay:${i * 0.6}s;transform-origin:${hx}px 490px">${hood(x, hx, 490 - 120 * s, s, '#1C4E8A', '#9ED2FF', '#9EF0FF')}</g>`).join('') +
    water(x, 482, '#0C3A70', '#010812', 0.95) + reflect(x, 482, palace(x, 600, 446, 2.1, { stone: '#DFF3FF', shade: '#4A7EB8', gold: '#F2B544', goldDeep: '#6B3E0C', glow: '#FFF4D6' }), 0.22) + finish(x),
  vaikuntha: (x, r) => sky(x, '#0A2A6A', '#4A8AE0', '#EAF6FF', '#FFFFFF', 0.5, 0.45) + stars(x, r, 40, 200) + shafts(x, 600, 210, 36, 360, 900, '#FFFFFF', 0.2, 0) +
    `<circle cx="600" cy="210" r="300" fill="${x.rg([[0, '#FFFFFF', 1], [0.2, '#EAF6FF', 0.7], [1, '#8FC4FF', 0]])}"/>` +
    `<g>${palace(x, 320, 430, 1.3, { ...GOLD, stone: '#F4FAFF', shade: '#B8CDE8' })}${palace(x, 880, 430, 1.3, { ...GOLD, stone: '#F4FAFF', shade: '#B8CDE8' })}${palace(x, 600, 420, 2.3, { ...GOLD, stone: '#FFFFFF', shade: '#C8DAF0' })}</g>` +
    water(x, 440, '#7FB8F2', '#2D6FD1', 0.9) + reflect(x, 440, palace(x, 600, 420, 2.3, { ...GOLD, stone: '#FFFFFF', shade: '#C8DAF0' }), 0.3) +
    [170, 420, 780, 1030].map((lx) => lotus(x, lx, 478, 0.42, '#E8A3B8', '#FFE3EC')).join('') + finish(x, 0.35),
  dhruva: (x, r) => sky(x, '#01030C', '#06102A', '#0E1E4A', '#8FB4FF', 0.5, 0.5) + nebula(x, r, ['#3A4AA8', '#6A3AA8', '#2A6AA8'], 0.4) +
    `<g class="spin-slow" style="transform-origin:600px 260px;animation-duration:140s">${Array.from({ length: 34 }, (_, i) => { const rr = 26 + i * 16, a0 = r() * 6.28, len = 0.5 + r() * 1.5, c = ['#DDE6FF', '#FFE7A8', '#BFD0FF'][i % 3]; return `<path d="M${f(600 + Math.cos(a0) * rr)} ${f(260 + Math.sin(a0) * rr)} A${rr} ${rr} 0 0 1 ${f(600 + Math.cos(a0 + len) * rr)} ${f(260 + Math.sin(a0 + len) * rr)}" stroke="${c}" stroke-width="${f(1 + r() * 1.6)}" fill="none" opacity="${f(0.25 + r() * 0.55)}" stroke-linecap="round"/>`; }).join('')}</g>` +
    `<circle cx="600" cy="260" r="120" fill="${x.rg([[0, '#FFFFFF', 1], [0.12, '#CFE0FF', 0.7], [1, '#8FB4FF', 0]])}"/>` + shafts(x, 600, 260, 4, 360, 160, '#FFFFFF', 0.6, 0) + `<circle cx="600" cy="260" r="7" fill="#fff" filter="url(#${x.id}-glow)"/>` +
    range(x, r, 500, 30, '#060A18', '#02040A', 40) + finish(x, 0.6),
  pitri: (x, r) => sky(x, '#06020E', '#24123E', '#6A3EA0', '#E6DFFF', 0.5, 0.42) + stars(x, r, 60, 280, '#E6DFFF') + nebula(x, r, ['#6A3EA0', '#3A1F5C'], 0.4) +
    range(x, r, 360, 70, '#2A1640', '#160A24', 60) + haze(x, 330, 110, '#8A6AC0', 0.4) +
    `<g transform="translate(600 440)"><ellipse cx="0" cy="6" rx="220" ry="14" fill="#000" opacity=".5" filter="url(#${x.id}-blur8)"/>${[-150, 110].map((px) => `<rect x="${px}" y="-210" width="40" height="210" fill="${x.lg([[0, '#4A2A6A'], [0.5, '#4A2A6A'], [0.51, '#1E0E30'], [1, '#1E0E30']], 0, 0, 1, 0)}"/>`).join('')}
      <rect x="-180" y="-244" width="360" height="38" fill="${x.lg([[0, '#5A3A80'], [1, '#2A1640']])}"/><path d="M-180 -244 Q0 -320 180 -244Z" fill="#2A1640"/><circle cx="0" cy="-276" r="13" fill="#E6DFFF" filter="url(#${x.id}-glow)"/>
      <rect x="-110" y="-206" width="220" height="206" fill="${x.rg([[0, '#C9A0FF', 0.55], [1, '#C9A0FF', 0]])}"/></g>` +
    water(x, 455, '#3A1F5C', '#0A0414', 0.95) + `<path class="flow" d="M-20 470 C300 456 600 486 1220 466" stroke="#C9A0FF" stroke-width="3" stroke-dasharray="30 30" fill="none" opacity=".6"/>` + finish(x),
  ananta: (x, r) => sky(x, '#01040E', '#0A1E44', '#2A5A9A', '#E8F4FF', 0.5, 0.3) + stars(x, r, 80, 300) + nebula(x, r, ['#2A5A9A', '#5A8AC8'], 0.35) +
    water(x, 430, '#1A4A8A', '#020814', 0.95) +
    [0, 1, 2].map((k) => `<ellipse cx="600" cy="${440 + k * 24}" rx="${490 - k * 46}" ry="${62 - k * 10}" fill="none" stroke="${x.lg([[0, '#FFFFFF'], [0.5, '#BCD6F2'], [1, '#5A7EA8']])}" stroke-width="36"/><ellipse cx="600" cy="${440 + k * 24}" rx="${490 - k * 46}" ry="${62 - k * 10}" fill="none" stroke="url(#${x.id}-scales)" stroke-width="36"/>`).join('') +
    Array.from({ length: 9 }, (_, i) => `<g transform="rotate(${-60 + i * 15} 600 420)">${hood(x, 600, 370, 0.9, '#C8DEF4', '#FFFFFF', '#F2B544')}</g>`).join('') +
    `<g class="float"><circle cx="600" cy="150" r="110" fill="${x.rg([[0, '#FFE7A8', 0.8], [1, '#F2B544', 0]])}"/><path d="M600 108 C578 108 562 136 562 160 C562 182 580 196 600 196 C620 196 638 182 638 160 C638 136 622 108 600 108Z" fill="${x.rg([[0, '#FFF8E1'], [0.5, '#F2B544'], [1, '#8A5414']], 0.35, 0.3, 0.8)}"/><path d="M582 130 C578 140 576 150 578 160" stroke="#fff" stroke-opacity=".6" stroke-width="3" fill="none"/></g>` + finish(x),
  garbhodaka: (x, r) => sky(x, '#02061A', '#0E2A6A', '#4A7AC8', '#FFE7C2', 0.5, 0.3) + stars(x, r, 70, 260) + nebula(x, r, ['#4A7AC8', '#C9A0FF'], 0.35) +
    `<circle cx="600" cy="150" r="190" fill="${x.rg([[0, '#FFF8E1', 0.9], [0.3, '#FFE7A8', 0.35], [1, '#FFE7A8', 0]])}"/>` +
    `<path d="M600 470 C578 390 642 300 600 200" stroke="${x.lg([[0, '#2E6A3A'], [1, '#7FBF73']], 0, 1, 0, 0)}" stroke-width="10" fill="none"/>` + lotus(x, 600, 210, 1.3, '#E8A3B8', '#FFE3EC') +
    water(x, 410, '#2B5BB5', '#020818', 0.97) + reflect(x, 410, lotus(x, 600, 210, 1.3, '#E8A3B8', '#FFE3EC'), 0.18) + finish(x),
};

// ---------- the celestial layer ----------
// Light laid over each painting in screen blend, so it only ever adds radiance: aurora veils, a
// slowly turning sacred-geometry halo (mandala) behind the realm's heart, constellations, sparkling
// stars and motes of light drifting upward. Each tier gets its own mood.

// A yantra-like halo: rings, a lotus of petals, two counter-turning stars and fine spokes.
const mandala = (x, cx, cy, R, col, op) => {
  const petals = (n, r1, r2, w) => Array.from({ length: n }, (_, i) => `<path d="M0 ${-r1} Q${w} ${-(r1 + r2) / 2} 0 ${-r2} Q${-w} ${-(r1 + r2) / 2} 0 ${-r1}Z" transform="rotate(${(i * 360) / n})"/>`).join('');
  const star = (n, rr, rot) => { let d = ''; for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 + rot, k = i % 2 ? rr * 0.62 : rr; d += (i ? 'L' : 'M') + f(Math.cos(a) * k) + ' ' + f(Math.sin(a) * k); } return `<path d="${d}Z"/>`; };
  const spokes = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2; return `<path d="M${f(Math.cos(a) * R * 0.3)} ${f(Math.sin(a) * R * 0.3)} L${f(Math.cos(a) * R * 0.92)} ${f(Math.sin(a) * R * 0.92)}"/>`; }).join('');
  return `<g transform="translate(${cx} ${cy})" opacity="${op}" fill="none" stroke="${col}">
    <g class="spin-slow" style="animation-duration:160s">
      <circle r="${R}" stroke-width="1.6"/><circle r="${f(R * 0.96)}" stroke-width=".7" stroke-dasharray="2 7"/><circle r="${f(R * 0.78)}" stroke-width="1"/>
      <g stroke-width=".9">${petals(24, R * 0.78, R * 0.95, R * 0.05)}</g><g stroke-width=".35" opacity=".6">${spokes}</g></g>
    <g class="spin-rev" style="animation-duration:120s" stroke-width="1.1">${star(8, R * 0.62, 0)}${petals(12, R * 0.3, R * 0.58, R * 0.09)}</g>
    <g class="spin-slow" style="animation-duration:90s" stroke-width="1">${star(6, R * 0.42, Math.PI / 6)}<circle r="${f(R * 0.22)}"/><circle r="${f(R * 0.06)}" fill="${col}" fill-opacity=".5"/></g></g>`;
};
// Aurora veils: soft ribbons whose crests shimmer as they drift.
const aurora = (x, r, y, cols, op, n = 3) => Array.from({ length: n }, (_, i) => {
  const c = cols[i % cols.length], yy = y + i * 34, amp = 26 + r() * 30, ph = r() * 400;
  let d = `M-100 ${yy}`; for (let k = 0; k <= 8; k++) d += ` Q${f(-100 + k * 180 + 90)} ${f(yy + (k % 2 ? amp : -amp))} ${f(-100 + (k + 1) * 180)} ${f(yy)}`;
  const g = x.lg([[0, c, 0], [0.45, c, 0.9], [1, c, 0]]);
  return `<g class="aurora" style="animation-delay:-${f(ph / 40)}s;animation-duration:${f(18 + i * 7)}s"><path d="${d}" fill="none" stroke="${g}" stroke-width="${f(36 + i * 16)}" opacity="${op}" filter="url(#${x.id}-blur24)"/><path d="${d}" fill="none" stroke="${c}" stroke-width="1.5" opacity="${f(op * 0.9)}" filter="url(#${x.id}-glow)"/></g>`;
}).join('');
// Four-pointed sparkle stars with a soft glow.
const sparkles = (x, r, n, y0, y1, col) => Array.from({ length: n }, () => {
  const cx = r() * W, cy = y0 + r() * (y1 - y0), s = 3 + r() * r() * 11;
  return `<g class="tw" style="animation-delay:${f(r() * 4)}s;animation-duration:${f(2.4 + r() * 2.6)}s" filter="url(#${x.id}-glow)"><path d="M${f(cx)} ${f(cy - s)} Q${f(cx + s * 0.12)} ${f(cy - s * 0.12)} ${f(cx + s)} ${f(cy)} Q${f(cx + s * 0.12)} ${f(cy + s * 0.12)} ${f(cx)} ${f(cy + s)} Q${f(cx - s * 0.12)} ${f(cy + s * 0.12)} ${f(cx - s)} ${f(cy)} Q${f(cx - s * 0.12)} ${f(cy - s * 0.12)} ${f(cx)} ${f(cy - s)}Z" fill="${col}"/></g>`;
}).join('');
// A small constellation: bright stars joined by fine lines, as on a star chart.
const constellation = (x, r, x0, y0, wdt, hgt, col) => {
  const pts = Array.from({ length: 6 + Math.floor(r() * 3) }, () => [x0 + r() * wdt, y0 + r() * hgt]).sort((a, b) => a[0] - b[0]);
  return `<g opacity=".7"><path d="M${pts.map((p) => f(p[0]) + ' ' + f(p[1])).join(' L')}" fill="none" stroke="${col}" stroke-width=".8" stroke-dasharray="3 4" opacity=".55"/>${pts.map((p) => `<circle cx="${f(p[0])}" cy="${f(p[1])}" r="${f(1.6 + r() * 1.6)}" fill="${col}" filter="url(#${x.id}-glow)"/>`).join('')}</g>`;
};
// Motes of light rising slowly through the scene.
const motes = (r, n, y0, y1, col) => Array.from({ length: n }, () => `<circle class="mote" style="animation-delay:-${f(r() * 14)}s;animation-duration:${f(9 + r() * 9)}s" cx="${f(r() * W)}" cy="${f(y0 + r() * (y1 - y0))}" r="${f(0.8 + r() * 2.2)}" fill="${col}"/>`).join('');

// Where each realm's heart is, for the halo, and how the celestial layer should feel there.
const CELESTIAL = {
  satya: { c: [600, 300], R: 250, aur: ['#FFF4D6', '#FFD9A0', '#FFFFFF'], ay: 70, mood: 'radiant' },
  tapa: { c: [600, 300], R: 230, aur: ['#FFB547', '#FF8A3D', '#FFE9B8'], ay: 60, mood: 'radiant' },
  jana: { c: [600, 255], R: 230, aur: ['#C9A0FF', '#9FC4FF', '#FFE7C2'], ay: 50, mood: 'radiant' },
  mahar: { c: [940, 130], R: 170, aur: ['#FFE2A8', '#BFD0FF', '#FFF4D6'], ay: 40, mood: 'radiant' },
  svar: { c: [600, 190], R: 240, aur: ['#FFFFFF', '#BFE3FF', '#FFE7A8'], ay: 40, mood: 'heaven' },
  bhuvar: { c: [985, 92], R: 160, aur: ['#FFFFFF', '#FFF1B8', '#CFE8FF'], ay: 60, mood: 'sky' },
  bhur: { c: [600, 100], R: 150, aur: ['#9FE0C8', '#BFD0FF', '#FFE7A8'], ay: 40, mood: 'earth' },
  atala: { c: [600, 300], R: 220, aur: ['#C9B8FF', '#8C7CF0'], ay: 150, mood: 'deep' },
  vitala: { c: [600, 175], R: 170, aur: ['#FFE08A', '#F2B544'], ay: 150, mood: 'deep' },
  sutala: { c: [600, 240], R: 230, aur: ['#BFF5E6', '#F2B544'], ay: 150, mood: 'deep' },
  talatala: { c: [600, 275], R: 240, aur: ['#FFB0C8', '#F2B544'], ay: 150, mood: 'deep' },
  mahatala: { c: [600, 300], R: 230, aur: ['#C8F5B0', '#9ED2FF'], ay: 150, mood: 'deep' },
  rasatala: { c: [600, 330], R: 230, aur: ['#FFB38A', '#F2B544'], ay: 160, mood: 'deep' },
  patala: { c: [600, 260], R: 240, aur: ['#9EF0FF', '#B9F0C4', '#F2B544'], ay: 150, mood: 'deep' },
  vaikuntha: { c: [600, 210], R: 260, aur: ['#FFFFFF', '#BFE3FF', '#FFE7A8'], ay: 40, mood: 'heaven' },
  dhruva: { c: [600, 260], R: 200, aur: ['#9FB4FF', '#C9A0FF'], ay: 60, mood: 'radiant' },
  pitri: { c: [600, 200], R: 190, aur: ['#C9A0FF', '#8A6AC0'], ay: 60, mood: 'radiant' },
  ananta: { c: [600, 150], R: 190, aur: ['#E8F4FF', '#FFE7A8', '#9FC4FF'], ay: 50, mood: 'radiant' },
  garbhodaka: { c: [600, 150], R: 200, aur: ['#FFE7C2', '#C9A0FF', '#9FC4FF'], ay: 50, mood: 'radiant' },
};
function celestial(x, r, loka) {
  const C = CELESTIAL[loka.scene] || CELESTIAL.satya, [cx, cy] = C.c, light = loka.colors[0];
  const deep = C.mood === 'deep';
  return `<g class="celestial" style="mix-blend-mode:screen">
    ${mandala(x, cx, cy, C.R, deep ? C.aur[0] : '#FFF4D6', deep ? 0.22 : 0.3)}
    <circle cx="${cx}" cy="${cy}" r="${f(C.R * 0.55)}" fill="${x.rg([[0, light, 0.35], [1, light, 0]])}" class="breathe" style="transform-origin:${cx}px ${cy}px"/>
    ${aurora(x, r, C.ay, C.aur, deep ? 0.22 : 0.3, deep ? 2 : 3)}
    ${deep ? '' : constellation(x, r, 60, 30, 260, 90, '#FFF4D6') + constellation(x, r, 880, 40, 260, 80, '#FFF4D6')}
    ${sparkles(x, r, deep ? 16 : 22, deep ? 60 : 20, deep ? 300 : 360, deep ? C.aur[0] : '#FFFFFF')}
    ${motes(r, deep ? 34 : 26, 200, 510, deep ? C.aur[0] : '#FFF4D6')}
  </g>`;
}

export function lokaScene(loka, seed = 7) {
  const id = 'sc-' + loka.id, s = seed + loka.id.length * 97, r = rng(s), x = ctxFor(id, s % 997);
  const body = (SCENES[loka.scene] || SCENES.satya)(x, r);
  const sky = celestial(x, rng(s + 31), loka);
  return `<svg class="scene" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Illustration of ${loka.name}"><defs>${x.filters}${x.defs.join('')}</defs>${body}${sky}</svg>`;
}
