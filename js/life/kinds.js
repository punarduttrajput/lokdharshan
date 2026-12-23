// The kinds of monster in a life (monsters.js plays them). Kept apart, with no imports, so the balance check
// (tests/balance.test.mjs) can read the numbers in node.
// hp: strikes to overcome (a strike on a monster left open, or after a perfect dodge, counts two); dmg: prana a blow
// takes (a life begins with 100, more with the seeker's rank); wind: seconds of the wind-up before the lunge.
// role: 'weak' (the bhuta: the first fight is taught on one), 'normal' (the rakshasa), 'heavy' (the vetala, on the
// darkest nights). The rpg skill's targets, checked by the test: a normal monster falls in 2-4 strikes and the yatri
// survives 5-8 of its blows; a weak one falls in 1-2 and its blows are light; a heavy one takes 3-5 and hits hard.
export const KINDS = {
  // (figure: which of the bodies it has, once it has loaded: monsterFigure.js; tint: its colour, if not the body's own)
  rakshasa: { name: 'Rakshasa', sa: 'राक्षस', color: '#ff3b2a', hp: 3, dmg: 15, speed: 7, lunge: 26, aggro: 30, scale: 1.35, wind: 0.8, figure: 'rakshasa', role: 'normal',
    // the fire it breathes from further off: the breath drawn in (wind), the seconds it pours, its burn, the rest between
    fire: { wind: 1.15, pour: 1.5, dmg: 13, rest: 7 } },
  // (a bhuta, of Shiva's ganas and the restless dead, is pale as the ash of the burning ground, with a cold blue light)
  bhuta: { name: 'Bhuta', sa: 'भूत', color: '#a9bcd8', hp: 2, dmg: 9, speed: 9, lunge: 30, aggro: 24, scale: 1.05, wind: 0.6, figure: 'bhuta', role: 'weak' },
  // Phase D: the vetala that wakes on the darkest nights (slow, and its blow is heavy), and the yaksha who keeps the
  // lake: no monster at all, he never hunts and cannot be struck. (still: he keeps his place, and turns to whoever comes;
  // hangs: it waits head down in a dead tree of its own,
  // as the vetala of the Vetala-panchavimshati hung from his, and drops when the yatri comes near)
  vetala: { name: 'Vetala', sa: 'वेताल', color: '#b8ff9a', hp: 4, dmg: 20, speed: 5.5, lunge: 22, aggro: 26, scale: 1.2, wind: 1.0, figure: 'vetala', hangs: true, role: 'heavy' },
  // Baka, who waits in his grove for Ekachakra's cart: he is Bhima's to end, not the yatri's (Mahabharata, Adi Parva)
  baka: { name: 'Baka', sa: 'बक', color: '#c2281a', hp: 99, dmg: 0, speed: 1, lunge: 0, aggro: 0, scale: 2.6, wind: 1, friend: true, figure: 'rakshasa', tint: '#d9a08a' },
  yaksha: { name: 'Yaksha', sa: 'यक्ष', color: '#ffe08a', hp: 99, dmg: 0, speed: 1, lunge: 0, aggro: 0, scale: 1.5, wind: 1, friend: true, figure: 'yaksha', still: true },
  // the ocean and the sky, met from the nauka and the viman (skysea.js says how each moves; where: which file holds its
  // body; lore: told at the first of its kind). The named ones of the stories, Panchajana, Trinavarta and Simhika, are
  // Krishna's and Hanuman's to end: these are of their kinds
  makara: { name: 'Makara', sa: 'मकर', color: '#3fd0b8', hp: 3, dmg: 14, speed: 17, wind: 1.0, role: 'normal', where: 'sea', beast: true, lore: 'Part crocodile, part fish. Ganga and Varuna ride upon the makara; this one is wild' },
  timingila: { name: 'Timingila', sa: 'तिमिङ्गिल', color: '#5a86c8', hp: 5, dmg: 20, speed: 14, wind: 1.5, role: 'heavy', where: 'sea', beast: true, lore: 'The fish that swallows whales. The sage Markandeya met them in the waters of the deluge (Bhagavata 12.9)' },
  khechara: { name: 'Khechara', sa: 'खेचर', color: '#ff5a2a', hp: 3, dmg: 13, speed: 31, wind: 0.95, role: 'normal', where: 'sky', beast: true, lore: 'A rakshasa that goes through the sky' },
  chakravata: { name: 'Chakravata', sa: 'चक्रवात', color: '#d8a060', hp: 4, dmg: 20, speed: 27, wind: 1.3, role: 'heavy', where: 'sky', beast: true, lore: 'A demon in the shape of a whirlwind, as Trinavarta was, who carried the child Krishna into the sky (Bhagavata 10.7)' },
  chhayagraha: { name: 'Chhayagraha', sa: 'छायाग्राह', color: '#8a4ae0', hp: 4, dmg: 17, speed: 26, wind: 3.0, role: 'heavy', where: 'sea', beast: true, lore: 'It seizes the shadow of whatever flies over the sea, as Simhika seized Hanuman’s (Ramayana, Sundara Kanda 1). Two arrows make it let go' },
};
