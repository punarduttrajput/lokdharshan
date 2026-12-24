// The story game (GAME_PLAN.md, Phase A): one soul, born again and again into Bhurloka.
//   #/life        the janma: who you were, where you are born now
//   #/life/live   the life itself, in Bhurloka: missions, life events, monsters, the inner enemies, prana and age
//   #/life/court  after death: Yama's messengers, the Vaitarani, Chitragupta reading the real ledger, the verdict,
//                 then Svarga (spend punya on boons until it runs out), a naraka (purify), or an ending of no return
import { createWardrobe } from '../scene/wardrobe.js';
import { esc } from '../views/pages.js';
import { worldFor, NARAKAS } from '../data/worlds.js';
import { lokaById } from '../data/lokas.js';
import { devataById } from '../data/devatas.js';
import { SITUATIONS, LAST, ENDINGS, YAKSHA } from '../data/janma.js';
import { stationCard, stationStrip } from '../views/worldView.js';
import * as soul from './soul.js';
import { verdict, gates, nameLost, STAIN, worstWrong, samskaraOf, BOONS, VISIONS } from './karma.js';
import * as cloud from './cloud.js';
import { lifeSystem, SAFE_AGE } from './system.js';
import { PETALS } from './quests.js';
import { LORE } from './animals.js';
import { SIDDHIS, siddhiById, TEJAS_MAX } from './siddhi.js';
import { ASTRAS, astraById } from './astra.js';
import { festivalOn, tithiName, greatFestival, GREAT_MERIT } from './tithi.js';
import { speechLang, voiceFor, t } from '../i18n/index.js';
import * as merit from './merit.js';
import { createFx, MISSION_MERIT, feel, setFeel } from './fx.js';
import { titleCard } from '../views/titleCard.js';
import { soundOn } from '../scene/sound.js';

// the things to be found in Bhurloka (realWorlds' finds): seven sets, merit for each (never karma), and for a whole
// set a boon for the rest of the life (its effects: system.js hunger, siddhi.js tapas and speed, the prana here)
const FIND_SETS = {
  shalagrama: { name: 'Shalagrama stones', n: 12, merit: 15, title: 'A shalagrama stone', line: 'A black river stone with the chakra’s mark, holy to Vishnu (Bhagavata 5.7.10)', where: 'On the riverbanks', boon: 'Your prana can grow 20 higher' },
  leaf: { name: 'Palm-leaf manuscripts', n: 10, merit: 30, title: 'A palm-leaf manuscript', line: 'Old verses, left for one who would climb to them', where: 'In the ruins, on stone cairns, and up a tree', boon: '150 merit' },
  gold: { name: 'Jambunada gold', n: 8, merit: 20, title: 'Jambunada gold', line: 'Gold of the Jambu river, made where its water meets the air (Bhagavata 5.16.21)', where: 'Round the foot of Merumandara; some shines only at night', boon: 'You run a tenth faster' },
  veda: { name: 'The four Vedas', n: 4, merit: 40, title: 'One of the four Vedas', line: 'Brahma keeps the Vedas in his city', where: 'In Brahmapuri', boon: 'Tapas builds a quarter faster' },
  cow: { name: 'Sarama’s cows', n: 7, merit: 25, title: 'A cow is home', line: 'Sarama found them in the hills; you led one home', where: 'Lost in the western hills: lead them home to the village', boon: 'Hunger grows a quarter slower' },
  shankha: { name: 'Conches of the ocean', n: 3, merit: 60, title: 'A conch of the ocean', line: 'The sea has left it on one of the islands round Jambudvipa (Bhagavata 5.19.29–30)', where: 'On three islands in the salt ocean: sail there in the nauka', boon: 'Your prana can grow 15 higher' },
  parijata: { name: 'Flowers of Nandana', n: 5, merit: 40, title: 'A flower of Nandana', line: 'It fell from Indra’s garden, where no flower fades', where: 'High in the sky: fly there in the Pushpaka viman', boon: '200 merit' },
};
const setOf = (id) => (id.startsWith('relic:') ? 'leaf' : id.split(':')[0]);
const haveOf = (L, set) => Object.keys(L.found || {}).filter((id) => setOf(id) === set).length;

const art = (id) => `img/devatas/art/${id}.webp`;
const MERIT_TOLD = 'lokdharshan.meritTold';
const sky = (id) => `url("${new URL(`img/sky/${id}.webp`, document.baseURI)}")`;
const HOUR_TOAST = {
  night: ['Night falls', 'Bhutas roam in the dark, and see further. Keep your flame close'],
  dawn: ['Brahma muhurta', 'The bhutas fade. Darshan in this hour bears more fruit'],
};
// whom the monsters of each errand were sent against (a monster slain while they are protected is punya)
const PROTECT = { village: 'the village', cart: 'Ekachakra’s cart', yajna: 'the rishi’s fire', siddha: 'the siddha', fish: 'the little fish', savitri: 'Savitri' };

// ---- the missions of a life in Bhurloka (Phase A): each is checked against the life's own record ----
const seen = (L, k) => !!L.seen[k];
export const MISSIONS = [
  { id: 'earth', title: 'Bow to the Earth', text: 'Have darshan of Bhumi Devi, who carries every life.', station: 'bhumi', done: (L) => seen(L, 'd:bhumi') },
  { id: 'lords', title: 'Vishnu and Shiva', text: 'Have darshan of the preserver, out in the Ocean of Milk, and of the lord of yoga, on top of Kailasa. The nauka waits at the southern shore.', station: 'vishnu', now: (L) => (seen(L, 'd:vishnu') ? 'shiva' : 'vishnu'), done: (L) => seen(L, 'd:vishnu') && seen(L, 'd:shiva') },
  { id: 'village', title: 'The raid on the village', text: 'Rakshasas raid the village of huts. Go there and protect its people.', station: 'dwellers', from: SAFE_AGE, done: (L) => L.missions.village === 'done' },
  { id: 'guest', title: 'A guest at the door', text: 'Once the village is safe, a stranger will come to your door, starving.', station: 'dwellers', done: (L) => seen(L, 's:guest') },
  { id: 'guardians', title: 'The eight guardians', text: 'Stand before the Ashta Dikpalas, the guardians of the directions.', station: 'dikpalas', done: (L) => seen(L, 'd:dikpalas') },
  // Phase B: tapas, and each siddhi put to its use
  { id: 'tapas', title: 'Tapas', text: 'Sit in tapas at Shiva’s shrine, undisturbed, until the first siddhi comes.', station: 'shiva', done: (L) => (L.tapas || 0) >= SIDDHIS[0].need },
  { id: 'water', title: 'Light as air', text: 'With laghima, walk upon the waters of a river.', after: 'laghima', done: (L) => L.missions.water === 'done' },
  { id: 'garima', title: 'The mountain does not move', text: 'With garima, take a monster’s blow and stand unmoved.', after: 'garima', done: (L) => L.missions.garima === 'done' },
  { id: 'anima', title: 'Unseen', text: 'With anima, slip away from a monster that hunts you.', after: 'anima', done: (L) => L.missions.anima === 'done' },
  { id: 'mahima', title: 'Scatter the host', text: 'With mahima, throw back two monsters or more at once.', after: 'mahima', done: (L) => L.missions.mahima === 'done' },
  // Phase D: the stories of Bhurloka, each at its own place (js/life/sites.js); from youth (12) or the householder's years (24)
  { id: 'ekachakra', title: 'Ekachakra’s cart', text: 'The village must send Baka a cart of food, and its driver, every week. Go with the cart and bring the carter home.', station: 'dwellers', from: 12, done: (L) => L.missions.ekachakra === 'done' },
  { id: 'yajna', title: 'The rishi’s fire', text: 'On a hilltop above the village a rishi keeps a sacrificial fire, and rakshasas break it by night. Guard it through one night.', site: 'yajna', from: 12, done: (L) => L.missions.yajna === 'done' },
  { id: 'yaksha', title: 'The yaksha’s lake', text: 'A yaksha keeps a lake in the forest. Answer his questions before you drink.', site: 'lake', from: 12, done: (L) => L.missions.yaksha === 'done' },
  { id: 'gajendra', title: 'Gajendra', text: 'An elephant has come to the yaksha’s lake to bathe. Something is wrong.', site: 'lake', from: 24, done: (L) => L.missions.gajendra === 'done' },
  { id: 'astras', title: 'The rishi’s astras', text: 'After each deed of protection, go back to the rishi: he teaches Agneya for his fire, Varuna for Gajendra, Vayavya for the yaksha’s answers.', site: 'yajna', from: 12, needs: 'yajna', done: (L) => (L.astras || []).length >= 3 },
  // the five missions of the lotus (js/life/quest*.js): one protected, or one gift, and a puzzle in each; then the lotus
  { id: 'fish', title: 'The little fish', text: 'At the river beside the village a tiny fish begs you to keep it from the big ones. It will not stay tiny.', site: 'fish', from: 12, done: (L) => L.missions.fish === 'done' },
  { id: 'naga', title: 'The naga in the fire', text: 'North of the river road a wood is burning, and a voice calls from the middle of it. Read the wind, and go in.', site: 'naga', from: 12, done: (L) => L.missions.naga === 'done' },
  { id: 'herbs', title: 'The hidden herbs', text: 'Near the foot of Kailasa a man lies dying. Four shining herbs grow on the way up the mountain.', site: 'herbs', from: 12, done: (L) => L.missions.herbs === 'done' },
  { id: 'dove', title: 'The dove and the hawk', text: 'A dove asks you for shelter, and a hawk asks you for its food. A pair of scales stands between them.', site: 'dove', from: 24, done: (L) => L.missions.dove === 'done' },
  { id: 'savitri', title: 'Savitri and Yama', text: 'On the road by the western sea Savitri follows Yama, who carries her husband’s soul. Walk with her.', site: 'savitri', from: 24, done: (L) => L.missions.savitri === 'done' },
  { id: 'lotus', title: 'The lotus of five petals', text: 'The five petals have come back to the stone lotus by Bhumi Devi’s shrine. Turn them until the line runs unbroken.', site: 'lotus', when: (L) => PETALS.every((p) => L.missions[p] === 'done'), done: (L) => L.missions.lotus === 'done' },
  // Phase E: the last four siddhis, and the worlds they open (realm: the world a mission's place is in)
  { id: 'prapti', title: 'Reach', text: 'With prapti, be at once at a tirtha where you have had darshan.', after: 'prapti', done: (L) => L.missions.prapti === 'done' },
  { id: 'rise', title: 'The middle air', text: 'Your laghima runs deep now. Hold it anywhere under the open sky, and rise on the wind to Bhuvarloka.', after: 'prapti', done: (L) => L.missions.rise === 'done' },
  { id: 'siddha', title: 'A siddha in the clouds', text: 'Among the beings of Bhuvarloka a siddha sits in meditation, and the pishachas of the middle air gather round him.', realm: 'bhuvar', station: 'dwellers', needs: 'rise', done: (L) => L.missions.siddha === 'done' },
  { id: 'descend', title: 'Into the earth', text: 'A cave opens in the cliffs of the west. Pass down through the rock with prakamya, or slip through it as small as an atom with anima.', site: 'cave', after: 'prakamya', done: (L) => L.missions.descend === 'done' },
  { id: 'bali', title: 'Bali’s court', text: 'In Sutala, richer than Svarga, Bali Maharaja receives guests, and the Lord himself keeps his door.', realm: 'sutala', station: 'bali', needs: 'descend', done: (L) => seen(L, 's:bali') },
  { id: 'nagas', title: 'Bhogavati', text: 'In Patala, see the city of the nagas, lit by the jewels on their hoods.', realm: 'patala', station: 'wonder1', needs: 'descend', done: (L) => seen(L, 's:bhogavati') },
  { id: 'ishitva', title: 'Lord of fire', text: 'With ishitva held, let the ring of fire burn the monsters that come at you.', after: 'ishitva', done: (L) => L.missions.ishitva === 'done' },
  { id: 'vashitva', title: 'The rage goes out of it', text: 'With vashitva, turn a monster from its rage without a blow.', after: 'vashitva', done: (L) => L.missions.vashitva === 'done' },
  // Phase F: the ways out. Each is offered at a shrine; none is required, and each closes a door as it opens one
  { id: 'arpana', title: 'The fruit of every deed', text: 'At Vishnu’s shrine, vow to offer the fruit of all you do to the Lord. It will buy no heaven, and it will not bind you.', station: 'vishnu', from: 24, way: true, done: (L) => !!L.tags.arpana },
  { id: 'visions', title: 'The worlds above', text: 'Sit in deep tapas at Shiva’s shrine. As it deepens, Maharloka, Janaloka and Tapoloka are shown to you.', station: 'shiva', after: 'anima', way: true, done: (L) => VISIONS.every((v) => seen(L, 'v:' + v.name)) },
  { id: 'renounce', title: 'Lay them down', text: 'The siddhis hinder one who seeks the Lord. In old age, or once all eight have come, you may lay them down at Vishnu’s shrine.', station: 'vishnu', after: 'laghima', way: true, done: (L) => !!L.tags.renounced },
];
// a mission that waits on a siddhi is shown once the siddhi has come; a story, once the life is old enough for it
// (once the siddhis are laid down, the missions that need them are put away; the ways out stay)
const stationOf = (m, L) => m.now?.(L) || m.station; // (a mission of two shrines points at the one still to be seen)
const shownMission = (m, L) => (!m.after || (L.tapas || 0) >= siddhiById(m.after).need) && (!m.from || L.age >= m.from) && (!m.needs || L.missions[m.needs] === 'done') && (!m.when || m.when(L))
  && !(L.tags.renounced && m.after && !m.way);
// Phase F: what each of the higher worlds shows in deep tapas (Bhagavata 3.11, 5.1; Vishnu Purana 2.7)
const VISION_TEXT = {
  Maharloka: { art: 'bhrigu', text: 'Above the three worlds that burn at the end of Brahma’s day lies Maharloka, where Bhrigu and the great sages live through the cycles. The fire of dissolution only warms it. You see that a world can last while all you know is consumed.' },
  Janaloka: { art: 'narada', text: 'Higher still is Janaloka, home of the four Kumaras, Brahma’s sons who would not marry or rule, but stayed children in body and sages in mind. You see that one may live in the world untouched by its pull.' },
  Tapoloka: { art: 'shiva', text: 'Above it is Tapoloka, where the Vairajas live in tapas so pure that the fire at the end of things cannot burn them. You see the fire you have been kindling all your life, and what it can become.' },
};
// the five gates of Vaikuntha (karma.js gates) in words, shown as a road in the missions, and at the end of a life
const GATE_TEXT = {
  devotion: ['Devotion', 'Bow at the shrines, keep the vows, offer your punya'],
  surrender: ['Surrender', 'Offer every deed at Vishnu’s shrine, or lay the siddhis down there'],
  service: ['Service', 'Keep safe one who needs you: the rishi’s fire, Ekachakra’s carter, the little fish, the dove, Savitri'],
  clean: ['A clean book', 'Papa below 6, and no more tamas than sattva'],
  name: ['The name at the end', 'The Lord’s name as your last thought'],
};
const gateList = (L) => `<ul class="fx-list road-gates">${gates(L).map((x) => `<li class="${x.ok ? 'done' : ''}"><span>${x.ok ? '✦' : '○'} ${GATE_TEXT[x.id][0]}</span>${x.need ? `<small>${x.have}/${x.need}</small>` : ''}<em>${GATE_TEXT[x.id][1]}</em></li>`).join('')}</ul>`;
// the lures (js/data/janma.js, stage 'lure'): where each waits, what its button says, what is whispered on arriving,
// and what the wrong pays at once
const LURES = {
  granary: { at: 'dwellers', from: 8, btn: 'Look into the granary', say: 'The granary door stands open', hush: 'The watchman is asleep', pay: (L, sys) => { L.pranaMax += 10; sys.eat(999); } },
  bowl: { at: 'shiva', from: 12, btn: 'Look at the offering bowl', say: 'Gold shines in the offering bowl', hush: 'The priest is away', pay: (L) => { L.pranaMax += 20; L.prana += 20; } },
  panis: { at: 'story6', from: 12, btn: 'Follow the voices', say: 'Someone calls you softly from the rocks', hush: 'They say they have something for you', pay: (L, sys) => { sys.eat(20); L.tejas = TEJAS_MAX; } },
  sage: { at: 'story7', from: 12, btn: 'Go to the silent sage', say: 'A pot of cool water, and a sage who does not answer', hush: 'You are very thirsty', pay: (L) => { L.tejas = TEJAS_MAX; L.prana = L.pranaMax; } },
  trust: { at: 'story2', from: 12, btn: 'Call the young deer', say: 'A young deer walks beside you', hush: 'It is not afraid of you', pay: (L, sys) => { L.pranaMax += 15; sys.eat(15); } },
  dice: { at: 'story5', from: 12, btn: 'Watch the dice game', say: 'Dice rattle under a tree', hush: 'The stranger looks up, and smiles at you', pay: (L) => { L.swift = 1; } },
  purse: { at: 'wonder0', from: 12, btn: 'Kneel by the merchant', say: 'A merchant lies by the road', hush: 'He holds something out to you', pay: (L) => { L.pranaMax += 10; L.prana = L.pranaMax; L.tejas = TEJAS_MAX; } },
};
const FINAL = (end) => !ENDINGS[end]?.returns && (end === 'vaikuntha' || end === 'brahmaloka');
// Phase E: the worlds a life can go to besides Bhurloka, and how each is reached and left
const REALMS = {
  bhur: { name: 'Bhurloka', sa: 'भूर्लोक' },
  bhuvar: { name: 'Bhuvarloka', sa: 'भुवर्लोक', arrive: 'You rise on the wind, past the clouds, into the middle air.', home: 'Come down to Bhurloka' },
  sutala: { name: 'Sutala', sa: 'सुतल', arrive: 'You pass down through the rock, past Atala and Vitala, into the jewel-light of Sutala.', home: 'Climb back to Bhurloka' },
  patala: { name: 'Patala', sa: 'पाताल', arrive: 'You pass down through the rock, through world after world, to Patala, the lowest, where the nagas live.', home: 'Climb back to Bhurloka' },
};
const RISE_AT = siddhiById('prapti').need; // laghima "at a high level" (GAME_PLAN 3.6): as much practice as prapti needs

