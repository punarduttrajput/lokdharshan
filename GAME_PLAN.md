# Lokdharshan: one game, one story — the redesign plan

**Status:** approved with the recommended answers (section 7): Supabase with guest play first; monsters dissolve into
light; the library becomes the in-game codex; the eight siddhis with garima; free CC0 models first; the current game
stays playable until Phase A is ready. While Phase A is built, the new life runs at `#/life`; when it is ready it
becomes the landing page and the old menus go.

**Phase A is done** (code in `js/life/`). The landing page is the janma over the Brahmanda, with a first-birth scene;
a life in Bhurloka has prana, hunger, age and the four stages, day and night, six missions, life events from the
Puranas, eight kinds of creature, rakshasas and bhutas, strike and dodge, and four deaths (a monster's blow, a naga's
bite, hunger, old age); Yama's court reads the real ledger; Svarga boons, naraka purification and rebirth with
samskaras follow. The header shows only *Your life* and *About*; the library, worlds, Lila, Prashna, cards and the
Janma questionnaire are off the menus (their pages still open by address, for the codex). Not in Phase A, as
planned for later: the new places (ghat, forest ashram, cremation ground) beyond today's Bhurloka stations, the block
move, the preta scene, and Hindi and Tamil for the text inside a life (the landing page is translated).

**Phase B is done** (`js/life/siddhi.js`). Tapas is kept at Shiva's shrine (the forest ashram is not built yet):
sitting still gathers tapas and tejas, and a monster on the hunt breaks it. Laghima (15 tapas), garima (35), anima
(60) and mahima (90) come in turn, keys 1–4, each costing tejas. Laghima runs fast, walks on water and lets blows
pass; garima takes a blow and stuns the striker; anima hides you from monsters; mahima throws back every monster
near. Five missions: tapas, and one for each siddhi. A siddhi used with no monster near (and, for laghima, no
water) is used for show: +2 papa, pride grows and Mada with it, and from pride 3 tapas and tejas come at half
speed. Half of a life's tapas carries into the next birth.

**Phase C is done and live** (`supabase/`, `js/life/cloud.js`; setup in `supabase/README.md`). Guest
play is unchanged. With a project named in `js/config.js`, a player signs in by email link from the landing page.
Signing in sends their save, and each life's acts into an append-only `karma_events` table. Row security keeps every
player to their own rows, and the browser cannot write a verdict or alter an event. The `judge` function replays a
life's events by the game's own rules (`js/life/judge.js`, which the server imports) and gives the verdict. Repeats,
forged choices and impossible offers count for nothing. The `birth` function chooses the next birth from the judged
samskara, the soul's practice and the boons the judged punya pays for. Offline, the browser decides as before and
sends the acts later. A guest's soul becomes the account's on first sign-in. The `missions` table is left out:
missions travel in the save. Tests: `node tests/judge.test.mjs`, `node tests/sync.test.mjs`.

**Phase D is done, except Hindi and Tamil** (`js/life/sites.js`, `astra.js`, `tithi.js`). Four stories have their
own places in Bhurloka, from youth on:
- **Ekachakra's cart:** escort it from the village to Baka's grove through three ambushes. Baka himself is left to
  Bhima.
- **The rishi's fire:** a new altar in the forest. Guard it through a night against rakshasas of Tataka's kind.
- **The yaksha's lake:** a new lake in the terrain. Three of his nine questions; the server checks each answer by
  its index, and drinking first is papa.
- **Gajendra:** from the householder's years, at the same lake. Force fails; calling on Narayana frees him.

Each deed of protection earns an **astra** from the rishi: Agneya, Varuna, then Vayavya (keys 5–7, never loosed with
no monster near). Each day in Bhurloka is a **tithi**, starting from the real one on the day of birth, with three
vows: Ekadashi, Shivaratri and Purnima. An untimely death passes through the **preta** state, through the ten days
of pinda, which go faster for one who gave in life. Svarga has two new boons, full tejas and Agneya remembered. The
dark half of the month wakes a **vetala** at night. **Not yet:** Hindi and Tamil for the text inside a life, the river
ghat and the cremation ground as places, and new animal models (that needs a download).

