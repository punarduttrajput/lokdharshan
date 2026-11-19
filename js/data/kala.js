// Cosmic time by traditional reckoning (VP 1.3, SB 3.11). Years are human solar years.

export const YUGAS = [
  { id: 'satya', name: 'Satya Yuga', sa: 'सत्य युग', aka: 'Krita Yuga', years: 1728000, divine: 4800, dharma: 4, color: '#FFF4D6',
    note: 'The age of truth. Dharma stands on all four legs, and people live long and in harmony. Meditation is the path.' },
  { id: 'treta', name: 'Treta Yuga', sa: 'त्रेता युग', aka: '', years: 1296000, divine: 3600, dharma: 3, color: '#F7D58C',
    note: 'Dharma loses one leg. Great sacrifices (yajna) become the path. The age of Rama.' },
  { id: 'dvapara', name: 'Dvapara Yuga', sa: 'द्वापर युग', aka: '', years: 864000, divine: 2400, dharma: 2, color: '#F2B544',
    note: 'Dharma stands on two legs. Temple worship becomes the path. The age of Krishna and the Mahabharata.' },
  { id: 'kali', name: 'Kali Yuga', sa: 'कलि युग', aka: 'The present age', years: 432000, divine: 1200, dharma: 1, color: '#C9792B',
    note: 'The age of strife. Dharma stands on one leg, and chanting the divine name is called the easiest path. By tradition it began in 3102 BCE, when Krishna left the world.' },
];

export const SCALE = [
  { name: 'Mahayuga (chatur-yuga)', years: 4320000, note: 'Satya + Treta + Dvapara + Kali.' },
  { name: 'Manvantara', years: 306720000, note: '71 mahayugas, the reign of one Manu. We are in the 7th, ruled by Vaivasvata Manu.' },
  { name: 'Kalpa: one day of Brahma', years: 4320000000, note: '1,000 mahayugas, or 14 Manvantaras plus their junctions. The present one is the Shveta-Varaha kalpa.' },
  { name: 'A day and night of Brahma', years: 8640000000, note: 'The night (pralaya) is as long as the day; the three worlds lie dissolved.' },
  { name: 'A year of Brahma', years: 3110400000000, note: '360 days and nights of Brahma.' },
  { name: 'Life of Brahma (maha-kalpa)', years: 311040000000000, note: '100 years of Brahma. The present Brahma has lived 50 of them.' },
];

// By tradition, Kali Yuga began on 18 February 3102 BCE.
export const KALI_START_BCE = 3102;
export const kaliElapsed = (year = new Date().getFullYear()) => year + KALI_START_BCE - 1;