let open = null; // the life being lived: its world, timers and listeners
export function closeLife() { if (!open) return; open.world?.dispose(); open.timers.forEach(clearTimeout); open.off?.(); document.body.classList.remove('free-walk', 'life-on', 'birth-on', 'life-dying') /* (a page left at the death card would grey every life after it) */; document.querySelector('.birth-skip')?.remove(); open = null; }

// ======================================================================================================
export function lifeView(b) {
  // (the stage is not aria-hidden: its buttons and the enemy's panel live in it; lokaWorld.js hides only the canvas)
  if (b === 'live') return `<div class="world-stage" id="worldStage"></div>
    <div class="world-ui life-ui">
      <div class="world-head"><a class="world-back" href="#/life">‹ Pause your life</a>
        <p class="kicker" id="lifeKicker"></p><h1 id="lifeRealm">Bhurloka <span class="sa">भूर्लोक</span></h1>
        <div class="life-hud"><div class="lh-prana" title="Prana"><span>Prana</span><i><b id="lifePrana"></b></i></div>
          <span class="lh-hunger" id="lifeHunger" aria-label="Hunger"><span>Hunger</span><i></i></span><span class="lh-age" id="lifeAge"></span><span class="lh-hour" id="lifeHour"></span><span class="lh-karma" id="lifeKarma"></span>
          <div class="lh-tejas" id="lifeTejasWrap" hidden><span>Tejas</span><i><b id="lifeTejas"></b></i></div>
          <div class="lh-tapas" id="lifeTapas" hidden><span id="lifeTapasName"></span><i><b id="lifeTapasBar"></b></i><small id="lifeTapasNum"></small></div>
          <div class="lh-btns"><button class="world-narrate" data-lmissions>Missions</button><button class="world-narrate" data-lattire title="Who walks, their clothes and astra (B)">Attire</button><button class="world-narrate lh-keys" data-lkeys aria-label="Keys" title="Keys">?</button><button class="world-narrate lh-gear" data-lsettings aria-label="Settings" title="Settings" aria-expanded="false" aria-controls="lifeSettings"><svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M19.4 13a7.6 7.6 0 0 0 0-2l2.1-1.6-2-3.5-2.5 1a7.4 7.4 0 0 0-1.7-1L15 3.3h-4l-.4 2.6a7.4 7.4 0 0 0-1.7 1l-2.5-1-2 3.5L6.6 11a7.6 7.6 0 0 0 0 2l-2.1 1.6 2 3.5 2.5-1a7.4 7.4 0 0 0 1.7 1l.4 2.6h4l.4-2.6a7.4 7.4 0 0 0 1.7-1l2.5 1 2-3.5zM12 15.5a3.5 3.5 0 1 1 0-7 3.5 3.5 0 0 1 0 7z"/></svg></button></div></div>
        <div class="life-settings" id="lifeSettings" role="group" aria-label="Settings" hidden><b>Settings</b>
          <div class="ls-row"><span id="lifeSoundLabel">Sound</span><button class="ls-switch" data-lsound role="switch" aria-checked="true" aria-labelledby="lifeSoundLabel"><i></i></button></div></div></div>
      <div class="life-foe" id="lifeFoe" hidden><b id="lifeFoeName"></b><span id="lifeFoeHp" aria-hidden="true"></span></div>
      <section class="world-card" id="worldCard" aria-label="About this place"></section>
      <section class="world-strip" id="worldStrip" aria-live="polite"></section>
      <p class="world-hint">W A S D to walk · Shift to run · F to strike · Q to dodge · G to feed a cow · 1–4 and Z X C V siddhis · 5–7 astras · B attire · R next weapon · drag to look</p>
      <p class="world-hint touch-hint">The stick to walk, pushed to its edge to run · the buttons on the right to strike, dodge and jump · drag to look</p>
      <aside class="life-steps" id="lifeSteps" hidden aria-label="First steps"></aside>
      <button class="life-rise" id="lifeRise" hidden>Rise on the wind to Bhuvarloka</button>
      <div class="life-event" id="lifeEvent" hidden></div>
      <div class="world-loading" id="worldLoading"><span class="spin"></span><span id="lifeLoadText">Opening your eyes in Bhurloka…</span><small class="load-line">Every deed is written in Chitragupta’s book. Few reach Vaikuntha.</small></div>
    </div>`;
  // Phase F: the world of an ending of no return, walked once the life is closed
  if (b === 'beyond') { const E = ENDINGS[soul.soul().last?.end] || ENDINGS.vaikuntha;
    return `<div class="world-stage" id="worldStage"></div>
    <div class="world-ui life-ui life-beyond">
      <div class="world-head"><a class="world-back" href="#/life">‹ Leave</a>
        <p class="kicker">${esc(E.kicker)}</p><h1>${esc(E.title)} <span class="sa">${E.sa}</span></h1>
        <p class="lb-line">${esc(E.line)}</p></div>
      <section class="world-card" id="worldCard" aria-label="About this place"></section>
      <section class="world-strip" id="worldStrip" aria-live="polite"></section>
      <div class="life-fest lb-cycle"><b>The cycle is ended</b><span>Walk here as long as you wish. When you are ready, the play can begin again, as a new soul.</span><button class="btn gold" data-lcycle>Begin a new cycle</button></div>
      <p class="world-hint">W A S D to walk · Shift to run · drag to look</p>
      <div class="world-loading" id="worldLoading"><span class="spin"></span>${E.title === 'Satyaloka' ? 'By fire, day and the sun, you rise…' : 'Beyond the shell of the egg…'}</div>
    </div>`; }
  return `<div class="page fade-in life-page"><div class="janma-stage" id="lifeStage"></div></div>`;
}

export function mountLife(root, b, q) {
  closeLife();
  open = { world: null, timers: [], off: null };
  if (b === 'live') return live(q);
  if (b === 'beyond') return beyond();
  const stage = root.querySelector('#lifeStage'); if (!stage) return;
  if (b === 'court') return court(stage);
  return landing(stage, q);
}

// ---- how a life ended, in words: for the death, the court and the next birth ----
export function howDied(c) {
  if (!c) return '';
  if (c.kind === 'age') return 'in old age';
  if (c.kind === 'snakebite') return 'of a naga’s bite';
  if (c.kind === 'starvation') return 'of hunger';
  const by = String(c.by || 'monster').toLowerCase();
  return c.protecting ? `defending others from a ${by}` : `at the hands of a ${by}`;
}
// the last thought: only what the life practised comes to mind at the end (Gita 8.6: "always absorbed in that state").
// The Lord's name comes to one who knew it in life (bhakti, darshan of Vishnu, the vow of arpana); the Self, to one
// who sat in tapas or sought knowledge. The others are always there; a young life thinks of its parents
function lastOptions(L) {
  const lost = nameLost(L, !!L.seen['d:vishnu']), can = { name: !lost, self: (L.tapas || 0) >= 15 || (L.tags.jnana || 0) >= 1 };
  const why = { name: lost === 'crowded' ? 'You reach for the name, and what you took in life crowds it out' : 'The name does not come. It was never on your lips in life', self: 'The Self is a stranger. You never sat in stillness' };
  return LAST.options.map((o, k) => can[o.id] === false
    ? `<button class="jm-opt" data-ll="${k}" disabled>${esc(o.text)}<small class="jm-pull">${esc(why[o.id])}</small></button>`
    : `<button class="jm-opt" data-ll="${k}">${esc(L.age < 24 && o.young ? o.young : o.text)}</button>`).join('');
}
const LAST_WORDS = {
  age: 'Your years are complete.',
  snakebite: 'The naga’s venom reaches the heart.',
  starvation: 'There has been no food for too long. The body can go no further.',
};

// ---- small helpers for the full-page scenes ----
function show(stage, html, bg, cls = '') {
  stage.className = `janma-stage ${cls}`; stage.style.setProperty('--sky', bg || sky('bhur'));
  stage.innerHTML = html; requestAnimationFrame(() => stage.querySelector('.jm-card')?.classList.add('in'));
  stage.querySelector('button, a.btn')?.focus({ preventScroll: true });
  const c = stage.querySelector('.jm-card'); if (c) c.scrollTop = 0; // (a long card opens at its title)
}
const bars = (g) => `<div class="jm-gunas">${[['s', 'Sattva', 'सत्त्व'], ['r', 'Rajas', 'रजस्'], ['t', 'Tamas', 'तमस्']].map(([k, n, sa]) => { const tot = Math.max(1, g.s + g.r + g.t);
  return `<div class="jg jg-${k}"><span>${n} <span class="sa">${sa}</span></span><i><b style="width:${(Math.max(0, g[k]) / tot) * 100}%"></b></i></div>`; }).join('')}</div>`;

// the seeker's road on the janma's card: the rank, and the day's sankalpa (once there is a road to show)
function road() {
  if (!merit.xp()) return '';
  const p = merit.progress(), d = merit.daily();
  return `<div class="jm-road"><p class="ls-rank"><span>${p.rank.name} <span class="sa">${p.rank.sa}</span></span><i><b style="width:${Math.round(p.f * 100)}%"></b></i><small>${p.next ? `${p.have} / ${p.need} to ${p.next.name}` : 'The highest rank of the road'}</small></p>
    <p class="kicker">Today’s sankalpa</p><ul class="fx-list">${d.goals.map((g) => `<li class="${g.done ? 'done' : ''}"><span>${g.done ? '✦' : '○'} ${merit.goalText(g)}</span><small>${g.have}/${g.need}</small></li>`).join('')}</ul></div>`;
}

// ======================================================================================================
// the janma: the landing page of the story
function landing(stage, q) {
  const S = soul.soul(), L = S.life;
  if (L && !L.cause) {
    show(stage, `<div class="jm-card"><p class="kicker">Life ${L.n} · ${esc(L.place)}</p><div class="sa">जीवन</div><h1>Your life goes on</h1>
      <p class="jm-text">You are ${Math.floor(L.age)} years old. Punya ${L.punya}, papa ${L.papa}. ${MISSIONS.filter((m) => m.done(L)).length} of ${MISSIONS.filter((m) => shownMission(m, L)).length} missions done.</p>${road()}
      <div class="row"><a class="btn gold" href="#/life/live">Return to ${esc(REALMS[L.realm]?.name || 'Bhurloka')}</a></div></div>`, sky('bhur'));
    return;
  }
  if (L && L.cause) {
    show(stage, `<div class="jm-card"><p class="kicker">Life ${L.n}</p><h1>Your life has ended</h1><p class="jm-text">Yama’s messengers are waiting.</p>
      <div class="row"><a class="btn gold" href="#/life/court">Go with them</a></div></div>`, sky('pitriloka'), 'dusk');
    return;
  }
  const last = S.last, E = last && ENDINGS[last.end];
  const intro = last ? `<p class="kicker">After life ${last.n} · ${esc(E?.title || '')}</p><div class="sa">पुनर्जन्म</div><h1>${E && !E.returns ? 'The cycle is ended' : 'Born again'}</h1>
      <p class="jm-text">${E && !E.returns ? 'Your last life ended beyond return. The soul may take up the play again from the beginning, if it wishes.' : `In your last life you died ${esc(howDied(last.cause))}, at ${last.age}, with ${last.punya} punya and ${last.papa} papa.`}</p>
      ${S.samskara ? `<p class="jm-samskara">You carry: ${esc(S.samskara.why)}.</p>` : ''}${S.boons.length ? `<p class="jm-samskara">Boons from Svarga: ${S.boons.map((x) => BOONS.find((b) => b.id === x)?.name).join(', ')}.</p>` : ''}`
    : `<p class="kicker">Lokdharshan</p><div class="sa">जन्म</div><h1>You are a soul, about to be born</h1>
      <p class="jm-text">You will be born into Bhurloka, the world of action. Live as you choose: every act is written in Chitragupta’s book.</p>
      <p class="jm-text">When the life ends, Yama reads the book. Your deeds lead you up to Svarga, down to a naraka, back to the earth, or out of the cycle for good.</p>`;
  // Phase F: the ways out the soul has found are remembered, across new cycles
  const freedNote = (S.freed || []).length ? `<p class="jm-samskara"><span>${S.freed.length === 1 ? 'Set free once' : `Set free ${S.freed.length} times`}</span>: ${S.freed.map((f) => `<span>${f.lives === 1 ? `${ENDINGS[f.end]?.title} after one life` : `${ENDINGS[f.end]?.title} after ${f.lives} lives`}</span>`).join('; ')}.</p>` : '';
  const ended = last && FINAL(last.end);
  show(stage, `<div class="jm-card">${intro}${freedNote}${road()}<div class="row"><button class="btn gold" data-lborn>${ended ? 'Begin a new cycle' : last ? 'Be born again' : 'Be born'}</button>${ended ? `<a class="btn" href="#/life/beyond">Walk in ${esc(E.title)} again</a>` : ''}${S.lives ? `<span class="muted">${S.lives === 1 ? 'One life lived' : `${S.lives} lives lived`}</span>` : ''}</div></div>`, sky(ended ? E.sky : 'bhur'));
  stage.querySelector('[data-lborn]').addEventListener('click', () => {
    // after moksha the play begins again as a new soul: no samskara, no practice, life 1 (the record of freedom stays)
    if (ended) soul.newCycle();
    const S = soul.soul(), firstEver = !S.lives && !S.last, N = soul.birth();
    // signed in, the server chooses the birth (it replaces this browser's choice when it answers in time)
    const asked = cloud.birth(N).then((b) => { if (b?.server && soul.life() === N) soul.reborn(b); });
    // the very first birth: darkness, then a lamp, then light (GAME_PLAN 3.1)
    if (firstEver && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      stage.className = 'janma-stage jm-first'; stage.innerHTML = '<div class="jf-lamp" aria-hidden="true"><i></i></div><p class="jf-line">In the dark, a lamp is lit.</p>';
      open?.timers.push(setTimeout(() => stage.classList.add('lit'), 1400), setTimeout(() => asked.then(() => born(N)), 4200));
    } else {
      if (cloud.status().uid) stage.querySelector('[data-lborn]').disabled = true;
      asked.then(() => born(N));
    }
  });
  // "Be born" on the title screen (#/life?first) has already said what this card says: the lamp is lit at once
  if (q?.has('first') && !last && !S.lives) { history.replaceState(null, '', '#/life'); stage.querySelector('[data-lborn]').click(); }
  function born(N) {
    if (!stage.isConnected) return;
    show(stage, `<div class="jm-card"><p class="kicker">Life ${N.n} · janma</p><div class="sa">जन्म</div><h1>${esc(N.place)}</h1><p class="jm-text">${esc(N.line)}</p>
      <p class="muted">Your life will last about ${N.span} years, if nothing ends it sooner. A year passes in less than a minute.</p>
      <p class="muted">You begin at ${soul.AGE0}. Until you are ${SAFE_AGE}, no monster will hunt you.</p>${N.tapas ? `<p class="jm-samskara">From lives before you carry ${N.tapas} tapas.</p>` : ''}
      <div class="row"><a class="btn gold" href="#/life/live">Open your eyes</a></div></div>`, sky('bhur'));
  }
}