**Phase E is done, except Hindi and Tamil** (`js/life/siddhi.js`, `live.js`, `sites.js`). The last four of the
eight siddhis are on a second row of keys (Z X C V), from tapas 130 to 280:
- **Prapti:** be at once at any shrine of Bhurloka where darshan was had.
- **Prakamya:** pass through rock and water.
- **Ishitva:** a ring of fire burns monsters that come near.
- **Vashitva:** turns the nearest monster from its rage without a blow. It is recorded as `calm`: +3 punya, or +8
  while protecting, as for a slaying.

A use with no threat, water, rock or sky near counts as for show, as before. The life can now leave Bhurloka and
come back (`L.realm`); its years go on passing:
- **Bhuvarloka:** holding laghima with tapas 130 or more, rise on the wind. A siddha meditates among its beings;
  keep three pishachas off him for his blessing (+20 tapas, full tejas).
- **The bila-svargas:** a cave at a cliff's foot in the west opens with prakamya or anima. Below lie **Sutala**,
  where Bali receives guests with Vishnu at his door, and **Patala**, with the naga city of Bhogavati (stay and
  lose five years; take a jewel and be bitten).

The bila-svargas are still, with no monsters and no day and night grading. The judge knows `calm`, the siddha and
the three new situations, so the `judge` and `birth` functions were redeployed. **Not yet:** Hindi and Tamil; Atala,
Vitala, Talatala and Mahatala as places of their own (the cave passes them by); flight in Bhuvarloka itself.

**Phase F is done, except Hindi and Tamil** (`js/life/karma.js`, `live.js`, `soul.js`). The ways out:
- **Arpana:** from age 24, a vow at Vishnu's shrine to offer the fruit of every deed (Gita 9.27–28). It is bhakti,
  and Svarga is closed to that life: its punya buys no heaven.
- **Renouncing the siddhis:** at Vishnu's shrine, from age 50 or tapas 280, the siddhis can be laid down
  (Bhagavata 11.15.33–35). They are gone for that life, along with the missions that need them. It is a large step
  in bhakti.
- **Visions:** sitting in tapas, at tapas 60, 130 and 225, the yatri sees **Maharloka**, **Janaloka** and
  **Tapoloka** (3.8). Each is jnana, and the next one is shown when the siddhis are gone.
- **Vaikuntha** at the name of Narayana is now open to a life of bhakti, arpana or renouncing. Its court has a
  scene for what was given away. **Satyaloka** (Brahmaloka) is unchanged: sattva, jnana, and the Self at the end.
- **After moksha:** the court ends with "The cycle ends here" and a walk in Vaikuntha or Satyaloka
  (`#/life/beyond`), where no life runs. The janma page keeps the record of each liberation and offers the walk
  again, or a new cycle: a new soul (life 1, no samskara or practice, asked of the server as `fresh`). The record
  and the endings seen are kept.

The judge counts `arpana`, `renounce` and `vision` once each, and knows only the three vision names; both functions
were redeployed (version 4). **Not yet:** Hindi and Tamil; walking the visions' worlds themselves.

**Hindi and Tamil inside a life are done, as drafts** (`js/i18n/life.hi.js`, `life.ta.js`). This is the part that
Phases D, E and F left out. About a thousand strings are covered in each language:
- missions, life events and their choices, toasts, the HUD, the siddhis and astras, the court and the endings;
- the names of devatas, worlds, inner enemies and narakas, and the titles of the places a life walks.

The life's code stays in English, and the server's copy of the rules is untouched. The page is translated as it
is drawn (`watchText` and `tx` in `js/i18n/index.js`):
- Each text node is looked up by its English text.
- Text made at run time ("You protected the village from a rakshasa") is found through a pattern with holes
  (`You protected {0} from a {1}`), and the names in the holes are translated too.

`tools/i18n-keys.mjs` lists the strings from the code, and `tests/i18n.test.mjs` checks that each has an entry in
both languages that keeps its holes. A new string in a life's code fails that test until it has its two entries.
Both files were written without a native speaker and **need review** before they are final. **Not yet:** the
places' long descriptions (the explorer's content, English everywhere for now) and the site's top bar.

**Play-test fixes (2026-12-13).** A first-time player's play-through found thirteen problems. All are fixed:
- **The first fight.** A life now begins at 5 (`AGE0`), and no monster hunts the yatri until 8 (`SAFE_AGE`, the
  age of upanayana). The village raid waits until then too. The first hunt of a life says how a fight goes. The
  Dodge button pulses in the moment a dodge works, and Strike glows while the monster reels. The nearest monster's
  remaining blows show as pips. A strike pushes a monster back a step, not out of reach.
