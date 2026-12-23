// Draws the leaves the game's cards and buttons are made of, and writes them into css/styles.css between the two
// "leaves" marks. Banana leaf (a feast is served on it): the cards and notices. Banyan leaf (Krishna lies on one as the
// worlds dissolve): the buttons. Run: node tools/ui/leaves.mjs
import { readFileSync, writeFileSync } from 'node:fs';
const CSS = new URL('../../css/styles.css', import.meta.url);
let seed = 7; const rnd = (a = 0, b = 1) => { seed = (seed * 16807) % 2147483647; return a + (b - a) * (seed / 2147483647); };
const n = (x) => +x.toFixed(1);
const svg = (w, h, body) => `url("data:image/svg+xml,${`<svg xmlns='http://www.w3.org/2000/svg' width='${w}' height='${h}' viewBox='0 0 ${w} ${h}'>${body}</svg>`.replace(/"/g, "'").replace(/%/g, '%25').replace(/#/g, '%23').replace(/</g, '%3C').replace(/>/g, '%3E')}")`;

// ---- the banana leaf, small: a notice, a strip. Slices 0 48; the tip at the left, cut across at the right ----
function notice({ body, vein, rim, alpha = 1 }) {
  seed = 11; const W = 296, H = 64, top = [], bot = [];
  // (a tear: the leaf splits along a vein, in from the edge)
  const edge = (y, s, tears) => { const p = []; for (const x of [48, 78, 110, 150, 190, 222, 248]) { p.push([x, y + s * (x === 48 || x === 248 ? 0 : rnd(0, 1.2))]); if (tears.includes(x)) p.push([x + 7, y + s * 1], [x + 9.5, y + s * 9], [x + 11, y + s * 0.6]); } return p; };
  const T = edge(2, 1, [110, 222]), B = edge(62, -1, [78, 190]).reverse(), P = (a) => a.map(([x, y]) => `L${n(x)} ${n(y)}`).join('');
  const d = `M2 32C7 14 22 3 48 2${P(T)}L286 3C292 4 293 10 292 16L294 30L292 46C293 56 292 60 286 61L248 62${P(B)}C22 61 7 50 2 32Z`;
  for (let x = 20; x < 290; x += 10) { const k = x < 48 ? 1 - (48 - x) / 52 : 1; top.push(`M${x} 31L${n(x + 5 * k)} ${n(32 - 28 * k)}`); bot.push(`M${x} 33L${n(x + 5 * k)} ${n(32 + 28 * k)}`); }
  return svg(W, H, `<defs><linearGradient id='r' gradientUnits='userSpaceOnUse' x1='4' x2='293'><stop stop-color='${vein}' stop-opacity='.7'/><stop offset='.12' stop-color='${vein}' stop-opacity='.13'/><stop offset='.88' stop-color='${vein}' stop-opacity='.13'/><stop offset='1' stop-color='${vein}' stop-opacity='.6'/></linearGradient></defs><g opacity='${alpha}'><path d='${d}' fill='${body}'/><path d='${top.join('')}${bot.join('')}' stroke='${vein}' stroke-opacity='.17' stroke-width='.9'/><path d='M4 30.800H293V33.200H4Z' fill='url(#r)'/><path d='${d}' fill='none' stroke='${rim}' stroke-width='1.3'/></g>`);
}
// ---- the banana leaf, large: a piece cut along its rib, which runs down the left, torn at its outer edge on the right.
// Only the edge is drawn (slices 60 60 60 30); the middle, its veins and its shine, is in CSS ----
function edge({ body, vein, rim }) {
  seed = 5; const W = 360, H = 420, i = 3, p = (x, y) => `L${n(x)} ${n(y)}`;
  let t = '', r = '', b = '';
  for (let x = 56; x < W - 62; x += 34) { t += p(x, i + rnd(-0.8, 1.6)); b = p(x, H - i - rnd(-0.8, 1.6)) + b; }
  for (let y = 66; y < H - 62; y += 26) { r += p(W - i - rnd(-1, 2.4), y); if (y === 118 || y === 274) r += p(W - i, y + 6) + p(W - 19, y + 13) + p(W - i - 0.5, y + 11); }
  const d = `M3 10Q3 3 10 3${t}L${W - 60} ${i}C${W - 24} ${i} ${W - i} 24 ${W - i} 60${r}L${W - i} ${H - 60}C${W - i} ${H - 24} ${W - 24} ${H - i} ${W - 60} ${H - i}${b}L10 ${H - i}Q3 ${H - i} 3 ${H - 10}Z`;
  const hole = `M26 28V${H - 28}H${W - 60}Q${W - 32} ${H - 32} ${W - 28} ${H - 60}V60Q${W - 32} 32 ${W - 60} 28Z`;
  return svg(W, H, `<defs><linearGradient id='g'><stop stop-color='#8FAE54'/><stop offset='.4' stop-color='#DDE79C'/><stop offset='.75' stop-color='#A3BE62'/><stop offset='1' stop-color='#4E7A34'/></linearGradient></defs><path d='${d}${hole}' fill='${body}' fill-rule='evenodd'/><path d='M3 10Q3 3 10 3H14V${H - 3}H10Q3 ${H - 3} 3 ${H - 10}Z' fill='url(#g)'/><path d='M14.6 3V${H - 3}' stroke='#0E2A12' stroke-opacity='.55' stroke-width='1.3'/><path d='${d}' fill='none' stroke='${rim}' stroke-width='1.7' stroke-linejoin='round'/>`);
}// ---- the banyan leaf lying down: a button. Slices 0 34; its stalk at the left, its blunt tip at the right ----
function button({ a, b, vein, rim, line = 0.5 }) {
  const d = 'M7 22C8 9 18 1.5 34 1.5H94C109 1.5 119 11 127 22C119 33 109 42.5 94 42.5H34C18 42.5 8 35 7 22Z', v = [];
  for (const x of [14, 24, 44, 64, 84, 98]) { const r = x < 20 ? 9 : x > 95 ? 12 : 19; v.push(`M${x} 22Q${x + 5} ${22 - r * 0.65} ${x + 12} ${22 - r}M${x} 22Q${x + 5} ${22 + r * 0.65} ${x + 12} ${22 + r}`); }
  return svg(128, 44, `<defs><linearGradient id='g' x2='0' y2='1'><stop stop-color='${a}'/><stop offset='1' stop-color='${b}'/></linearGradient></defs><path d='M0 25Q4 24 8 22' stroke='${rim}' stroke-width='2.6' stroke-linecap='round' fill='none'/><path d='${d}' fill='url(#g)'/><path d='${v.join('')}' fill='none' stroke='${vein}' stroke-opacity='${line * 0.42}' stroke-width='.9'/><path d='M7 22H34M94 22H126' stroke='${vein}' stroke-opacity='${line}' stroke-width='1.5'/><path d='M34 22H94' stroke='${vein}' stroke-opacity='${line * 0.3}' stroke-width='1.5'/><path d='${d}' fill='none' stroke='${rim}' stroke-width='1.4'/>`);
}
// ---- the banyan leaf standing: the round buttons, their picture in its middle ----
function icon({ a, b, vein, rim }) {
  const d = 'M32 1.5C37 8 47 10 54 19C62 30 60 45 50 53C44 57.500 38 58.500 32 58.500C26 58.500 20 57.500 14 53C4 45 2 30 10 19C17 10 27 8 32 1.500Z', v = [];
  for (const [y, w, h] of [[50, 17, 9], [41, 22, 11], [31, 21, 11], [21, 14, 8]]) v.push(`M32 ${y}Q${32 + w * 0.6} ${y - h * 0.3} ${32 + w} ${y - h}M32 ${y}Q${32 - w * 0.6} ${y - h * 0.3} ${32 - w} ${y - h}`);
  return svg(64, 64, `<defs><radialGradient id='g' cx='.5' cy='.35' r='.75'><stop stop-color='${a}'/><stop offset='1' stop-color='${b}'/></radialGradient></defs><path d='M32 57Q32 61 35 63' stroke='${rim}' stroke-width='3' stroke-linecap='round' fill='none'/><path d='${d}' fill='url(#g)'/><path d='M32 4V58${v.join('')}' fill='none' stroke='${vein}' stroke-opacity='.3' stroke-width='1.2'/><path d='${d}' fill='none' stroke='${rim}' stroke-width='1.7'/>`);
}

