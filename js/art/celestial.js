// Celestial ornament for the Grahas and Devatas pages: a nebula-and-star backdrop, mandala halos,
// and the jyotisha-chakra, the wheel of lights turning around Dhruva. All SVG, animated with CSS/SMIL.

const rng = (seed) => () => { seed |= 0; seed = (seed + 0x6D2B79F5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const f = (n) => (+n).toFixed(1);
// SVG ids are page-wide: each drawing numbers its own, so two on one page never borrow each other's filters
let uid = 0;

// A fixed backdrop: drifting nebula clouds, twinkling stars and one great mandala turning in the corner.
export function celestialBg(seed = 3, tint = ['#3A2A7A', '#1A3A8A', '#8A5A1A']) {
  const r = rng(seed), u = ++uid;
  const stars = Array.from({ length: 170 }, () => { const big = r() < 0.07; return `<circle class="${big ? 'cel-tw cel-big' : 'cel-tw'}" style="animation-delay:${f(r() * 5)}s;animation-duration:${f(2.5 + r() * 4)}s" cx="${f(r() * 1600)}" cy="${f(r() * 1000)}" r="${f(big ? 1.6 + r() * 1.4 : 0.5 + r() * r() * 1.4)}" fill="${r() < 0.15 ? '#FFE2A8' : r() < 0.3 ? '#C9D8FF' : '#FFFFFF'}"/>`; }).join('');
  const glints = Array.from({ length: 9 }, () => { const x = r() * 1600, y = r() * 1000, s = 4 + r() * 7; return `<path class="cel-tw" style="animation-delay:${f(r() * 4)}s;animation-duration:${f(3 + r() * 3)}s" d="M${f(x)} ${f(y - s)} Q${f(x + s * .12)} ${f(y - s * .12)} ${f(x + s)} ${f(y)} Q${f(x + s * .12)} ${f(y + s * .12)} ${f(x)} ${f(y + s)} Q${f(x - s * .12)} ${f(y + s * .12)} ${f(x - s)} ${f(y)} Q${f(x - s * .12)} ${f(y - s * .12)} ${f(x)} ${f(y - s)}Z" fill="#FFF4D6"/>`; }).join('');
  return `<div class="cel-bg" aria-hidden="true"><svg viewBox="0 0 1600 1000" preserveAspectRatio="xMidYMid slice">
    <defs><filter id="celBlur${u}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="70"/></filter>
      <filter id="celGlow${u}" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="2.5" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
    <rect width="1600" height="1000" fill="#04071A"/>
    <g filter="url(#celBlur${u})" class="cel-drift">
      <ellipse cx="1250" cy="160" rx="420" ry="200" fill="${tint[0]}" opacity=".55"/>
      <ellipse cx="220" cy="760" rx="460" ry="220" fill="${tint[1]}" opacity=".5"/>
      <ellipse cx="820" cy="430" rx="620" ry="110" fill="${tint[2]}" opacity=".22" transform="rotate(-18 820 430)"/>
      <ellipse cx="1450" cy="820" rx="300" ry="160" fill="${tint[0]}" opacity=".35"/>
    </g>
    <g filter="url(#celGlow${u})">${stars}${glints}</g>
    <g transform="translate(1420 140)" opacity=".16">${mandalaSvg(330, '#FFE2A8')}</g>
  </svg></div>`;
}

// A mandala as SVG markup, centred on (0,0): rings, lotus petals, counter-turning stars, fine spokes.
export function mandalaSvg(R, col) {
  const petals = (n, r1, r2, w) => Array.from({ length: n }, (_, i) => `<path d="M0 ${f(-r1)} Q${f(w)} ${f(-(r1 + r2) / 2)} 0 ${f(-r2)} Q${f(-w)} ${f(-(r1 + r2) / 2)} 0 ${f(-r1)}Z" transform="rotate(${f((i * 360) / n)})"/>`).join('');
  const star = (n, rr, rot) => { let d = ''; for (let i = 0; i <= n * 2; i++) { const a = (i / (n * 2)) * Math.PI * 2 + rot, k = i % 2 ? rr * 0.62 : rr; d += (i ? 'L' : 'M') + f(Math.cos(a) * k) + ' ' + f(Math.sin(a) * k); } return `<path d="${d}Z"/>`; };
  const spokes = Array.from({ length: 36 }, (_, i) => { const a = (i / 36) * Math.PI * 2; return `<path d="M${f(Math.cos(a) * R * 0.32)} ${f(Math.sin(a) * R * 0.32)} L${f(Math.cos(a) * R * 0.9)} ${f(Math.sin(a) * R * 0.9)}"/>`; }).join('');
  return `<g fill="none" stroke="${col}">
    <g class="cel-spin" style="animation-duration:140s"><circle r="${R}" stroke-width="1.6"/><circle r="${f(R * 0.95)}" stroke-width=".7" stroke-dasharray="2 7"/><circle r="${f(R * 0.78)}"/>
      <g stroke-width=".9">${petals(24, R * 0.78, R * 0.94, R * 0.05)}</g><g stroke-width=".4" opacity=".6">${spokes}</g></g>
    <g class="cel-spin cel-rev" style="animation-duration:100s" stroke-width="1.1">${star(8, R * 0.62, 0)}${petals(12, R * 0.3, R * 0.58, R * 0.09)}</g>
    <g class="cel-spin" style="animation-duration:70s">${star(6, R * 0.42, Math.PI / 6)}<circle r="${f(R * 0.22)}"/></g></g>`;
}
// A standalone halo (used around emblems, seals and planet orbs).
export const halo = (size, col = '#F2B544', cls = '') => `<svg class="halo ${cls}" viewBox="${-size / 2} ${-size / 2} ${size} ${size}" aria-hidden="true">${mandalaSvg(size / 2 - 2, col)}</svg>`;

// The jyotisha-chakra: seen from above the pole star, every graha circles Dhruva, the nearest to it
// being the highest (the Seven Sages), the farthest the lowest (Rahu, below the Sun).
export function jyotishaChakra(grahas) {
  const C = [450, 260], order = ['saptarishi', 'shani', 'brihaspati', 'mangala', 'budha', 'shukra', 'nakshatra', 'chandra', 'surya', 'rahu'];
  const DUR = { saptarishi: 160, shani: 120, brihaspati: 96, mangala: 70, budha: 46, shukra: 40, nakshatra: 220, chandra: 18, surya: 30, rahu: 80 };
  const size = { surya: 13, chandra: 9, shukra: 6, budha: 5, mangala: 6, brihaspati: 10, shani: 9, rahu: 7 };
  let svg = ''; const u = ++uid;
  order.forEach((id, k) => {
    const G = grahas.find((g) => g.id === id); if (!G) return;
    // inner orbits spaced wide enough that the planets' labels clear Dhruva's
    const rx = 80 + k * 36, ry = rx * 0.45, d = `M${C[0] - rx} ${C[1]} a${rx} ${ry} 0 1 0 ${2 * rx} 0 a${rx} ${ry} 0 1 0 ${-2 * rx} 0`;
    const dash = id === 'rahu' ? ' stroke-dasharray="4 6"' : '';
    svg += `<ellipse cx="${C[0]}" cy="${C[1]}" rx="${rx}" ry="${f(ry)}" fill="none" stroke="${G.colors[0]}" stroke-opacity="${id === 'nakshatra' ? 0.5 : 0.22}" stroke-width="${id === 'nakshatra' ? 1.4 : 1}"${dash}/>`;
    if (id === 'nakshatra') {
      // the 28 lunar mansions as fixed stars on their ring
      for (let i = 0; i < 28; i++) { const a = (i / 28) * Math.PI * 2; svg += `<circle class="cel-tw" style="animation-delay:${f(i * 0.17)}s" cx="${f(C[0] + Math.cos(a) * rx)}" cy="${f(C[1] + Math.sin(a) * ry)}" r="${i % 7 ? 1.6 : 2.6}" fill="#DDE6FF" filter="url(#chGlow${u})"/>`; }
      svg += `<text x="${C[0] + rx + 8}" y="${C[1] + 4}" class="ch-label ch-faint">28 nakshatras</text>`;
      return;
    }
    if (id === 'saptarishi') {
      const dip = [[-24, 4], [-14, 0], [-5, 2], [4, -2], [7, -12], [18, -14], [20, -3]];
      svg += `<a href="#/graha/saptarishi" aria-label="Saptarishi"><g><animateTransform attributeName="transform" type="rotate" from="0 ${C[0]} ${C[1]}" to="360 ${C[0]} ${C[1]}" dur="${DUR[id]}s" repeatCount="indefinite"/>
        <g transform="translate(${C[0] + rx} ${C[1]})"><path d="M${dip.map((p) => p.join(' ')).join(' L')}" fill="none" stroke="#C9D8FF" stroke-width=".8" opacity=".6"/>${dip.map((p) => `<circle cx="${p[0]}" cy="${p[1]}" r="2.2" fill="#E6ECFF" filter="url(#chGlow${u})"/>`).join('')}</g></g></a>`;
      return;
    }
    const s = size[id] || 6, begin = -(k * 7.3) % DUR[id];
    svg += `<a href="#/graha/${id}" class="ch-planet" aria-label="${G.name}"><g>
      <animateMotion dur="${DUR[id]}s" begin="${f(begin)}s" repeatCount="indefinite" path="${d}"/>
      <circle r="${s * 2.6}" fill="url(#chHalo-${id}-${u})"/>
      <circle r="${s}" fill="url(#chBody-${id}-${u})" ${id === 'rahu' ? 'stroke="#8A96C8" stroke-width="1"' : ''}/>
      ${id === 'shani' ? `<ellipse rx="${s * 2}" ry="${s * 0.55}" fill="none" stroke="#C9D4FF" stroke-width="1.4" opacity=".75"/>` : ''}
      <text y="${-s - 7}" class="ch-label">${G.name}</text></g></a>`;
  });
  const grads = grahas.map((G) => `<radialGradient id="chBody-${G.id}-${u}" cx=".35" cy=".3"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".35" stop-color="${G.colors[0]}"/><stop offset="1" stop-color="${G.colors[1]}"/></radialGradient>
    <radialGradient id="chHalo-${G.id}-${u}"><stop offset="0" stop-color="${G.colors[0]}" stop-opacity=".55"/><stop offset="1" stop-color="${G.colors[0]}" stop-opacity="0"/></radialGradient>`).join('');
  return `<figure class="chakra"><svg viewBox="0 68 900 384" role="img" aria-label="The jyotisha-chakra: the grahas circling Dhruva">
    <defs>${grads}<filter id="chGlow${u}" x="-200%" y="-200%" width="500%" height="500%"><feGaussianBlur stdDeviation="2" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
      <radialGradient id="chCore${u}"><stop offset="0" stop-color="#FFFFFF"/><stop offset=".2" stop-color="#CFE0FF" stop-opacity=".8"/><stop offset="1" stop-color="#8FB4FF" stop-opacity="0"/></radialGradient></defs>
    <g transform="translate(${C[0]} ${C[1]}) scale(1 .45)" opacity=".2">${mandalaSvg(440, '#FFE2A8')}</g>
    ${svg}
    <a href="#/graha/dhruva" aria-label="Dhruva"><circle cx="${C[0]}" cy="${C[1]}" r="36" fill="url(#chCore${u})" class="ch-pulse"/><circle cx="${C[0]}" cy="${C[1]}" r="4.5" fill="#FFFFFF" filter="url(#chGlow${u})"/>
      <text x="${C[0]}" y="${C[1] - 12}" class="ch-label ch-center">Dhruva</text></a>
  </svg><figcaption>The wheel of lights seen from above the pole star. Every graha circles Dhruva, the nearest being the highest. Click a body to visit it.</figcaption></figure>`;
}
