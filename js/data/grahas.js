// The heavenly bodies of Bhuvarloka and Svarloka, in the order the Bhagavata gives them (SB 5.21–5.23).
// `height` is the distance above the body listed before it, in yojanas; `above` is the cumulative
// height above Bhu-mandala.

export const GRAHAS = [
  {
    id: 'rahu', name: 'Rahu', sa: 'राहु', kind: 'Shadow graha', height: -10000, above: 90000,
    colors: ['#6F7FA8', '#1E2440'], emblem: 'eclipse',
    day: '—', gem: 'Hessonite (gomeda)', metal: 'Lead', color: 'Smoky blue', vahana: 'Lion, in some accounts',
    position: '10,000 yojanas below the Sun (SB 5.24.1).',
    about: [
      'Rahu is the severed head of the asura Svarbhanu. He drank the amrita in disguise and was beheaded by Vishnu’s Sudarshana chakra.',
      'Being immortal, he still chases the Sun and Moon, and eclipses happen when he catches one. The Bhagavata says the Sudarshana chakra guards them, so he cannot hold them long.',
    ],
    sources: ['sb-5.24'],
  },
  {
    id: 'surya', name: 'Surya', sa: 'सूर्य', kind: 'The Sun', height: 100000, above: 100000,
    colors: ['#FFE08A', '#F2963A'], emblem: 'sunwheel',
    day: 'Ravivara (Sunday)', gem: 'Ruby (manikya)', metal: 'Copper', color: 'Red and gold', vahana: 'A one-wheeled chariot drawn by seven horses',
    position: '1 lakh (100,000) yojanas above Bhu-mandala. The Sun divides the universe into its upper and lower halves.',
    about: [
      'Surya’s chariot has a single wheel, the year (samvatsara), with twelve spokes for the months, six rims for the seasons and three naves for the four-month periods. Seven horses, named after the Vedic metres beginning with Gayatri, pull it, and Aruna, the dawn, is its charioteer (SB 5.21).',
      'Sixty thousand thumb-sized sages, the Valakhilyas, go before the chariot reciting hymns. The Sun circles Mount Meru, moving north (uttarayana) and south (dakshinayana) through the year.',
      'Surya is the father of Yama, Yamuna, Shani and Manu.',
    ],
    sources: ['sb-5.21', 'vp-2.8'],
  },
  {
    id: 'chandra', name: 'Chandra', sa: 'चन्द्र', kind: 'The Moon', height: 100000, above: 200000,
    colors: ['#F2F5FF', '#9AA9D6'], emblem: 'crescent',
    day: 'Somavara (Monday)', gem: 'Pearl (mukta)', metal: 'Silver', color: 'White', vahana: 'A chariot drawn by ten white horses; an antelope in some images',
    position: '1 lakh (100,000) yojanas above the Sun’s rays (SB 5.22.8).',
    about: [
      'Chandra, also called Soma, moves faster than the Sun. He crosses in two lunar fortnights what the Sun crosses in a year, and passes through one nakshatra each day.',
      'His waxing gives life to the devas and his waning to the pitris. He is the lord of plants and of the mind.',
      'His wives are the twenty-seven nakshatras, daughters of Daksha. His favour towards Rohini brought Daksha’s curse of waning, which Shiva softened.',
    ],
    sources: ['sb-5.22'],
  },
  {
    id: 'nakshatra', name: 'Nakshatras', sa: 'नक्षत्र', kind: 'The lunar mansions', height: 200000, above: 400000,
    colors: ['#DDE6FF', '#5B7CFA'], emblem: 'stars',
    day: '—', gem: '—', metal: '—', color: '—', vahana: '—',
    position: '2 lakh (200,000) yojanas above the Moon (SB 5.22.11).',
    about: [
      'The 28 nakshatras, including Abhijit, are fixed to the wheel of time and turn around Mount Meru. The Moon visits a different one each night.',
      'They are: Ashvini, Bharani, Krittika, Rohini, Mrigashira, Ardra, Punarvasu, Pushya, Ashlesha, Magha, Purva Phalguni, Uttara Phalguni, Hasta, Chitra, Svati, Vishakha, Anuradha, Jyeshtha, Mula, Purva Ashadha, Uttara Ashadha, Abhijit, Shravana, Dhanishtha, Shatabhisha, Purva Bhadrapada, Uttara Bhadrapada and Revati.',
    ],
    sources: ['sb-5.22'],
  },
  {
    id: 'shukra', name: 'Shukra', sa: 'शुक्र', kind: 'Venus', height: 200000, above: 600000,
    colors: ['#FFFFFF', '#C9D6F2'], emblem: 'kamandalu',
    day: 'Shukravara (Friday)', gem: 'Diamond (vajra)', metal: 'Silver', color: 'White', vahana: 'A white horse, or a crocodile in some accounts',
    position: '2 lakh (200,000) yojanas above the nakshatras (SB 5.22.12).',
    about: [
      'Shukracharya, son of the sage Bhrigu, is the guru of the asuras. He knows the mrita-sanjivani vidya, the art of bringing the dead back to life.',
      'He moves sometimes ahead of the Sun, sometimes behind it, and sometimes alongside. The Bhagavata calls him favourable, bringing rain.',
      'He lost an eye when he tried to stop Bali’s gift to Vamana.',
    ],
    sources: ['sb-5.22', 'sb-8.22'],
  },
  {
    id: 'budha', name: 'Budha', sa: 'बुध', kind: 'Mercury', height: 200000, above: 800000,
    colors: ['#B9F0C4', '#2E8B57'], emblem: 'book',
    day: 'Budhavara (Wednesday)', gem: 'Emerald (panna)', metal: 'Brass', color: 'Green', vahana: 'A lion',
    position: '2 lakh (200,000) yojanas above Shukra (SB 5.22.13).',
    about: [
      'Budha is the son of Chandra and Tara, and the lord of intellect and speech.',
      'The Bhagavata says he is generally favourable, but brings storms, drought and fear when he moves apart from the Sun.',
    ],
    sources: ['sb-5.22'],
  },
  {
    id: 'mangala', name: 'Mangala', sa: 'मङ्गल', kind: 'Mars', height: 200000, above: 1000000,
    colors: ['#FF9A7A', '#B23A20'], emblem: 'shakti',
    day: 'Mangalavara (Tuesday)', gem: 'Red coral (pravala)', metal: 'Copper', color: 'Red', vahana: 'A ram',
    position: '2 lakh (200,000) yojanas above Budha (SB 5.22.14).',
    about: [
      'Mangala, also called Angaraka and Kuja, is the son of Bhumi, the Earth goddess. He is the commander of the grahas and the lord of courage.',
      'The Bhagavata says he takes three fortnights to pass through each sign of the zodiac, and that he is usually unfavourable.',
    ],
    sources: ['sb-5.22'],
  },
  {
    id: 'brihaspati', name: 'Brihaspati', sa: 'बृहस्पति', kind: 'Jupiter', height: 200000, above: 1200000,
    colors: ['#FFE6A0', '#C98A1E'], emblem: 'book',
    day: 'Guruvara (Thursday)', gem: 'Yellow sapphire (pushparaga)', metal: 'Gold', color: 'Yellow', vahana: 'An elephant',
    position: '2 lakh (200,000) yojanas above Mangala (SB 5.22.15).',
    about: [
      'Brihaspati, son of the sage Angiras, is the guru of the devas and the lord of wisdom and sacred speech.',
      'He takes about one year (a parivatsara) to pass through each sign. He is favourable to brahmanas unless his course is bent.',
    ],
    sources: ['sb-5.22'],
  },
  {
    id: 'shani', name: 'Shani', sa: 'शनि', kind: 'Saturn', height: 200000, above: 1400000,
    colors: ['#A9B8FF', '#22306B'], emblem: 'bow',
    day: 'Shanivara (Saturday)', gem: 'Blue sapphire (nilam)', metal: 'Iron', color: 'Dark blue and black', vahana: 'A crow',
    position: '2 lakh (200,000) yojanas above Brihaspati (SB 5.22.16).',
    about: [
      'Shani, the slow-moving one (Shanaishchara), is the son of Surya and Chhaya. He is the stern teacher who gives each being the fruit of its karma.',
      'The Bhagavata says he takes thirty months to cross each sign and thirty anuvatsaras to cross all twelve, and that his movement brings trouble to all.',
    ],
    sources: ['sb-5.22'],
  },
  {
    id: 'saptarishi', name: 'Saptarishi', sa: 'सप्तर्षि', kind: 'The Seven Sages (Big Dipper)', height: 1100000, above: 2500000,
    colors: ['#E6ECFF', '#7F96E6'], emblem: 'seven',
    day: '—', gem: '—', metal: '—', color: '—', vahana: '—',
    position: '11 lakh (1.1 million) yojanas above Shani (SB 5.22.17).',
    about: [
      'The seven great sages shine as the seven stars of the Great Bear and circle Dhruva, always wishing good to all beings.',
      'The list changes with each Manvantara. For the present, the Vaivasvata Manvantara, it is usually given as Kashyapa, Atri, Vasishtha, Vishvamitra, Gautama, Jamadagni and Bharadvaja.',
    ],
    sources: ['sb-5.22'],
  },
  {
    id: 'dhruva', name: 'Dhruva', sa: 'ध्रुव', kind: 'The pole star', height: 1300000, above: 3800000,
    colors: ['#FFFFFF', '#8FB4FF'], emblem: 'pole',
    day: '—', gem: '—', metal: '—', color: '—', vahana: '—',
    position: '13 lakh (1.3 million) yojanas above the Seven Sages (SB 5.23.1).',
    about: [
      'All the grahas and stars are tied to Dhruva by ropes of wind and turn around him, the way oxen tied to a central post walk round a threshing floor (SB 5.23.3).',
      'The whole wheel of the sky is pictured as the Shishumara, a dolphin coiled with its head down, with Dhruva at the tip of its tail.',
    ],
    sources: ['sb-5.23'],
    loka: 'dhruvaloka',
  },
];

export const KETU = {
  id: 'ketu', name: 'Ketu', sa: 'केतु', kind: 'Shadow graha', colors: ['#B9A3FF', '#3A2766'], emblem: 'flag',
  day: '—', gem: 'Cat’s eye (vaidurya)', metal: 'Mixed', color: 'Smoky', vahana: 'A vulture, in some images',
  position: 'The headless body of Svarbhanu. It has no place of its own in the Bhagavata’s list of heights, and in astronomy it marks the Moon’s south node.',
  about: [
    'Ketu is the body of Svarbhanu, cut from the head (Rahu) by the Sudarshana chakra. Together, Rahu and Ketu make the Navagraha nine.',
    'Jyotisha associates Ketu with detachment and spiritual release.',
  ],
  sources: ['wiki-cosmo'],
};

export const ALL_GRAHAS = [...GRAHAS, KETU];
export const grahaById = (id) => ALL_GRAHAS.find((g) => g.id === id);