const GREEN = { body: '#22562A', vein: '#CFE89A', rim: '#7FA64A' };
const leaves = {
  'n': notice({ ...GREEN, alpha: 0.96 }), 'n-soft': notice({ ...GREEN, body: '#1C4824', rim: '#5E8440', alpha: 0.86 }), 'n-hot': notice({ body: '#2B5E23', vein: '#F3E79A', rim: '#F0C75E' }),
  'n-red': notice({ body: '#6B2413', vein: '#FFC79A', rim: '#E2803F', alpha: 0.95 }), 'n-teal': notice({ body: '#11483F', vein: '#A9F0DA', rim: '#5CC4A8', alpha: 0.96 }), 'n-green': notice({ body: '#34701F', vein: '#E6F7B0', rim: '#B4DB6E' }),
  'edge': edge(GREEN), 'edge-hot': edge({ ...GREEN, rim: '#F0C75E' }),
  'b': button({ a: '#2F6B34', b: '#143A1D', vein: '#EAF2B0', rim: '#9DBB5C' }), 'b-hot': button({ a: '#47873A', b: '#205426', vein: '#FFF6C0', rim: '#F5D77A' }),
  'b-gold': button({ a: '#FFE48A', b: '#E0A02C', vein: '#7A4A08', rim: '#8A5A10' }), 'b-gold-hot': button({ a: '#FFF1B8', b: '#F2BC48', vein: '#7A4A08', rim: '#8A5A10' }),
  'b-pale': button({ a: '#F4EDB4', b: '#D5DC8C', vein: '#5C6E1C', rim: '#6F8630' }), 'b-pale-hot': button({ a: '#FFF9D2', b: '#EFE79A', vein: '#8A3A10', rim: '#C2501C' }),
  'i': icon({ a: '#2F6B34', b: '#123319', vein: '#EAF2B0', rim: '#B9B45A' }), 'i-gold': icon({ a: '#FFE89A', b: '#C98420', vein: '#7A4A08', rim: '#FFF0C4' }), 'i-red': icon({ a: '#D2552B', b: '#74200C', vein: '#FFD9B0', rim: '#FFB49C' }),
  'i-teal': icon({ a: '#2C857A', b: '#0E3B36', vein: '#C8FFF0', rim: '#7FD6CA' }), 'i-green': icon({ a: '#62A03A', b: '#24501A', vein: '#F0FFC0', rim: '#C2E88A' }),
};
const A = '/* leaves: drawn by tools/ui/leaves.mjs */', Z = '/* /leaves */', css = readFileSync(CSS, 'utf8'), i = css.indexOf(A), j = css.indexOf(Z);
if (i < 0 || j < 0) throw new Error('the marks are not in styles.css');
const out = `${A}\n:root {\n${Object.entries(leaves).map(([k, v]) => `  --l-${k}: ${v};`).join('\n')}\n}\n`;
writeFileSync(CSS, css.slice(0, i) + out + css.slice(j)); console.log(Object.keys(leaves).length, 'leaves', (out.length / 1024).toFixed(0) + ' KB');