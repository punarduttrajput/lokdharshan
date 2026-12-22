// Walkable 3D worlds (#/explore/:id). Each world is a theme (sky, ground, light) and a path of stations:
// places, beings and devatas a visitor meets in order. Pitriloka and the narakas are written out in full;
// every other realm gets a world built from its record in lokas.js.
import { lokaById } from './lokas.js';
import { devataById, DEVATAS } from './devatas.js';

// ---- the twenty-eight narakas of the Bhagavata (SB 5.26.7–36), in its order ----
// for: the deed that leads there. there: what the text says the soul meets. Wording is Lokdharshan's own.
export const NARAKAS = [
  ['Tamisra', 'तामिस्र', 'Darkness', 'Taking another person’s wealth, spouse or children.', 'Bound by the Yamadutas and cast into darkness without food or water, until the soul faints.'],
  ['Andhatamisra', 'अन्धतामिस्र', 'Blinding darkness', 'Deceiving someone in order to enjoy their husband or wife.', 'Pain so great that the soul loses sight and sense, like a tree cut at the root.'],
  ['Raurava', 'रौरव', 'Of the ruru beasts', 'Living for one’s own body and family by harming other beings.', 'The beings once harmed return as ruru creatures, fiercer than snakes, and torment the soul.'],
  ['Maharaurava', 'महारौरव', 'The great Raurava', 'Feeding one’s own body at the cost of other lives.', 'Flesh-eating ruru beasts attack from every side.'],
  ['Kumbhipaka', 'कुम्भीपाक', 'The cooking pot', 'Cooking living animals and birds for the pleasure of the tongue.', 'Cooked in boiling oil by the Yamadutas.'],
  ['Kalasutra', 'कालसूत्र', 'Thread of time', 'Killing a brahmana.', 'A copper plain ten thousand yojanas across, scorched by the sun above and fire below.'],
  ['Asipatravana', 'असिपत्रवन', 'Forest of sword leaves', 'Abandoning one’s own dharma for invented paths.', 'Driven through a forest of palms whose leaves are blades.'],
  ['Sukaramukha', 'सूकरमुख', 'The boar’s mouth', 'A ruler or official who punishes the innocent.', 'Crushed as sugarcane is crushed.'],
  ['Andhakupa', 'अन्धकूप', 'The blind well', 'Harming small creatures that cannot tell right from wrong.', 'A dark well where those very creatures give no rest.'],
  ['Krimibhojana', 'कृमिभोजन', 'Food of worms', 'Eating without sharing with guests, elders and children, and making no offerings.', 'Born as a worm in a lake of worms a hundred thousand yojanas wide.'],
  ['Sandamsha', 'सन्दंश', 'The tongs', 'Stealing gold or jewels, by force or by stealth.', 'Torn with red-hot tongs.'],
  ['Taptasurmi', 'तप्तसूर्मि', 'The red-hot figure', 'Union with one who must not be approached.', 'Made to embrace a red-hot iron figure.'],
  ['Vajrakantaka-shalmali', 'वज्रकण्टकशाल्मली', 'The thunderbolt-thorn tree', 'Lust without any restraint, even toward animals.', 'Dragged over a silk-cotton tree whose thorns are like thunderbolts.'],
  ['Vaitarani', 'वैतरणी', 'The river', 'Rulers and officials of noble birth who break dharma.', 'Thrown into a river of blood and filth and bitten by its creatures, without dying.'],
  ['Puyoda', 'पूयोद', 'Waters of pus', 'Living without cleanliness, restraint or rule, like an animal.', 'Cast into an ocean of pus, urine and filth.'],
  ['Pranarodha', 'प्राणरोध', 'The stopping of breath', 'Hunting animals for sport.', 'Pierced with arrows by the Yamadutas.'],
  ['Vishasana', 'विशसन', 'Slaughter', 'Killing animals in sacrifice out of pride and for show.', 'Struck down again and again.'],
  ['Lalabhaksha', 'लालाभक्ष', 'The drink of seed', 'A man who degrades his wife out of lust.', 'Made to drink from a river of semen.'],
  ['Sarameyadana', 'सारमेयादन', 'Feast of the dogs', 'Setting fires, giving poison, and plundering villages and caravans.', 'Torn by seven hundred and twenty dogs with teeth like thunderbolts.'],
  ['Avichi', 'अवीचि', 'The waveless', 'Bearing false witness, and lying in trade or in giving.', 'Thrown from a height of a hundred yojanas onto stone that looks like water.'],
  ['Ayahpana', 'अयःपान', 'The iron drink', 'Drinking liquor while bound by vows.', 'Molten iron poured into the mouth.'],
  ['Ksharakardama', 'क्षारकर्दम', 'The caustic mire', 'Arrogance, and contempt for elders and the worthy.', 'Cast head first into caustic mud.'],
  ['Rakshogana-bhojana', 'रक्षोगणभोजन', 'Feast of the rakshasas', 'Human sacrifice, or eating human flesh.', 'The victims, now as rakshasas, take their turn.'],
  ['Shulaprota', 'शूलप्रोत', 'Pierced on the stake', 'Winning the trust of creatures that took shelter, then killing them.', 'Pierced on stakes, tormented by hunger, thirst and birds of prey.'],
  ['Dandashuka', 'दन्दशूक', 'The biting serpents', 'Tormenting others like an angry snake.', 'Swallowed by serpents with five and seven hoods.'],
  ['Avata-nirodhana', 'अवटनिरोधन', 'Shut in the pit', 'Imprisoning beings in wells, caves or granaries.', 'Shut in dark pits filled with poisonous smoke.'],
  ['Paryavartana', 'पर्यावर्तन', 'The turned-away glance', 'A householder who glares in anger at guests.', 'Birds with beaks of iron pluck at the eyes.'],
  ['Suchimukha', 'सूचीमुख', 'The needle’s mouth', 'Proud misers who hoard wealth and trust no one.', 'Sewn through the whole body, as a tailor sews cloth.'],
].map(([name, sa, meaning, deed, there], i) => ({ i, name, sa, meaning, deed, there }));