// ======================================================================================================
// the life, in Bhurloka
function live(q) {
  const L = soul.life(); if (!L || L.cause) { location.hash = '#/life'; return; }
  // the world the life is in now (Phase E): Bhurloka, or a world the siddhis have opened
  const realm = REALMS[L.realm] ? L.realm : 'bhur', R = REALMS[realm], home = realm === 'bhur';
  const W = worldFor(realm), stage = document.getElementById('worldStage'), strip = document.getElementById('worldStrip'), card = document.getElementById('worldCard'), ev = document.getElementById('lifeEvent');
  document.body.classList.add('life-on'); let wardrobe = null; // (the clothes and the astra: B)
  const $ = (id) => document.getElementById(id);
  // coming from another world: what was left open there is closed, and the page names where the life now is
  ev.hidden = true; strip.classList.remove('show'); card.classList.remove('show'); $('worldLoading')?.classList.remove('done');
  $('lifeRealm').innerHTML = `${esc(R.name)} <span class="sa">${R.sa}</span>`; $('lifeLoadText').textContent = home ? 'Opening your eyes in Bhurloka…' : `${R.arrive}`;
  const rise = $('lifeRise'); rise.hidden = true;
  let at = -1, raid = [], lastEvent = 0, darshanT = 0, sys = null, w = null, hours = 0;
  // ?fast is for testing on a local preview only: years pass 25× faster, and the life is reachable from the console
  const fast = q?.has('fast') && /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname) ? 25 : 1;

  // ---- the seeker's road (merit.js, fx.js): merit, the rank's perks, the day's sankalpa, and how a fight feels ----
  // a monster is coming at the yatri or striking: the notices that can wait (the season, the day's festival) wait
  const fighting = () => !!sys?.monsters.list.some((m) => m.state === 'hunt' || m.state === 'wind' || m.state === 'fire' || m.state === 'lunge' || m.state === 'open');
  const fx = createFx(document.querySelector('.life-ui'), { busy: fighting, note: (kicker, title, sub) => phone() && (note(title, [kicker, sub], 'won'), true) }), P = merit.perks();
  // the rank's prana, given once to each life (and again if the rank rises while it is lived)
  if ((L.perkPrana || 0) !== P.prana) { L.pranaMax += P.prana - (L.perkPrana || 0); L.prana = Math.min(L.pranaMax, L.prana + Math.max(0, P.prana - (L.perkPrana || 0))); L.perkPrana = P.prana; }
  function gain(n, at) {
    const r = merit.add(n, L); if (at && n > 0) fx.merit(n, at.x, at.y); if (r) fx.rank(r); fx.drawPanel();
    // merit and punya are different things, and a new player saw "+5 merit" while punya stayed still: the first merit
    // of all says once what it is
    if (n > 0) { let told = true; try { told = !!localStorage.getItem(MERIT_TOLD); if (!told) localStorage.setItem(MERIT_TOLD, '1'); } catch { /* told this visit only */ }
      if (!told) setTimeout(() => toast('Merit raises your rank as a seeker', 'It is not punya: Chitragupta reads only punya and papa', { calm: true }), 3400); }
  }
  // ---- a quiet HUD: after four seconds with nothing changed it fades to the realm's name and the prana; any change,
  // a fight, a key or a tap brings it back (an adventure is played looking at the world, not at the numbers) ----
  let quietKey = '', quietAt = 0;
  const wake = () => { quietAt = performance.now() + 4000; document.querySelector('.life-ui')?.classList.remove('quiet'); };
  function quiet() {
    const k = `${L.punya}|${L.papa}|${Math.floor(L.age)}|${Math.round(L.prana / 8)}|${(L.hunger || 0) > 70}|${sys?.monsters.active().length || 0}|${!!sys?.siddhis.state.sitting}|${(L.tejas || 0) < 30}`;
    if (k !== quietKey || sys?.siddhis.state.sitting) { quietKey = k; wake(); } // (in tapas the way to the next siddhi stays in sight)
    document.querySelector('.life-ui')?.classList.toggle('quiet', performance.now() > quietAt && ev.hidden && !card.classList.contains('show') && !paused);
  }
  function goal(id, n = 1) {
    const { kept, all } = merit.advance(id, n);
    kept.forEach((g, i) => { gain(merit.GOAL_MERIT); fx.goal(merit.goalText(g), all && i === kept.length - 1); });
    if (all) gain(merit.ALL_MERIT);
    if (kept.length) soul.save(); else fx.drawPanel();
  }
  // ---- the great festivals of the real calendar (tithi.js): while one lasts, its quest can be kept, once a year ----
  // (merit and a keepsake on the soul, never karma: the server's judge knows only the vows of the tithis)
  const great = home ? greatFestival() : null;
  function greatHave() { const S = soul.soul(); if (S.festHave?.key !== great.key) S.festHave = { key: great.key, st: {} }; return S.festHave; }
  const greatKept = () => !!great && soul.soul().fests?.[great.key] === 'done';
  function greatStep(kind, n = 1) {
    if (!great || greatKept() || !(kind in great.need)) return;
    const h = greatHave(); h[kind] = Math.min(great.need[kind], (h[kind] || 0) + n);
    if (!Object.entries(great.need).every(([k, v]) => (h[k] || 0) >= v)) return;
    (soul.soul().fests ??= {})[great.key] = 'done'; gain(GREAT_MERIT); fx.festival(great, GREAT_MERIT); soul.save();
  }
  // a shrine stood at: after dark it is a lamp lit there (once a shrine, each festival), and Vishnu's is counted too
  function greatAt(s) {
    if (!great || s.kind !== 'devata') return;
    const night = (sys?.hours.night() ?? 0) > 0.5, h = greatHave();
    if (night && !h.st[s.id]) { h.st[s.id] = 1; greatStep('nightDarshan'); }
    if (s.id === 'vishnu') { greatStep('vishnu'); if (night) greatStep('nightVishnu'); }
  }
  const NEED_TEXT = { nightDarshan: 'Shrines after dark', vishnu: 'Darshan of Vishnu', nightVishnu: 'At Vishnu’s shrine by night', tend: 'A cow fed', nightTapas: 'Tapas in the dark (seconds)' };
  const greatBox = () => { if (!great) return ''; const h = greatHave(), kept = greatKept();
    return `<div class="life-fest great"><b>${esc(great.name)} <span class="sa">${great.sa}</span></b><span>${esc(great.text)}</span>
      <ul class="fx-list">${Object.entries(great.need).map(([k, v]) => `<li class="${kept || (h[k] || 0) >= v ? 'done' : ''}"><span>${kept || (h[k] || 0) >= v ? '✦' : '○'} ${esc(NEED_TEXT[k])}</span><small>${Math.floor(kept ? v : h[k] || 0)}/${v}</small></li>`).join('')}</ul>
      <small>${kept ? 'Kept this year' : `A festival of the real calendar: +${GREAT_MERIT} merit while it lasts`}</small></div>`; };

  // ---- the soul's first steps: four of them, kept with the soul and shown until they are done, whichever life they
  // are done in (eat, darshan, the first fight, tapas). A soul of three lives or more has found its own feet ----
  const SO = soul.soul(), FS = SO.steps ??= {}; if (L.seen['h:steps']) FS.all = 1;
  const learning = home && !FS.all && (SO.lives || 0) < 3;
  const STEPS = [
    ['shrine', 'Find a shrine on your map and stand before it', () => Object.keys(L.seen).some((k) => k.startsWith('d:'))],
    ['eat', 'When hunger shows, eat at home in the village', () => !!L.seen['h:ate']],
    ['fight', 'Meet your first monster: dodge, then strike', () => !!L.seen['h:fought']],
    ['tapas', 'Sit in tapas at Shiva’s shrine', () => (L.tapas || 0) > 0],
  ];
  const stepDone = ([id, , d]) => !!FS[id] || (d() ? (FS[id] = 1, true) : false);
  // ---- where to go next, for the gold mark of the map: food when hungry, the village while it is raided, then the
  // first steps, then the nearest open mission's place (the one being walked to is kept until it is done, so the mark
  // never swings between two). Looked at twice a second at most: the map asks at every drawing of itself ----
  const idx = (id) => W.stations.findIndex((s) => s.id === id);
  let nextI = -1, nextAt = -1e9, nextFor = null;
  // (Shiva's shrine is a long climb, so it counts as further off than it looks)
  const farTo = (id) => { const a = w?.aim?.(idx(id)), p = open?.Y?.pos; return a && p ? Math.hypot(a.x - p.x, a.z - p.z) + (id === 'shiva' ? 350 : 0) + (a.beyond || 0) : 1e9; };
  function nextPlace() {
    const now = performance.now(); if (now - nextAt < 500 || !w || !open?.Y) return nextI; nextAt = now;
    const to = (id, why = id) => { nextFor = why; return (nextI = idx(id)); };
    if (home && (L.hunger || 0) > (L.n === 1 ? 55 : 70)) return to('dwellers'); // hungry: home to eat
    if (!home) { const m = MISSIONS.find((x) => !x.done(L) && x.station && x.realm === realm && shownMission(x, L)); return to(m ? stationOf(m, L) : 'arrive'); }
    if (L.missions.village === 'active') return to('dwellers');
    if (learning && !FS.shrine) { const ids = W.stations.filter((s) => s.kind === 'devata').map((s) => s.id), kept = ids.find((id) => nextFor === 'step:' + id); const id = kept || ids.sort((a, b) => farTo(a) - farTo(b))[0]; return to(id, 'step:' + id); }
    if (learning && !FS.tapas) return to('shiva', 'step:shiva');
    const near = MISSIONS.filter((x) => !x.done(L) && x.station && (x.realm || 'bhur') === realm && shownMission(x, L)), kept = near.find((m) => nextFor === m.id + ':' + stationOf(m, L));
    const m = kept || near.sort((a, b) => farTo(stationOf(a, L)) - farTo(stationOf(b, L)))[0];
    if (!m) { nextFor = null; return (nextI = -1); } return to(stationOf(m, L), m.id + ':' + stationOf(m, L));
  }
  let stepsOpen = false;
  function steps() {
    const box = $('lifeSteps'); if (!box) return;
    if (!learning || FS.all || loading) { box.hidden = true; return; }
    const done = STEPS.filter(stepDone).length;
    if (done === STEPS.length) { FS.all = 1; L.seen['h:steps'] = 1; box.hidden = true; gain(50); fx.banner('Your first steps are taken', 'The land is yours to walk', '+50 merit', 'goal'); soul.save(); return; }
    // (one line, the step to do now and how far it is; a tap opens the rest)
    const need = STEPS.filter((s) => !stepDone(s)), is = (id) => need.find((s) => s[0] === id); // (the step the gold mark leads to: nextPlace)
    const now = ((L.hunger || 0) > (L.n === 1 ? 55 : 70) && is('eat')) || is('shrine') || is('tapas') || need[0], key = STEPS.map((s) => +stepDone(s)).join('') + stepsOpen + now[0];
    if (box.dataset.k !== key || box.hidden) { box.dataset.k = key;
      box.innerHTML = `<button type="button" class="ls-now" aria-expanded="${stepsOpen}"><b>${done}/${STEPS.length}</b><span>${esc(now[1])}</span></button>${stepsOpen ? `<ul class="fx-list">${STEPS.map((s) => `<li class="${stepDone(s) ? 'done' : ''}"><span>${stepDone(s) ? '✦' : '○'} ${esc(s[1])}</span></li>`).join('')}</ul>` : ''}<p class="ls-way" hidden><span></span><b></b></p>`;
      box.firstChild.onclick = () => { stepsOpen = !stepsOpen; steps(); box.firstChild.focus({ preventScroll: true }); };
      box.hidden = false; }
    // the way to the place marked on the map, and how far it is
    const i = nextPlace(), a = i >= 0 && w?.aim?.(i), p = open?.Y?.pos, way = box.querySelector('.ls-way'), n = a && p ? Math.round(Math.hypot(a.x - p.x, a.z - p.z) / 10) * 10 : 0;
    way.hidden = !(n > 15); if (way.hidden) { way.dataset.k = ''; return; }
    const name = W.stations[i].title + (a.label ? ` · ${a.label}` : ''), k = name + n; if (way.dataset.k === k) return; way.dataset.k = k;
    way.firstChild.textContent = name; way.lastChild.textContent = `${n} steps away`;
  }

  // every act written with punya: the punya rises from the HUD, and is merit too
  // (and the first time the book is stained past what Vaikuntha allows, the player is told, once a life)
  const offRecord = soul.onRecord((e) => {
    if (e.papa && L.papa >= STAIN && !seen(L, 'h:stain')) { L.seen['h:stain'] = 1; open?.timers.push(setTimeout(() => toast('Chitragupta’s pen does not lift', 'Your book is stained: Vaikuntha is closed to this life', { calm: true }), 4200)); }
    if (e.punya > 0) { fx.punya(e.punya); gain(e.punya); goal('punya', e.punya); } });
  // missions newly done (a mission done before this was counted is marked without a banner)
  let missionsSeen = false, yearSeen = Math.floor(L.age), sitAcc = 0, combo = 0, teaching = 0;
  function missionsDone() {
    for (const m of MISSIONS) {
      if (L.seen['m:' + m.id] || !shownMission(m, L) || !m.done(L)) continue;
      L.seen['m:' + m.id] = 1; if (!missionsSeen) continue;
      merit.count('missions'); gain(MISSION_MERIT); fx.mission(m.title); goal('missions');
    }
    missionsSeen = true;
  }

  function hud() {
    if (!$('lifeKicker')) return; // (the life's page has been left)
    missionsDone(); steps();
    // a year lived is a little merit; a moment in tapas counts toward the day's sankalpa
    if (Math.floor(L.age) > yearSeen) { yearSeen = Math.floor(L.age); gain(2); }
    const st = soul.stageOf(L.age);
    $('lifeKicker').textContent = `Life ${L.n} · ${L.place}`;
    $('lifePrana').style.width = `${(L.prana / L.pranaMax) * 100}%`; $('lifePrana').parentElement.classList.toggle('low', L.prana < 30);
    $('lifeAge').innerHTML = `<span class="sa">${st.sa}</span> ${st.name} · ${Math.floor(L.age)} yrs`;
    const h = sys?.hours.part; if (h) { const F = today(); $('lifeHour').innerHTML = `<i class="lh-sun" style="--n:${sys.hours.night().toFixed(2)}"></i>${h.name}${F ? ` · <b class="lh-fest">${F.name}</b>` : ''}`; $('lifeHour').title = `${h.sa} · ${tithiName(sys.tithi)}`; }
    $('lifeKarma').innerHTML = `<b>${L.punya}</b> punya · <b class="pp">${L.papa}</b> papa${L.tags.arpana ? ' · <b class="lh-fest" title="Every deed is offered to the Lord">arpana</b>' : ''}`;
    // (hunger is shown once it begins to matter)
    const hg = $('lifeHunger'); hg.style.setProperty('--h', `${L.hunger || 0}%`); hg.classList.toggle('low', (L.hunger || 0) > 70); hg.classList.toggle('on', (L.hunger || 0) > 35); hg.title = `Hunger ${Math.round(L.hunger || 0)}%`;
    $('lifePrana').parentElement.classList.toggle('venom', !!sys?.venom);
    // tejas shows once tapas has begun; pride dims it
    const tw = $('lifeTejasWrap'); tw.hidden = !(L.tapas > 0); tw.classList.toggle('proud', (L.pride || 0) >= 3);
    $('lifeTejas').style.width = `${((L.tejas || 0) / TEJAS_MAX) * 100}%`;
    const nx = SIDDHIS.find((s) => (L.tapas || 0) < s.need);
    // (each part on its own, so a translation can find it)
    tw.title = [`Tejas ${Math.round(L.tejas || 0)}`, `tapas ${Math.floor(L.tapas || 0)}`, nx && `${nx.name} at ${nx.need}`, L.pride && `pride ${L.pride}`].filter(Boolean).join(' · ');
    // sitting in tapas: how near the next siddhi is
    const tb = strip.querySelector('[data-ltapas]'), sat = !!sys?.siddhis.state.sitting; if (tb && tb.dataset.sat !== String(sat)) { tb.dataset.sat = sat; tb.textContent = sat ? 'Rise from tapas' : 'Sit in tapas'; }
    const tp = $('lifeTapas'), sitting = !!sys?.siddhis.state.sitting && !!nx && !L.tags.renounced; tp.hidden = !sitting;
    if (sitting) { const from = SIDDHIS[SIDDHIS.indexOf(nx) - 1]?.need || 0;
      if ($('lifeTapasName').textContent !== nx.name) $('lifeTapasName').textContent = nx.name;
      $('lifeTapasBar').style.width = `${Math.max(0, Math.min(1, ((L.tapas || 0) - from) / (nx.need - from))) * 100}%`;
      const num = `${Math.floor(L.tapas || 0)} / ${nx.need}`; if ($('lifeTapasNum').textContent !== num) $('lifeTapasNum').textContent = num; }
    // eight years old: the monsters of the land hunt the yatri from now on
    if (L.age >= SAFE_AGE && !seen(L, 'h:eight')) { L.seen['h:eight'] = 1; if (L.age < SAFE_AGE + 1 && SO.taught) /* (one who has yet to be taught is told by the lesson itself) */ toast(`You are ${SAFE_AGE} now`, 'The monsters of the land will hunt you. Dodge (Q) when the red ring shows, then strike (F) while it reels'); }
  }
  const saveSoon = (() => { let k = 0; return () => { if (++k % 25 === 0) soul.save(); }; })();

  // ---- the journal of missions ----
  function missions() {
    const fest = today();
    card.innerHTML = `<button class="world-card-x" data-lx aria-label="Close">×</button><p class="kicker">Life ${L.n} · ${esc(tithiName(sys?.tithi ?? L.tithi0 ?? 0))}</p><h2>Missions</h2>
      ${greatBox()}${fest ? `<div class="life-fest"><b>Today is ${esc(fest.name)} <span class="sa">${fest.sa}</span></b><span>${esc(fest.text)}</span>${L.seen['v:' + fest.name] ? '<span class="muted">The vow is kept.</span>' : ''}<small>${esc(fest.source)}</small></div>` : ''}
      ${home ? '' : `<div class="life-fest"><b>You are in ${esc(R.name)} <span class="sa">${R.sa}</span></b><span>Bhurloka, the world of action, is where your life is lived. Its years pass here too.</span><button class="btn" data-lhome>${esc(R.home)}</button></div>`}
      <ul class="life-missions">${MISSIONS.filter((m) => shownMission(m, L)).sort((a, b) => !!a.done(L) - !!b.done(L)).map((m) => { const here = (m.realm || 'bhur') === realm, d = m.done(L);
        return `<li class="${d ? 'done' : L.missions[m.id] === 'active' ? 'active' : ''}"><b>${d ? '✦' : '○'} ${esc(m.title)}</b><span>${esc(m.text)}</span>${!d && sys?.quests?.goal(m.id) ? `<small class="lm-now">${esc(sys.quests.goal(m.id))}</small>` : ''}${d ? '' : !here ? `<small class="muted">In ${esc(REALMS[m.realm || 'bhur'].name)}</small>` : m.station ? `<button class="btn" data-lgo="${stationOf(m, L)}">Show on the map</button>` : m.site ? `<button class="btn" data-lsite="${m.site}">Show on the map</button>` : ''}</li>`; }).join('')}</ul>
      <div class="life-fest road-v"><b>The road to Vaikuntha <span class="sa">वैकुण्ठ</span></b><span>Five gates. Miss one, and you are born again.</span>${gateList(L)}</div>
      <h3>Chitragupta’s book so far</h3><ul class="life-ledger">${L.ledger.slice(-8).reverse().map((e) => `<li>${esc(e.note || e.type)}${e.punya ? ` <b>+${e.punya}</b>` : ''}${e.papa ? ` <b class="pp">+${e.papa} papa</b>` : ''}</li>`).join('') || '<li class="muted">Nothing yet.</li>'}</ul>`;
    card.classList.add('show'); card.scrollTop = 0;
  }

  // ---- a life event: a situation from the Puranas, met at a place, answered with a choice ----
  // (a story mission passes `after`, called with the option chosen once the player goes on, and may pass `pick`,
  // which answers an option itself instead of recording it: Gajendra's "strike at the crocodile")
  function event(S, { art: pic, after, pick, hide = [] } = {}) {
    setFrozen(true); ev.classList.remove('le-talk'); soul.met(S.id);
    // (the options are shown in a new order each time, so the first is not always the right one)
    const order = S.options.map((_, k) => k); for (let k = order.length - 1; k > 0; k--) { const j = Math.floor(Math.random() * (k + 1)); [order[k], order[j]] = [order[j], order[k]]; } // (Fisher–Yates: every order equally likely)
    ev.innerHTML = `<div class="le-card">${pic ? `<img class="le-art" src="${art(pic)}" alt="" onerror="this.remove()">` : ''}<p class="kicker">${esc(S.story)}</p><p class="jm-text">${esc(S.text)}</p>
      <div class="jm-opts">${order.map((k) => [S.options[k], k]).map(([o, k]) => hide.includes(k) ? '' : `<button class="jm-opt" data-lo="${k}">${esc(o.text)}${o.ripu && o.ripu === soul.soul().samskara?.ripu ? '<small class="jm-pull">An old habit pulls this way</small>' : ''}${o.gain ? `<small class="jm-gain">${esc(o.gain)}</small>` : ''}</button>`).join('')}</div><p class="jm-src">${esc(S.source)}</p></div>`;
    ev.hidden = false; ev.querySelector('.jm-opt').focus({ preventScroll: true }); ev.querySelector('.le-card').scrollTop = 0;
    ev.onclick = (e) => { const b = e.target.closest('[data-lo]'); if (!b) return; const k = +b.dataset.lo, o = S.options[k];
      L.seen['s:' + S.id] = 1; // (met once it is answered: a card left open is not yet a guest received)
      if (pick?.(k, o)) return;
      const r = soul.record('choice', { id: S.id, k, option: o }) || {}; if (S.id === 'guest' && o.tags?.includes('dana')) L.hunger = Math.min(95, (L.hunger || 0) + 40); // you gave your own food
      if (S.id === 'upamanyu' && k === 0) L.hunger = Math.min(95, (L.hunger || 0) + 30); // you bore the hunger
      ev.innerHTML = `<div class="le-card"><p class="jm-text">${esc(o.note)}.</p><p class="le-res">${r.punya ? `+${r.punya} punya` : ''}${r.punya && r.papa ? ' · ' : ''}${r.papa ? `+${r.papa} papa` : ''}</p><div class="row"><button class="btn gold" data-lgo-on>Go on</button></div></div>`;
      // what the choice sets going is set at once, with the choice: a page left on this card cannot offer it again
      // (the mission's state would otherwise wait for "Go on", and the story come round once more)
      after?.(k, o); soul.save();
      ev.querySelector('[data-lgo-on]').onclick = () => { ev.hidden = true; sync(); hud(); };
      ev.querySelector('[data-lgo-on]').focus({ preventScroll: true });
    };
    lastEvent = L.played;
  }
  // a card that only speaks (a rishi, the yaksha): its buttons are [label, fn]; a fn returning true keeps it open
  // (face: who speaks, if they stand there in the world: the yatri turns to them, and the card keeps to one side)
  function say({ pic, kicker, title, text, src, buttons, face }) {
    setFrozen(true); ev.classList.toggle('le-talk', !!face);
    if (face && open?.Y) { const p = open.Y.pos; open.Y.face = Math.atan2(face.x - p.x, face.z - p.z) - (innerWidth > innerHeight ? 0.24 : 0); }
    ev.innerHTML = `<div class="le-card">${pic ? `<img class="le-art" src="${art(pic)}" alt="" onerror="this.remove()">` : ''}<p class="kicker">${esc(kicker)}</p>${title ? `<h2>${esc(title)}</h2>` : ''}<p class="jm-text">${esc(text)}</p>
      <div class="jm-opts">${buttons.map(([label], k) => `<button class="jm-opt" data-ls="${k}">${esc(label)}</button>`).join('')}</div>${src ? `<p class="jm-src">${esc(src)}</p>` : ''}</div>`;
    ev.hidden = false; ev.querySelector('.jm-opt')?.focus({ preventScroll: true }); ev.querySelector('.le-card').scrollTop = 0;
    ev.onclick = (e) => { const b = e.target.closest('[data-ls]'); if (!b) return; const fn = buttons[+b.dataset.ls][1]; if (fn?.() === true) return; ev.hidden = true; sync(); hud(); };
    lastEvent = L.played;
  }
  // the keys of a keyboard, or on a touch screen what its thumbs do
  const keyHint = () => document.querySelector(matchMedia('(pointer:coarse)').matches ? '.life-ui .touch-hint' : '.life-ui .world-hint:not(.touch-hint)');
  const setFrozen = (on) => { if (open?.Y && !open.Y.dead) open.Y.frozen = on; };
  let loading = false, paused = false; // (the world's veil is still up; the player has paused, or gone away)
  const onOpen = [], whenOpen = (f) => { if (loading) onOpen.push(f); else open?.timers.push(setTimeout(f, 900)); };
  // the world waits while a choice is open, a card is being read (the missions, a place's story), or it is paused
  const sync = () => setFrozen(loading || paused || !ev.hidden || card.classList.contains('show'));
  const cardWatch = new MutationObserver(sync); cardWatch.observe(card, { attributes: true, attributeFilter: ['class'] });
  // (the moral-choice cards that came unbidden, on a timer and at places, are gone: a play-test found they broke the
  // play. A story card comes only at a mission's own place, when the player goes there: the missions below)

  // ---- the story missions (Phase D): the rishi's fire, the yaksha's lake, Gajendra, Ekachakra's cart ----
  const sit = (id) => SITUATIONS.find((x) => x.id === id);
  let atSite = null, coached = false, coachT = 0;
  const siteAt = (id) => sys?.sites.at(id) || sys?.quests?.at(id);
  // what the five missions of the lotus ask of the page (quests.js: tell). Their coach line gives way to the first
  // fight's lesson, and takes away only what it put there
  const quest = { say, event, sit, toast, hud, record: (...a) => soul.record(...a), save: () => soul.save(), free: () => ev.hidden && !paused && !loading, faint: (n) => sys?.faint(n), burnt: () => sys?.scorch(), raid: (...a) => sys?.raid(...a),
    coach: (a, b) => { if (teaching) return; clearTimeout(coachT); if (a) { coached = true; coach(a, b); coachT = setTimeout(() => quest.coach(), 9000); } else if (coached) { coached = false; coach(); } } };
  // arriving at a mission's place (checked with the HUD, a few times a second)
  function sites() {
    const St = sys?.sites; if (!St || !ev.hidden || !open?.Y) return;
    let here = null;
    for (const id of ['yajna', 'lake', 'cave']) { const p = St.at(id); if (p && Math.hypot(open.Y.pos.x - p.x, open.Y.pos.z - p.z) < p.r) here = id; }
    if (here === atSite) return; atSite = here;
    if (here === 'yajna') atFire(); else if (here === 'lake') atLake(); else if (here === 'cave') atCave();
  }
  // an errand taken up is written in the book, so a death while on it is judged a death protecting others (judge.js)
  function guardFire() { L.missions.yajna = 'active'; sys.sites.guard(true); soul.record('errand', { name: PROTECT.yajna }); soul.save(); toast('Stay by the fire when night falls', 'The rakshasas come in the dark'); }
  function atFire() {
    if (L.age < 12) { toast('A rishi keeps his fire here', 'Come back when you are grown'); return; }
    const m = L.missions.yajna;
    if (!m) { event(sit('yajna'), { art: 'bhrigu', after: (k) => { if (k === 0) guardFire(); else { L.missions.yajna = 'declined'; soul.save(); } } }); return; }
    if (m === 'declined' || m === 'broken') {
      say({ pic: 'bhrigu', kicker: 'The rishi’s fire', title: m === 'broken' ? 'The fire was broken' : 'The rishi asks again', text: m === 'broken' ? '“They came, and the fire is fouled. I will light it again. Will you guard it tonight?”' : '“The rakshasas came again last night. Will you guard the fire now?”', buttons: [['Guard it tonight', guardFire], ['Not now', null]] });
      return;
    }
    if (m === 'active') { toast('The rishi tends his fire', sys.hours.night() > 0.5 ? 'Guard it: they are coming' : 'Stay near when night falls'); return; }
    // the fire guarded: the rishi teaches an astra for each deed of protection done
    const next = [['agneya', 'yajna'], ['varuna', 'gajendra'], ['vayavya', 'yaksha']].find(([a, ms]) => !L.astras.includes(a) && L.missions[ms] === 'done');
    if (!next) { toast('The rishi blesses you', L.astras.length >= 3 ? 'He has taught you all he knows' : 'Protect others, and he will teach you more'); return; }
    const A = astraById(next[0]), why = { agneya: 'You kept my fire burning through the night', varuna: 'You called the Lord for Gajendra in Varuna’s own waters', vayavya: 'You answered the yaksha, and drank only when he allowed' }[A.id];
    say({ pic: 'bhrigu', kicker: 'The rishi teaches', title: `The ${A.name} astra · ${A.sa}`, text: `“${why}. Take this mantra; use it only to protect.” ${A.text}`, src: 'Ramayana, Bala Kanda 27 (the astras given by a rishi)',
      buttons: [['Receive it', () => { L.astras.push(A.id); soul.record('astra', { name: A.name }); toast(`${A.name} astra · ${A.sa}`, `Press ${A.key} when a monster is near`); }]] });
  }
  function atLake() {
    if (L.age < 12) { toast('A still lake in the forest', 'Someone watches from the shore'); return; }
    if (L.missions.yaksha !== 'done') { yakshaAsks(); return; }
    // (Gajendra left to the water is still held there when the yatri comes back)
    if (L.missions.gajendra !== 'done' && L.age >= 24 && sys.sites.gajendra()) { gajendra(); return; }
    if ((L.hunger || 0) > 30 && drink()) { sys.eat(15); toast('You drink from the yaksha’s lake', 'He lets you drink · hunger eased'); }
  }
  // the lake's water is drunk once a day, and it is a meal: it breaks an Ekadashi fast
  function drink() {
    const day = sys?.hours.day ?? 0; if (L.drankDay === day) return false; L.drankDay = day;
    if (L.vrata?.fest === 'Ekadashi' && !L.vrata.ate && !L.seen['v:Ekadashi']) toast('You break the Ekadashi fast', 'The vow is for another Ekadashi now');
    if (L.vrata) L.vrata.ate = true; return true;
  }
  // (what the yaksha does as he speaks: monsterFigure.js)
  const yaksha = (n, then) => sys?.sites.yaksha?.f.model?.play(n, then);
  const yakshaSays = (o) => say({ ...o, face: sys?.sites.yaksha?.pos });
  function yakshaAsks() {
    yaksha('halt');
    yakshaSays({ kicker: 'A voice from the shore', title: 'The yaksha’s lake', text: '“Stop! This lake is mine. Answer my questions, then drink, and take water away.” A crowned figure stands on the shore, bright as the sun, his hand on a great mace. Your throat is dry.', src: 'Mahabharata, Aranyaka Parva (the Yaksha Prashna)',
      buttons: [['Answer him', () => { quiz(); return true; }],
        ['Drink first; it is only water', () => { sys.faint(45); if (drink()) L.hunger = 0; if (!L.seen.drank) { L.seen.drank = 1; soul.record('drink'); } yaksha('shake'); toast('You fall senseless at the water’s edge', '+2 papa · as the yaksha warned'); }],
        ['Leave the lake', null]] });
  }
  function quiz() {
    // three questions, the ones not yet answered first; the answers in a new order each time
    const shuffle = (a) => a.map((x) => [Math.random(), x]).sort((p, q) => p[0] - q[0]).map((p) => p[1]);
    const pool = shuffle(YAKSHA).sort((a, b) => !!L.seen['q:' + a.id] - !!L.seen['q:' + b.id]).slice(0, 3);
    let right = 0, i = 0; yaksha('speak');
    const ask = () => {
      const Q = pool[i];
      yakshaSays({ kicker: `The yaksha asks · ${i + 1} of 3`, text: Q.q, buttons: shuffle([0, 1, 2]).map((k) => [Q.a[k], () => {
        const ok = k === 0, fresh = !L.seen['q:' + Q.id]; if (ok) right++; yaksha(ok ? 'nod' : 'shake', i < pool.length - 1 ? 'speak' : null);
        if (fresh) { L.seen['q:' + Q.id] = 1; soul.record('answer', { q: Q.id, k, right: ok, a: Q.a[0] }); }
        toast(ok ? 'The yaksha nods' : `“${Q.a[0]}”, says the yaksha`, ok ? (fresh ? '+3 punya' : 'You knew it') : 'That was the answer');
        if (++i < pool.length) ask(); else done(); return true;
      }]) });
    };
    const done = () => {
      if (right >= 2) { yaksha('bless'); L.missions.yaksha = 'done'; drink(); soul.save(); sys.eat(30); hud();
        yakshaSays({ kicker: 'The yaksha', title: 'Drink, and be refreshed', text: `“${right === 3 ? 'All three' : 'Two of three'}. You have listened to the wise. Drink, and take water with you.” As you drink, the figure on the shore smiles like someone you have always known.`, buttons: [['Drink', () => toast('Mission complete: The yaksha’s lake', 'Hunger eased · prana returns')]] }); }
      else yakshaSays({ kicker: 'The yaksha', title: 'Not yet', text: `“${['None', 'One'][right]} of three. Go, and come back when you know more. The water will wait.”`, buttons: [['Leave the lake', null]] });
    };
    ask();
  }
  function gajendra() {
    const S = sit('gajendra');
    const opts = (hide) => ({ hide,
      pick: (k) => { if (k !== 0) return false; sys.faint(15); toast('The crocodile holds on', 'Force does not free him, and the water tires you'); event(S, opts([0])); return true; },
      after: (k) => { if (k === 1) { sys.sites.freeGajendra(); L.missions.gajendra = 'done'; toast('A light comes over the water', 'Gajendra is free: the Lord came when he called'); } else L.missions.gajendra = 'left'; soul.save(); } });
    event(S, opts([]));
  }
  function startCart() {
    if (!sys.sites.startCart()) return;
    L.missions.ekachakra = 'active'; soul.record('errand', { name: PROTECT.cart }); soul.save(); toast('The cart sets out from the village', 'Walk beside it: it rolls only while you are near');
  }

  // ---- Phase F: the ways out ----
  // arpana: from now on the fruit of every deed is the Lord's (Gita 9.27–28). It closes Svarga, which is a return.
  function arpana() {
    say({ pic: 'vishnu', kicker: 'Before Vishnu', title: 'The fruit of every deed', text: '“Whatever you do, eat, offer, give or endure, do it as an offering to Me. So you will be freed from the bonds of karma, good and bad” (Gita 9.27–28). Take this vow, and what you do from now on is done for the Lord. Its fruit will buy no heaven: Svarga is closed to you, as one who gave its price away.', src: 'Bhagavad Gita 9.27–28',
      buttons: [['Take the vow', () => { soul.record('arpana'); toast('Every deed is offered now', 'Bhakti deepens · Svarga is no longer your road'); hud(); refresh(); }], ['Not yet', null]] });
  }
  // the siddhis laid down: in old age, or once all eight have come (Bhagavata 11.15.33–35)
  function mayRenounce() { return !L.tags.renounced && (L.tapas || 0) >= SIDDHIS[0].need && (L.age >= 50 || (L.tapas || 0) >= SIDDHIS[SIDDHIS.length - 1].need); }
  function renounce() {
    say({ pic: 'vishnu', kicker: 'Before Vishnu', title: 'Lay them down', text: 'Krishna told Uddhava that the siddhis are hindrances to one who would join with the highest: they spend the time that could be given to the Lord. Lay them down here, and for the rest of this life you walk as anyone walks, with nothing but your staff, your feet and the Lord.', src: 'Bhagavata Purana 11.15.33–35',
      buttons: [['Lay them down', () => { soul.record('renounce'); sys?.siddhis.stopSitting(); toast('You lay the siddhis at the Lord’s feet', 'They are gone · bhakti deepens greatly'); hud(); refresh(); }], ['Keep them', null]] });
  }
  // the strip at the shrine is drawn again, so a vow taken takes its button away
  function refresh() { if (at >= 0) onStation(at); }
  // visions in deep tapas: the first not yet seen whose depth is reached, while sitting at Shiva's shrine
  function visions() {
    const Sd = sys?.siddhis; if (!home || !Sd?.state.sitting || !ev.hidden) return;
    const V = VISIONS.find((v) => (L.tapas || 0) >= v.need && !seen(L, 'v:' + v.name)); if (!V) return;
    L.seen['v:' + V.name] = 1; Sd.stopSitting(); soul.record('vision', { name: V.name });
    const T = VISION_TEXT[V.name], P = lokaById(V.world);
    say({ pic: T.art, kicker: 'A vision in deep tapas', title: `${V.name}${P?.sa ? ` · ${P.sa}` : ''}`, text: T.text, src: 'Bhagavata Purana 3.11; Vishnu Purana 2.7',
      buttons: [['Open your eyes', () => toast(`You have seen ${V.name}`, '+2 punya · jnana grows')]] });
    hud();
  }

  // ---- Phase E: the other worlds. A life goes to one and comes back; its years pass there too ----
  function travel(to) {
    if (!REALMS[to] || to === realm) return;
    // leaving Bhurloka, the place is kept, to come back to it
    if (home && open?.Y) L.from = { x: open.Y.pos.x, z: open.Y.pos.z };
    L.realm = to === 'bhur' ? undefined : to; soul.save();
    mountLife(null, 'live', q);
  }
  // the cave in the western cliffs: the rock is passed with prakamya, or the cracks slipped through with anima
  function atCave() {
    const A = sys.siddhis.state.active, way = A.prakamya > 0 ? 'prakamya' : A.anima > 0 ? 'anima' : null;
    if (!way) {
      const has = (id) => (L.tapas || 0) >= siddhiById(id).need;
      toast('A cave in the cliff breathes cool air', has('prakamya') ? 'Use prakamya (X) to pass down through the rock' : has('anima') ? 'Become small with anima (3) to slip through its cracks' : 'Its cracks go down into the earth, too narrow for a body');
      return;
    }
    say({ pic: 'ananta', kicker: 'The way down', title: 'The seven worlds below', text: `${way === 'anima' ? 'As small as an atom, you slip through the cracks in the rock.' : 'You step into the rock as into water.'} Below lie the bila-svargas, the heavens within the earth, lit by jewels instead of the sun. Which way?`, src: 'Bhagavata Purana 5.24',
      buttons: [['Down to Sutala, where Bali rules', () => descend('sutala')], ['Down to Patala, the city of the nagas', () => descend('patala')], ['Not now', null]] });
  }
  function descend(to) { if (L.missions.descend !== 'done') { L.missions.descend = 'done'; toast('Mission complete: Into the earth'); } travel(to); }
  function riseUp() {
    if (!home || !sys?.siddhis.state.active.laghima || (L.tapas || 0) < RISE_AT || sys.monsters.active().length) return;
    if (L.missions.rise !== 'done') L.missions.rise = 'done';
    travel('bhuvar');
  }
  // prapti: be at once at any tirtha of Bhurloka where darshan has been had
  function reach(s, pay) {
    if (!home) { toast('Prapti reaches the tirthas of Bhurloka', 'Go back down to Bhurloka first'); return; }
    const places = W.stations.map((st, i) => ({ st, i })).filter(({ st }) => st.kind === 'devata' && seen(L, 'd:' + st.id));
    if (!places.length) { toast('Prapti takes you to a tirtha you know', 'Have darshan at a shrine first'); return; }
    say({ kicker: `${s.name} · ${s.sa}`, title: 'Where will you be?', text: `${s.text} (${s.cost} tejas)`, src: 'Bhagavata Purana 11.15.4',
      buttons: [...places.map(({ st, i }) => [st.title, () => {
        if (!pay()) { toast('Too little tejas', `${s.name} needs ${s.cost}`); return; }
        // set down at the place's edge, on the side the path comes from, facing it: it opens there
        const sp = open.Y.spots[i], [x, z] = open.Y.trail[Math.max(0, sp.at - 6)], d = Math.hypot(x - sp.x, z - sp.z) || 1, k = (sp.r + 3) / d;
        w.place(sp.x + (x - sp.x) * k, sp.z + (z - sp.z) * k, Math.atan2(sp.x - x, sp.z - z));
        if (L.missions.prapti !== 'done') { L.missions.prapti = 'done'; soul.save(); toast(`You are at ${st.title}`, 'Mission complete: Reach'); } else toast(`You are at ${st.title}`);
      }]), ['Not now', null]] });
  }
  // the raids of an errand: how many of its monsters are still to be overcome is kept with the life, so a page left
  // mid-raid finds the same raid when it comes back (no more of them, and none fewer)
  const RAID = { village: 2, siddha: 3 };
  function raidOf(tag, x, z, kinds) {
    L.raidLeft ??= {}; const n = L.raidLeft[tag] ??= RAID[tag];
    return n > 0 ? sys.raid(x, z, n, tag, kinds) : [];
  }
  function villageRaid() {
    const sp = open.Y.spots?.[W.stations.findIndex((s) => s.id === 'dwellers')];
    return raidOf('village', sp ? sp.x : open.Y.pos.x + 6, sp ? sp.z : open.Y.pos.z + 6);
  }
  // tapas given (a siddha's blessing), not gathered by sitting: each siddhi it passes comes as one sat for would
  function gainTapas(n) {
    const before = L.tapas || 0; L.tapas = before + n;
    SIDDHIS.filter((s) => before < s.need && L.tapas >= s.need).forEach((s) => onGain(s));
  }
  function onGain(s) { soul.record('siddhi', { name: s.name }); soul.save(); fx.siddhi(s); hud(); } // (the banner names it and its key; the missions say what it does)
  // a monster overcome (slain or calmed): an errand's raid may be over
  function overcome(m) {
    if (L.raidLeft && m.tag in L.raidLeft) L.raidLeft[m.tag] = Math.max(0, L.raidLeft[m.tag] - 1);
    const left = (tag) => sys.monsters.list.some((x) => x !== m && x.tag === tag && x.state !== 'gone' && x.state !== 'dying');
    if (m.tag === 'village' && !left('village')) { L.missions.village = 'done'; soul.save(); open.timers.push(setTimeout(() => toast('The village is safe', 'Mission complete', { calm: true }), 1500));
      // the village's own strip, held back while it was raided, and the guest who comes once it is quiet
      const back = () => { if (at < 0 || W.stations[at].id !== 'dwellers') return; if (fighting() || !ev.hidden || paused) open?.timers.push(setTimeout(back, 2000)); else onStation(at); }; open.timers.push(setTimeout(back, 7000)); }
    if (m.tag === 'siddha' && !left('siddha') && L.missions.siddha === 'active') {
      L.missions.siddha = 'done'; soul.record('protect', { name: 'the siddha' }); gainTapas(20); L.tejas = TEJAS_MAX; soul.save();
      open.timers.push(setTimeout(() => say({ pic: 'narada', kicker: 'The siddha opens his eyes', title: 'A siddha’s blessing', text: '“The middle air is full of those who would break a yogi’s stillness. You kept them off. Take a little of what I have gathered.” Your tejas is full, and your tapas deepens.', src: 'Bhagavata Purana 5.24.5',
        buttons: [['Bow to him', () => toast('Mission complete: A siddha in the clouds', '+6 punya · +20 tapas')]] }), 1500));
    }
    hud();
  }
  // the pishachas of the middle air, round the siddha (at the spot on the trail of the station of Bhuvarloka's beings)
  function pishachas() {
    const sp = open.Y.spots?.[W.stations.findIndex((s) => s.id === 'dwellers')];
    raidOf('siddha', sp ? sp.x : open.Y.pos.x + 6, sp ? sp.z : open.Y.pos.z + 6, ['rakshasa', 'bhuta']); soul.record('errand', { name: PROTECT.siddha });
  }
  // the three stories of the other worlds
  function siddha(s) {
    event(sit('siddha'), { art: 'vayu', after: (k) => {
      if (k !== 0) { L.missions.siddha = 'left'; soul.save(); return; }
      L.missions.siddha = 'active'; soul.save(); pishachas();
      toast('Pishachas come out of the cloud', 'Keep them from the siddha');
    } });
  }
  function bali() {
    event(sit('bali'), { art: 'bali', after: (k) => {
      if (k === 0) toast('“I gave Him everything, and He gave Himself”', 'The Lord keeps the door of one who held nothing back');
      else if (k === 1) toast('Bali’s steward gives you gold', 'A guest’s gift, gladly given');
      else toast('Bali smiles, and gives', 'He has never refused anyone, even a greedy guest');
    } });
  }
  // ---- the lures: something shines at a place, for one who chooses to look. What it pays is given at once; what it
  // costs is written, and read at the end ----
  const lureAt = (s) => (home && !(s.id === 'dwellers' && L.missions.village === 'active') ? Object.keys(LURES).find((id) => LURES[id].at === s.id && L.age >= LURES[id].from && !seen(L, 's:' + id)) : null);
  function lure(id) {
    if (seen(L, 's:' + id) || !ev.hidden) return;
    if (sys?.monsters.active().length) { toast('Not now', 'A monster hunts you'); return; }
    event(sit(id), { after: (k, o) => { if (k === 0) LURES[id].pay(L, sys); else if (o.gain) L.hunger = (L.hunger || 0) / 2; if (o.gain && L.vrata && /^(granary|panis|trust)$/.test(id)) L.vrata.ate = true; } });
    strip.querySelector('[data-llure]')?.remove();
  }
  function bhogavati() {
    event(sit('bhogavati'), { art: 'vasuki', after: (k) => {
      if (k === 1) { L.played += (5 / soul.YEARS_PER_MINUTE / fast) * 60; toast('Five years pass like an afternoon', 'You are older when you come to yourself'); }
      else if (k === 2) sys.bite(); // (the bite has its own toast)
      else toast('You bow to Bhogavati', 'The jewels on the hoods flash as you turn away');
    } });
  }

  // ---- the festivals: each day in Bhurloka is a tithi; on Ekadashi, Shivaratri and Purnima a vow can be kept ----
  const today = () => festivalOn(sys?.tithi ?? L.tithi0 ?? 0);
  function vow(name) { if (L.seen['v:' + name]) return; L.seen['v:' + name] = 1; soul.record('vrata', { name }); toast(`You kept the vow of ${name}`, '+5 punya · bhakti grows'); hud(); }
  // ---- the seasons: each day of a life in Bhurloka is one of the six ritus, from Vasanta at its birth (weather.js) ----
  // (and the land's climates, weather.js: walking into another, the yatri is told its name and its weather, once it
  // has been the land underfoot for a few seconds; the one a life is born in is not announced)
  let ritu = -1, zone = null, zoneNew = null, zoneSince = 0;
  function seasons() {
    const Wx = w?.weather; if (!Wx || !sys) return;
    const z = Wx.state.zone, now = performance.now();
    if (z && z !== zone) {
      if (z !== zoneNew) { zoneNew = z; zoneSince = now; }
      else if (now - zoneSince > 3000) { const first = !zone; zone = z; const C = Wx.CLIMATES[z]; if (!first && C) toast(`${C.name} · ${C.sa}`, C.line, { calm: true }); }
    } else zoneNew = null;
    const i = sys.hours.day % 6; if (i === ritu) return;
    const first = ritu < 0; ritu = i; Wx.set(i);
    if (!first) fx.season(Wx.RITUS[i]); // (the first is the life's own spring, met at its birth)
  }
  function festivals() {
    if (!sys) return; seasons();
    const day = sys.hours.day, V = L.vrata;
    if (!V || V.day !== day) {
      // the day that ended: Ekadashi is kept by a day without a meal, with darshan of Vishnu
      if (V?.fest === 'Ekadashi' && !V.ate && V.vishnu) vow('Ekadashi');
      const F = today(); L.vrata = { day, fest: F?.name || null, ate: false, vishnu: false, night: 0 };
      if (F && !L.seen['v:' + F.name]) toast(`Today is ${F.name} · ${F.sa}`, F.text, { calm: true });
    }
    if (L.vrata.fest === 'Shivaratri' && sys.siddhis.state.sitting && sys.hours.night() > 0.5 && (L.vrata.night += 0.2) >= 20) vow('Shivaratri');
  }

  // ---- arriving at a place ----
  function onStation(i) {
    at = i; const s = W.stations[i];
    // the shore where Bhurloka begins: written in the book the first time, without a card
    if (home && s.id === 'arrive') { if (!seen(L, 'p:arrive')) { L.seen['p:arrive'] = 1; soul.record('place', { name: R.name }); hud(); } return; }
    // the village raided: nothing else is said or offered there until it is safe
    if (home && s.id === 'dwellers' && !L.missions.village && L.age >= SAFE_AGE) { L.missions.village = 'active'; raid = villageRaid(); soul.record('errand', { name: PROTECT.village }); toast('Rakshasas raid the village!', 'Strike with F, dodge with Q'); }
    if (home && s.id === 'dwellers' && L.missions.village === 'active') { strip.classList.remove('show'); if (!seen(L, 'p:dwellers')) { L.seen['p:dwellers'] = 1; soul.record('place', { name: s.title }); } hud(); return; }
    // (what is done at a place is its gold button; its story, to be read, is a plain one)
    const main = home && (s.id === 'dwellers' || s.kind === 'devata');
    strip.innerHTML = stationStrip(realm, i).replace('<button class="btn gold" data-wread>', `${!home && s.id === 'arrive' ? `<button class="btn gold" data-lhome>${esc(R.home)}</button>` : ''}${home && s.id === 'shiva' ? '<button class="btn gold" data-ltapas>Sit in tapas</button>' : ''}${home && s.id === 'vishnu' && !L.tags.arpana && L.age >= 24 ? '<button class="btn" data-larpana>Offer every deed</button>' : ''}${home && s.id === 'vishnu' && mayRenounce() ? '<button class="btn" data-lrenounce>Lay down the siddhis</button>' : ''}${s.kind === 'devata' && L.punya >= 10 ? '<button class="btn" data-loffer>Offer punya</button>' : ''}${home && s.id === 'dwellers' ? '<button class="btn gold" data-leat>Eat at home</button>' : s.kind === 'devata' ? `<button class="btn ${home && s.id === 'shiva' ? '' : 'gold'}" data-leat>Take prasad</button>` : ''}${lureAt(s) ? `<button class="btn lure" data-llure="${lureAt(s)}">${LURES[lureAt(s)].btn}</button>` : ''}<button class="btn ${!main && s.kind !== 'devata' && (home || s.id !== 'arrive') ? 'gold' : ''}" data-lread>`).replace('data-wclose', 'data-lclose');
    strip.classList.add('show');
    if (s.id === 'vishnu' && L.vrata) L.vrata.vishnu = true;
    const lu = lureAt(s); if (lu && !seen(L, 'w:' + lu)) { L.seen['w:' + lu] = 1; toast(LURES[lu].say, LURES[lu].hush, { calm: true }); }
    if (s.kind === 'devata') {
      clearTimeout(darshanT);
      darshanT = setTimeout(() => { if (at !== i) return; greatAt(s); if (seen(L, 'd:' + s.id)) return; L.seen['d:' + s.id] = 1; const dawn = sys?.hours.part?.id === 'dawn'; const e = soul.record('darshan', { name: s.title, dawn }); if (!e) return; merit.count('darshans'); goal('darshans'); hud(); toast(`Darshan of ${s.title}`, dawn ? `+${e.punya} punya · in Brahma muhurta` : `+${e.punya} punya`); }, 3500);
    // (a place of another world is its own place: the worlds share their stations' ids)
    } else { const pk = 'p:' + (home ? '' : realm + ':') + s.id; if (!seen(L, pk)) { L.seen[pk] = 1; soul.record('place', { name: s.id === 'arrive' ? R.name : s.title }); } }
    // the other worlds (Phase E): the siddha in the clouds, Bali's court, the city of the nagas
    if (!home) {
      if (realm === 'bhuvar' && s.id === 'dwellers') {
        if (!L.missions.siddha) siddha(s);
        else if (L.missions.siddha === 'left') say({ pic: 'vayu', kicker: 'The middle air', title: 'The siddha still sits', text: 'The pishachas are still gathering round the siddha on his cloud. He has not moved.', buttons: [['Keep them off him', () => { L.missions.siddha = 'active'; soul.save(); pishachas(); toast('Pishachas come out of the cloud', 'Keep them from the siddha'); }], ['Leave him', null]] });
      } else if (realm === 'sutala' && s.id === 'bali' && !seen(L, 's:bali')) bali();
      else if (realm === 'patala' && s.id === 'wonder1' && !seen(L, 's:bhogavati')) bhogavati();
      hud(); return;
    }
    // the village: the raid, then the guest
    if (s.id === 'dwellers') {
      if (L.missions.village === 'done' && !seen(L, 's:guest')) event(SITUATIONS.find((x) => x.id === 'guest'));
      else if (L.age >= 12 && !L.missions.ekachakra) event(sit('ekachakra'), { after: (k) => { if (k === 0) startCart(); else { L.missions.ekachakra = 'declined'; soul.save(); } } });
      else if (L.missions.ekachakra === 'declined') say({ kicker: 'Ekachakra', title: 'Another week, another cart', text: 'The cart for Baka stands loaded again, and another family is weeping.', buttons: [['Go with the cart', startCart], ['Not this week', null]] });
    }
    hud();
  }

  // ---- the lesson of the first fight: a line that stays above the buttons until its step is done (a toast could be
  // pushed away by the night or by hunger in the middle of it) ----
  function coach(title, sub) {
    let el = document.getElementById('lifeCoach');
    if (!title) { el?.remove(); return; }
    if (!el) { el = document.createElement('div'); el.id = 'lifeCoach'; el.className = 'life-coach'; el.setAttribute('role', 'status'); document.querySelector('.life-ui')?.appendChild(el); }
    el.innerHTML = `<b>${esc(title)}</b>${sub ? `<span>${esc(sub)}</span>` : ''}`;
  }

  // ---- a toast inside the world ----
  // (a mission's completion has its own banner (fx.js), so a toast does not say it again; and no more than two
  // toasts are on the screen at once: a third sends the oldest away)
  // calm: news that can wait (the day's festival) is held while a monster is coming, so the first fight's lesson and
  // the monster are not hidden behind it; it is told when the fight is over
  // (the calm ones are told one at a time, each once the screen is clear of the last)
  const waiting = []; let telling = false;
  function tell() {
    if (!open || !waiting.length) { telling = false; return; } telling = true;
    const clear = !fighting() && ev.hidden && !paused && !loading && !document.querySelector('.life-toast:not(.out), .fx-banner');
    if (clear) { const [a, b] = waiting.shift(); toast(a, b); }
    open.timers.push(setTimeout(tell, clear ? 3600 : 700));
  }
  // On a phone the screen is small and the thumbs are on it: one small note at a time, at the top left over the world's
  // name, where nothing is played. What must be known now (a monster, too little tejas) goes first; what was won waits
  // its turn; what can wait is told a line at a time, seldom, and no more than two are kept waiting
  const phone = () => matchMedia('(pointer:coarse)').matches || innerWidth < 720;
  const N = { list: [], el: null, kind: '', t: 0, calmAt: -1e9 };
  function note(title, subs, kind) {
    if (N.list.some((n) => n.title === title)) return;
    if (kind === 'now') { N.list = N.list.filter((n) => n.kind !== 'now'); N.list.unshift({ title, subs, kind }); if (!N.el || N.kind !== 'won') nextNote(); return; }
    N.list.push({ title, subs, kind }); const c = N.list.filter((n) => n.kind === kind); if (c.length > (kind === 'calm' ? 2 : 3)) N.list.splice(N.list.indexOf(c[0]), 1);
    if (!N.el && !N.t) nextNote();
  }
  function nextNote() {
    clearTimeout(N.t); N.t = 0; N.el?.remove(); N.el = null; if (!open) return;
    const now = performance.now(), hold = paused || loading, still = hold || !ev.hidden || fighting(), wait = (ms) => { N.t = setTimeout(nextNote, ms); open.timers.push(N.t); };
    const k = N.list.findIndex((n) => (n.kind === 'now' ? !hold : !still && (n.kind === 'won' || now - N.calmAt > 15000))); if (k < 0) { if (N.list.length) wait(900); return; }
    const n = N.list.splice(k, 1)[0]; N.kind = n.kind; if (n.kind === 'calm') N.calmAt = now;
    const el = N.el = document.createElement('div'); el.className = `life-toast pnote ${n.kind}`; el.setAttribute('role', 'status'); el.innerHTML = `<b>${esc(n.title)}</b>${n.subs.filter(Boolean).map((s) => `<small>${esc(s)}</small>`).join('')}`;
    document.querySelector('.life-ui')?.appendChild(el); wait(n.kind === 'now' ? 2800 : 2300);
  }
  function toast(title, sub, { calm = false } = {}) {
    if (/^Mission complete/.test(title)) return;
    if (phone()) { note(title, [/^Mission complete/.test(sub || '') ? '' : sub], calm ? 'calm' : 'now'); return; }
    if (calm) { if (!waiting.some(([a]) => a === title)) waiting.push([title, sub]); if (!telling) tell(); return; }
    if (/^Mission complete/.test(sub || '')) sub = '';
    const el = document.createElement('div'); el.className = 'life-toast'; el.innerHTML = `<b>${esc(title)}</b>${sub ? `<small>${esc(sub)}</small>` : ''}`;
    const ui = document.querySelector('.life-ui'), up = [...(ui?.querySelectorAll('.life-toast:not(.out)') || [])];
    if (up.length >= 2) { up[0].classList.add('out'); setTimeout(() => up[0].remove(), 400); up.shift(); up.forEach((t, k) => t.style.setProperty('--k', k)); }
    el.style.setProperty('--k', up.length);
    ui?.appendChild(el); setTimeout(() => el.classList.add('out'), 3200); setTimeout(() => el.remove(), 3800);
  }

  // ---- death ----
  // the death is written at once (so leaving the page in the moment before the card shows cannot undo it)
  function die(cause) {
    // fallen to a monster's blow while those sent against others are still near: the life ends protecting them (Gita 2.37)
    // (a death of hunger, a naga's bite or old age is not a death in a fight, whoever is near)
    if (cause?.kind === 'slain' && open?.Y && sys?.monsters.list.some((m) => PROTECT[m.tag] && m.state !== 'gone' && m.state !== 'dying' && Math.hypot(m.pos.x - open.Y.pos.x, m.pos.z - open.Y.pos.z) < 60)) cause.protecting = true;
    clearTimeout(darshanT); soul.die(cause);
  }
  function death(cause) {
    strip.classList.remove('show'); card.classList.remove('show');
    const why = LAST_WORDS[cause.kind] || `The ${cause.by}’s blow is the last. ${cause.protecting ? 'You fall defending others.' : 'Your prana leaves the body.'}`;
    ev.innerHTML = `<div class="le-card le-death"><p class="kicker">The end of life ${L.n}, at ${Math.floor(L.age)}</p><h2>${esc(why)}</h2><p class="jm-text">${esc(LAST.text)}</p>
      <div class="jm-opts">${lastOptions(L)}</div><p class="jm-src">${esc(LAST.source)}</p></div>`;
    ev.hidden = false; document.body.classList.add('life-dying');
    ev.onclick = (e) => { const b = e.target.closest('[data-ll]:not([disabled])'); if (!b) return; const o = LAST.options[+b.dataset.ll]; soul.setLast(o.id); if (o.ripu) L.yields[o.ripu] = (L.yields[o.ripu] || 0) + 1; soul.save(); document.body.classList.remove('life-dying'); location.hash = '#/life/court'; };
  }

  // ---- the world, with the life running in it ----
  // the rakshasa's figure is asked for at once, so the veil waits for it too
  if (home) import('./monsterFigure.js').then(({ loadFigure }) => Promise.all(['rakshasa', 'bhuta'].map(loadFigure))).catch(() => {});
  // (travel while this world is still loading mounts another life in its place: this load, superseded, stands down)
  const mine = open, current = () => stage.isConnected && open === mine;
  // (the veil is let reach the screen before the world is built: building it holds the page still for some seconds, and
  // the card before would otherwise stay on the screen, as if its button had done nothing)
  const painted = new Promise((r) => { const go = () => setTimeout(r, 30); requestAnimationFrame(() => requestAnimationFrame(go)); setTimeout(r, 400); });
  Promise.all([import('../scene/lokaWorld.js'), import('../scene/loadProgress.js'), painted]).then(([{ mountLokaWorld }, { veil }]) => {
    if (!current()) return;
    const newborn = home && L.played === 0 && !seen(L, 'h:born');
    // until the veil lifts the life waits (its clock, and anything that would hunt the yatri)
    // (what is said on arriving waits for the veil to lift, so it is said over the world and not over the loading)
    // a new life is first seen being born (birth.js): the HUD waits, the life's clock waits, then its title is shown
    const begin = (wait = 900) => { loading = false; sync(); onOpen.splice(0).forEach((f) => open?.timers.push(setTimeout(f, wait))); };
    loading = true; const lifeVeil = veil($('worldLoading'), { onLift: () => {
      if (!(newborn && w?.birth)) { begin(); return; }
      L.seen['h:born'] = 1; soul.save(); document.body.classList.add('birth-on');
      const hint = document.createElement('p'); hint.className = 'birth-skip'; hint.textContent = 'Tap or press a key to go on'; document.body.appendChild(hint);
      w.birth().then(() => {
        hint.remove(); document.body.classList.remove('birth-on');
        if (!open?.world) return; begin(4600); // (what is said on arriving waits for the title to go)
        titleCard(document.body, { kicker: `Life ${L.n} · janma`, title: L.place, sa: 'जन्म', line: L.line || '', hold: 2600 });
      });
    } });
    // (the ruins' manuscripts, found before the sets were kept, count among the palm leaves)
    if (home) for (const k in L.seen || {}) if (k.startsWith('relic:')) (L.found ??= {})[k] = 1;
    // (a set's boon was once kept on L.boons, the Svarga boons' array, and lost at a reload: a whole set gives it back;
    // its prana and merit were given when it was made whole, and are not given again)
    for (const set in FIND_SETS) if (haveOf(L, set) >= FIND_SETS[set].n) (L.setBoons ??= {})[set] = 1;
    // a thing found: merit, and the set's boon once it is whole
    const found = (id) => { const set = setOf(id), S = FIND_SETS[set]; if (!S || L.found?.[id]) return;
      (L.found ??= {})[id] = 1; merit.count('finds'); gain(S.merit); if (set === 'leaf') { merit.count('relics'); goal('relics'); }
      toast(S.title, S.line);
      if (haveOf(L, set) >= S.n && !L.setBoons?.[set]) { (L.setBoons ??= {})[set] = 1; if (set === 'shalagrama') L.pranaMax += 20; if (set === 'shankha') L.pranaMax += 15; if (set === 'leaf') gain(150); if (set === 'parijata') gain(200);
        setTimeout(() => toast(S.name, S.boon), 2600); }
      soul.save(); };
    // the collection, in the map
    const collection = () => `<h4 class="wmap-h">${'Things found'}</h4><ul class="wmap-sets">${Object.entries(FIND_SETS).map(([k, S]) =>
      `<li class="${L.setBoons?.[k] ? 'done' : ''}"><b>${S.name}</b><span>${haveOf(L, k)} / ${S.n}</span><small>${L.setBoons?.[k] ? S.boon : S.where}</small></li>`).join('')}</ul>`;
    w = mountLokaWorld(stage, W, {
      startAt: 0, settled: true, bornNow: newborn, weather: home, reduceFlash: () => !feel().flash, // (the seasons of Bhurloka: weather.js)
      // the palm-leaf manuscripts in the ruins: one to find in each, once a life (merit and the day's goal; never karma)
      relics: home ? { found: (i) => !!L.seen['relic:' + i] || !!L.found?.['relic:' + i], onFind: (i) => { L.seen['relic:' + i] = 1; found('relic:' + i); } } : null,
      // the shalagramas, the palm leaves, the gold, the Vedas and Sarama's cows (FIND_SETS)
      finds: home ? { found: (id) => !!L.found?.[id], onFind: (q) => found(q.id), night: () => sys?.hours.night() ?? 0,
        onFollow: () => toast('A lost cow follows you', 'Lead her home to the village') } : null,
      mapPanel: home ? collection : undefined,
      nextPlace,
       // the map: the open missions' sites marked, and a new place found worth a little merit (never karma)
      mapMarks: () => [...(sys?.monsters.beasts?.active() || []).map((m) => ({ kind: 'foe', x: m.pos.x, z: m.pos.z, label: m.K.name })), ...MISSIONS.filter((m) => m.site && !m.done(L) && (m.realm || 'bhur') === realm && shownMission(m, L)).map((m) => { const p = siteAt(m.site); return p && { kind: 'site', x: p.x, z: p.z, label: m.title }; }).filter(Boolean)],
      onDiscover: (i, title) => { gain(5); toast('A new place on your map', `${title} · +5 merit`, { calm: true }); },
      onStation, onReady: () => lifeVeil.ready(true),
      onLeave: () => { at = -1; strip.classList.remove('show'); card.classList.remove('show'); clearTimeout(darshanT); },
      life: (api) => { open.Y = api.Y; open.ground = api.ground; open.walkable = api.stands; sys = lifeSystem(L, { fast, realm,
        // life comes to you as well: a situation every minute or so, when nothing is attacking and no enemy is near
        onHUD: ({ near }) => { hud(); foe(); quiet(); if (sys?.siddhis.state.sitting && (sitAcc += 0.2) >= 1) { sitAcc -= 1; goal('tapas'); } if (sys?.siddhis.state.sitting && sys.hours.night() > 0.5) greatStep('nightTapas', 0.2); if (home && open?.Y) { if (!open.Y.ride) L.pos = { x: open.Y.pos.x, z: open.Y.pos.z }; travels(); } saveSoon(); sites(); festivals(); riseShown(); visions(); },
        // (a monster slain in self-defence says so with the numbers that rise; one slain protecting others is told)
        onSlay: (m) => { const whom = PROTECT[m.tag]; soul.record('slay', { what: m.K.name.toLowerCase(), protecting: !!whom, whom }); 
          // (the last of an errand's monsters is told; a raid's end has its own banner)
          if (whom && m.tag !== 'village' && m.tag !== 'siddha' && !sys.monsters.list.some((x) => x !== m && x.tag === m.tag && x.state !== 'gone' && x.state !== 'dying')) toast(`The ${m.K.name.toLowerCase()} dissolves into light`, `+8 punya: you protect ${whom}`);
          // merit for the slaying, more for a long combo, rising from where it fell
          L.seen['h:fought'] = 1; const s = sys.screenOf(m.pos); merit.count('slays'); gain(6 + 2 * Math.max(0, combo - 1), s.behind ? null : s); goal('slays'); overcome(m); },
        onHurt: (m, dmg) => { fx.hurt(dmg); hud(); },
        perks: P,
        fight: {
          onHit: ({ x, y, n, tier }) => fx.hit(x, y, n, tier),
          flash: () => feel().flash,
          onCombo: (n) => { combo = n; fx.combo(n); if (n >= 2) { merit.most('combo', n); goal('combo', n); } },
          onPerfect: (s) => { fx.perfect(s.x, s.y); merit.count('perfect'); gain(4); goal('perfect'); },
          onDodge: (inTime) => { if (teaching === 1 && inTime) { teaching = 2; coach('Now, while it reels', 'Strike: F'); } },
          onTaught: () => { teaching = 0; L.seen['h:fought'] = 1; coach(); soul.save(); toast('You can defend yourself now', 'More will come as you grow. After each fight, the land is quiet for a while'); },
          // the lesson not learned yet: the bhuta draws off, and the first step is told again
          onLesson: () => { teaching = 1; coach('It draws back. Try once more', 'Wait for the red ring to close on you, then dodge: Q'); },
        },
        // the first hunt of a life says how a fight goes
        // the first fight of the soul is taught in two steps: dodge as the ring closes, then strike while it reels
        onHunt: (m) => {
          // (one of the ocean or the sky: who it is, once for the soul; and in each life, how it is fought from a vehicle)
          if (m.K.beast) { const lore = soul.soul().lore ??= {}, K = m.K;
            // (calm: told when the fight is over, so it does not stand in front of it)
            if (!lore[m.kind]) { lore[m.kind] = 1; toast(`${K.name} · ${K.sa}`, K.lore, { calm: true }); }
            if (!seen(L, 'h:bow')) { L.seen['h:bow'] = 1; coach('Loose arrows: F', 'As the red ring closes, surge away: Q'); open.timers.push(setTimeout(() => coach(), 7000)); }
            return; }
          if (m.tag === 'teach') { teaching = 1; coach('A bhuta comes for you', 'Watch its red ring. As it closes on you, dodge: Q'); return; }
          if (seen(L, 'h:hunt')) return; L.seen['h:hunt'] = 1; toast(`${m.K.name} hunts you!`, 'Dodge (Q) when the red ring shows, then strike (F) while it reels'); },
        // the creatures: a line of lore at the first sight of each kind in a life, and the karma of what is done to them
        // (once for the soul, not once a life: a creature's lore is not news in the tenth life)
        onSight: (a) => { if (seen(L, 'a:' + a.kind)) return; L.seen['a:' + a.kind] = 1; const lore = soul.soul().lore ??= {}; if (lore[a.kind]) return; lore[a.kind] = 1; toast(`${a.K.name} · ${a.K.sa}`, LORE[a.kind], { calm: true }); },
        onTend: (a) => { soul.record('tend', { what: a.K.name.toLowerCase() }); greatStep('tend'); toast('You feed the cow', '+3 punya · seva'); goal('tends'); if (today()?.id === 'purnima') vow('Purnima'); hud(); },
        onHarm: (a) => { if (a.harmed) return; a.harmed = true; soul.record('harm', { what: a.K.name.toLowerCase() }); toast(`You struck a ${a.K.name.toLowerCase()}`, '+4 papa · it did you no harm'); hud(); },
        onBitten: () => { toast('A naga bites you!', L.nagaGift ? 'Karkotaka’s gift holds: there is no venom in it' : 'Venom burns: get away, and let it be'); hud(); },
        onHungry: () => toast('You are hungry', 'Go home to the village to eat (it is marked on your map), or take prasad at a shrine'),
        onSpare: (a) => { soul.record('spare', { what: 'naga' }); toast('The naga goes its way', '+2 punya · you stood still'); hud(); },
        // the turning of the hours (the first call only says where the life begins, and is not announced)
        // (only the hours that change the play are told: night, when the bhutas come, and Brahma muhurta)
        onHour: (p) => { if (!hours++) return; const H = (p.id === 'night' || p.id === 'dawn') && HOUR_TOAST[p.id]; if (H && !(phone() && seen(L, 'o:' + p.id))) { L.seen['o:' + p.id] = 1; toast(H[0], H[1].replace('Bhurloka', R.name), { calm: true }); } hud(); },
        // tapas and the siddhis (Phase B)
        siddhi: {
          onGain,
          onUse: (s, { low, forShow } = {}) => {
            if (low) { toast('Too little tejas', `${s.name} needs ${s.cost}; sit in tapas to gather it`); return; }
            if (s.id === 'anima' && !forShow && sys.monsters.active().length && !L.missions.anima) { L.missions.anima = 'done'; toast('The monster loses sight of you', 'Mission complete: Unseen'); }
            hud();
          },
          onShow: (s) => { soul.record('siddhi_show', { name: s.name }); toast(`${s.name}, for show`, L.pride >= 3 ? '+2 papa · pride grows: your tapas weakens' : '+2 papa · pride grows'); hud(); },
          onBroken: () => toast('Your tapas is broken', 'A monster comes: deal with it, then sit again'),
          onBlast: (n) => { if (n >= 2 && !L.missions.mahima) { L.missions.mahima = 'done'; toast(`Mahima throws back ${n} monsters`, 'Mission complete: Scatter the host'); } },
          onWater: () => { L.missions.water = 'done'; soul.save(); toast('You walk upon the waters', 'Mission complete: Light as air'); },
          onAbsorb: () => { if (L.missions.garima) return; L.missions.garima = 'done'; soul.save(); toast('The blow breaks on you like a wave on rock', 'Mission complete: The mountain does not move'); },
          // Phase E: prapti's tirthas, vashitva's calming, ishitva's fire
          onReach: reach,
          onCalm: (m) => { const whom = PROTECT[m.tag], what = m.K.name.toLowerCase(); soul.record('calm', { what, protecting: !!whom, whom });
            toast(`The ${what}’s rage goes out of it`, `${whom ? `+8 punya: you protect ${whom}` : '+3 punya'} · it leaves in peace`);
            if (!L.missions.vashitva) { L.missions.vashitva = 'done'; soul.save(); open.timers.push(setTimeout(() => toast('Mission complete: The rage goes out of it'), 1600)); }
            overcome(m); },
          onBurn: (n) => { if (n >= 2 && !L.missions.ishitva) { L.missions.ishitva = 'done'; soul.save(); toast('Fire and wind obey you', 'Mission complete: Lord of fire'); } },
        },
        // the astras (Phase D)
        astra: {
          onUse: (a, n) => { if (n) { fx.shake('large'); fx.drum(true); } toast(`The ${a.name} astra`, n > 1 ? `It reaches ${n} monsters` : n ? 'It reaches one monster' : 'It finds no monster in its path'); hud(); },
          onNone: (a) => toast('An astra is not loosed on nothing', `${a.name} comes only when a monster is near`),
          onVaruna: () => hud(),
        },
        quest: home ? quest : null,
        // the places of the story missions (Phase D)
        sites: {
          onAmbush: () => toast('Baka’s servants block the road!', 'Protect the cart: it waits until the road is clear'),
          onDeliver: () => { L.missions.ekachakra = 'done'; soul.record('protect', { name: 'Ekachakra’s carter' }); hud();
            say({ kicker: 'Baka’s grove', title: 'The cart is delivered', text: 'Baka comes out of the trees, eats the rice and the buffaloes, and this week lets the carter go. He will not trouble Ekachakra for ever: one day a stranger lodging in the village, Bhima, will drive the cart himself and end him.', src: 'Mahabharata, Adi Parva (the slaying of Baka)', buttons: [['Bring the carter home', () => toast('Mission complete: Ekachakra’s cart', '+6 punya')]] }); },
          onFireBroken: (why) => { L.missions.yajna = 'broken'; soul.save(); toast(why === 'away' ? 'The rishi’s fire was broken while you were away' : 'A rakshasa reached the fire and fouled it', 'Go back to the rishi'); },
          onFireSaved: () => { L.missions.yajna = 'done'; soul.record('protect', { name: 'the rishi’s fire' }); toast('The fire burns on till dawn', 'Mission complete: go back to the rishi'); hud(); },
        },
        onDeath: (c) => { die(c); open.timers.push(setTimeout(() => death(c), 900)); },
      })(api);
        // a mission under way when the page was left takes up again: the fire guarded, the cart from the village
        sys.siddhis.state.sky = () => home && (L.tapas || 0) >= RISE_AT; // laghima held to rise is not for show
        if (L.missions.yajna === 'active') sys.sites.guard(true);
        if (L.missions.ekachakra === 'active') sys.sites.startCart();
        // a raid left mid-fight is found as it was: the village's rakshasas, or the pishachas round the siddha
        if (home && L.missions.village === 'active') { if ((L.raidLeft?.village ?? RAID.village) > 0) raid = villageRaid(); else L.missions.village = 'done'; }
        if (realm === 'bhuvar' && L.missions.siddha === 'active') pishachas();
        return sys; },
    });
    if (!current()) { w.dispose(); return; }
    open.world = w; wardrobe = createWardrobe(document.querySelector('.life-ui'), w.pilgrim, { camera: w.camera, hold: (on) => { if (open?.Y) open.Y.mapOpen = on; } });
    document.body.classList.add('free-walk'); fx.setSound(w.sound); fx.setWorld(w); fx.drawPanel();
    // the life waits under the veil (its years, its hunger, and the monsters), as the comment above says it does
    sync(); hud();
    // back in Bhurloka from another world: set down where the life left it
    const back = home && L.from ? L.from : home && L.pos && L.played > 0 ? L.pos : null;
    if (back && open.walkable?.(back.x, back.z)) {
      w.place(back.x, back.z);
      // the monsters' places were chosen away from where the world begins, not from here: none waits at the yatri's side
      sys.monsters.list.forEach((m) => { if (m.state === 'idle' && !m.tag && !m.K.friend && Math.hypot(m.pos.x - back.x, m.pos.z - back.z) < 32) { m.state = 'gone'; m.f.group.visible = false; } });
    }
    if (home && L.from) { delete L.from; soul.save(); }
    // a child's first steps: watched over, and shown the way
    if (home && L.age < SAFE_AGE && !seen(L, 'h:safe')) { L.seen['h:safe'] = 1; whenOpen(() => toast('You are a child, watched over', `No monster hunts you until you are ${SAFE_AGE}. Open your map (M) to find the shrines`)); }
    if (great && !greatKept() && !L.seen['g:' + great.key]) { L.seen['g:' + great.key] = 1; whenOpen(() => toast(`It is ${great.name} · ${great.sa}`, 'Its quest is in your Missions, for as long as the festival lasts', { calm: true })); }
    if (!home && !L.seen['r:' + realm]) { L.seen['r:' + realm] = 1; whenOpen(() => toast(`${R.name} · ${R.sa}`, R.arrive)); }
    if (fast > 1) window.__life = { w, sys, L, onStation, Y: open.Y, ground: open.ground, walkable: open.walkable, realm, travel }; // ?fast is for testing: years pass 25× faster
  });

  // with laghima deep enough and holding, under the open sky of Bhurloka, the wind will carry the yatri up
  // told once: the way up Kailasa, at the mountain's foot; and what each vehicle is, the first time it is met
  function travels() {
    if (loading || !ev.hidden) return; const p = open.Y.pos, ride = open.Y.ride?.kind, F = w?.real?.mountain?.foot;
    const once = (key, title, line) => { if (L.seen[key]) return; L.seen[key] = 1; toast(title, line, { calm: true }); };
    const S = w?.real?.sacred?.[0]; if (S && Math.hypot(p.x - S.x, p.z - S.z) < S.r - 14) once('h:kshira', 'Kshirasagara, the Ocean of Milk', 'Vishnu rests here on Ananta. No monster comes into the milk');
    if (ride === 'nauka') once('h:nauka', 'The nauka', 'Vishnu is to the south, in the Ocean of Milk. Three islands lie out there too');
    else if (ride === 'rath') once('h:rath', 'The rath', 'Two horses, and the whole land before you. Run with Shift, or the stick pushed to its edge');
    else if (ride === 'viman') once('h:viman', 'Pushpaka, Kubera’s viman', 'It goes where its rider wills. Flowers of Nandana float in the sky');
    else if (F && Math.hypot(p.x - F.x, p.z - F.z) < 16) once('h:climb', 'Kailasa', 'Shiva’s shrine is at the top, in the snow. The way up begins at the gate');
  }
  function riseShown() { rise.hidden = !(home && sys?.siddhis.state.active.laghima > 0 && (L.tapas || 0) >= RISE_AT && ev.hidden && !sys.monsters.active().length); }

  // ---- the settings: the gear in the HUD opens a small panel; its Sound switch turns all the life's sound on or
  // off at once (kept for the next visit: the same setting as the title screen's, which the narration follows too)
  const setPanel = document.getElementById('lifeSettings'), gearBtn = document.querySelector('[data-lsettings]'), soundSw = setPanel?.querySelector('[data-lsound]');
  const soundShown = () => { const on = w?.sound ? w.sound.on : soundOn(); soundSw?.setAttribute('aria-checked', String(on)); gearBtn?.classList.toggle('muted', !on); };
  const settings = (show) => { if (!setPanel) return; setPanel.hidden = !show; gearBtn?.setAttribute('aria-expanded', String(show)); if (show) soundShown(); };
  // (the one switch for both the gear's panel and the pause screen's checkbox)
  const setSound = (on, say = true) => {
    if (w?.sound) w.sound.setOn(on); else try { localStorage.setItem('lokdharshan.sound', on ? '1' : '0'); } catch { /* this visit only */ }
    if (!on) window.speechSynthesis?.cancel(); soundShown(); if (say) toast(on ? 'Sound on' : 'Sound off'); };
  soundShown();
  // ---- the buttons of the life ----
  const onClick = (e) => {
    const t = e.target;
    // (a tap anywhere else closes the settings)
    if (setPanel && !setPanel.hidden && !t.closest('#lifeSettings') && !t.closest('[data-lsettings]')) settings(false);
    if (t.closest('[data-lsettings]')) settings(setPanel?.hidden);
    else if (t.closest('[data-lattire]')) wardrobe?.open();
    else if (t.closest('[data-lsound]')) setSound(!(w?.sound ? w.sound.on : soundOn()));
    else if (t.closest('#lifeRise')) riseUp();
    else if (t.closest('[data-larpana]')) arpana();
    else if (t.closest('[data-lrenounce]')) renounce();
    else if (t.closest('[data-llure]')) lure(t.closest('[data-llure]').dataset.llure);
    else if (t.closest('[data-lhome]')) { card.classList.remove('show'); travel('bhur'); }
    else if (t.closest('[data-lmissions]')) missions();
    else if (t.closest('[data-lkeys]')) keyHint()?.classList.toggle('show');
    else if (t.closest('[data-lx]')) card.classList.remove('show');
    else if (t.closest('[data-lread]') && at >= 0) { card.innerHTML = '<button class="world-card-x" data-lx aria-label="Close">×</button>' + stationCard(realm, at); card.classList.add('show'); card.scrollTop = 0; }
    else if (t.closest('[data-lclose]')) strip.classList.remove('show');
    else if (t.closest('[data-leat]') && at >= 0) { if ((L.hunger || 0) < 15) toast('You are not hungry'); else { if (L.vrata?.fest === 'Ekadashi' && !L.vrata.ate && !L.seen['v:Ekadashi']) toast('You break the Ekadashi fast', 'The vow is for another Ekadashi now'); if (L.vrata) L.vrata.ate = true; sys?.eat(W.stations[at].kind === 'devata' ? 12 : 25); L.seen['h:ate'] = 1; toast(W.stations[at].kind === 'devata' ? 'You take prasad' : 'You eat at home', 'Hunger eased · prana returns'); hud(); } }
    else if (t.closest('[data-ltapas]')) { const Sd = sys?.siddhis; if (!Sd) return; if (Sd.state.sitting) { Sd.stopSitting(); return; }
      if (sys.monsters.active().length) { toast('Not now', 'A monster hunts you: tapas needs stillness'); return; }
      Sd.sit(); if (!L.missions.tapas) L.missions.tapas = 'active';
      // (with the siddhis laid down, what tapas deepens toward is the next vision)
      const nx = L.tags.renounced ? null : SIDDHIS.find((s) => (L.tapas || 0) < s.need), nv = VISIONS.find((v) => !seen(L, 'v:' + v.name));
      toast('You sit in tapas', nx ? `Be still. ${nx.name} comes at ${nx.need} tapas; you have ${Math.floor(L.tapas || 0)}` : nv ? `Be still. A vision of ${nv.name} comes at ${nv.need} tapas; you have ${Math.floor(L.tapas || 0)}` : 'Be still, and tejas gathers'); }
    else if (t.closest('[data-loffer]') && at >= 0) { const n = L.punya; soul.record('offer', { amount: n, where: W.stations[at].title }); toast('You offer the fruit of your deeds', `${n} punya given up · bhakti grows`); t.closest('[data-loffer]').remove(); if (today()?.id === 'purnima') vow('Purnima'); hud(); }
    // (no guide walks the yatri: the map opens on the place, and the walk is theirs)
    else if (t.closest('[data-lsite]')) { const p = siteAt(t.closest('[data-lsite]').dataset.lsite); card.classList.remove('show'); if (p) w?.showMap({ x: p.x, z: p.z }); }
    else if (t.closest('[data-lgo]')) { const i = W.stations.findIndex((s) => s.id === t.closest('[data-lgo]').dataset.lgo); card.classList.remove('show'); if (i >= 0) w?.go(i); }
  };
  document.addEventListener('click', onClick);
  const onHide = () => soul.save();
  addEventListener('pagehide', onHide);
  // the keys are shown for the first moments of the first few lives; after that, ? (or H) shows them when wanted
  const hint = keyHint(), keys = (on) => hint?.classList.toggle('show', on);
  if ((soul.soul().lives || 0) < 3) { keys(true); open.timers.push(setTimeout(() => keys(false), 20000)); }
  const onKeys = (e) => { if (e.key?.toLowerCase() === 'h' && !e.repeat && !/input|textarea|select/i.test(document.activeElement?.tagName)) keys(!hint?.classList.contains('show')); };
  addEventListener('keydown', onKeys);

  // ---- paused (game-loop: no life is lost while no one plays) ----
  // P or Esc pauses; so does the window losing focus or the page being hidden. The pause is a modal on top of the
  // screen: focus is kept inside it, and it holds the feel settings (fx.js: shake strength, reduced flashing)
  const pauseEl = document.createElement('div'); pauseEl.className = 'life-pause'; pauseEl.hidden = true;
  pauseEl.setAttribute('role', 'dialog'); pauseEl.setAttribute('aria-modal', 'true'); pauseEl.setAttribute('aria-labelledby', 'lifePauseT');
  pauseEl.innerHTML = `<div class="lpz-card"><p class="kicker">Paused</p><h2 id="lifePauseT">Your life waits for you</h2><p class="jm-text">Nothing moves while you are away.</p>
    <label class="lpz-row"><span>Screen shake</span><input type="range" min="0" max="100" step="10" data-lshake></label>
    <label class="lpz-row lpz-check"><input type="checkbox" data-lflash><span>Reduce flashing</span></label>
    <label class="lpz-row lpz-check"><input type="checkbox" data-lsoundp><span>Sound</span></label>
    <div class="row"><button class="btn gold" data-lresume>Go on</button><a class="btn" href="#/life">Leave this life for now</a></div></div>`;
  document.querySelector('.life-ui')?.appendChild(pauseEl);
  const shakeIn = pauseEl.querySelector('[data-lshake]'), flashIn = pauseEl.querySelector('[data-lflash]');
  const soundIn = pauseEl.querySelector('[data-lsoundp]');
  shakeIn.addEventListener('input', () => setFeel({ shake: +shakeIn.value / 100 })); flashIn.addEventListener('change', () => setFeel({ flash: !flashIn.checked }));
  soundIn.addEventListener('change', () => setSound(soundIn.checked, false));
  function pause(on) {
    if (on === paused || (on && (open?.Y?.dead || !ev.hidden))) return;
    paused = on; pauseEl.hidden = !on; sync();
    if (on) { shakeIn.value = Math.round(feel().shake * 100); flashIn.checked = !feel().flash; soundIn.checked = w?.sound ? w.sound.on : soundOn(); soul.save(); pauseEl.querySelector('[data-lresume]').focus({ preventScroll: true }); }
  }
  pauseEl.addEventListener('click', (e) => { if (e.target.closest('[data-lresume]')) pause(false); });
  // (Tab goes round the pause's own controls, never out to the world behind it)
  pauseEl.addEventListener('keydown', (e) => {
    // (a regex and '*', so the i18n key reader does not take the key's name or a selector for text)
    if (!/^Tab$/.test(e.key)) return; const f = [...pauseEl.querySelectorAll('*')].filter((x) => x.tabIndex >= 0 && !x.disabled), i = f.indexOf(document.activeElement);
    if (e.shiftKey && i <= 0) { e.preventDefault(); f[f.length - 1].focus(); } else if (!e.shiftKey && i === f.length - 1) { e.preventDefault(); f[0].focus(); }
  });
  const onPauseKey = (e) => {
    if (/input|textarea|select/i.test(document.activeElement?.tagName) && !pauseEl.contains(document.activeElement)) return;
    const k = e.key.toLowerCase();
    // (Esc has closed the map, or is about to; or it closes the settings)
    if (k === 'escape' && !paused) { if (e.defaultPrevented || open?.Y?.mapOpen) return; if (setPanel && !setPanel.hidden) { e.preventDefault(); settings(false); return; } }
    // a card being read (a place's story, the missions) holds the world still: Esc closes it, and so does reaching for
    // a fight's keys, so a player who opened it mid-fight is never left pressing a strike that cannot land
    if (card.classList.contains('show') && !paused && ev.hidden && (k === 'escape' || /^[fqwasd]$|^arrow/.test(k))) { if (k === 'escape') e.preventDefault(); card.classList.remove('show'); sync(); return; } // (sync at once: the same press strikes)
    if ((k === 'p' || k === 'escape') && !e.repeat && ev.hidden && !card.classList.contains('show')) { e.preventDefault(); pause(!paused); }
  };
  const onAway = () => { if (document.visibilityState !== 'hidden' && wardrobe?.shown) return; /* (the browser's own colour picker takes the focus) */ if (document.visibilityState === 'hidden' || !document.hasFocus()) pause(true); };
  addEventListener('keydown', onPauseKey); addEventListener('blur', onAway); document.addEventListener('visibilitychange', onAway);
  addEventListener('keydown', wake); addEventListener('pointerdown', wake);
  open.off = () => { document.removeEventListener('click', onClick); removeEventListener('pagehide', onHide); removeEventListener('keydown', onKeys);
    removeEventListener('keydown', onPauseKey); removeEventListener('blur', onAway); document.removeEventListener('visibilitychange', onAway);
    removeEventListener('keydown', wake); removeEventListener('pointerdown', wake); cardWatch.disconnect(); clearTimeout(darshanT); offRecord(); fx.dispose(); soul.save();
    pauseEl.remove(); wardrobe?.dispose(); wardrobe = null; coach(); }; // (the page itself stays on a travel to another world: what this life added to it goes)

  // the monster on the hunt nearest the yatri: its name and the blows it can still take
  let foeWas = '';
  function foe() {
    const F = sys?.foe(), box = $('lifeFoe'), key = F ? `${F.name}:${F.hp}:${F.max}` : '';
    if (key === foeWas) return; foeWas = key; box.hidden = !F; if (!F) return;
    $('lifeFoeName').textContent = F.name; $('lifeFoeHp').innerHTML = Array.from({ length: F.max }, (_, k) => `<i class="${k < F.hp ? 'on' : ''}"></i>`).join('');
  }
}