- **The screen.** The world pauses while the missions or a place's story is open, and the place strip steps aside.
  Toasts stack instead of covering each other. On a phone the strip and toasts sit below the HUD.
- **Walking.** Go › is held, not lost, when an inner enemy, an event, an open card or a hunt interrupts it, and goes
  on by itself afterwards. The guide names the place being walked to, and leads a hungry yatri home to the village.
  A life taken up again starts where it was left.
- **Choices.** The options of an event come in a new order each time. The soul remembers the stories it has met
  (`S.met`), and a new life prefers the ones met least. Three childhood stories were added (Nachiketa, Aruni,
  Upamanyu). The last thought can only be one the life practised: the Lord's name needs bhakti or darshan of
  Vishnu, and the Self needs tapas or jnana. A young life thinks of its parents, not its children.
- **Birth.** Each leaning has three birthplaces, and a soul that carries nothing yet may be born into any of them.
- **The court** has "Skip to the verdict".
- **Tapas** shows a bar toward the next siddhi while sitting. The birth card says how much tapas is carried over.
- **Smaller fixes.** The first page is shorter. The title screen scrolls on short windows, so Language is always
  reachable. "You came to Entering Bhurloka" now reads "You came to Bhurloka". The account button is translated.
The functions were redeployed (version 5).

**The seeker's road (2026-12-19)** (`js/life/merit.js`, `fx.js`). A play-test found the life slow and quiet. This
adds a layer of play on top of it. None of it is karma: nothing here is written in the book, sent to the judge or
able to change a verdict.
- **The feel of a fight.** A strike that lands shows its damage, shakes the screen and holds the monsters still for a
  moment. Strikes in a row build a combo. A dodge at the last moment of a wind-up is a *perfect dodge*: the monsters
  slow down and the next strike lands as hard as on an open monster.
- **Monsters keep coming.** From age 8, monsters come out of the forest at the edge of sight, more of them and more
  often as the life goes on, up to seven at a time. The judge's per-year caps still bound the punya they can give.
- **Merit and ranks.** Merit comes from punya, slayings, combos, perfect dodges, missions, goals and years lived, and
  it carries across lives and new cycles. There are ten ranks, from Sadhaka to Brahmarshi. Each brings a small perk
  that is not karma: more prana, quicker strikes and dodges, a longer perfect-dodge window, faster healing.
- **The sankalpa.** Three goals each day, the same all day. Once all three are kept, a harder three follow.
- **Banners** mark a new rank, a siddhi, a mission or a goal. A life's end shows **this life in numbers** against
  the soul's best, and the janma card shows the rank and the day's goals.
- **Pacing.** "Be born" on the title screen goes straight to the birth. The first story of a life waits about a
  minute.

**The gamedev-skills redesign passes (2026-12-19).** Six passes, each following a skill from
gamedev-skills/awesome-gamedev-agent-skills. The engine, the story and the saves are kept, as game-loop asks for an
existing game.
- **game-loop.** Lost progress is fixed first: a life pauses with P or Esc, or when the window loses focus or the page
  is hidden. The pause is a modal that keeps focus inside it.
- **game-feel.** Moments come in tiers (`TIERS` in `fx.js`): small, medium and large.
  - The camera gets trauma: its shake is trauma², built from summed sines and decaying in real time. It is laid on the
    camera only for the frame's render (`lokaWorld.js`).
  - Hit-stop has one owner: 0.05 s for a blow and 0.12 s for a kill or a crit.
  - A struck monster squashes and comes back with an ease-out-back.
  - The pause sets the shake strength and can reduce flashing. Reduced motion starts the shake at 0.
- **level-design.** The first fight of a soul is taught where failing costs little: one bhuta, with a two-step lesson
  line, while every other monster waits. After that, pacing is a sawtooth: a rest after each fight is won, and
  spikes at night.
- **rpg.** `tests/balance.test.mjs` checks the numbers against targets:
  - Strikes to overcome a monster and blows the yatri survives, by role (`js/life/kinds.js`).
  - Minutes to each rank: 3–6 minutes for each of the first five, rising to an hour, at an estimated
    `MERIT_PER_MINUTE`. Measure that estimate and retune it.
  - Perks only ever grow.
