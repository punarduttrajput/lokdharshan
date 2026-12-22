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
// ---- the great festivals, on the real calendar: limited-time quests a life can keep while they last ----
// Each is found from the moon (tithiOf, the mean moon: within a day of the almanac), in the solar window it falls in
// every year, so no table of dates goes out of date. Its quest gives merit and a keepsake, never karma: the server's
// judge knows only the vows above.
//   need: nightDarshan (darshans after dark), vishnu (darshan of Vishnu), nightVishnu (at his shrine in the night),
//         tend (a cow fed), nightTapas (seconds sat in tapas in the dark)
const DAY = 864e5, IST = 6.5 * 3600e3; // (a day's tithi is read at noon in India)
function findTithi(y, [m1, d1], days, t) {
  for (let k = 0, ms = Date.UTC(y, m1, d1); k < days; k++, ms += DAY) if (tithiOf(new Date(ms + IST)) === t) return ms;
  return null;
}
export const GREAT_MERIT = 100;
const GREAT = [
  { id: 'shivaratri', name: 'Maha Shivaratri', sa: 'महाशिवरात्रि', text: 'The great night of Shiva: sit in tapas at his shrine while it is dark.', need: { nightTapas: 30 },
    at: (y) => { const h = holiMoon(y); return h && [h - 17 * DAY, h - 14 * DAY]; } },
  { id: 'holi', name: 'Holi', sa: 'होली', text: 'Holika’s fire could not burn Prahlada. Remember him: have darshan of Vishnu, and feed a cow.', need: { vishnu: 1, tend: 1 },
    at: (y) => { const h = holiMoon(y); return h && [h - DAY, h + DAY]; } },
  { id: 'janmashtami', name: 'Janmashtami', sa: 'जन्माष्टमी', text: 'Krishna was born at midnight: stand at Vishnu’s shrine in the night, and feed a cow.', need: { nightVishnu: 1, tend: 1 },
    at: (y) => { const j = findTithi(y, [7, 11], 30, 22); return j && [j - DAY, j + DAY]; } },
  { id: 'navratri', name: 'Navaratri', sa: 'नवरात्रि', text: 'Nine nights of the Goddess: keep a night in tapas, and have darshan at a shrine after dark.', need: { nightTapas: 30, nightDarshan: 1 },
    // (the bright half of Ashvin: it begins the day after the new moon before Deepavali's)
    at: (y) => { const d = findTithi(y, [9, 15], 31, 29), n = d && findNext(d - 33 * DAY, 9, 0); return n && [n, n + 9 * DAY]; } },
  { id: 'diwali', name: 'Deepavali', sa: 'दीपावली', text: 'The festival of lamps: have darshan at three shrines after dark, a lamp lit at each.', need: { nightDarshan: 3 },
    at: (y) => { const d = findTithi(y, [9, 15], 31, 29); return d && [d - 2 * DAY, d + 2 * DAY]; } },
];
// Phalguna's full moon: the first in March (a full moon in late February is Magha's)
const holiMoon = (y) => findTithi(y, [2, 1], 31, 14);
function findNext(ms, days, t) { for (let k = 0; k < days; k++, ms += DAY) if (tithiOf(new Date(ms + IST)) === t) return ms; return null; }
// the great festival on a date, if one is under way: { ...festival, key (its id and year), until (ms) }
export function greatFestival(date = new Date()) {
  const now = date.getTime(), y = date.getUTCFullYear();
  for (const F of GREAT) {
    const w = F.at(y); if (!w) continue;
    if (now >= w[0] && now < w[1] + DAY) { const { at, ...rest } = F; return { ...rest, key: `${F.id}-${y}`, until: w[1] + DAY }; }
  }
  return null;
}
export const festivalOn = (tithi) => FESTIVALS.find((f) => f.on.includes(((tithi % 30) + 30) % 30)) || null;
