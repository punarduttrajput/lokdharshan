// Bhu-mandala as the Bhagavata describes it (SB 5.16, 5.20). Each dvipa is twice as wide as the
// one before it, and each is ringed by an ocean as wide as itself. Widths are in yojanas.

export const DVIPAS = [
  { id: 'jambu', name: 'Jambudvipa', sa: 'जम्बूद्वीप', width: 100000, ocean: 'Lavana (salt water)', oceanColor: '#4F7BD6', land: '#6FAF6A',
    tree: 'Jambu (rose-apple)', ruler: 'Agnidhra, son of Priyavrata', note: 'The innermost dvipa, with Mount Meru at its centre and nine varshas. Our own Bharata-varsha lies in its south.' },
  { id: 'plaksha', name: 'Plakshadvipa', sa: 'प्लक्षद्वीप', width: 200000, ocean: 'Ikshu (sugarcane juice)', oceanColor: '#8FB0D8', land: '#8BBF6A',
    tree: 'Plaksha (a fig tree, as tall as the Jambu)', ruler: 'Idhmajihva', note: 'A golden fire burns at the foot of its great tree. Its people worship the Sun.' },
  { id: 'shalmali', name: 'Shalmalidvipa', sa: 'शाल्मलीद्वीप', width: 400000, ocean: 'Sura (wine)', oceanColor: '#9C7FC9', land: '#A8C46E',
    tree: 'Shalmali (silk-cotton)', ruler: 'Yajnabahu', note: 'Garuda is said to rest in its great tree. Its people worship the Moon.' },
  { id: 'kusha', name: 'Kushadvipa', sa: 'कुशद्वीप', width: 800000, ocean: 'Ghrita (clarified butter)', oceanColor: '#E3C36A', land: '#7FB07A',
    tree: 'A clump of kusha grass that glows like fire', ruler: 'Hiranyareta', note: 'Its people worship Agni, the god of fire.' },
  { id: 'krauncha', name: 'Krauncadvipa', sa: 'क्रौञ्चद्वीप', width: 1600000, ocean: 'Kshira (milk)', oceanColor: '#E9EEF8', land: '#9AB36A',
    tree: '—', ruler: 'Ghritaprishtha', note: 'Named after Mount Krauncha, which Kartikeya pierced with his spear. Its people worship Varuna.' },
  { id: 'shaka', name: 'Shakadvipa', sa: 'शाकद्वीप', width: 3200000, ocean: 'Dadhi (curd)', oceanColor: '#F3EAD4', land: '#86B37F',
    tree: 'Shaka (teak), whose fragrance fills the land', ruler: 'Medhatithi', note: 'Its people worship Vishnu as Vayu, through breath control.' },
  { id: 'pushkara', name: 'Pushkaradvipa', sa: 'पुष्करद्वीप', width: 6400000, ocean: 'Shuddhodaka (sweet fresh water)', oceanColor: '#7FC4E8', land: '#A6BF78',
    tree: 'A great lotus with a hundred million golden petals, the seat of Brahma', ruler: 'Vitihotra', note: 'One mountain, Manasottara, divides it, and the Sun’s chariot runs along its top.' },
];

export const BEYOND = [
  { id: 'kanchani', name: 'Kanchani-bhumi', sa: 'काञ्चनी भूमि', note: 'Beyond the fresh-water ocean lies a land of gold, as smooth as a mirror, where nothing that is dropped is ever found again. No living being lives there (SB 5.20.34).' },
  { id: 'lokaloka', name: 'Lokaloka', sa: 'लोकालोक', note: 'The mountain that divides the lit world (loka) from the unlit (aloka). The light of the Sun, Moon and stars cannot pass it (SB 5.20.34–37).' },
];

// The nine varshas of Jambudvipa (SB 5.16).
export const VARSHAS = [
  { id: 'ilavrita', name: 'Ilavrita', pos: 'centre', note: 'The central region, around Mount Meru. Shiva worships Sankarshana here.' },
  { id: 'bhadrashva', name: 'Bhadrashva', pos: 'east', note: 'East of Meru, where Vishnu is worshipped as Hayagriva.' },
  { id: 'ketumala', name: 'Ketumala', pos: 'west', note: 'West of Meru, where Lakshmi worships Vishnu as Kamadeva.' },
  { id: 'ramyaka', name: 'Ramyaka', pos: 'north-1', note: 'North of Ilavrita. Vaivasvata Manu worships the Matsya avatara here.' },
  { id: 'hiranmaya', name: 'Hiranmaya', pos: 'north-2', note: 'Further north. Aryama worships the Kurma avatara here.' },
  { id: 'uttarakuru', name: 'Uttarakuru', pos: 'north-3', note: 'The northernmost region. Bhumi Devi worships the Varaha avatara here.' },
  { id: 'harivarsha', name: 'Harivarsha', pos: 'south-1', note: 'South of Ilavrita. Prahlada worships Nrisimha here.' },
  { id: 'kimpurusha', name: 'Kimpurusha', pos: 'south-2', note: 'Further south. Hanuman worships Rama here.' },
  { id: 'bharata', name: 'Bharata-varsha', pos: 'south-3', note: 'The southernmost region, the land of karma. Narada worships Nara-Narayana here, and the devas long to be born here.' },
];

export const MERU = {
  height: 84000, below: 16000, top: 32000, base: 16000,
  buttresses: [
    { name: 'Mandara', dir: 'East', tree: 'A mango tree' },
    { name: 'Merumandara', dir: 'South', tree: 'A jambu (rose-apple) tree' },
    { name: 'Suparshva', dir: 'West', tree: 'A kadamba tree' },
    { name: 'Kumuda', dir: 'North', tree: 'A banyan tree' },
  ],
  rivers: ['Sita (east)', 'Alakananda (south, which becomes our Ganga)', 'Chakshu (west)', 'Bhadra (north)'],
  summit: 'Brahmapuri, the city of Brahma, 10,000 yojanas square, ringed by the eight cities of the dikpalas (SB 5.16.28–29).',
};