- **game-ui-ux.** HUD text is larger, and larger again above 1600 px. Contrast is raised, and the pause is a modal.
- **camera-systems.** The swing behind the yatri uses 1 − e^(−rate·dt), so it is the same at any frame rate.
- **web-game-playtest.** Play with real keys at 1024×600, phone portrait and phone landscape. It found that a strike
  missed a monster standing on the yatri, which is now fixed.

**Birth, seasons and the beings (2026-12-19).**
- **A birth.** A new life is first seen being born (`js/scene/birth.js`): a seed of light spirals down from above,
  a lotus of light opens, a pillar of light stands, petals scatter, the conch and the bell sound, and the yatri rises
  out of the light. The camera moves from overhead to behind the yatri on the birth's own clock, so the slow first
  frames of a world cannot put it out of step. A tap or key skips it; with reduced motion it is not shown.
- **The six ritus and the climates.** Each day of a life is one season (`js/scene/weather.js`), announced by a
  banner; a life is born in Vasanta. Only rain and snow fall, and where depends on the land's climate zones,
  one to each quarter round Meru and one for its heights (laid out in `js/scene/realWorlds.js`, blending at their
  borders):
  - Bharata, the monsoon south: dry until Varsha drenches it.
  - Bhadrashva, the rain-forest east: rain in almost every season; deep green ground.
  - Ketumala, the dry west: a little rain in Varsha only; straw-coloured grass, bare earth and sand.
  - Uttarakuru, the cold north: rain in the warm months, snow in Hemanta and Shishira; frosted grass, a low snow
    line and drifts.
  - Ilavrita, Meru's heights: snow in every season but Grishma.
  - Himavan, the Himalaya across the south between Bharata and Meru, with Kailasa standing alone north of it: snow
    in every season, white from low down even on steep faces (Kailasa's banded with dark rock).
  Walking into a zone names it in a toast.
- **Where the devatas stand** (`js/data/worlds.js` LAYOUT and ORDER): where the texts put them. The yatra climbs
  from the southern shore to Vishnu as Nara-Narayana at Badarikashrama on the Alakananda, with Narada (SB 5.19);
  through the Himalaya by the Ganga's gorge to the foot of Kailasa by Lake Manasa (Shiva's shrine is on its top, up a way that winds round the mountain), with Parvati, Ganesha and Kartikeya,
  Kubera's Alaka lit on the slopes beyond (SB 4.6, 5.17); over Merumandara's saddle to the eight dikpalas at Meru's
  foot, below their cities on its summit (SB 5.16); round the west; and north to Uttarakuru, where Bhumi Devi's
  shrine faces Varaha lifting the Earth from the sea (SB 5.18). Progress is kept by each place's id, so reordering
  the route loses nothing. Rain and snow use one GPU particle draw (300, 1500 or 4000 particles by
  device, fewer in a light shower), thicken the fog, cool the colour grade, set the rain and wind sounds, and heavy
  rain brings soft lightning.
- **The forest and the waterfall.** The wood where a life begins is denser and greener, with flowers and ferns
  along the first stretch of the path (`realWorlds.js`). The Ganga's descent has a visible waterfall, with a pool
  and mist (`js/scene/waterfall.js`).
- **The beings.**
  - The rakshasa has ember eyes that flare as it winds up a blow, and a smouldering glow at its feet
    (Valmiki Ramayana).
  - The bhuta is the pale ash-blue of Shiva's ganas.
  - The yatri wears a rudraksha mala.

## 1. The idea in one paragraph

You are a soul. Every play begins with a **janma**, a birth, on the landing page. You are born into **Bhurloka**,
the world of action, and live a life there: you take on missions, meet creatures, rishis and villagers, face monsters,
and every act is written in **Chitragupta's book** as punya or papa. Your life can end in many ways: a rakshasa's
blow, a snakebite, the river in flood, or old age. However it ends, Yama's messengers lead you to **Yama's court**.
The book is read and the verdict sends you to **Svarga** (until your punya is spent) or to a **naraka** (until your
papa is purified). Then you are born again, carrying your samskaras. Through tapas you gain the **siddhis** (anima,
mahima, laghima and the rest) and use them in fights and missions. Two ways lead out of the cycle for good:
**bhakti**, offering the fruits of every act to the Lord, which ends in Vaikuntha, and **jnana**, knowledge of the
Self, which ends in Satyaloka. Everything else in the game serves this one story.

