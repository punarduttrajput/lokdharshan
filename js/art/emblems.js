// Original line emblems for devatas and grahas: traditional attributes, never a likeness.
// Each is drawn in a 64×64 box with currentColor strokes, so CSS sets its colour.

const S = (body, extra = '') => `<svg class="emblem" viewBox="0 0 64 64" aria-hidden="true" ${extra}><g fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round">${body}</g></svg>`;
const petals = (n, r1, r2, w, rot = 0) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * 360 + rot;
  return `<path d="M32 ${32 - r1} Q${32 + w} ${32 - (r1 + r2) / 2} 32 ${32 - r2} Q${32 - w} ${32 - (r1 + r2) / 2} 32 ${32 - r1}Z" transform="rotate(${a} 32 32)"/>`;
}).join('');
const spokes = (n, r1, r2) => Array.from({ length: n }, (_, i) => {
  const a = (i / n) * Math.PI * 2;
  return `<path d="M${(32 + Math.cos(a) * r1).toFixed(1)} ${(32 + Math.sin(a) * r1).toFixed(1)} L${(32 + Math.cos(a) * r2).toFixed(1)} ${(32 + Math.sin(a) * r2).toFixed(1)}"/>`;
}).join('');

export const EMBLEMS = {
  lotus: S('<path d="M32 50 C22 44 18 34 20 22 C26 26 30 34 32 50Z"/><path d="M32 50 C42 44 46 34 44 22 C38 26 34 34 32 50Z"/><path d="M32 50 C28 38 28 24 32 12 C36 24 36 38 32 50Z"/><path d="M32 50 C20 50 10 44 6 36 C16 34 26 40 32 50Z"/><path d="M32 50 C44 50 54 44 58 36 C48 34 38 40 32 50Z"/><path d="M18 56 H46"/>'),
  chakra: S(`<circle cx="32" cy="32" r="22"/><circle cx="32" cy="32" r="6"/>${spokes(12, 7, 21)}${Array.from({ length: 12 }, (_, i) => `<path d="M32 6 l3 4 h-6z" transform="rotate(${i * 30} 32 32)"/>`).join('')}`),
  trishula: S('<path d="M32 58 V14"/><path d="M32 6 L28 16 H36Z"/><path d="M18 10 C18 24 24 28 32 28 C40 28 46 24 46 10"/><path d="M18 10 l-3 6 M46 10 l3 6"/><circle cx="32" cy="40" r="4"/><path d="M28 36 C24 40 24 44 28 46"/>'),
  veena: S('<circle cx="16" cy="46" r="9"/><circle cx="50" cy="16" r="6"/><path d="M22 40 L45 19"/><path d="M20 38 L43 17 M24 42 L47 21"/><path d="M28 34 l3 3 M33 29 l3 3 M38 24 l3 3"/>'),
  shakti: S('<path d="M32 58 V20"/><path d="M32 6 C24 14 24 22 32 26 C40 22 40 14 32 6Z"/><path d="M24 34 H40"/><circle cx="32" cy="16" r="2.5"/>'),
  earth: S('<circle cx="32" cy="32" r="22"/><path d="M14 26 C22 22 26 30 34 26 C40 22 46 26 50 24"/><path d="M12 38 C20 34 28 42 36 38 C42 35 48 40 52 38"/><path d="M32 10 C26 20 26 44 32 54 C38 44 38 20 32 10"/>'),
  vajra: S('<path d="M32 22 V42"/><ellipse cx="32" cy="32" rx="5" ry="3"/><path d="M32 22 C24 18 22 12 26 6 C28 12 30 14 32 14 C34 14 36 12 38 6 C42 12 40 18 32 22Z"/><path d="M32 42 C24 46 22 52 26 58 C28 52 30 50 32 50 C34 50 36 52 38 58 C42 52 40 46 32 42Z"/><path d="M32 6 V14 M32 50 V58"/>'),
  flame: S('<path d="M32 58 C18 54 14 40 22 28 C24 34 28 36 28 36 C26 24 32 14 38 8 C38 20 50 26 48 42 C46 52 40 56 32 58Z"/><path d="M32 52 C26 50 26 42 32 36 C36 42 38 48 32 52Z"/>'),
  danda: S('<path d="M20 58 L44 10"/><circle cx="46" cy="7" r="4"/><path d="M16 24 C10 24 8 30 12 34 C18 40 28 34 24 28"/><path d="M24 28 C28 22 36 22 40 28"/>'),
  sword: S('<path d="M32 6 L37 14 V44 H27 V14Z"/><path d="M20 44 H44"/><path d="M32 44 V56"/><circle cx="32" cy="58" r="3"/><path d="M32 14 V40"/>'),
  pasha: S('<path d="M32 10 C46 10 52 20 48 30 C44 40 30 40 24 34 C18 28 22 18 32 18 C40 18 42 26 36 30"/><path d="M36 30 C32 40 30 48 32 58"/><path d="M28 54 H36"/>'),
  wind: S('<path d="M8 22 H40 C48 22 50 12 44 10 C40 8 36 12 38 16"/><path d="M8 34 H50 C58 34 58 46 50 46 C46 46 44 42 46 40"/><path d="M8 46 H30 C36 46 38 54 32 56"/>'),
  pot: S('<path d="M22 22 H42"/><path d="M24 22 C14 30 14 50 24 56 H40 C50 50 50 30 40 22"/><path d="M26 22 C26 16 38 16 38 22"/><path d="M22 38 H42"/><circle cx="32" cy="12" r="3"/><path d="M28 8 L32 4 L36 8"/>'),
  compass: S(`<circle cx="32" cy="32" r="22"/><path d="M32 10 L36 32 L32 54 L28 32Z"/><path d="M10 32 L32 28 L54 32 L32 36Z"/>${spokes(8, 22, 26)}`),
  sunwheel: S(`<circle cx="32" cy="32" r="14"/><circle cx="32" cy="32" r="4"/>${spokes(12, 5, 13)}${spokes(12, 18, 26)}`),
  crescent: S('<path d="M40 8 C24 8 14 20 14 32 C14 46 26 56 40 56 C30 50 26 42 26 32 C26 22 30 14 40 8Z"/><circle cx="46" cy="22" r="1.5"/><circle cx="50" cy="34" r="1"/>'),
  modaka: S('<path d="M14 46 C14 36 22 30 32 14 C42 30 50 36 50 46 C50 52 42 54 32 54 C22 54 14 52 14 46Z"/><path d="M24 36 C26 30 32 22 32 14 M40 36 C38 30 32 22 32 14 M32 54 V26"/>'),
  vel: S('<path d="M32 58 V30"/><path d="M32 6 C20 18 22 28 32 32 C42 28 44 18 32 6Z"/><path d="M28 36 H36"/>'),
  feather: S('<path d="M14 56 C26 44 40 28 50 8"/><path d="M50 8 C56 22 52 38 34 46 C26 50 20 52 14 56"/><path d="M50 8 C36 10 22 20 18 40 C17 46 16 50 14 56"/><path d="M26 44 L42 30 M22 36 L40 22"/>'),
  hoods: S(`${Array.from({ length: 7 }, (_, i) => { const a = -60 + i * 20; return `<path d="M32 40 C30 30 28 22 30 16 C31 14 33 14 34 16 C36 22 34 30 32 40" transform="rotate(${a} 32 44)"/>`; }).join('')}<path d="M32 40 C22 46 22 56 32 58 C42 56 42 46 32 40"/>`),
  serpent: S('<path d="M20 58 C10 52 14 42 26 42 C40 42 50 36 44 26 C40 20 30 22 30 30"/><path d="M30 30 C30 22 24 12 32 8 C40 4 46 12 40 16 C36 18 32 16 32 12"/><circle cx="34" cy="10" r="1"/><circle cx="36" cy="18" r="2.5"/>'),
  kamandalu: S('<path d="M18 30 C18 46 24 54 32 54 C40 54 46 46 46 30Z"/><path d="M18 30 H46"/><path d="M26 30 C26 18 38 18 38 30"/><path d="M46 34 C54 32 56 24 52 18"/><path d="M32 10 C26 10 26 18 32 18"/>'),
  maya: S('<circle cx="32" cy="32" r="22" stroke-dasharray="3 5"/><path d="M32 14 C44 20 44 44 32 50 C20 44 20 20 32 14Z"/><circle cx="32" cy="32" r="5"/>'),
  umbrella: S('<path d="M8 30 C10 16 20 8 32 8 C44 8 54 16 56 30 C50 26 44 26 40 30 C36 26 28 26 24 30 C20 26 14 26 8 30Z"/><path d="M32 8 V54 C32 60 24 60 24 54"/>'),
  four: S('<circle cx="22" cy="22" r="7"/><circle cx="42" cy="22" r="7"/><circle cx="22" cy="42" r="7"/><circle cx="42" cy="42" r="7"/><circle cx="32" cy="32" r="2"/>'),
  pole: S(`<circle cx="32" cy="32" r="4"/>${[10, 16, 22].map((r) => `<circle cx="32" cy="32" r="${r}" stroke-dasharray="4 6"/>`).join('')}<path d="M32 4 V12 M32 52 V60 M4 32 H12 M52 32 H60"/>`),
  eclipse: S('<circle cx="32" cy="32" r="18"/><circle cx="40" cy="28" r="16" fill="currentColor" fill-opacity=".25"/><path d="M8 32 H12 M52 32 H56 M32 8 V12 M32 52 V56"/>'),
  stars: S(['M14 16', 'M46 12', 'M30 30', 'M50 40', 'M18 46', 'M38 52'].map((m, i) => `<path d="${m} l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" transform="scale(${0.9 + (i % 2) * 0.15}) translate(${i % 2 ? -2 : 0} 0)"/>`).join('')),
  book: S('<path d="M8 14 C18 10 26 12 32 18 C38 12 46 10 56 14 V52 C46 48 38 50 32 56 C26 50 18 48 8 52Z"/><path d="M32 18 V56"/><path d="M14 22 H26 M14 30 H26 M38 22 H50 M38 30 H50"/>'),
  bow: S('<path d="M16 8 C40 16 40 48 16 56"/><path d="M16 8 V56"/><path d="M10 32 H54"/><path d="M48 26 L56 32 L48 38"/>'),
  seven: S([[12, 20], [22, 16], [32, 20], [40, 28], [46, 40], [36, 48], [50, 52]].map((p, i, a) => `<circle cx="${p[0]}" cy="${p[1]}" r="2.6" fill="currentColor"/>${i ? `<path d="M${a[i - 1][0]} ${a[i - 1][1]} L${p[0]} ${p[1]}" stroke-width="1.2"/>` : ''}`).join('')),
  flag: S('<path d="M16 58 V8"/><path d="M16 10 C26 6 34 16 48 10 V30 C34 36 26 26 16 30Z"/>'),
  lotusFull: S(`${petals(8, 6, 26, 7)}${petals(8, 6, 18, 5, 22.5)}<circle cx="32" cy="32" r="5"/>`),
};

export const emblem = (key) => EMBLEMS[key] || EMBLEMS.lotusFull;
