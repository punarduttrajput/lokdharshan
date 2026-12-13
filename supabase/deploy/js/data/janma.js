// The judge reads only SITUATIONS, LAST, ENDINGS and YAKSHA from this file. The full file lives at js/data/janma.js;
// this copy carries what the server needs: every situation's id and options (gunas, tags, wrongs), the yaksha's
// questions, the last thoughts and which endings return.

const N = { steal: 0, harm: 2, abandon: 6, noshare: 9, hunt: 15, show: 16, lie: 19, pride: 21, anger: 23, guest: 25, miser: 26 };
const o = (g, x = {}) => ({ g, ...x });

export const STAGES = [];
export const SITUATIONS = [
  { id: 'school', options: [o({ s: 2 }, { tags: ['bhakti'], note: 'You spoke of Hari, as Prahlada did' }), o({ r: 1 }, { note: 'You kept your head down' }), o({ t: 1 }, { ripu: 'mada', note: 'You mocked a friend’s devotion' })] },
  { id: 'dhruva', options: [o({ s: 2 }, { tags: ['bhakti'], note: 'You turned your hurt into tapas, as Dhruva did' }), o({ r: 2 }, { ripu: 'matsarya', note: 'You set out to outdo your brother' }), o({ t: 2 }, { ripu: 'krodha', wrong: N.harm, note: 'You struck your brother in secret' })] },
  { id: 'nachiketa', options: [o({ s: 2 }, { tags: ['jnana'], note: 'You waited at Death’s door, as Nachiketa did' }), o({ r: 1 }, { note: 'You begged your father to unsay it' }), o({ r: 1, t: 1 }, { ripu: 'krodha', note: 'You shamed your father before his guests' })] },
  { id: 'aruni', options: [o({ s: 2 }, { tags: ['seva'], note: 'You lay in the breach all night, as Aruni did' }), o({ r: 1 }, { note: 'You ran for help, and the field flooded while you were gone' }), o({ t: 2 }, { wrong: N.lie, note: 'You blamed the rain' })] },
  { id: 'upamanyu', options: [o({ s: 2 }, { note: 'You bore the hunger, as Upamanyu did' }), o({ r: 1, t: 1 }, { ripu: 'lobha', note: 'You found a way around your teacher’s word' }), o({ t: 2 }, { ripu: 'lobha', wrong: N.steal, note: 'You stole milk from your teacher’s cows' })] },
  { id: 'truth', options: [o({ s: 2 }, { note: 'You kept to the truth, as Harishchandra did' }), o({ r: 1, t: 1 }, { wrong: N.lie, note: 'You spoke a half-truth, as Yudhishthira did once' }), o({ t: 2 }, { wrong: N.lie, note: 'You lied to win' })] },
  { id: 'menaka', options: [o({ s: 2 }, { tags: ['jnana'], note: 'You kept your vow' }), o({ r: 2 }, { ripu: 'kama', note: 'You set your vow aside, as Vishvamitra did' }), o({ t: 2 }, { ripu: 'kama', wrong: N.abandon, note: 'You abandoned your vow' })] },
  { id: 'teacher', options: [o({ s: 2 }, { tags: ['jnana'], note: 'You set down your pride and asked, as Shvetaketu did' }), o({ r: 2 }, { ripu: 'mada', note: 'You argued to save face' }), o({ t: 2 }, { ripu: 'mada', wrong: N.pride, note: 'You scorned your father and teacher' })] },
  { id: 'hunt', options: [o({ s: 1 }, { note: 'You spared the deer' }), o({ r: 1 }, { note: 'You rode, but did not kill' }), o({ t: 2 }, { wrong: N.hunt, note: 'You hunted for sport' })] },
  { id: 'guest', options: [o({ s: 2 }, { tags: ['dana'], note: 'You fed a starving guest, as Rantideva did' }), o({ r: 1 }, { tags: ['dana'], note: 'You gave a little' }), o({ t: 2 }, { ripu: 'lobha', wrong: N.noshare, note: 'You ate and gave nothing' })] },
  { id: 'insult', options: [o({ s: 2 }, { tags: ['bhakti'], note: 'You met anger with peace, as Ambarisha did' }), o({ r: 2 }, { ripu: 'krodha', note: 'You answered anger with anger' }), o({ t: 2 }, { ripu: 'krodha', wrong: N.guest, note: 'You glared in anger at a guest' })] },
  { id: 'gold', options: [o({ s: 2 }, { tags: ['dana'], note: 'You gave your wealth away' }), o({ r: 2 }, { tags: ['dana'], ripu: 'mada', note: 'You gave, for the name it brought' }), o({ t: 2 }, { ripu: 'lobha', wrong: N.miser, note: 'You hoarded, as the miser of Avanti did' })] },
  { id: 'rival', options: [o({ s: 2 }, { note: 'You blessed your rival' }), o({ r: 2 }, { ripu: 'matsarya', note: 'You set out to outdo your rival' }), o({ t: 2 }, { ripu: 'matsarya', wrong: N.pride, note: 'You insulted the worthy, as Daksha did' })] },
  { id: 'field', options: [o({ s: 1 }, { note: 'You left your neighbour’s field alone' }), o({ r: 2 }, { ripu: 'lobha', note: 'You pressed for more than was yours' }), o({ t: 2 }, { ripu: 'lobha', wrong: N.steal, note: 'You took your neighbour’s field' })] },
  { id: 'shraddha', options: [o({ s: 2 }, { tags: ['dana'], note: 'You honoured your father and fed the poor' }), o({ r: 1 }, { note: 'You hurried your father’s rites' }), o({ t: 1 }, { note: 'You left your father’s rites undone' })] },
  { id: 'forest', options: [o({ s: 2 }, { tags: ['jnana'], note: 'You left for the forest, as Dhritarashtra did at last' }), o({ r: 2 }, { ripu: 'moha', note: 'You held on to the household' }), o({ t: 2 }, { ripu: 'lobha', note: 'You quarrelled over your inheritance' })] },
  { id: 'deer', options: [o({ s: 2 }, { tags: ['bhakti'], note: 'You cared for the fawn and kept your practice' }), o({ r: 1, t: 1 }, { ripu: 'moha', note: 'Your mind went to the fawn, as Bharata’s did' }), o({ t: 2 }, { ripu: 'moha', note: 'You let your practice go' })] },
  { id: 'katha', options: [o({ s: 2 }, { tags: ['bhakti'], note: 'You spent your last days hearing the Bhagavata, as Parikshit did' }), o({ r: 2 }, { note: 'You spent your last days on your affairs' }), o({ t: 2 }, { ripu: 'krodha', note: 'You raged against death' })] },
  { id: 'ekachakra', options: [o({ s: 1, r: 1 }, { tags: ['dana'], note: 'You went with Ekachakra’s cart so the carter would come home' }), o({ r: 1 }, { note: 'You gave the family food, and stayed behind' }), o({ t: 1 }, { wrong: N.abandon, note: 'You shut your door on Ekachakra’s family' })] },
  { id: 'yajna', options: [o({ s: 1 }, { note: 'You promised to guard the rishi’s fire' }), o({ r: 1 }, { note: 'You left the rishi to guard his own fire' })] },
  { id: 'gajendra', options: [{ note: 'You struck at the crocodile' }, o({ s: 2 }, { tags: ['bhakti'], note: 'You called on the Lord with Gajendra, and the crocodile let go' }), o({ t: 1 }, { note: 'You left the elephant to the water' })] },
  { id: 'siddha', options: [o({ s: 1 }, { note: 'You stood guard over a siddha in the clouds' }), o({ r: 1 }, { note: 'You left the siddha to his own powers' })] },
  { id: 'bali', options: [o({ s: 2 }, { tags: ['bhakti'], note: 'You asked Bali only how he gave himself away, and listened' }), o({ r: 1 }, { note: 'You took a guest’s gift of gold in Sutala' }), o({ t: 2 }, { ripu: 'lobha', note: 'You asked the king of Sutala for a fortune' })] },
  { id: 'bhogavati', options: [o({ s: 1 }, { tags: ['jnana'], note: 'You saw Bhogavati and went back to your own life' }), o({ r: 2 }, { ripu: 'kama', note: 'You lost years among the pleasures of Bhogavati' }), o({ t: 2 }, { ripu: 'lobha', wrong: N.steal, note: 'You took a jewel from a naga’s hood' })] },
];
export const YAKSHA = [
  { id: 'earth', a: ['A mother'] }, { id: 'sky', a: ['A father'] }, { id: 'wind', a: ['The mind'] }, { id: 'grass', a: ['Thoughts'] },
  { id: 'wonder', a: ['Every day beings go to Yama’s house, yet those left behind live as if they never will'] },
  { id: 'path', a: ['The way the great ones have walked'] }, { id: 'pride', a: ['Pride'] }, { id: 'anger', a: ['Anger'] }, { id: 'friend', a: ['The gifts they gave'] },
];
export const LAST = { options: [{ id: 'name' }, { id: 'self' }, { id: 'family', ripu: 'moha' }, { id: 'wealth', ripu: 'lobha' }] };
export const ENDINGS = { vaikuntha: {}, brahmaloka: {}, svarga: { returns: true }, naraka: { returns: true }, bhur: { returns: true }, grace: { returns: true } };