## 2. What the texts give us (research)

| Game idea | Source |
|---|---|
| Bhurloka is *karma-bhumi*: the only world where new karma is made; every other loka is *bhoga-bhumi*, where it is only spent. | Bhagavata Purana 5.19.21–24 (the devas long for a human birth in Bharata-varsha) |
| Heaven ends when punya is spent: "when their punya is exhausted they enter the mortal world again". | Bhagavad Gita 9.21 |
| Dying while fighting for dharma leads straight to Svarga: "slain, you will attain heaven". | Gita 2.37 |
| The narakas are many, each matched to a deed, and they purify and end. | Bhagavata 5.26 (28 narakas, already in `js/data/worlds.js`) |
| Yama's messengers, the Vaitarani, Chitragupta's record, the preta state after an untimely death and the rites that help. | Garuda Purana, Preta Khanda; Bhagavata 6.1 |
| The last thought decides the next state. | Gita 8.6; Bharata and the deer, Bhagavata 5.8 |
| A yogi who dies before finishing is reborn in a good home and "takes up again the knowledge of the former body". | Gita 6.41–43 (this justifies keeping some progress across lives) |
| Offering the fruits of every act to the Lord frees one from the bonds of both good and bad results. | Gita 9.27–28 (the bhakti way out: punya offered becomes devotion instead of binding) |
| **The eight great siddhis:** anima (become tiny), mahima (become vast), laghima (weightless), prapti (reach anything), prakamya (will unobstructed), ishitva (lordship over the elements), vashitva (control over beings), and kamavasayita (whatever is desired is attained). | Bhagavata 11.15.4–5; Yoga Sutra 3.45. Many later lists put **garima** (become heavy) in place of kamavasayita. |
| Ten lesser siddhis, such as being free of hunger and thirst, hearing and seeing far, moving as fast as the mind, and dying at will. | Bhagavata 11.15.6–7 |
| **Krishna warns** that siddhis are obstacles and a waste of time for one who seeks Him. | Bhagavata 11.15.33 (the cost of using siddhis: they feed mada, pride) |
| Creatures of Bhurloka: villagers, rishis, cows, deer, tigers, elephants, monkeys, snakes, crocodiles; yakshas guarding lakes, gandharvas, apsaras, nagas in the waters; rakshasas in the forests; bhutas, pretas and vetalas at cremation grounds by night; asuras. | Puranas and epics broadly; specific stories below |
| **Mission stories** | Bakasura demanding food from Ekachakra village (Mahabharata, Adi Parva); Tataka disrupting Vishvamitra's yajna (Ramayana, Bala Kanda 24–26); the Yaksha's questions at the lake (Mahabharata, Aranyaka Parva); Gajendra and the crocodile (Bhagavata 8.2–4); Rantideva's guests (Bhagavata 9.21); Hidimba's forest (Adi Parva). The player helps in these places; they never replay a deity's own deed. |

## 3. The one loop

```
Landing page ─► JANMA (birth) ─► BHURLOKA (the life) ─► DEATH ─► YAMA'S COURT ─┬─► SVARGA ──┐
     ▲                                                                       ├─► NARAKA ──┤
     └───────────────────── rebirth, with samskaras ◄──────────────────────────┘            │
                                                                                            │
     ways out, for good:  bhakti ─► VAIKUNTHA      jnana ─► SATYALOKA (Devayana) ◄──────────┘ (when earned)
```

### 3.1 Janma: the landing page
- The landing page *is* the birth. The first time, a short scene: darkness, then a lamp, then a birth. Later, a recap of
  the last verdict, then "Be born again".
- **Where you are born follows your karma.** It is a place and circumstance, never a caste or real social group:
  - a forest ashram, with a guru nearby (strong sattva): tapas starts easier
  - a busy river-port town (rajas): more missions, more temptations
  - a poor village at the forest's edge (tamas or heavy papa): harder start, more monsters near
- **Samskaras** carry over: the guna you leaned to, the enemy you gave in to most (it finds you more often), and some
  siddhi practice (Gita 6.43: you relearn faster, not from zero).