// ======================================================================================================
// Phase F: the world an ending of no return leads to, walked as a soul set free: no life runs in it, nothing is
// recorded, and nothing can be lost. Only after Vaikuntha or Satyaloka; anything else goes back to the janma.
function beyond() {
  const last = soul.soul().last, stage = document.getElementById('worldStage');
  if (!stage || soul.life() || !FINAL(last?.end)) { location.hash = '#/life'; return; }
  const E = ENDINGS[last.end], id = E.world, W = worldFor(id), strip = document.getElementById('worldStrip'), card = document.getElementById('worldCard');
  document.body.classList.add('life-on');
  let at = -1;
  Promise.all([import('../scene/lokaWorld.js'), import('../scene/loadProgress.js')]).then(([{ mountLokaWorld }, { veil }]) => {
    if (!stage.isConnected || !open) return;
    const beyondVeil = veil(document.getElementById('worldLoading'));
    const w = mountLokaWorld(stage, W, {
      startAt: 0, nextPlace: () => -1,
      onStation: (i) => { at = i; strip.innerHTML = stationStrip(id, i).replace('data-wread', 'data-lread').replace('data-wclose', 'data-lclose'); strip.classList.add('show'); },
      onLeave: () => { at = -1; strip.classList.remove('show'); card.classList.remove('show'); },
      onReady: () => beyondVeil.ready(),
    });
    open.world = w; document.body.classList.add('free-walk');
  });
  const onClick = (e) => {
    const t = e.target;
    if (t.closest('[data-lcycle]')) { soul.newCycle(); location.hash = '#/life'; }
    else if (t.closest('[data-lread]') && at >= 0) { card.innerHTML = '<button class="world-card-x" data-lx aria-label="Close">×</button>' + stationCard(id, at); card.classList.add('show'); card.scrollTop = 0; }
    else if (t.closest('[data-lx]')) card.classList.remove('show');
    else if (t.closest('[data-lclose]')) strip.classList.remove('show');
  };
  document.addEventListener('click', onClick);
  open.off = () => document.removeEventListener('click', onClick);
}

