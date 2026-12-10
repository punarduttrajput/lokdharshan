// The lunar days (tithis) and the festivals kept on them (GAME_PLAN.md 3.2, Phase D). A life begins on the real
// tithi of the day it is born (the moon's age, counted from a known new moon); after that, each day and night in
// Bhurloka is one tithi. Thirty make a lunar month: the bright half (shukla) to Purnima, the dark half (krishna) to
// Amavasya. Pure: no browser API (soul.js, which node tests load, uses it).

const SYNODIC = 29.530588853, NEW_MOON = Date.UTC(2000, 0, 6, 18, 14); // the mean month, and the new moon of 6 Jan 2000
const NAMES = ['Pratipada', 'Dvitiya', 'Tritiya', 'Chaturthi', 'Panchami', 'Shashthi', 'Saptami', 'Ashtami', 'Navami', 'Dashami', 'Ekadashi', 'Dvadashi', 'Trayodashi', 'Chaturdashi'];

// 0..29: 0–14 the bright half (14 is Purnima), 15–29 the dark half (29 is Amavasya)
export function tithiOf(date = new Date()) {
  const age = ((((date.getTime() - NEW_MOON) / 864e5) % SYNODIC) + SYNODIC) % SYNODIC;
  return Math.min(29, Math.floor((age / SYNODIC) * 30));
}
export function tithiName(i) {
  i = ((i % 30) + 30) % 30;
  if (i === 14) return 'Purnima'; if (i === 29) return 'Amavasya';
  return `${i < 15 ? 'Shukla' : 'Krishna'} ${NAMES[i % 15]}`;
}

// the vows a life can keep (the rules are in live.js; karma.js scores a kept vow)
export const FESTIVALS = [
  { id: 'ekadashi', name: 'Ekadashi', sa: 'एकादशी', on: [10, 25], text: 'Fast today (do not eat), and have darshan of Vishnu before the day is out.', source: 'Padma Purana; Bhagavata Purana 9.4 (Ambarisha’s vow)' },
  { id: 'shivaratri', name: 'Shivaratri', sa: 'शिवरात्रि', on: [28], text: 'Keep the night of Shiva: sit in tapas at his shrine while it is dark.', source: 'Shiva Purana' },
  { id: 'purnima', name: 'Purnima', sa: 'पूर्णिमा', on: [14], text: 'On the full moon, give: feed a cow, or offer at a shrine.', source: 'The Puranas broadly' },
];
export const festivalOn = (tithi) => FESTIVALS.find((f) => f.on.includes(((tithi % 30) + 30) % 30)) || null;