### 3.2 Bhurloka: the life
One big open Bhurloka, built from today's Bhurloka world and grown outward. The other worlds stop being menu choices
and become places the story takes you.
- **Places:** your birth village, a river ghat with a temple, a forest with an ashram, a lake guarded by a yaksha,
  a cremation ground, hills toward Meru, and caves leading down to the bila-svargas.
- **Time:** a day and night cycle. Some creatures come only at night. A life is about 60–90 minutes of play, in four
  stages: *balya, yauvana, grihastha, vanaprastha* (childhood, youth, householder, retreat). Each stage opens
  different missions. Old age ends the life if nothing else does.
- **Health (prana) and strength:** food, rest and healing; hunger if you never share or work.
- **Missions** come from villagers, rishis and creatures, and many are the stories above, for example:
  - Ekachakra village must send food and a person to Bakasura every week: protect them.
  - A rishi's yajna is disrupted every night by Tataka's kind: guard it.
  - A yaksha's lake: answer his questions before you drink (today's Prashna content moves here).
  - An elephant seized by a crocodile in the lake: the only help is to call on the Lord (bhakti, not force).
  - Daily life: feed guests, tend cows, keep a vow, a pilgrimage on Ekadashi (today's daily devata becomes in-world
    festival days by tithi).
- **The six inner enemies stay.** They come between places as now, and also during missions: greed when there is
  treasure, anger when insulted, pride after a victory.

### 3.3 Karma: how punya and papa are decided
Every act becomes an event in Chitragupta's book, and rules turn events into punya, papa and guna shifts. Intent and
circumstance matter, as in the texts:

| Act | Result |
|---|---|
| Protecting the village from a rakshasa | punya, rajas → sattva |
| Killing a deer for sport | papa (the Pranarodha naraka), tamas |
| Killing a creature that attacked you, in defence | nothing |
| Feeding a guest when you have little | punya, sattva; the Vaitarani will be easy |
| Lying to win a reward | papa (Avichi) |
| Using a siddhi to save someone | nothing extra |
| Using a siddhi to show off or get rich | papa and pride (Bhagavata 11.15.33) |
| Offering a mission's reward to the Lord at a temple | the punya becomes **bhakti** instead of being kept |
| Giving way to an inner enemy | papa (as now) |

### 3.4 Death
Ways a life ends: a monster's blow, a snakebite, drowning, a fall, starvation, or old age.
- **Dying while protecting others** (Gita 2.37) goes straight to Svarga with honour, skipping judgement.
- **An untimely death** can leave you a **preta** for a short time at the cremation ground (Garuda Purana). This is a
  short ghost scene where you see your family perform your rites; rites done well shorten it.
- Your **last thought** still matters (Gita 8.6): at death you choose what to hold in mind, as Janma does today.
- **Vaikuntha has five gates** (2026-12-22, `karma.js` `gates`): devotion (bhakti 8), surrender (arpana, or the siddhis laid
  down), service (one kept safe), a clean book (papa below 6), and the Lord’s name at the end. A life heavy with papa
  loses the name. Papa of 6 or more that is over half the punya leads to a naraka. Satyaloka asks four of jnana and two visions.
- **The lures** (`janma.js` stage `lure`, `live.js` `LURES`): seven wrongs that pay at once, each waiting at a place behind a
  button, never coming unbidden. The option tells the gain; the papa is told only once it is written.

### 3.5 Yama's court
The existing Pitriloka world becomes the afterlife hub. You walk the southern road, cross the Vaitarani (by boat if
you gave in life), and stand before Yama. **Chitragupta reads your actual life**: the real events, not a summary.
The verdict:
- **Svarga** (Svarloka world): enjoy it as a reward space where your punya drains over time. Spend it on boons that
  help your next life. When it runs out you fall (Gita 9.21).
- **Naraka:** the one matched to your worst deed. A short purification trial (endurance, penance), symbolic and
  never gory, that clears papa. Then rebirth.
- **Grace:** dying with the Lord's name after a hard life (Ajamila) turns the messengers away.

### 3.6 Siddhis
Earned by **tapas and yoga**: missions from rishis, sitting in meditation at the ashram, keeping vows across lives.
Each siddhi has levels. All use **tejas** (inner energy), which refills slowly.

