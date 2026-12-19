// The kinds of monster in a life (monsters.js plays them). Kept apart, with no imports, so the balance check
// (tests/balance.test.mjs) can read the numbers in node.
// hp: strikes to overcome (a strike on a monster left open, or after a perfect dodge, counts two); dmg: prana a blow
// takes (a life begins with 100, more with the seeker's rank); wind: seconds of the wind-up before the lunge.
// role: 'weak' (the bhuta: the first fight is taught on one), 'normal' (the rakshasa), 'heavy' (the vetala, on the
// darkest nights). The rpg skill's targets, checked by the test: a normal monster falls in 2-4 strikes and the yatri
// survives 5-8 of its blows; a weak one falls in 1-2 and its blows are light; a heavy one takes 3-5 and hits hard.
export const KINDS = {
  // (a rakshasa, and Baka, walk as the sculpted figure once it has loaded: rakshasaFigure.js; figure: its tint)
  rakshasa: { name: 'Rakshasa', sa: 'राक्षस', color: '#ff3b2a', hp: 3, dmg: 15, speed: 7, lunge: 26, aggro: 30, scale: 1.35, wind: 0.8, figure: true, role: 'normal' },
  // (a bhuta, of Shiva's ganas and the restless dead, is pale as the ash of the burning ground, with a cold blue light)
  bhuta: { name: 'Bhuta', sa: 'भूत', color: '#a9bcd8', hp: 2, dmg: 9, speed: 9, lunge: 30, aggro: 24, scale: 1.05, wind: 0.6, role: 'weak' },
  // Phase D: the vetala that wakes on the darkest nights (slow, and its blow is heavy), and the yaksha who keeps the
  // lake: no monster at all, he never hunts and cannot be struck
  vetala: { name: 'Vetala', sa: 'वेताल', color: '#b8ff9a', hp: 4, dmg: 20, speed: 5.5, lunge: 22, aggro: 26, scale: 1.2, wind: 1.0, role: 'heavy' },
  // Baka, who waits in his grove for Ekachakra's cart: he is Bhima's to end, not the yatri's (Mahabharata, Adi Parva)
  baka: { name: 'Baka', sa: 'बक', color: '#c2281a', hp: 99, dmg: 0, speed: 1, lunge: 0, aggro: 0, scale: 2.6, wind: 1, friend: true, figure: '#d9a08a' },
  yaksha: { name: 'Yaksha', sa: 'यक्ष', color: '#ffe08a', hp: 99, dmg: 0, speed: 1, lunge: 0, aggro: 0, scale: 1.5, wind: 1, friend: true },
};