// ---- Pitriloka and the narakas: written out station by station ----
const PITRI = {
  id: 'pitriloka', name: 'Pitriloka & the Narakas', sa: 'पितृलोक', back: '#/loka/pitriloka',
  theme: { kind: 'naraka', sky: ['#040106', '#4a0f12'], fog: '#25090c', fogD: 0.0105, ground: ['#1b0d0b', '#ff5a1f'], vein: 1, relief: 30,
    motes: '#ff8a3c', rise: 1, stars: 0.15, path: '#ffb070', accent: '#ff6a2a', real: true },
  start: { pos: [0, 46, 120], target: [0, 2, 10] },
  stations: [
    { id: 'gate', kind: 'gate', pos: [0, 44], color: '#ff6a2a', kicker: 'The southern road', title: 'The gate of Samyamani', sa: 'संयमनी',
      text: ['Every soul’s last journey turns south. The Bhagavata places Pitriloka in the south of the universe, below Bhu-mandala and above the Garbhodaka waters (SB 5.26.5).',
        'Yama’s city is Samyamani, “the place of restraint”, one of the four cities the Sun passes over on its daily round (SB 5.21.7). The Yamadutas, Yama’s messengers, lead souls through this gate.'] },
    { id: 'vaitarani', kind: 'river', pos: [0, 24], color: '#ff2d1a', kicker: 'The border of Yama’s realm', title: 'The river Vaitarani', sa: 'वैतरणी',
      text: ['The Vaitarani marks the border of Yama’s kingdom. To those who broke dharma it is a river of blood, bone and filth, and the Bhagavata counts it among the twenty-eight narakas (SB 5.26.22).',
        'Later texts such as the Garuda Purana say that the gift of a cow, made in life, helps a soul cross it safely.'] },
    { id: 'yama', kind: 'devata', devata: 'yama', court: true, pos: [0, 0], color: '#7fa8ff', kicker: 'Lord of dharma, judge of the dead', title: 'Yamaraja’s court', sa: 'यमराज',
      text: ['Yamaraja, son of Surya, is the lord of dharma. He does not punish at will: he weighs each soul by its own deeds and sends it where those deeds lead (SB 5.26.6).',
        'The Bhagavata counts him among the twelve mahajanas, the great souls who know the secret of dharma (SB 6.3.20). He rides a buffalo and holds the danda, the staff of justice, and the pasha, the noose.'],
      link: ['#/devata/yama', 'Meet Yama'] },
    { id: 'chitragupta', kind: 'record', pos: [-24, -10], color: '#ffd27a', kicker: 'Keeper of the record', title: 'Chitragupta’s ledger', sa: 'चित्रगुप्त',
      text: ['Beside Yama sits Chitragupta, “the hidden picture”, who keeps the account of every being’s deeds and reads it out at judgement.',
        'The Yamadutas say that nothing escapes the record: the Sun, fire, sky, air, the devas, the Moon, evening, day and night, the directions, water, earth, time and dharma all witness what a person does (SB 6.1.42).'] },
    { id: 'pitris', kind: 'ancestors', pos: [24, -18], color: '#c9a0ff', kicker: 'The world of the forefathers', title: 'The pitris', sa: 'पितरः',
      text: ['Here live the pitris, the ancestors, led by the Agnishvattas. Absorbed in meditation, they wish only good for their descendants (SB 5.26.5).',
        'Offerings that families make in shraddha and tarpana are said to reach and nourish them. Each lamp here stands for one of them.'] },
    { id: 'narakas', kind: 'narakas', pos: [0, -46], color: '#ff4a1c', kicker: 'Places of purification', title: 'The twenty-eight narakas', sa: 'नरक',
      text: ['Around Yama’s city lie the narakas. The Bhagavata names twenty-eight and matches each to a kind of harmful deed (SB 5.26.7); other texts count many more.',
        'No naraka is eternal. When the result of a deed is spent, the soul is born again. Choose a pit, or a number below, to see what it is for.'] },
    { id: 'ajamila', kind: 'light', pos: [0, -78], color: '#ffe08a', kicker: 'Where the story turns', title: 'The light of the Name', sa: 'नारायण',
      text: ['The narakas are not the end. When the Yamadutas came for Ajamila, a man who had fallen into every wrong, he cried out the name of his son, Narayana. At once four messengers of Vishnu stopped them (SB 6.1–2).',
        'Yama later told his servants that those who sincerely take the Lord’s name are beyond his rod (SB 6.3). Ajamila spent the rest of his life in devotion and was freed.'] },
  ],
};

