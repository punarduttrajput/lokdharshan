// Janma: one human life, lived as a handful of choices. Each situation is drawn from a Puranic or epic story,
// and each choice moves the three gunas (s: sattva, r: rajas, t: tamas). Tags mark what Chitragupta's record
// keeps: bhakti and jnana (the ways out), dana (giving: the Vaitarani is easy to cross), and a wrong that names
// the naraka it leads to (an index into NARAKAS in worlds.js, SB 5.26). Wording is Lokdharshan's own.
// The six enemies appear as the temptations (ripu), the same ones met on the walks.

export const STAGES = [
  { id: 'child', name: 'Childhood', sa: 'बाल्य', pick: 1 },
  { id: 'youth', name: 'Youth', sa: 'यौवन', pick: 2 },
  { id: 'house', name: 'The householder', sa: 'गृहस्थ', pick: 4 },
  { id: 'elder', name: 'Old age', sa: 'वार्धक्य', pick: 2 },
];

// naraka indices used below (see NARAKAS in worlds.js)
const N = { steal: 0, harm: 2, abandon: 6, noshare: 9, hunt: 15, show: 16, lie: 19, pride: 21, anger: 23, guest: 25, miser: 26 };

export const SITUATIONS = [
  // ---- childhood ----
  { stage: 'child', id: 'school', source: 'Bhagavata Purana 7.5', story: 'Prahlada at school',
    text: 'At the gurukula your teacher forbids you to speak of Hari. Your friends are watching to see what you will do.',
    options: [
      { text: 'Keep speaking of Hari, gently, and share it with your friends', g: { s: 2 }, tags: ['bhakti'], note: 'You spoke of Hari, as Prahlada did' },
      { text: 'Say nothing and learn what is set', g: { r: 1 }, note: 'You kept your head down' },
      { text: 'Mock the one friend who will not stop', g: { t: 1 }, ripu: 'mada', note: 'You mocked a friend’s devotion' },
    ] },
  { stage: 'child', id: 'dhruva', source: 'Bhagavata Purana 4.8', story: 'Dhruva turned from his father’s lap',
    text: 'You are pushed away from your father’s side while your half-brother is held close. You burn with hurt.',
    options: [
      { text: 'Go to the forest, as your mother says, and seek the Lord', g: { s: 2 }, tags: ['bhakti'], note: 'You turned your hurt into tapas, as Dhruva did' },
      { text: 'Vow to win a throne greater than your father’s', g: { r: 2 }, ripu: 'matsarya', note: 'You set out to outdo your brother' },
      { text: 'Strike your brother when no one is looking', g: { t: 2 }, ripu: 'krodha', wrong: N.harm, note: 'You struck your brother in secret' },
    ] },

  // ---- youth ----
  { stage: 'youth', id: 'truth', source: 'Markandeya Purana 7–8', story: 'Harishchandra’s truth',
    text: 'In a contest, a small lie would win you the prize and a place at court. No one could ever know.',
    options: [
      { text: 'Tell the truth and lose the prize', g: { s: 2 }, note: 'You kept to the truth, as Harishchandra did' },
      { text: 'Say something true that misleads', g: { r: 1, t: 1 }, wrong: N.lie, note: 'You spoke a half-truth, as Yudhishthira did once' },
      { text: 'Lie, and take the prize', g: { t: 2 }, wrong: N.lie, note: 'You lied to win' },
    ] },
  { stage: 'youth', id: 'menaka', source: 'Bhagavata Purana 9.20; Mahabharata, Adi Parva', story: 'Vishvamitra and Menaka',
    text: 'In the middle of a vow, pleasure calls you away. The vow is long, and no one is keeping count but you.',
    options: [
      { text: 'Keep the vow', g: { s: 2 }, tags: ['jnana'], note: 'You kept your vow' },
      { text: 'Break it for a while, and return to it later', g: { r: 2 }, ripu: 'kama', note: 'You set your vow aside, as Vishvamitra did' },
      { text: 'Abandon it altogether', g: { t: 2 }, ripu: 'kama', wrong: N.abandon, note: 'You abandoned your vow' },
    ] },
  { stage: 'youth', id: 'teacher', source: 'Chandogya Upanishad 6', story: 'Shvetaketu’s pride',
    text: 'You return from twelve years of study proud of all you know. Your father asks you one question you cannot answer.',
    options: [
      { text: 'Bow, and ask him to teach you', g: { s: 2 }, tags: ['jnana'], note: 'You set down your pride and asked, as Shvetaketu did' },
      { text: 'Argue until he lets the matter drop', g: { r: 2 }, ripu: 'mada', note: 'You argued to save face' },
      { text: 'Scorn him as old and unlearned', g: { t: 2 }, ripu: 'mada', wrong: N.pride, note: 'You scorned your father and teacher' },
    ] },
  { stage: 'youth', id: 'hunt', source: 'Bhagavata Purana 4.25–29', story: 'Narada and King Prachinabarhi',
    text: 'Your friends ride out to hunt deer for sport. They call you to join them.',
    options: [
      { text: 'Stay behind, and spare the deer', g: { s: 1 }, note: 'You spared the deer' },
      { text: 'Ride with them, but loose no arrow', g: { r: 1 }, note: 'You rode, but did not kill' },
      { text: 'Join the hunt for the thrill of it', g: { t: 2 }, wrong: N.hunt, note: 'You hunted for sport' },
    ] },

  // ---- the householder ----
  { stage: 'house', id: 'guest', source: 'Bhagavata Purana 9.21', story: 'Rantideva’s last meal',
    text: 'After days of hunger your family sits down to a little food. A stranger comes to the door, starving.',
    options: [
      { text: 'Give the guest your own share', g: { s: 2 }, tags: ['dana'], note: 'You fed a starving guest, as Rantideva did' },
      { text: 'Give a little, and keep the rest', g: { r: 1 }, tags: ['dana'], note: 'You gave a little' },
      { text: 'Bar the door and eat', g: { t: 2 }, ripu: 'lobha', wrong: N.noshare, note: 'You ate and gave nothing' },
    ] },
  { stage: 'house', id: 'insult', source: 'Bhagavata Purana 9.4', story: 'Ambarisha and Durvasa',
    text: 'A guest you honoured flies into a rage at a small mistake and curses you before your household.',
    options: [
      { text: 'Stay calm, and wish him well', g: { s: 2 }, tags: ['bhakti'], note: 'You met anger with peace, as Ambarisha did' },
      { text: 'Answer him back, word for word', g: { r: 2 }, ripu: 'krodha', note: 'You answered anger with anger' },
      { text: 'Glare at him and throw him out', g: { t: 2 }, ripu: 'krodha', wrong: N.guest, note: 'You glared in anger at a guest' },
    ] },
  { stage: 'house', id: 'gold', source: 'Bhagavata Purana 11.23', story: 'The miser of Avanti',
    text: 'Your wealth has grown far beyond what your family needs. Beggars and the temple both ask for help.',
    options: [
      { text: 'Give freely, keeping only what is needed', g: { s: 2 }, tags: ['dana'], note: 'You gave your wealth away' },
      { text: 'Give a public gift, with your name carved on it', g: { r: 2 }, tags: ['dana'], ripu: 'mada', note: 'You gave, for the name it brought' },
      { text: 'Hoard it, and trust no one', g: { t: 2 }, ripu: 'lobha', wrong: N.miser, note: 'You hoarded, as the miser of Avanti did' },
    ] },
  { stage: 'house', id: 'rival', source: 'Bhagavata Purana 4.2–4.5', story: 'Daksha and Shiva',
    text: 'A rival is honoured above you at a great gathering. Everyone is watching your face.',
    options: [
      { text: 'Bless him, and mean it', g: { s: 2 }, note: 'You blessed your rival' },
      { text: 'Work twice as hard to be honoured next time', g: { r: 2 }, ripu: 'matsarya', note: 'You set out to outdo your rival' },
      { text: 'Insult him before the gathering, as Daksha did', g: { t: 2 }, ripu: 'matsarya', wrong: N.pride, note: 'You insulted the worthy, as Daksha did' },
    ] },
  { stage: 'house', id: 'field', source: 'Bhagavata Purana 5.26.8', story: 'The neighbour’s field',
    text: 'Your neighbour is away. Moving one boundary stone would add a field to yours.',
    options: [
      { text: 'Leave the stone where it is', g: { s: 1 }, note: 'You left your neighbour’s field alone' },
      { text: 'Ask the village to settle it in your favour', g: { r: 2 }, ripu: 'lobha', note: 'You pressed for more than was yours' },
      { text: 'Move the stone at night', g: { t: 2 }, ripu: 'lobha', wrong: N.steal, note: 'You took your neighbour’s field' },
    ] },
  { stage: 'house', id: 'shraddha', source: 'Garuda Purana; Bhagavata Purana 7.15', story: 'Shraddha for the pitris',
    text: 'Your father has died. The rites for him are long and costly, and the harvest is pressing.',
    options: [
      { text: 'Perform the shraddha with care, and feed the poor in his name', g: { s: 2 }, tags: ['dana'], note: 'You honoured your father and fed the poor' },
      { text: 'Perform it quickly, for show', g: { r: 1 }, note: 'You hurried your father’s rites' },
      { text: 'Skip it; the harvest matters more', g: { t: 1 }, note: 'You left your father’s rites undone' },
    ] },

  // ---- old age ----
  { stage: 'elder', id: 'forest', source: 'Bhagavata Purana 1.13', story: 'Vidura and Dhritarashtra',
    text: 'Your hair is white. Your children run the house. A wise friend says it is time to go to the forest.',
    options: [
      { text: 'Go, and give your days to meditation', g: { s: 2 }, tags: ['jnana'], note: 'You left for the forest, as Dhritarashtra did at last' },
      { text: 'Stay, and keep managing the family’s affairs', g: { r: 2 }, ripu: 'moha', note: 'You held on to the household' },
      { text: 'Stay, and quarrel over who will inherit', g: { t: 2 }, ripu: 'lobha', note: 'You quarrelled over your inheritance' },
    ] },
  { stage: 'elder', id: 'deer', source: 'Bhagavata Purana 5.8', story: 'Bharata and the deer',
    text: 'In your quiet retreat an orphaned fawn comes to you. Soon you think of nothing else.',
    options: [
      { text: 'Care for it, but keep your mind on the Lord', g: { s: 2 }, tags: ['bhakti'], note: 'You cared for the fawn and kept your practice' },
      { text: 'Let your practice slip as you tend it', g: { r: 1, t: 1 }, ripu: 'moha', note: 'Your mind went to the fawn, as Bharata’s did' },
      { text: 'Give up your practice altogether', g: { t: 2 }, ripu: 'moha', note: 'You let your practice go' },
    ] },
  { stage: 'elder', id: 'katha', source: 'Bhagavata Purana 1.19', story: 'Parikshit’s seven days',
    text: 'You learn you have seven days left. Sages have gathered by the Ganga to tell the Lord’s stories.',
    options: [
      { text: 'Sit by the river and listen, day and night', g: { s: 2 }, tags: ['bhakti'], note: 'You spent your last days hearing the Bhagavata, as Parikshit did' },
      { text: 'Set your affairs in order first', g: { r: 2 }, note: 'You spent your last days on your affairs' },
      { text: 'Rage at the curse that brought death near', g: { t: 2 }, ripu: 'krodha', note: 'You raged against death' },
    ] },
];

