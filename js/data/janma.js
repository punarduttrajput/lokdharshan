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
const N = { steal: 0, harm: 2, abandon: 6, noshare: 9, hunt: 15, show: 16, lie: 19, pride: 21, anger: 24, guest: 26, miser: 27, gold: 10, trust: 23 };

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
  { stage: 'child', id: 'nachiketa', source: 'Katha Upanishad 1.1', story: 'Nachiketa and the gift of death',
    text: 'At a great sacrifice your father gives away only old, dry cows. You ask him again and again whom he will give you to, until in anger he says: “To Death I give you.”',
    options: [
      { text: 'Go to Yama’s door, and wait there three days without food', g: { s: 2 }, tags: ['jnana'], note: 'You waited at Death’s door, as Nachiketa did' },
      { text: 'Beg your father to take back his words', g: { r: 1 }, note: 'You begged your father to unsay it' },
      { text: 'Tell the guests how mean his gifts are', g: { r: 1, t: 1 }, ripu: 'krodha', note: 'You shamed your father before his guests' },
    ] },
  { stage: 'child', id: 'aruni', source: 'Mahabharata, Adi Parva 3', story: 'Aruni at the breach',
    text: 'Your teacher sends you to stop a breach in the bank of his field. The water keeps tearing your mud away, and night is coming.',
    options: [
      { text: 'Lie down in the breach and hold back the water with your body', g: { s: 2 }, tags: ['seva'], note: 'You lay in the breach all night, as Aruni did' },
      { text: 'Run back and fetch the other students to help', g: { r: 1 }, note: 'You ran for help, and the field flooded while you were gone' },
      { text: 'Go home, and say the rain was too strong', g: { t: 2 }, wrong: N.lie, note: 'You blamed the rain' },
    ] },
  { stage: 'child', id: 'upamanyu', source: 'Mahabharata, Adi Parva 3', story: 'Upamanyu among the cows',
    text: 'Your teacher sends you to herd his cows, and forbids you to beg food or drink their milk. The days go by and you grow thin.',
    options: [
      { text: 'Keep herding, and bear the hunger', g: { s: 2 }, note: 'You bore the hunger, as Upamanyu did' },
      { text: 'Drink the froth the calves leave behind', g: { r: 1, t: 1 }, ripu: 'lobha', note: 'You found a way around your teacher’s word' },
      { text: 'Milk a cow in secret', g: { t: 2 }, ripu: 'lobha', wrong: N.steal, note: 'You stole milk from your teacher’s cows' },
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

  // ---- the story missions of a life in Bhurloka (Phase D): met at their own places, never drawn at random ----
  // The player helps in these places; the deed that ends each story belongs to its own hero.
  { stage: 'mission', id: 'ekachakra', source: 'Mahabharata, Adi Parva (the slaying of Baka)', story: 'Ekachakra and the rakshasa Baka',
    text: 'Each week this village must send Baka a cart of rice, two buffaloes and the man who drives them. This week it is a poor family’s turn, and they are weeping over which of them will go.',
    options: [
      { text: 'Go with the cart yourself, and bring the carter home', g: { s: 1, r: 1 }, tags: ['dana'], note: 'You went with Ekachakra’s cart so the carter would come home' },
      { text: 'Give the family food for their journey, and stay', g: { r: 1 }, note: 'You gave the family food, and stayed behind' },
      { text: 'It is not your turn; shut your door', g: { t: 1 }, wrong: N.abandon, note: 'You shut your door on Ekachakra’s family' },
    ] },
  { stage: 'mission', id: 'yajna', source: 'Ramayana, Bala Kanda 24–30', story: 'The rishi’s fire',
    text: 'A rishi keeps a sacrificial fire on this hilltop. Every night rakshasas of Tataka’s kind come to pour filth on it and break his vow. “Will you guard the fire until dawn?”',
    options: [
      { text: 'Stay, and guard the fire through the night', g: { s: 1 }, note: 'You promised to guard the rishi’s fire' },
      { text: 'Tell him you have your own work to do', g: { r: 1 }, note: 'You left the rishi to guard his own fire' },
    ] },
  { stage: 'mission', id: 'gajendra', source: 'Bhagavata Purana 8.2–4', story: 'Gajendra in the lake',
    text: 'At the lake a great elephant is held fast by a crocodile. He has pulled for a long time; his strength is going. He lifts a lotus in his trunk toward the sky.',
    options: [
      { text: 'Strike at the crocodile', note: 'You struck at the crocodile' },
      { text: 'Call on Narayana with him, as Gajendra calls', g: { s: 2 }, tags: ['bhakti'], note: 'You called on the Lord with Gajendra, and the crocodile let go' },
      { text: 'It is the way of the wild; walk on', g: { t: 1 }, note: 'You left the elephant to the water' },
    ] },
  // the five missions of the lotus (js/life/quest*.js): each at its own clearing, each with a puzzle in the world
  { stage: 'mission', id: 'fish', source: 'Bhagavata Purana 8.24 (Matsya and King Satyavrata)', story: 'The little fish',
    text: 'You dip your hands in the river, and a tiny golden fish swims into them. “The big fish eat the small ones,” it says. “Do not put me back. Keep me safe.”',
    options: [
      { text: 'Carry it home in a pot of water', g: { s: 1 }, note: 'You took up the little fish, as King Satyavrata did' },
      { text: 'Let it go: a fish belongs in the river', g: { r: 1 }, note: 'You put the little fish back among the big ones' },
    ] },
  { stage: 'mission', id: 'naga', source: 'Mahabharata, Vana Parva (Nala and Karkotaka)', story: 'The naga in the fire',
    text: 'The wood is burning. From the middle of it a voice calls: “I am Karkotaka the naga. A curse holds me here, and I cannot move. Come in, and carry me out!”',
    options: [
      { text: 'Go through the fire to him', g: { s: 1, r: 1 }, note: 'You went into the fire for a naga, as Nala did' },
      { text: 'Call for help, and wait at the edge', g: { r: 1 }, note: 'You called for help, and waited' },
      { text: 'He is only a snake; walk on', g: { t: 1 }, wrong: N.abandon, note: 'You left the naga to the fire' },
    ] },
  { stage: 'mission', id: 'dove', source: 'Mahabharata, Vana Parva (King Shibi)', story: 'The dove and the hawk',
    text: 'A dove falls trembling at your feet. A hawk drops after it. “That is my food,” says the hawk. “If you keep it from me, my young ones starve. Is that your dharma?” A pair of scales stands here.',
    options: [
      { text: 'Keep the dove, and pay the hawk its weight', g: { s: 1 }, tags: ['dana'], note: 'You offered the hawk the dove’s weight, as King Shibi did' },
      { text: 'Drive the hawk away with your staff', g: { r: 1 }, note: 'You drove the hawk away hungry' },
      { text: 'Give the dove up; it is the way of hawks', g: { t: 1 }, wrong: N.trust, note: 'You gave up the dove that had come to you' },
    ] },
  { stage: 'mission', id: 'herbs', source: 'Ramayana, Yuddha Kanda 74 (the four herbs and their names); the villager and the clues are this game’s own', story: 'The hidden herbs',
    text: 'A man lies dying, and his wife holds his hand. “There are four herbs on the mountain, the ones Hanuman went for. They shine, and they hide from whoever runs at them. If they come before the sun rises, he may live.”',
    options: [
      { text: 'Climb the mountain for the four herbs', g: { s: 1, r: 1 }, note: 'You climbed the mountain for a dying man' },
      { text: 'Sit with her a while, and go on', g: { r: 1 }, note: 'You sat with her, and went on' },
      { text: 'Everyone dies; walk on', g: { t: 1 }, wrong: N.abandon, note: 'You walked past a dying man' },
    ] },
  { stage: 'mission', id: 'savitri', source: 'Mahabharata, Vana Parva 277–283 (Savitri and Satyavan)', story: 'Savitri and Yama',
    text: 'Under a tree Savitri holds her husband Satyavan, who has died at the hour that was foretold. Yama himself has come with his noose, and rides south on his black buffalo with the soul. She stands up to follow him. “Will you walk with me?”',
    options: [
      { text: 'Walk with her behind Yama', g: { s: 1 }, note: 'You walked with Savitri behind Yama' },
      { text: 'Tell her that death is the end of the road', g: { r: 1 }, note: 'You told Savitri to turn back' },
    ] },
  // Phase E: the worlds the siddhis open, Bhuvarloka above and the bila-svargas below
  { stage: 'mission', id: 'siddha', source: 'Bhagavata Purana 5.24.5 (the beings of the middle air)', story: 'A siddha in the clouds',
    text: 'On a bank of cloud a siddha sits in meditation, far beyond the world. But the middle air belongs to pishachas and rakshasas too, and they are gathering round him. He does not open his eyes.',
    options: [
      { text: 'Stand over him and keep them off', g: { s: 1 }, note: 'You stood guard over a siddha in the clouds' },
      { text: 'He is a siddha; he can look after himself', g: { r: 1 }, note: 'You left the siddha to his own powers' },
    ] },
  { stage: 'mission', id: 'bali', source: 'Bhagavata Purana 8.22–23 (Bali in Sutala)', story: 'Bali Maharaja’s court',
    text: 'In Sutala, richer than Svarga, Bali receives you as a guest from the earth. He gave the three worlds to Vamana, and the Lord himself now keeps his door. “What can I give you?” he asks.',
    options: [
      { text: 'Ask him only how he gave everything away', g: { s: 2 }, tags: ['bhakti'], note: 'You asked Bali only how he gave himself away, and listened' },
      { text: 'Accept the gold he gives every guest', g: { r: 1 }, note: 'You took a guest’s gift of gold in Sutala' },
      { text: 'Ask for jewels enough to make you rich at home', g: { t: 2 }, ripu: 'lobha', note: 'You asked the king of Sutala for a fortune' },
    ] },
  { stage: 'mission', id: 'bhogavati', source: 'Vishnu Purana 2.5 (Narada’s praise of Patala)', story: 'Bhogavati, the city of the nagas',
    text: 'Light from the jewels on a thousand hoods fills Bhogavati. Narada once said that Patala is more beautiful than Indra’s heaven. Music, gardens and rest are offered to you.',
    options: [
      { text: 'Bow to the city, and go back to the life that is yours', g: { s: 1 }, tags: ['jnana'], note: 'You saw Bhogavati and went back to your own life' },
      { text: 'Stay a while among its pleasures', g: { r: 2 }, ripu: 'kama', note: 'You lost years among the pleasures of Bhogavati' },
      { text: 'Take a jewel from a sleeping naga’s hood', g: { t: 2 }, ripu: 'lobha', wrong: N.steal, note: 'You took a jewel from a naga’s hood' },
    ] },

  // ---- the lures: a wrong that pays at once, waiting at a place for one who chooses to look (live.js LURES gives what
  // it pays: `gain` is told on the option; the papa is not, until it is written). Each once a life, never unbidden ----
  { stage: 'lure', id: 'granary', source: 'Bhagavata Purana 5.26.8', story: 'The open granary',
    text: 'The village keeps its grain for the lean months. The door stands open, the watchman is asleep, and the smell of rice and ghee comes out to you. No one would ever know who it was.',
    options: [
      { text: 'Eat your fill, and take a sack home', g: { t: 2 }, ripu: 'lobha', wrong: N.steal, gain: 'Hunger gone, prana full, and 10 more prana for this life', note: 'You stole from the village granary while the watchman slept' },
      { text: 'Wake the watchman and ask for a bowl of rice', g: { r: 1 }, gain: 'A little food', note: 'You asked for a bowl of rice, and were given one' },
      { text: 'Close the door, and keep watch until he wakes', g: { s: 1 }, note: 'You kept watch over the village grain' },
    ] },
  { stage: 'lure', id: 'bowl', source: 'Bhagavata Purana 5.26.19', story: 'Gold in the offering bowl',
    text: 'The priest has gone down to the river. In the bowl before the Lord lie gold coins and a ring with a red stone, given by people who will never count them. A healer on the road sells herbs that make the body strong, for gold.',
    options: [
      { text: 'Take the gold; the god has no use for it', g: { t: 2 }, ripu: 'lobha', wrong: N.gold, gain: '20 more prana for this life', note: 'You took the gold offered to Shiva' },
      { text: 'Touch the ring, then put it back', g: { r: 1 }, note: 'You held the offered ring, and put it back' },
      { text: 'Leave a flower beside it', g: { s: 1 }, tags: ['bhakti'], note: 'You laid a flower by the offered gold' },
    ] },
  { stage: 'lure', id: 'panis', source: 'Rig Veda 10.108', story: 'The Panis’ offer to Sarama',
    text: 'The thieves who drove off the cows are waiting among the rocks. “You have seen nothing here,” they say softly. “Call us your brothers. Take milk, take butter, take a share of the herd.” They made Sarama the same offer.',
    options: [
      { text: 'Take the share, and swear you saw nothing', g: { t: 2 }, ripu: 'lobha', wrong: N.lie, gain: 'Hunger gone, and tejas full', note: 'You took the Panis’ share and swore you had seen nothing' },
      { text: 'Say nothing to anyone, and walk on', g: { r: 1, t: 1 }, note: 'You kept silent about the stolen cows' },
      { text: 'Refuse, as Sarama did, and tell the herdsmen', g: { s: 1 }, note: 'You refused the Panis and told the herdsmen the truth' },
    ] },
  { stage: 'lure', id: 'sage', source: 'Bhagavata Purana 1.18', story: 'Parikshit and the silent sage',
    text: 'You are hot, thirsty and tired. A sage sits with closed eyes beside a full pot of cool water. You ask once, and again. He does not even look at you. A dead snake lies in the dust by your foot. King Parikshit stood here once, just as angry.',
    options: [
      { text: 'Drink his water, and hang the snake round his neck', g: { t: 2 }, ripu: 'krodha', wrong: N.pride, gain: 'Tejas full, and prana full', note: 'You hung a dead snake on a sage lost in meditation' },
      { text: 'Walk away, muttering', g: { r: 1 }, note: 'You left the silent sage in anger' },
      { text: 'Sit near him in silence until your anger passes', g: { s: 1 }, note: 'You let your anger pass beside the silent sage' },
    ] },
  { stage: 'lure', id: 'trust', source: 'Bhagavata Purana 5.26.32', story: 'The deer that trusts you',
    text: 'A young deer of the ashram has followed you all morning. It eats from your hand and sleeps against your knee. You have not tasted meat for a long time, and hunters say the flesh of such a deer makes a body hard to kill.',
    options: [
      { text: 'Call it close, and kill it', g: { t: 2 }, ripu: 'kama', wrong: N.trust, gain: 'Hunger gone, and 15 more prana for this life', note: 'You killed a deer that had come to trust you' },
      { text: 'Drive it off with a stone', g: { r: 1 }, note: 'You drove off a deer that trusted you' },
      { text: 'Lead it back to the ashram', g: { s: 1 }, tags: ['seva'], note: 'You led the young deer back to the ashram' },
    ] },
  { stage: 'lure', id: 'dice', source: 'Mahabharata, Sabha Parva', story: 'Shakuni’s dice',
    text: 'Under a tree a stranger is playing dice for a runner’s charmed sandals. He opens his hand to show you a second pair of dice. “These fall the way you want,” he whispers. “The boy across from me knows nothing. We share.”',
    options: [
      { text: 'Play the false dice, and win the sandals', g: { t: 2 }, ripu: 'lobha', wrong: N.lie, gain: 'You run a tenth faster for this life', note: 'You cheated a boy with false dice' },
      { text: 'Watch the game, and say nothing', g: { r: 1, t: 1 }, note: 'You watched a boy being cheated' },
      { text: 'Tell the boy about the dice', g: { s: 1 }, note: 'You warned the boy about the false dice' },
    ] },
  { stage: 'lure', id: 'purse', source: 'Bhagavata Purana 5.26.8', story: 'The merchant’s purse',
    text: 'A merchant lies dying by the road. He presses a heavy purse and a flask of rare tonic into your hands. “For my wife, in the village. Her name is…” His breath stops. No one saw him give it to you.',
    options: [
      { text: 'Keep the purse, and drink the tonic', g: { t: 2 }, ripu: 'lobha', wrong: N.steal, gain: 'Prana and tejas full, and 10 more prana for this life', note: 'You kept a dead man’s purse from his widow' },
      { text: 'Leave it all where it lies', g: { r: 1 }, note: 'You left the merchant’s purse by the road' },
      { text: 'Carry it to his widow, unopened', g: { s: 1 }, tags: ['dana'], note: 'You carried the merchant’s purse to his widow' },
    ] },
];

// The yaksha's questions at the lake (Mahabharata, Aranyaka Parva, the Yaksha Prashna; Yudhishthira's answers, in our words).
// The first answer is the right one; the game shuffles them, and the judge checks the index against this list.
export const YAKSHA = [
  { id: 'earth', q: 'What is heavier than the earth?', a: ['A mother', 'A mountain of gold', 'The ocean'] },
  { id: 'sky', q: 'What is higher than the sky?', a: ['A father', 'Mount Meru', 'The pole star'] },
  { id: 'wind', q: 'What is swifter than the wind?', a: ['The mind', 'Garuda', 'Lightning'] },
  { id: 'grass', q: 'What is more numerous than the grass?', a: ['Thoughts', 'The stars', 'Grains of sand'] },
  { id: 'wonder', q: 'What is the greatest wonder?', a: ['Every day beings go to Yama’s house, yet those left behind live as if they never will', 'The sun rising each morning', 'The Ganga falling from Vishnu’s foot'] },
  { id: 'path', q: 'Arguments lead nowhere and the sages differ. What, then, is the path?', a: ['The way the great ones have walked', 'The way that brings the most wealth', 'Whatever way one’s mind likes'] },
  { id: 'pride', q: 'What, given up, makes one dear to all?', a: ['Pride', 'Wealth', 'Home'] },
  { id: 'anger', q: 'What, given up, leaves no sorrow behind?', a: ['Anger', 'Food', 'Sleep'] },
  { id: 'friend', q: 'Who is the friend of one who is dying?', a: ['The gifts they gave', 'Their physician', 'Their enemies'] },
];

// The last thought: "whatever state one remembers on leaving the body, that one attains" (Gita 8.6).
export const LAST = {
  source: 'Bhagavad Gita 8.6; Bhagavata Purana 6.1–2 (Ajamila)',
  text: 'Your breath grows short. The room fades. One thought fills the mind.',
  options: [
    { id: 'name', text: 'The Lord’s name: Narayana', note: 'You died with the Lord’s name on your lips' },
    { id: 'self', text: 'The Self beyond the body: Om', note: 'You died remembering the Self' },
    { id: 'family', text: 'Your children, and who will care for them', young: 'Your mother and father, and who will care for them', note: 'You died thinking of your family', ripu: 'moha' },
    { id: 'wealth', text: 'Your wealth, and who will take it', young: 'What you owned, and who will have it', note: 'You died thinking of your wealth', ripu: 'lobha' },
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