// ---- every other realm: a world generated from its record ----
const mix = (a, b, t) => { const p = (h) => [1, 3, 5].map((k) => parseInt(h.slice(k, k + 2), 16)); const A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); };
// realms whose colours alone would look alike get a sky of their own
const SKY = {
  // Bhurloka: daylight motes and a warm lamp-lit path over its valley
  bhur: { motes: '#fff3c8', path: '#ffd98a' },
  tapa: { sky: ['#0b0306', '#5a2210'], fog: '#2a1008', ground: ['#2a120a', '#ffb060'], motes: '#ffb060', rise: 1.1 },
  jana: { sky: ['#07041a', '#4a2a5e'], fog: '#22143a', ground: ['#251836', '#e8c8ff'], motes: '#f0d8ff' },
  dhruvaloka: { sky: ['#01030c', '#14285e'], fog: '#0a1636', ground: ['#0c1838', '#5f7fcc'], motes: '#ffffff', stars: 1.6 },
  mahar: { sky: ['#020c16', '#1f4a5a'], fog: '#0e2a33', ground: ['#10262e', '#c8ecff'], motes: '#d8f2ff' },
};
// every world is drawn naturalistically and walked by the yatri (js/scene/realWorlds.js, js/scene/yatri.js)
const themeFor = (L) => ({ ...baseTheme(L), real: true, ...(SKY[L.id] || {}) });
function baseTheme(L) {
  const [c0, c1] = L.colors;
  if (['ananta', 'garbhodaka'].includes(L.id)) return { kind: 'ocean', sky: [mix(c1, '#000000', 0.8), mix(c1, '#000000', 0.25)], fog: mix(c1, '#000000', 0.55), fogD: 0.009, ground: [mix(c1, '#000000', 0.45), c0], vein: 0.55, relief: 0, motes: c0, rise: 0.25, stars: 0.6, path: c0, accent: c0 };
  if (L.tier === 'adho' || L.id === 'patala') return { kind: 'cavern', sky: [mix(c1, '#000000', 0.85), mix(c1, '#000000', 0.35)], fog: mix(c1, '#000000', 0.6), fogD: 0.0115, ground: [mix(c1, '#000000', 0.55), c0], vein: 0.75, relief: 34, motes: c0, rise: 0.2, stars: 0.55, path: mix(c0, '#ffffff', 0.3), accent: c0 };
  if (L.tier === 'bhu') return { kind: 'earth', sky: ['#040a18', mix(c1, '#0a1630', 0.5)], fog: mix(c1, '#050a14', 0.65), fogD: 0.0085, ground: ['#16210f', c0], vein: 0.18, relief: 20, motes: '#e8f4b0', rise: 0.15, stars: 0.9, path: '#ffd27a', accent: c0 };
  // the upper worlds and the realms beyond: a floor of luminous cloud under an open sky
  return { kind: 'heaven', sky: [mix(c1, '#02040c', 0.86), mix(mix(c0, c1, 0.6), '#02040c', 0.5)], fog: mix(c1, '#02040c', 0.62), fogD: 0.0078, ground: [mix(c1, '#0a0c1a', 0.6), mix(c0, '#ffffff', 0.15)], vein: 0.3, relief: 6, motes: c0, rise: 0.3, stars: 1, path: '#ffe7a8', accent: c0 };
}