// ======================================================================================================
// after death: the court of Yama, read from the life's own ledger. Signed in, the verdict is the server's, read from
// the book kept there (cloud.js); offline, this browser reads its own copy by the same rules (judge.js).
function court(stage) {
  const L = soul.life(); if (!L || !L.cause) { location.hash = '#/life'; return; }
  // the page was left while the last thought was being chosen: it is chosen here, before the book is read (and
  // before the end of the life can be sent to the server, which waits for it)
  if (!L.last && !L.judged) {
    show(stage, `<div class="jm-card"><p class="kicker">The end of life ${L.n}, at ${Math.floor(L.age)}</p><h2>${esc(LAST.text)}</h2>
      <div class="jm-opts">${lastOptions(L)}</div><p class="jm-src">${esc(LAST.source)}</p></div>`, sky('pitriloka'), 'dusk');
    stage.onclick = (e) => { const b = e.target.closest('[data-ll]:not([disabled])'); if (!b) return; stage.onclick = null; const o = LAST.options[+b.dataset.ll];
      soul.setLast(o.id); if (o.ripu) L.yields[o.ripu] = (L.yields[o.ripu] || 0) + 1; soul.save(); court(stage); };
    return;
  }
  // (a verdict this browser has already read stands: the afterlife it led to may be under way, punya spent or papa
  // purified, and a server's verdict arriving late must not refill them or change the ending: soul.judged)
  if (!L.judged && !L.verdict && cloud.enabled) {
    show(stage, `<div class="jm-card"><p class="kicker">The court of Yama</p><div class="sa">चित्रगुप्त</div><h2>Chitragupta opens his book…</h2></div>`, sky('pitriloka'), 'after');
    cloud.judge(L).then((v) => { if (v?.end) soul.judged(v); if (stage.isConnected && soul.life() === L) courtOf(stage, L); });
    return;
  }
  courtOf(stage, L);
}
// ---- the court read aloud: the card on the screen, in the language it is shown in (the browser's own voices) ----
const canSpeak = () => 'speechSynthesis' in window && soundOn();
const listenBtn = () => (canSpeak() ? '<button class="btn" data-llisten aria-pressed="false">Listen</button>' : '');
const hush = () => { try { window.speechSynthesis?.cancel(); } catch { /* nothing was speaking */ } };
function listenTo(stage) {
  const b = stage.querySelector('[data-llisten]'); if (!b) return;
  b.onclick = () => {
    if (speechSynthesis.speaking) { hush(); b.setAttribute('aria-pressed', 'false'); return; }
    const card = stage.querySelector('.jm-card'), text = [...card.querySelectorAll('.jm-card h2, .jm-text, .jm-record li, .jm-naraka b, .jm-naraka p')].map((x) => x.textContent.trim()).filter(Boolean).join('. ');
    const u = new SpeechSynthesisUtterance(text), v = voiceFor(); u.lang = speechLang(); if (v) u.voice = v; u.rate = 0.92;
    u.onend = u.onerror = () => b.setAttribute('aria-pressed', 'false');
    hush(); speechSynthesis.speak(u); b.setAttribute('aria-pressed', 'true');
  };
}
function courtOf(stage, L) {
  // (offline, the verdict is read once and kept: soul.verdictOnce)
  const J = L.judged, end = J?.end || soul.verdictOnce(verdict), E = ENDINGS[end], dana = L.tags.dana || 0, list = [];
  // Indra's chariot comes only for a death defending others that the verdict sends to Svarga (not under arpana)
  const chariot = !!L.cause.protecting && end === 'svarga';
  const notable = L.ledger.filter((e) => e.type !== 'place' && e.note).slice(-14).map((e) => `<li>${esc(e.note)}${e.punya > 0 ? ` <b>+${e.punya}</b>` : ''}${e.papa ? ` <b class="pp">+${e.papa} papa</b>` : ''}</li>`).join('');
  if (end === 'vaikuntha' || end === 'grace') {
    list.push({ art: 'yama', bg: 'pitriloka', kicker: 'At the moment of death', title: 'Yama’s messengers come', text: 'Dark figures with nooses stand at your side, sent to lead you south.' });
    list.push({ art: 'vishnu', bg: 'vaikuntha', kicker: 'The name of Narayana', title: 'Vishnu’s messengers stop them', text: end === 'vaikuntha' ? '“This one has offered every deed to the Lord,” they say. “You have no claim here.”' : '“Even once, the name of Narayana spoken at the end undoes the record,” they say, as they said for Ajamila.' });
  } else if (end === 'brahmaloka') {
    list.push({ art: null, bg: 'satya', kicker: 'At the moment of death', title: 'No messenger comes south for you', text: 'You have lived in sattva and known the Self. The soul leaves by the crown, toward the light.' });
  } else if (chariot) {
    list.push({ art: 'indra', bg: 'svar', kicker: 'Slain protecting others', title: 'Indra’s chariot comes', text: '“Slain, you will attain heaven” (Gita 2.37). One who falls defending the helpless is carried to Svarga, and the southern road is not walked.' });
  } else {
    // an untimely death leaves the soul a preta for a while, until the rites of the ten days give it a body to walk
    // south in (Garuda Purana, Preta Khanda); the rites go swiftly for one who gave in life
    if (L.cause.kind !== 'age') list.push({ preta: true, art: null, bg: 'pitriloka', kicker: 'An untimely death', title: 'You linger as a preta', text: 'Your life was cut short. For a time you stay near the cremation ground, a bodiless shade, hungry and thirsty, and watch your family perform your rites.' });
    list.push({ art: 'yama', bg: 'pitriloka', kicker: 'The southern road', title: 'Yama’s messengers lead you south', text: `You die ${howDied(L.cause)}, and walk the long road to Samyamani, Yama’s city.` });
    list.push({ art: null, bg: 'pitriloka', kicker: 'The border of Yama’s realm', title: 'The river Vaitarani', text: dana >= 2 ? 'A boat is waiting. The gifts you gave in life carry you across.' : dana ? 'A small raft comes, for the little you gave. The crossing is slow, but safe.' : 'No boat comes. You wade the dark river slowly, for you gave nothing away.' });
    list.push({ art: 'chitragupta', bg: 'pitriloka', kicker: 'Keeper of the record', title: 'Chitragupta reads your life', record: true });
    list.push({ art: 'yama', bg: 'pitriloka', kicker: 'Lord of dharma', title: 'Yama’s verdict', text: { svarga: '“Your punya is great. Go and enjoy its fruit in heaven, until it is spent.”', naraka: '“Your deeds lead downward. Go where they lead, and be purified.”', bhur: '“You lived by action and desire. Return to the world of action, and act again.”' }[end] });
  }
  // Phase F: what was given away is read out too: the vow of arpana, the siddhis laid down
  // (after the messengers of the light; before Yama's verdict on the southern road)
  const south = !['vaikuntha', 'grace', 'brahmaloka'].includes(end) && !chariot;
  if (L.tags.arpana || L.tags.renounced) list.splice(south ? list.length - 1 : list.length, 0, { art: 'chitragupta', bg: south ? 'pitriloka' : end === 'brahmaloka' ? 'satya' : chariot ? 'svar' : 'vaikuntha', kicker: 'What was given away',
    title: L.tags.renounced && L.tags.arpana ? 'The fruit, and the powers, were the Lord’s' : L.tags.renounced ? 'The siddhis were laid down' : 'The fruit was offered',
    text: `${L.tags.arpana ? 'From the day of your vow, the fruit of what you did was offered to the Lord. It is not written to your account: there is no heaven to buy with it. ' : ''}${L.tags.renounced ? 'You held the eight siddhis, and laid them down at Vishnu’s feet. Chitragupta writes that in gold.' : ''}` });
  if (E.path === 'devayana') list.push({ art: 'surya-deva', bg: 'satya', kicker: 'Devayana · the bright path', title: 'By fire, day and the sun', text: 'The soul rises through the light of fire, the day and the northern course of the sun, to Brahma’s world (Gita 8.24).' });
  if (E.path === 'pitriyana' && !chariot) list.push({ art: 'chandra-deva', bg: 'svar', kicker: 'Pitriyana · the smoky path', title: 'By smoke, night and the moon', text: 'The soul rises through smoke, the night and the southern course of the sun, and reaches the light of the moon (Gita 8.25).' });

  // Yama's verdict, where a skip lands (or the last scene, on a road with no verdict spoken)
  const verdictAt = Math.max(0, list.findIndex((x) => x.kicker === 'Lord of dharma')) || list.length - 1;
  const scene = (k) => {
    const s = list[k]; if (!s) return ending();
    show(stage, `<div class="jm-card jm-scene">${s.art ? `<img class="jm-art" src="${art(s.art)}" alt="" onerror="this.remove()">` : ''}<div><p class="kicker">${esc(s.kicker)}</p><h2>${esc(s.title)}</h2>
      ${s.text ? `<p class="jm-text">${esc(s.text)}</p>` : ''}${s.record ? `<ul class="jm-record">${notable || '<li>Little was done in this life.</li>'}</ul><p class="jm-text">Punya <b>${L.punya}</b> · papa <b class="pp">${L.papa}</b></p>${bars(L.g)}${J ? '<p class="jm-src">Read from the book kept safe for your account.</p>' : ''}` : ''}
      <div class="row"><button class="btn gold" data-lnext>Go on ›</button>${k < verdictAt ? '<button class="btn" data-lskip>Skip to the verdict</button>' : ''}${listenBtn()}</div></div></div>`, sky(s.bg), 'after');
    stage.querySelector('[data-lnext]').onclick = () => { hush(); scene(k + 1); };
    listenTo(stage);
    const sk = stage.querySelector('[data-lskip]'); if (sk) sk.onclick = () => { hush(); scene(verdictAt); };
    if (s.preta) preta(stage.querySelector('.jm-scene > div'), stage.querySelector('[data-lnext]'));
  };
  // the ten days of pinda: each day's offering forms a part of the body the preta will travel in
  function preta(box, next) {
    const DAYS = ['the head', 'the neck and shoulders', 'the heart', 'the back', 'the navel', 'the hips', 'the thighs', 'the knees and feet', 'the breath', 'hunger and thirst, satisfied at last'];
    const quick = (L.tags.dana || 0) >= 1, ms = matchMedia('(prefers-reduced-motion: reduce)').matches ? 60 : quick ? 380 : 1100;
    const p = document.createElement('div'); p.className = 'jm-preta';
    p.innerHTML = `<p class="jm-src">${quick ? 'You gave in life, and your family’s rites are full and swift.' : 'Little was given in your life, and the rites are slow and thin.'}</p><ol></ol>`;
    box.insertBefore(p, next.closest('.row')); next.hidden = true;
    let d = 0;
    const tick = () => { if (!p.isConnected) return;
      p.querySelector('ol').insertAdjacentHTML('beforeend', `<li>Day ${d + 1}: the pinda forms ${DAYS[d]}</li>`);
      if (++d < DAYS.length) open?.timers.push(setTimeout(tick, ms)); else { p.insertAdjacentHTML('beforeend', '<p class="jm-text">On the eleventh day the preta has a body, and Yama’s messengers come for it.</p>'); next.hidden = false; next.focus({ preventScroll: true }); } };
    tick();
  }
  // (the ashram boon's birth is chosen by birthOf in karma.js, here and on the server)
  const finish = (to = '#/life') => { merit.closeLife(L); soul.close(end, E.returns ? (J?.samskara || samskaraOf(L, end)) : null); location.hash = to; };

  // the life in numbers, beside the soul's best (merit.js): what to beat in the next one
  function lifeSummary() {
    const { stats: st, beats } = merit.summary(L), p = merit.progress();
    const cell = (k, label) => `<li class="${beats.includes(k) ? 'best' : ''}"><b>${st[k] || 0}</b><span>${label}</span>${beats.includes(k) ? '<em>New best</em>' : ''}</li>`;
    return `<div class="life-sum"><p class="kicker">This life in numbers</p><ul>${cell('slays', 'Monsters overcome')}${cell('combo', 'Best combo')}${cell('perfect', 'Perfect dodges')}${cell('darshans', 'Darshans')}${cell('missions', 'Missions')}${cell('age', 'Years lived')}</ul>
      <p class="ls-rank"><span>+${st.merit || 0} merit · ${p.rank.name} <span class="sa">${p.rank.sa}</span></span><i><b style="width:${Math.round(p.f * 100)}%"></b></i><small>${p.next ? `${p.have} / ${p.need} to ${p.next.name}` : 'The highest rank of the road'}</small></p></div>`;
  }

  function ending() {
    // on every road that returns, what was still wanting for Vaikuntha (as the book was read, before a naraka purifies it)
    const held = E.returns ? `<div class="jm-held"><p class="kicker">What held you from Vaikuntha</p>${gateList({ ...L, papa: L.atJudgement?.papa ?? L.papa })}</div>` : '';
    const P0 = L.punya; // (the punya at the verdict: Svarga spends it below, and the card shows what the life earned)
    const nk = end === 'naraka' ? NARAKAS[J?.naraka ?? worstWrong(L)] : null;
    show(stage, `<div class="jm-card jm-end ${E.returns ? 'returns' : 'final'}"><img class="jm-art" src="${art(E.art)}" alt="" onerror="this.remove()"><div>
      <p class="kicker">${esc(E.kicker)}</p><div class="sa">${E.sa}</div><h2>${esc(E.title)}</h2><p class="jm-text">${esc(E.line)}</p>
      ${nk ? `<div class="jm-naraka"><b>${esc(nk.name)} <span class="sa">${nk.sa}</span></b><small>${esc(nk.meaning)}</small><p>${esc(nk.deed)}</p></div>` : ''}
      ${held}${lifeSummary()}<div class="row jm-share"><button class="btn" data-lshare>Share your verdict</button><button class="btn" data-lwa>WhatsApp</button>${listenBtn()}</div><div class="life-after" id="lifeAfter"></div><p class="jm-src">${esc(E.source)}</p></div></div>`, sky(E.sky), E.returns ? 'after' : 'after light');
    const box = stage.querySelector('#lifeAfter');
    listenTo(stage);
    // the verdict as a picture for the share sheet (shareCard.js draws it on the device), or a line for WhatsApp
    const brag = () => t('My life {0} ended in {1}, with {2} punya. Where will yours lead?', { 0: L.n, 1: t(E.title), 2: P0 });
    stage.querySelector('[data-lshare]').onclick = (e) => { const b = e.currentTarget; b.disabled = true;
      import('../game/shareCard.js').then(({ shareCard }) => shareCard({ kicker: t('Life {0} · the verdict', { 0: L.n }), title: t(E.title), sa: E.sa, line: brag(), text: brag(), colors: end === 'naraka' ? ['#ffb59a', '#c2412d'] : ['#ffe7a8', '#f2b544'],
        stats: [[P0, t('punya')], [L.papa, t('papa')], [Math.floor(L.age), t('years')]] })).catch(() => {}).finally(() => { b.disabled = false; }); };
    stage.querySelector('[data-lwa]').onclick = () => window.open(`https://wa.me/?text=${encodeURIComponent(`${brag()} ${location.origin + location.pathname}`)}`, '_blank', 'noopener');
    if (end === 'svarga') svarga(box); else if (end === 'naraka') naraka(box);
    // an ending of no return is a world: the soul walks into it (Phase F), and begins again from there if it wishes
    else if (FINAL(end)) { box.innerHTML = `<p class="jm-samskara">The cycle ends here.</p><div class="row"><button class="btn gold" data-lenter>Enter ${esc(E.title)}</button></div>`;
      box.querySelector('[data-lenter]').addEventListener('click', () => finish('#/life/beyond')); }
    else box.innerHTML = `<div class="row"><button class="btn gold" data-lfin>Be born again</button></div>`;
    box.querySelector('[data-lfin]')?.addEventListener('click', () => finish());
  }
  // Svarga: punya is enjoyed, and spent; what it buys is carried into the next birth (Gita 9.21)
  function svarga(box) {
    const draw = () => {
      box.innerHTML = `<p class="jm-text">You have <b>${L.punya}</b> punya to enjoy. Spend it on boons for your next life; when it is spent, you fall to earth.</p>
        <ul class="life-boons">${BOONS.map((b) => { const have = soul.soul().boons.includes(b.id); return `<li><b>${b.name}</b><span>${b.text}</span><button class="btn" data-lboon="${b.id}" ${have || L.punya < b.cost ? 'disabled' : ''}>${have ? 'Yours' : `${b.cost} punya`}</button></li>`; }).join('')}</ul>
        <div class="row"><button class="btn gold" data-lfin>${L.punya ? 'Let the rest be spent, and fall' : 'Your punya is spent: fall to earth'}</button></div>`;
      box.querySelectorAll('[data-lboon]').forEach((b) => b.addEventListener('click', () => { const B = BOONS.find((x) => x.id === b.dataset.lboon); soul.spend(B.cost); soul.addBoon(B.id); draw(); }));
      box.querySelector('[data-lfin]').addEventListener('click', () => { soul.spend(L.punya); finish(); });
    };
    draw();
  }
  // a naraka: the stay lasts until the papa is purified; hold to endure it
  function naraka(box) {
    box.innerHTML = `<p class="jm-text">Papa <b class="pp" id="lifePapa">${L.papa}</b>. Endure, and it is purified. Hold the button.</p><div class="row"><button class="btn gold" data-lendure>Endure (hold)</button></div>`;
    const b = box.querySelector('[data-lendure]'); let timer = null;
    const stop = () => { clearInterval(timer); timer = null; };
    const start = () => { if (timer) return; timer = setInterval(() => {
      // the page was left while holding: the endurance stops with it
      if (!box.isConnected) { stop(); return; }
      soul.purify(1); const p = box.querySelector('#lifePapa'); if (p) p.textContent = L.papa;
      if (!L.papa) { stop(); box.innerHTML = '<p class="jm-samskara">The papa is purified. The soul goes on to be born again.</p><div class="row"><button class="btn gold" data-lfin>Be born again</button></div>'; const f = box.querySelector('[data-lfin]'); f.addEventListener('click', () => finish()); f.focus({ preventScroll: true }); } }, 160); };
    // (held by a finger: no scrolling, and no long-press menu, takes the hold away)
    b.style.touchAction = 'none'; b.style.webkitTouchCallout = 'none'; b.style.userSelect = 'none'; b.addEventListener('contextmenu', (e) => e.preventDefault());
    b.addEventListener('pointerdown', start);
    ['pointerup', 'pointerleave', 'pointercancel'].forEach((k) => b.addEventListener(k, stop));
    // held from the keyboard too: Space or Enter held down endures, released stops
    const holdKey = (e) => /^(?: |Enter)$/.test(e.key); // (a regex, so the i18n key reader does not take the key names for text)
    b.addEventListener('keydown', (e) => { if (holdKey(e)) { e.preventDefault(); start(); } });
    b.addEventListener('keyup', (e) => { if (holdKey(e)) stop(); });
    b.addEventListener('blur', stop);
    if (open) open.off = stop;
  }
  scene(0);
}
