// Run: node tests/balance.test.mjs
// The numbers of a fight and of the seeker's road, checked against the rpg skill's targets before anyone plays:
// prints one row per monster and one per rank, and fails when a row leaves its band.
import { pathToFileURL, fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('..', import.meta.url));
const { KINDS } = await import(pathToFileURL(root + '/js/life/kinds.js'));
const { RANKS, MERIT_PER_MINUTE, perks } = await import(pathToFileURL(root + '/js/life/merit.js'));
let fails = 0; const ok = (c, m) => { console.log((c ? 'ok   ' : 'FAIL ') + m); if (!c) fails++; };

// ---- the monsters: strikes to overcome, and blows the yatri survives (base prana, and at the top rank) ----
// bands by role: [strikes min, max], [blows survived min, max]
const BANDS = { weak: [[1, 2], [8, 14]], normal: [[2, 4], [5, 8]], heavy: [[3, 5], [4, 6]] };
const top = perks(RANKS[RANKS.length - 1].at);
console.log('\nkind       strikes  open/crit  blows to fall (base · top rank)');
for (const [id, K] of Object.entries(KINDS)) {
  if (K.friend) continue;
  const B = BANDS[K.role]; ok(!!B, `${id} has a role with a band (${K.role})`); if (!B) continue;
  const strikes = Math.ceil(K.hp), open = Math.ceil(K.hp / 2), blows = Math.ceil(100 / K.dmg), blowsTop = Math.ceil((100 + top.prana) / K.dmg);
  console.log(`${id.padEnd(10)} ${String(strikes).padEnd(8)} ${String(open).padEnd(10)} ${blows} · ${blowsTop}`);
  ok(strikes >= B[0][0] && strikes <= B[0][1], `${id}: ${strikes} strikes is within ${B[0].join('–')}`);
  ok(blows >= B[1][0] && blows <= B[1][1], `${id}: the yatri falls to its ${blows}th blow, within ${B[1].join('–')}`);
  ok(K.wind >= 0.5, `${id}: its wind-up (${K.wind} s) leaves time to see the ring and dodge`);
}

// ---- the road: minutes of play to each rank at the estimated merit a minute ----
// targets: 3–6 minutes for each of the first five ranks, then each a little longer than the one before, none over 75
console.log(`\nrank         merit   minutes for this rank (at ${MERIT_PER_MINUTE} merit a minute)`);
let prev = 0;
RANKS.forEach((r, i) => {
  if (!i) return;
  const min = (r.at - RANKS[i - 1].at) / MERIT_PER_MINUTE;
  console.log(`${r.name.padEnd(12)} ${String(r.at).padEnd(7)} ${min.toFixed(1)}`);
  if (i <= 5) ok(min >= 3 && min <= 6 + 1e-9, `${r.name}: ${min.toFixed(1)} min is within 3–6 for the first five ranks`);
  else ok(min >= prev && min <= 75, `${r.name}: ${min.toFixed(1)} min is no shorter than the rank before (${prev.toFixed(1)}) and at most 75`);
  prev = min;
});
const total = RANKS[RANKS.length - 1].at / MERIT_PER_MINUTE / 60;
ok(total >= 2 && total <= 6, `the whole road takes about ${total.toFixed(1)} hours of play (2–6)`);

// ---- perks: each rank keeps the ones below it, and none makes the yatri a different game ----
let last = perks(0);
for (const r of RANKS) { const p = perks(r.at);
  ok(p.prana >= last.prana && p.strikeCd <= last.strikeCd && p.dodgeCd <= last.dodgeCd && p.perfect >= last.perfect && p.regen >= last.regen, `${r.name}: perks only grow`);
  last = p; }
ok(top.prana <= 40 && top.strikeCd >= 0.4, `the top rank's perks stay small (prana +${top.prana}, strike every ${top.strikeCd} s)`);

console.log(fails ? `\n${fails} failed` : '\nall passed'); process.exit(fails ? 1 : 0);