// Worlds whose stations are spread across the land instead of along a single valley: Bhurloka's sit across
// Jambudvipa, around Meru, between its four rivers (see js/scene/realWorlds.js)
// Bhurloka's devatas stand where the texts put them: Vishnu on Ananta in the Ocean of Milk, here in the
// midst of the southern sea (SB 10.1.19–20); Shiva on Kailasa, the snow mountain north of the Himalaya's range, near
// the Alakananda and Kubera's Alaka (SB 4.6), and so close by Ilavrita, Meru's own land, where the Bhagavata also
// places him (SB 5.17.15); the eight guardians at Meru's foot, below their cities on its summit (SB 5.16.28–29);
// and Bhumi Devi in Uttarakuru, the far north, where she worships Varaha (SB 5.18.34–39), the Varaha of the story
// beside her. (+x east, +z south: Bharata and the landing are south of Meru, Uttarakuru north)
const LAYOUT = {
  bhur: { arrive: [20, 305], vishnu: [-30, 462], story0: [0, 196], shiva: [86, 96], dikpalas: [-62, 58],
    wonder2: [-165, 77], wonder1: [-215, -55], wonder0: [-95, -95], dwellers: [70, -235], story1: [-15, -322], bhumi: [-60, -288], fate: [-130, -245],
    // the stories told of places in Jambudvipa: Gangasagar on the southern shore where the Ganga meets the sea;
    // Madhuvana and Vrindavana by the Yamuna in Bharata's east; Gaurikund below Kailasa; Bhrigu's Sarasvati and
    // Sarama's hills in the dry west; and the race round the world begun at Meru's eastern foot (a run round Meru)
    story8: [-62, 326], story2: [135, 262], story3: [212, 220], story4: [-34, 122], story7: [-272, 96], story6: [-330, -112], story5: [112, -62] },
  // Vaikuntha: a straight avenue north from the landing, over the Viraja and through seven gates to the palace, the
  // places on either side of it (js/scene/vaikuntha.js; SB 3.15.13–27)
  vaikuntha: { arrive: [0, 150], fate: [-20, 66], dwellers: [24, 40], wonder0: [-26, 12], lakshmi: [30, -22], garuda: [-24, -56], wonder1: [0, -90], vishnu: [0, -136] },
};
// where the path meets a place that stands above it: Shiva's shrine is on Kailasa's top, and the way up to it leaves the
// path here, at the mountain's foot (realWorlds.js winds it round the mountain)
// (and Vishnu's is out in the Ocean of Milk, reached by water or air: the path keeps to the clearing where his pillar is)
const FOOT = { bhur: { shiva: [18, 140], vishnu: [8, 240] }, vaikuntha: { fate: [0, 66], dwellers: [0, 40], wonder0: [0, 12], lakshmi: [0, -22], garuda: [0, -56] } };
// what a place tells of itself where it stands, in place of its devata's own page
const TOLD = { bhur: { vishnu: { kicker: 'On Ananta, in the Ocean of Milk', text: ['In the middle of the Ocean of Milk Vishnu rests on Ananta Shesha, the serpent without end, with Lakshmi beside him. When the Earth is burdened, the devas come to this shore to call on him (SB 10.1.19–20).', 'From him rises the lotus on which Brahma was born (SB 3.8). Walk round him by the marble way, keeping him on your right.'] } } };
// and the order the yatra walks them in, where it is not the order they are listed in: up from the southern shore
// to Badari, through the Himalaya by the Ganga's gorge to Kailasa and Meru, round the west, and on to the north
// (the path is laid through them in this order; a life's progress is kept by each place's id, not its number)
const ORDER = {
  bhur: ['arrive', 'story8', 'vishnu', 'story2', 'story3', 'story0', 'shiva', 'story4', 'dikpalas', 'wonder2', 'story7', 'story6', 'wonder1', 'wonder0', 'story5', 'dwellers', 'story1', 'bhumi', 'fate'],
  vaikuntha: ['arrive', 'fate', 'dwellers', 'wonder0', 'lakshmi', 'garuda', 'wonder1', 'vishnu'],
};