| Siddhi | In play |
|---|---|
| **Anima** (tiny) | Slip through cracks and ant-hills into hidden places; escape a rakshasa's grip; slip past guards. |
| **Mahima** (vast) | Grow huge for a few seconds: a shockwave that scatters monsters, wade rivers, see far. |
| **Laghima** (weightless) | Leap, glide, walk on water, float up cliffs; later, rise to Bhuvarloka. |
| **Garima** (heavy) | Become immovable: stand against a charge, wind or flood (works against Krodha too). |
| **Prapti** (reach) | Grab things from afar; later, travel instantly between tirthas you have visited. |
| **Prakamya** (unobstructed will) | Pass into earth and water: dive to the nagas, enter the caves to the bila-svargas. |
| **Ishitva** (lordship) | Command fire and wind in a fight. |
| **Vashitva** (mastery of beings) | Calm or turn a creature: a tiger, a crazed elephant, a lesser rakshasa. |

**The cost** (Bhagavata 11.15.33): using siddhis for yourself feeds **mada**. The pride meter grows, and Mada the
enemy comes more often and stronger. Using them to protect others costs only tejas. A bhakta can **renounce** the
siddhis for a large step toward Vaikuntha; that choice is the late-game test.

### 3.7 Fighting
Fights stay fit for all ages, as the inner enemies already are: no blood, and **defeated monsters dissolve into
light**, the way the six enemies do now.
- **Basic moves:** a staff strike, a dodge, a block, and the siddhis.
- **Astras come later** in the life, earned from rishis (a small set: Agneya, Varuna and Vayavya).
- **Creatures behave differently.** Animals flee or defend. Rakshasas hunt at night. Pretas can't be fought, only
  freed by rites.
- **The ocean and the sky** have monsters of their own, fought with a bow from the nauka and the viman (added
  December 2026: [SKY_SEA_MONSTERS_PLAN.md](SKY_SEA_MONSTERS_PLAN.md)).

### 3.8 The other lokas, inside the story