// The last thought: "whatever state one remembers on leaving the body, that one attains" (Gita 8.6).
export const LAST = {
  source: 'Bhagavad Gita 8.6; Bhagavata Purana 6.1–2 (Ajamila)',
  text: 'Your breath grows short. The room fades. One thought fills the mind.',
  options: [
    { id: 'name', text: 'The Lord’s name: Narayana', note: 'You died with the Lord’s name on your lips' },
    { id: 'self', text: 'The Self beyond the body: Om', note: 'You died remembering the Self' },
    { id: 'family', text: 'Your children, and who will care for them', note: 'You died thinking of your family', ripu: 'moha' },
    { id: 'wealth', text: 'Your wealth, and who will take it', note: 'You died thinking of your wealth', ripu: 'lobha' },
  ],
};

// Where a life leads. Each ending is a world the yatri can also walk.
export const ENDINGS = {
  vaikuntha: { world: 'vaikuntha', kicker: 'Moksha · no return', title: 'Vaikuntha', sa: 'वैकुण्ठ', art: 'vishnu', sky: 'vaikuntha',
    line: 'Vishnu’s messengers carry you beyond the shell of the egg. From here there is no return.', source: 'Bhagavad Gita 8.15–16; Bhagavata Purana 6.2' },
  brahmaloka: { world: 'satya', kicker: 'The bright path · krama-mukti', title: 'Satyaloka', sa: 'सत्यलोक', art: 'brahma', sky: 'satya', path: 'devayana',
    line: 'By fire, day and the sun you rise to Brahma’s world. At the end of his life you are freed with him, and do not return.', source: 'Bhagavad Gita 8.24; Chandogya Upanishad 5.10' },
  svarga: { world: 'svar', kicker: 'The smoky path · return', title: 'Svarloka', sa: 'स्वर्लोक', art: 'indra', sky: 'svar', path: 'pitriyana', returns: true,
    line: 'By smoke, night and the moon you rise to Indra’s heaven. You enjoy it until your punya is spent.', source: 'Bhagavad Gita 8.25, 9.21' },
  naraka: { world: 'pitriloka', kicker: 'Purification · return', title: 'The narakas', sa: 'नरक', art: 'yama', sky: 'pitriloka', returns: true,
    line: 'Yama sends you where your deeds lead. The narakas purify, and they end.', source: 'Bhagavata Purana 5.26' },
  bhur: { world: 'bhur', kicker: 'Straight back · return', title: 'Bhurloka', sa: 'भूर्लोक', art: 'bhumi', sky: 'bhur', returns: true,
    line: 'Those who live by rajas return to the world of action, to act again.', source: 'Bhagavad Gita 14.15, 14.18' },
  grace: { world: 'bhur', kicker: 'Grace · another chance', title: 'Spared by grace', sa: 'अजामिल', art: 'vishnu', sky: 'bhur', returns: true,
    line: 'At the name of Narayana, Vishnu’s messengers stop Yama’s. Like Ajamila, you are given another chance to turn.', source: 'Bhagavata Purana 6.1–2' },
};