function generic(L0) {
  // pure white would wash every glow out: lights in such a realm take a pale star-blue instead
  const L = L0.colors[0].toUpperCase() === '#FFFFFF' ? { ...L0, colors: ['#9fc0ff', L0.colors[1]] } : L0;
  const st = [];
  st.push({ id: 'arrive', kind: 'gate', color: L.colors[0], kicker: L.epithet, title: `Entering ${L.name}`, sa: L.sa, text: [L.overview[0], L.position] });
  const ds = [...(L.rulers || []).map(devataById), ...DEVATAS.filter((d) => d.abode.includes(L.id) && !L.rulers?.includes(d.id))].filter(Boolean).slice(0, 4);
  // the eight guardians stand together, each facing their own direction (E, SE, S, SW, W, NW, N, NE)
  ds.forEach((d) => st.push({ id: d.id, kind: 'devata', devata: d.id, ring: d.id === 'dikpalas' ? ['indra', 'agni', 'yama', 'nirriti', 'varuna', 'vayu', 'kubera', 'ishana'] : null, color: d.glow || L.colors[0], kicker: d.role, title: d.name, sa: d.sa, text: d.about, link: [d.link || `#/devata/${d.id}`, `Meet ${d.name}`] }));
  st.push({ id: 'dwellers', kind: 'beings', color: L.colors[0], kicker: 'Who dwells here', title: `The beings of ${L.name}`, list: L.inhabitants, text: L.overview.slice(1, 2) });
  L.wonders.slice(0, 3).forEach((w, i) => st.push({ id: 'wonder' + i, kind: 'landmark', variant: i, color: L.colors[i % 2 ? 1 : 0], kicker: 'A wonder of this world', title: w, text: L.wonderText ? L.wonderText[i] || [] : i === 0 && L.overview[2] ? [L.overview[2]] : [] }));
  (L.stories || []).forEach((s, i) => st.push({ id: 'story' + i, kind: 'story', color: L.colors[0], kicker: 'A story told of this world', title: s.title, text: [s.text] }));
  if (L.fate) st.push({ id: 'fate', kind: 'light', color: L.colors[0], kicker: 'At the end of days', title: 'The fate of this world', text: [L.fate] });
  const order = ORDER[L.id]; if (order) st.sort((a, b) => order.indexOf(a.id) - order.indexOf(b.id));
  // a winding path: stations zig-zag away from the arrival gate
  st.forEach((s, i) => { s.pos = LAYOUT[L.id]?.[s.id] || [i === 0 ? 0 : (i % 2 ? -13 : 13) * (0.85 + 0.15 * Math.sin(i)), 44 - i * 23]; const f = FOOT[L.id]?.[s.id]; if (f) { s.foot = f; if (L.id === 'vaikuntha') s.face = f; } Object.assign(s, TOLD[L.id]?.[s.id]); });
  return { zigzag: true, id: L.id, name: L.name, sa: L.sa, back: `#/loka/${L.id}`, theme: themeFor(L), start: { pos: [0, 40, 116], target: [0, 2, 10] }, stations: st };
}

export function worldFor(id) {
  if (id === 'pitriloka') return PITRI;
  const L = lokaById(id);
  return L ? generic(L) : null;
}