| Loka | How you reach it in the story |
|---|---|
| Pitriloka and the narakas | After every death |
| Svarloka | When the verdict is Svarga |
| Bhuvarloka | With laghima at a high level: siddhas, gandharvas and the winds; sky missions |
| Atala to Patala (the bila-svargas) | With prakamya or anima, through caves: nagas, Maya's cities, Bali in Sutala; late missions |
| Maharloka, Janaloka, Tapoloka | Visions in deep meditation at the ashram, as teachings, not open worlds |
| Satyaloka | The jnana ending (Devayana) |
| Vaikuntha | The bhakti ending |
| Dhruvaloka | A night-sky quest from a rishi: find the pole star (today's Dhruva game, inside the story) |
| Meru | A pilgrimage mission: the pradakshina (today's Meru game, inside the story) |

### 3.9 What is removed or folded in

| Today | In the new game |
|---|---|
| Library pages (lokas, grahas, devatas, Bhu-mandala, cosmic time, about) | **Removed from the menus.** Their text becomes an in-game *Purana* codex that fills as you meet things. |
| Choose-a-world menu, free walking of all 19 worlds | Removed; travel happens through the story (3.8). |
| Free 3D Brahmanda explorer | Kept only as the landing page's background and the birth scene. |
| Prashna quiz | Becomes the yaksha's questions at the lake, and rishis' teachings. |
| Lila: Meru, Dhruva, Brahmanda | Meru and Dhruva become missions; Build the Brahmanda is removed. |
| Janma questionnaire | Replaced by the real life. Its stories become missions. |
| Daily devata and streak | Become festival days by tithi in Bhurloka. |
| Darshan cards | Become part of the codex. |
| Share cards | Kept: share a verdict, a siddhi gained, or moksha. |
| Hindi and Tamil | Kept. All new text goes through `t()`. |

## 4. Backend

**Why we need one:**
- **Accounts:** play on phone and laptop with the same soul.
- **Chitragupta's book kept safe:** the record of every life lives on the server, and the verdict is computed there
  from it.
- **Lives that outlast the browser:** today, clearing site data erases everything.
- **Later:** analytics on where players get stuck, and community features.

**Recommendation: Supabase** (hosted Postgres with sign-in, per-player row security and server functions; free tier to
start). The site stays static on GitHub Pages and talks to Supabase from the browser.
- **Why not Firebase:** Firebase would also work, but an append-only ledger and queries over it fit SQL better.
- **Why not our own server:** it would mean hosting to maintain.

**Data:**

| Table | What it holds |
|---|---|
| `souls` | One per player: name, language, settings, lives count, samskaras, siddhi levels, bhakti, codex. |
| `lives` | One per janma: birth place and circumstance, start and end time, cause of death, last thought, verdict. |
| `karma_events` | **Chitragupta's book.** One row per act, append-only: life, time, type, target, place, punya, papa, guna shift. |
| `missions` | Each soul's progress on each mission. |
| `content` | Missions, creatures and rules stay as JSON files in the repository, versioned with the game. |

**Server functions:**
- `judge(life)`: reads that life's events, applies the rules, and returns the verdict. The browser shows it but
  never decides it.
- `birth(soul)`: picks the birth from the last verdict and samskaras.

**Offline first:** you can play without signing in. Acts are queued in the browser and sent when online, and signing
in later attaches the guest soul to the account. Nothing waits on the network during play.

**Cost:** free tier for development and early players. About $25 a month on Supabase Pro once there are real players.

## 5. Technology
- **Engine: stay on Three.js.** Bhurloka, the terrain, the trees, the sky and the inner enemies are already built on
  it. `lokaWorld.js` (800 lines) and `realWorlds.js` (940 lines) are split into systems: world, player, creatures,
  combat, karma, missions, time, siddhis, UI.
- **Creature movement:** a navigation mesh, using recast-navigation-js for paths. Simple state machines per creature:
  wander, graze, flee, hunt, guard, return.
- **Characters and animation:** today's man and woman models have only idle, walk, run, sit and clap. Combat needs
  strike, block, hit, death, cast and climb.
  - **Option 1:** start with free CC0 packs (Quaternius characters, monsters and animals), which come animated.
  - **Option 2:** for an Indian look (dhoti, sari, rakshasas, a yaksha), commission or generate custom models and
    re-texture them. This is the biggest cost in the whole plan.
- **Phones:** instanced crowds, levels of detail, at most about 12 active creatures, and Low graphics respected.
- **Saves:** a local event queue in IndexedDB, synced to Supabase.

## 6. Phases

| Phase | What ships | Rough effort |
|---|---|---|
| **A. One life** (the vertical slice) | Landing page as janma; Bhurloka with the village, ghat, forest and ashram; day and night; health; 6 missions; 4 creatures (cow, deer, snake, tiger) and 2 monsters (rakshasa, bhuta); basic combat; 4 causes of death; Yama's court reading the real ledger; short Svarga and naraka; rebirth with samskaras. Saves in the browser. The library, Lila and world-select are removed from menus. | 5–7 weeks |
| **B. Siddhis I** | Tapas at the ashram; tejas; anima, mahima, laghima, garima, each used in fights and missions; pride from misuse. | 3 weeks |
| **C. Backend** | Supabase sign-in, the ledger synced, the verdict judged on the server, birth chosen on the server, guest-to-account. | 2 weeks |
| **D. The wider life** | Bakasura, Tataka, the yaksha's lake, Gajendra; festivals by tithi; astras; the preta state; Svarga's boons; more creatures; Hindi and Tamil for all of it. | 6–8 weeks |
| **E. Siddhis II and the other lokas** | Prapti, prakamya, ishitva, vashitva; Bhuvarloka sky missions; the caves to the bila-svargas. | 5–6 weeks |
| **F. The ways out** | Offering fruits as bhakti; renouncing the siddhis; the Vaikuntha and Satyaloka endings; starting again after moksha. | 2–3 weeks |

**About 6 months in all.** Phase A is the one that proves the idea. It should be played and judged before the rest.

## 7. Decisions needed before Phase A
1. **Backend:** Supabase, as recommended, or something else? Sign-in required, or guest play first?
2. **Fighting:** monsters dissolve into light, with no blood, so the game stays fit for children. Agreed?
3. **The library:** removed entirely, or kept as the in-game Purana codex? (Codex recommended.)
4. **Which eight siddhis:** the popular list with garima, or the Bhagavata list with kamavasayita?
5. **Art:** start with free CC0 models (fast, generic look), or budget for custom Indian-styled characters and
   monsters?
6. **The current game:** keep it playable at its present address until Phase A is ready, or replace it as we go?
