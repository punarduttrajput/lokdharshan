// The six inner enemies (shad-ripu) met on the walks, each overcome by its own antidote, as Narada teaches
// Yudhishthira in the Bhagavata Purana (7.15.22-25: desire by not dwelling on it, anger by giving up the desire
// behind it, greed by seeing wealth as harm, delusion by inquiry...). They are dissolved, never slain: the
// figure turns to light. Descriptions and instructions are our own words.
export const RIPUS = [
  { id: 'kama', name: 'Kama', sa: 'काम', meaning: 'Desire', color: '#ff5fa2',
    virtue: 'Asankalpa', virtueSa: 'असंकल्प', virtueMeaning: 'not dwelling on it',
    line: 'A shimmer of jewels and music that draws the pilgrim off the way.',
    how: 'Stand still. Do not chase it, and do not fight it: let go of every key until it fades.',
    source: 'Bhagavata 7.15.22 · Gita 3.37' },
  { id: 'krodha', name: 'Krodha', sa: 'क्रोध', meaning: 'Anger', color: '#ff3b1f',
    virtue: 'Kshama', virtueSa: 'क्षमा', virtueMeaning: 'forbearance',
    line: 'Desire thwarted turns to fire. It charges, and wants you to strike back.',
    how: 'Hold Space (or the Forbear button) and stand firm while it charges, until its fire burns out.',
    source: 'Gita 2.62-63 · Bhagavata 7.15.22' },
  { id: 'lobha', name: 'Lobha', sa: 'लोभ', meaning: 'Greed', color: '#c8e04a',
    virtue: 'Santosha', virtueSa: 'सन्तोष', virtueMeaning: 'contentment',
    line: 'It scatters gold across the path. Every coin taken weighs the pilgrim down.',
    how: 'Walk up to it without picking up its gold. Carrying some? Press Space (Give away) to let it go.',
    source: 'Bhagavata 7.15.22 · Gita 16.21' },
  { id: 'moha', name: 'Moha', sa: 'मोह', meaning: 'Delusion', color: '#9d7bff',
    virtue: 'Viveka', virtueSa: 'विवेक', virtueMeaning: 'discernment',
    line: 'A fog of false forms. Only one of them is real.',
    how: 'Hold Space to raise your lamp. The false forms fade; then walk to the one that remains.',
    source: 'Bhagavata 7.15.23 · Gita 2.63' },
  { id: 'mada', name: 'Mada', sa: 'मद', meaning: 'Pride', color: '#ffb02e',
    virtue: 'Vinaya', virtueSa: 'विनय', virtueMeaning: 'humility',
    line: 'Swollen with itself, it fills the way. Push against it and it only grows.',
    how: 'Do not push. Stand before it and bow (Space) three times.',
    source: 'Gita 16.4 · 16.3' },
  { id: 'matsarya', name: 'Matsarya', sa: 'मात्सर्य', meaning: 'Envy', color: '#3ee0a0',
    virtue: 'Mudita', virtueSa: 'मुदिता', virtueMeaning: "gladness at another's good",
    line: 'A shadow of the pilgrim that cannot bear their light, and drinks from their lamp.',
    how: 'Go close to it and bless it (Space) three times. It keeps its distance: follow.',
    source: 'Yoga Sutra 1.33' },
];
export const ripuById = (id) => RIPUS.find((r) => r.id === id);
// which enemies wait in which world: all six in every world that can be walked. They are met first in
// Bhurloka, the karma-bhumi, and they follow the yatri up and down the egg, as they do.
const SIX = ['kama', 'krodha', 'lobha', 'moha', 'mada', 'matsarya'];
export const RIPU_WORLDS = Object.fromEntries(['bhur', 'bhuvar', 'svar', 'mahar', 'jana', 'tapa', 'satya', 'dhruvaloka', 'vaikuntha',
  'atala', 'vitala', 'sutala', 'talatala', 'mahatala', 'rasatala', 'patala', 'pitriloka', 'ananta', 'garbhodaka'].map((id) => [id, SIX]));
