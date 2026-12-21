// Small line icons for the round buttons of a walk: the siddhis, the astras, the answers to the inner enemies, feeding
// a cow, and running on a touch screen. Each is drawn in currentColor on a 24 unit square; the button around it gives
// the colour, and its label (aria-label and title) gives the name.
const svg = (body) => `<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`;
const FILL = 'fill="currentColor" fill-opacity=".25"';

export const ICON = {
  // ---- the siddhis ----
  // laghima, weightless: a feather
  laghima: svg(`<path d="M19 4c-6 0-11 5-11 11v5" /><path d="M8 15c4 0 9-3 11-11-5 1-9 4-11 8" ${FILL}/><path d="M11 12h4M10 15h3" />`),
  // garima, heavy as a mountain
  garima: svg(`<path d="M2.5 20 9 8l3.5 6 2.5-4 6.5 10z" ${FILL}/><path d="m7.5 11 1.5 1.5L10.5 11" />`),
  // anima, small as an atom: arrows closing on a point
  anima: svg(`<circle cx="12" cy="12" r="1.8" fill="currentColor"/><path d="M4 4l5 5M20 4l-5 5M4 20l5-5M20 20l-5-5" /><path d="M9 6v3H6M15 6v3h3M9 18v-3H6M15 18v-3h3" />`),
  // mahima, vast: arrows going out from a point
  mahima: svg(`<circle cx="12" cy="12" r="3" ${FILL}/><path d="M7.5 7.5 3.5 3.5M16.5 7.5l4-4M7.5 16.5l-4 4M16.5 16.5l4 4" /><path d="M3.5 7.5v-4h4M20.5 7.5v-4h-4M3.5 16.5v4h4M20.5 16.5v4h-4" />`),
  // prapti, reach: a step to a far place
  prapti: svg(`<path d="M17 3.5a3.5 3.5 0 0 1 3.5 3.5c0 2.6-3.5 6-3.5 6s-3.5-3.4-3.5-6A3.5 3.5 0 0 1 17 3.5z" ${FILL}/><circle cx="17" cy="7" r="1" fill="currentColor"/><path d="M3.5 20.5c3-1 4-4 7-4.5s4 .5 6.5-1.5" stroke-dasharray="2 2.4"/>`),
  // prakamya, unobstructed: a path through a wall
  prakamya: svg(`<rect x="9" y="3.5" width="6" height="17" rx="1" ${FILL}/><path d="M2.5 12h19" stroke-dasharray="2.5 2"/><path d="m18.5 9 3 3-3 3" />`),
  // ishitva, lordship over the elements: a flame ringed by wind
  ishitva: svg(`<path d="M12 3.5c3 3.5 4.5 6 4.5 9a4.5 4.5 0 0 1-9 0c0-2 1-3.5 2.5-5 .3 1.6 1 2.5 2 3 .5-2.5.5-4.5 0-7z" ${FILL}/><path d="M3 18c2.5 2 15.5 2 18 0" />`),
  // vashitva, mastery over beings: an open hand that calms (abhaya)
  vashitva: svg(`<path d="M8 12V5.5a1.4 1.4 0 0 1 2.8 0V11M10.8 10.5V4a1.4 1.4 0 0 1 2.8 0v6.5M13.6 10.5V5a1.4 1.4 0 0 1 2.8 0v7M16.4 11.5V8a1.4 1.4 0 0 1 2.8 0v6c0 4-2.8 6.5-6.5 6.5-3 0-4.6-1.6-6-4l-2-3.5a1.4 1.4 0 0 1 2.4-1.4L8 13.5" ${FILL}/>`),
  // ---- the astras ----
  // agneya, fire: a flaming arrow
  agneya: svg(`<path d="M3.5 20.5 14 10" /><path d="m11 8.5 5.5-1 1-5.5c1.5 2 3 4 3 6a4 4 0 0 1-4 4z" ${FILL}/><path d="M3.5 17v3.5H7" />`),
  // varuna, water: a wave
  varuna: svg(`<path d="M2.5 15c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 3-2" /><path d="M2.5 19.5c2 0 2-2 4-2s2 2 4 2 2-2 4-2 2 2 4 2 2-2 3-2" /><path d="M12 3.5c2 2.5 3 4 3 5.5a3 3 0 0 1-6 0c0-1.5 1-3 3-5.5z" ${FILL}/>`),
  // vayavya, wind: gusts
  vayavya: svg(`<path d="M3 8.5h11a3 3 0 1 0-3-3" /><path d="M3 12.5h15.5a3 3 0 1 1-3 3" /><path d="M3 16.5h7" />`),
  // ---- the rest ----
  // feed a cow: a sheaf of grass
  feed: svg(`<path d="M12 20.5V9M12 13c-3-1-5-4-5-8 3 1 5 4 5 8zM12 13c3-1 5-4 5-8-3 1-5 4-5 8z" ${FILL}/><path d="M6 20.5h12" />`),
  // run: a figure in full stride
  run: svg(`<circle cx="14.5" cy="4.5" r="2" fill="currentColor"/><path d="m8 21 3-5.5 3 2.5 1-6-3-1-3.5 3M12 11l3.5-1 2.5 3 3 .5M11 15.5l-4 1-3 .5" />`),
};
