# Lokdharshan roadmap: suggestions from the playtest

The playtest of December 2026 (a fresh yatra on desktop and phone) found ten problems. All of them are fixed: place labels, the
compass and diya trail, the hidden site menu inside worlds, the enemy panel, enemies no longer passed on autopilot, resuming
where you left off, the world select screen, the phone layout, Lila's Meru, and better quiz options.

This file plans the seven suggestions that came with it (phases 1 to 4), and the cycle of the lokas (phase 5). They are
ordered by value for effort; each phase stands on its own and can ship by itself.

---

## Phase 1: first two minutes (small, highest value). **Done**

Both items shipped:
- **Narada's guide** is `js/game/tutorial.js`. It has four steps: walk, follow the diyas or press E, Read, and a word
  on the enemies. Lines are spoken when sound is on.
- **The Graphics setting** is `js/scene/gfx.js`, on the title screen. Low gives pixel ratio 1, no shadows, no bloom
  and the lighter scenery. Auto uses the lighter scenery on phones, and if a world still runs under 30 fps at pixel
  ratio 1, it drops shadows and bloom as it runs.

Not done from the original plan: halving instance counts further on Low beyond the existing lighter scenery, and
skipping the HDR environment map. Revisit after measuring on a real low-end phone.

### 1. Narada's welcome: a guided first walk
**Why:** a new player still has to discover WASD, the compass and the Read button on their own.
**What:**
- On the first visit to Bhurloka only, Narada (a statue built with the shared statue maker, or a portrait card) greets the
  yatri at the gate with three short steps, each waiting for the player to do it:
  1. "Walk with W A S D or the stick." Done once they have moved 5 m.
  2. "Follow the diyas, or press E to walk to the next place." Done on reaching Bhumi Devi.
  3. "Read to learn more about each place." Done when the strip's Read is pressed, or after 20 s.
- Each step is shown in the compass bar's place, then the compass returns.
- It can be skipped and is remembered in localStorage (`lokdharshan.tutorial`).
- Narration on by default only during the tutorial.

**Files:** `js/main.js` (mountWorld), new `js/game/tutorial.js`, `css/styles.css`.
**Effort:** about 1 day.

### 2. Low graphics mode
**Why:** many players are on budget Android phones; Bhurloka takes about 5 s to settle and runs warm.
**What:**
- A **Graphics: Auto / Low / High** setting on the title screen, next to Sound and Narration (`lokdharshan.gfx`).
- *Low* means: pixel ratio 1, no shadows, half the trees and grass instances, no bloom, a shorter far plane and denser
  fog, and the photographed sky without the HDR environment map.
- *Auto* starts on High and drops to Low if the adaptive-resolution probe (already in `lokaWorld.js`) still measures under
  30 fps at pixel ratio 1.

**Files:** `js/views/titleView.js`, `js/scene/lokaWorld.js`, `js/scene/realWorlds.js` (instance counts, env map).
**Effort:** 1 to 2 days, mostly checking each world kind on a low-end device.

---

## Phase 2: reasons to come back. **Done**

All three items shipped:
- **Daily darshan** is `js/game/panchanga.js`. It computes the tithi at 6am and the amanta month (Lahiri, sidereal),
  then picks the day's devata: Navaratri gives the three Devis, then Ekadashi gives Vishnu, Shivaratri and Pradosha give
  Shiva, Chaturthi gives Ganesha, Shukla Shashthi gives Kartikeya, Purnima gives Chandra, Amavasya gives Yama. On other
  days Sunday gives Surya and Monday gives Shiva, and the rest rotate. Checked against real festival dates for 2024-26.
  The first darshan of that devata each day gives **+10 punya** instead of double, so it can't be farmed. The title
  HUD shows it as a "Today" card.
- **The streak** counts days with any punya gained. It shows as a flame on the title HUD only while above zero, with
  no penalty messages.
- **Darshan cards** are at `#/cards`. All 33 devatas appear, and unmet ones show as silhouettes with the world they
  dwell in. A met card flips to show a line about them, the sources, and where and when you met.

### 3. Daily darshan, tied to the Hindu calendar
**Why:** a small daily goal brings players back, and festivals are when Indian players think of these stories.
**What:**
- Each day one devata is *featured*: their darshan that day gives double punya, shown on the title screen
  ("Today: Vishnu, Ekadashi").
- The featured devata follows the calendar where it can: Ekadashi gives Vishnu, Pradosha and Shivaratri give Shiva,
  both Chaturthis (Vinayaka and Sankashti) give Ganesha, Purnima gives Satyanarayana or Chandra, Amavasya gives the Pitris
  (Pitriloka), Navaratri gives the Devis, and Saturday gives Shani or Hanuman. Other days rotate through all devatas.
- Tithi is computed in the browser from the Sun and Moon longitudes. A simple algorithm, accurate to the day for
  1900 to 2100, needs no server.
- A **streak** counts consecutive days with at least one darshan or station. It shows as a small flame on the title HUD,
  never as a penalty (no "you lost your streak" messages).

**Files:** new `js/game/panchanga.js` (tithi), `js/game/yatra.js` (featured bonus, streak in the save), `js/views/titleView.js`.
**Effort:** 2 days, including checking the tithi calculation against a published panchanga for a few months.

### 4. Devata cards: a collection
**Why:** collecting is a strong motivator, and the darshans are already recorded.
**What:**
- Each darshan on a walk unlocks a **card**: the devata's art (`img/devatas/art`), name in Devanagari, their emblem,
  one line of who they are, and where you met them.
- A gallery (`#/cards`) shows owned cards bright and missing ones as outlines, with "Dwells in Svarloka" as the hint.
- Each card flips for a short story and its source (Purana and chapter).
- It replaces the current seal grid on the Yatra page, so the data model is unchanged.

**Files:** new `js/views/cardsView.js`, `css/styles.css`, link from the title menu and the world select.
**Effort:** 1 to 2 days, plus art for devatas who don't have it yet.

---

## Phase 3: reach. **Done (translations are drafts)**

Both items shipped:
- **Hindi and Tamil** live in `js/i18n/`: `index.js` (`t()`, the language setting, Noto fonts loaded only when chosen,
  the speech voice) and `hi.js` / `ta.js`, keyed by the English text so a missing string stays English. The title
  screen has a **Language** setting (English, हिन्दी, தமிழ்). Translated: the title screen, the top bar, the world
  select, the overlay inside a world (compass, counters, hints, Read), the six enemies' names, instructions and
  notes, Narada's guide (spoken in hi-IN or ta-IN where the device has that voice, otherwise silent), the toasts,
  the share cards, the cards page and the day's devata with its tithi and month. About 200 strings each.
  **Not yet translated:** station texts, devata and loka pages, the Yatra page, Prashna and Lila (step 2 of the plan).
  **Both dictionaries are drafts written without a native speaker; they need review before they are final.**
  Tamil reviewers: the months are the lunar amanta months, transliterated, not the Tamil solar months.
- **Share cards** are `js/game/shareCard.js`: a 1080×1350 image drawn on the device, offered from the toast on rising
  to a loka, completing a world, or dissolving the last of the six enemies, and from **Share your yatra** on the
  Yatra page. It uses the system share sheet where files can be shared and downloads the PNG otherwise. Cards follow
  the chosen language.

### 5. Hindi and Tamil: subtitles first, then voice
**Why:** most Indian players are more at home in their own language. The Devanagari names are already there.
**What:**
1. **Interface strings** move into `js/i18n/{en,hi,ta}.js`, chosen with a language setting on the title screen.
   This covers about 150 strings: menus, HUD, compass, enemy panels and toasts.
2. **Content** (station titles, one-line summaries, enemy instructions) goes in the same files, about 600 short strings.
   Long reading pages stay English at first and are marked as such.
3. **Narration** uses the browser's speech voices in the chosen language when available (`hi-IN` and `ta-IN` exist on
   Android and Windows). Recorded voice-over can come later if the project has a budget for voice artists.

Translations need a native speaker's review before they ship. Machine translation is fine for a draft only.

**Files:** new `js/i18n/`, nearly every view (text calls go through `t()`), `js/main.js` (narration voice).
**Effort:** 3 to 4 days of engineering, plus translation and review time.

### 6. Shareable rank cards
**Why:** players in India share achievements on WhatsApp and Instagram, which is how a game like this travels.
**What:**
- On rising to a new loka, completing a world, or dissolving all six enemies, the toast offers **Share**.
- Share draws a 1080×1350 image on a canvas: the loka's colours and name in both scripts, the yatri's punya, worlds
  walked and darshans, the egg emblem and the site address.
- It opens the system share sheet with `navigator.share({ files })` where supported (Android Chrome, iOS Safari) and
  downloads the image otherwise.
- Nothing is uploaded; the image is made on the device.

**Files:** new `js/game/shareCard.js`, `js/game/yatra.js` (toast button).
**Effort:** 1 day.

---

## Phase 4: art consistency. **Done**

The recommendation below was followed: (b) for the diagram scenes, and (a) for Meru's circuit only.
- **One family for the diagram scenes** (Dhruva darshan, Build the Brahmanda, and the Brahmanda itself): a shared
  title card (`js/views/titleCard.js`) opens each one, with gold rules, the display face, the Devanagari name and one
  line. The scene's labels step back while it shows. The line work is one gold (`LINE` / `LINE_DIM` in
  `js/scene/lila.js`) where it was a mix of blue and white. Dhruva has a gold horizon with the four quarters, and
  the Brahmanda game draws the egg's equator and meridians.
- **Meru pradakshina is now drawn like the walks:** Bhurloka's photographed evening sky and its HDR light, real
  shadows, the walks' tree, pine, bush and flower models (instanced) beyond the circuit and on the four buttresses,
  a trodden earth path edged in gold, rivers that mirror the sky, and Meru as true reflecting gold. On Low graphics
  it has fewer plants and no shadows. If the sky or models cannot load, the plain colour and the simple trees stay.

### 7. One look across every 3D scene
The walks are now photographic (textured terrain, real tree models, photographed skies). Lila's Meru was moved toward
them in this round (terrain textures, carved gold, proper trees), but Lila's other two journeys and the Brahmanda are still
stylised. Two ways forward:
- **(a) Make Lila photographic too.** Reuse `realWorlds.js` helpers (terrain textures, `modelBeds`, `photoSky`) in
  `js/scene/lila.js`: a daylit Ilavrita for the circuit, and a real night sky photograph for Dhruva darshan.
  About 3 days.
- **(b) Embrace two styles on purpose.** Keep Lila and the Brahmanda as a luminous "cosmic diagram" style, and make
  that difference read as a choice: the same gold line work, the same fonts and a short title card. About 1 day.

**Recommendation:** (b) now, since it's cheap and coherent, and (a) for the circuit of Meru only, as the one Lila journey
set on the ground.

---

## Phase 5: the cycle of the lokas (karma, rebirth, liberation). **Done**

All three items shipped:
- **Janma** is `#/janma` (`js/game/janma.js`, situations and endings in `js/data/janma.js`), on the title menu and the
  Yatra tabs. A life is 9 situations drawn by stage from 15 (childhood 1, youth 2, householder 4, old age 2), each
  from a named story with its source, then the last thought (Gita 8.6). The verdict follows the gunas, bhakti and
  jnana, and the last thought, to six endings: Vaikuntha (no return), Satyaloka by the Devayana (krama-mukti),
  Svarloka by the Pitriyana, the one naraka matched to the worst deed, straight back to Bhurloka, and grace (Ajamila).
  After death come short illustrated scenes: Yama's messengers, the Vaitarani (a boat for a life of giving), Chitragupta
  reading the life back, Yama's verdict, and the road taken. Souls on the bright path skip Yama's court. Each
  returning ending carries a samskara into the next birth: the guna the life leaned to, and the enemy given way to
  most, marked on its options as "an old habit pulls this way". Janma keeps its own save; the first time each ending
  is reached it adds 15 punya to the yatra.
  **Different from the plan:** the death journey is illustrated scenes over the loka skies and devata art, not a 3D
  walk; endings give punya but no darshan card. The Janma text is English only.
- **Papa:** being struck by Krodha, walking into Moha's false form, pushing against Mada, or turning away from an
  enemy undissolved writes 1 papa, at most 2 in one meeting. It never touches punya. The world counter shows it, the
  Yatra page has **Chitragupta's book** with both columns and what was given way to, and each naraka pit opened in
  Pitriloka purifies 2.
- **Vaikuntha** opens by bhakti: darshan on the walks of Vishnu, Vamana, Ananta Shesha and Dhruva, and all six enemies
  overcome. The locked page quotes Gita 8.16 and lists each with a button to the world where they are met. A world
  once walked now always stays open, so no existing save loses Vaikuntha.

Not from the playtest: this phase comes from research into how the Puranas describe a soul's movement through the
lokas. The game already has punya, the ascent, Pitriloka and the narakas, the six enemies, and Vaikuntha opening last.
What it lacks is the **cycle**: punya only ever goes up, and nothing is ever lived out or returned from.

### What the texts say (the design rests on this)
- **Punya and papa both bind.** Punya leads up to the heavens, papa down to the narakas, and **both run out**, after
  which the soul is born again. *"Having enjoyed the vast world of heaven, when their punya is spent they enter the
  mortal world again"* (Bhagavad Gita 9.21). *"From the world of Brahma down, all worlds are places of return; one
  who reaches Me is not born again"* (Gita 8.16).
- **Vaikuntha is not earned with punya.** It is outside the system, reached by bhakti, knowledge or grace, and it is
  the one destination with no return. There are three ways to go: **up, down, or out.**
- **The journey after death:** Yama's messengers lead the soul down the southern road, across the **Vaitarani**
  (easy for those who gave in charity), to Yama's court, where **Chitragupta** reads the record (Garuda Purana).
- **The narakas purify and they end.** The Bhagavata Purana (5.26) names 28, each matched to a particular wrong.
- **The gunas shape where a soul goes and the birth that follows:** *"those in sattva rise, those in rajas stay in the
  middle, those in tamas go down"* (Gita 14.18).
- **Two roads** (Gita 8.24–26; Chandogya Upanishad 5.10): the **Pitriyana** (smoke, night, the moon) leads back to
  birth; the **Devayana** (fire, day, the sun) leads to Brahmaloka and, at the end of Brahma's life, to liberation
  (krama-mukti).
- **Only Bhurloka is karma-bhumi**, where new karma is made. Every other loka is bhoga-bhumi, where karma is only
  spent. So the cycle can be broken only from a human birth.
- **Stories that fit the mechanics:** Ajamila (Bhagavata 6.1–2: one cry of "Narayana" at death and Vishnu's messengers
  stop Yama's: grace outweighs the record), Nachiketa at Yama's door (Katha Upanishad), and Yudhishthira's glimpse of
  naraka for his single half-truth (Mahabharata, Svargarohana Parva).
- **Atala to Patala are not hells:** the Bhagavata (5.24) calls them *bila-svarga*, underground paradises. The game
  already treats them that way; keep it.

### 8. Janma: one lifetime as a game (the main item)
**Why:** it brings the whole loka system to life. Bhurloka becomes where karma is made, the other lokas where it is
spent, and Vaikuntha the way out. It also gives the game a loop worth replaying.
**What:**
- A new mode (`#/janma`, reached from the title screen and Lila) in which the yatri **lives one human life** as about
  a dozen short choices drawn from Puranic situations: a guest at the door, a chance to lie, a quarrel, a vow, a
  pilgrimage, a parent in old age.
- The six enemies from the walks appear as the temptations. Each choice moves three **guna** meters (sattva, rajas,
  tamas) and the record of deeds.
- **Death and judgement:** a short 3D walk down the southern road and across the Vaitarani (the ferry comes faster
  for a life of giving), to Yama and **Chitragupta**, who reads the life back in a few lines.
- **The verdict sends the soul into a world that already exists:**
  - mostly sattva: Svarga, then the **Devayana** to the higher lokas
  - mostly tamas: the one naraka matched to the worst deed (from Bhagavata 5.26), briefly and symbolically, then on
  - in between: the **Pitriyana**, by way of the moon, straight back to Bhurloka
- **Rebirth:** the next life starts with one or two *samskaras* carried over from the last (for example, a habit of
  anger makes the next quarrel harder).
- **The way out:** a life built on bhakti and knowledge ends in **Vaikuntha**, the one ending with no return. A
  separate ending through the Devayana and Brahmaloka shows krama-mukti.
- **Grace (Ajamila):** once in a life, remembering the Lord's name at death can stop Yama's messengers, whatever
  the record says, so the mode never becomes pure arithmetic.
- The main yatra and its punya are untouched. Janma has its own save and gives a little punya and a darshan card for
  each ending reached.

**Files:** new `js/game/janma.js` (the life, the gunas, the verdict), new `js/data/janma.js` (the choices and their
sources), new `js/views/janmaView.js`, a short scene in `js/scene/lila.js` or a lightweight one of its own for the
southern road and the court, `js/views/titleView.js` (entry), `js/i18n/` (new strings).
**Effort:** about 1 to 2 weeks. Writing the choices and checking each against its source is half of it.

### 9. Papa alongside punya
**Why:** the record should hold both, as Chitragupta's book does, and the narakas need a purpose in the main game.
**What:**
- Being struck by an enemy on a walk adds a little **papa** instead of nothing. It never lowers punya or rank.
- The Yatra page shows both columns, like Chitragupta's book.
- Walking **Pitriloka and the narakas** clears papa. They purify rather than punish, which fits their current design
  of earning nothing.
- Janma uses the same papa, so the two modes speak the same language.

**Files:** `js/game/yatra.js` (papa in the save, clearing it, the Yatra page), `js/scene/ripu.js` (being struck),
`js/main.js` (the narakas).
**Effort:** 1 to 2 days.

### 10. Vaikuntha opens by bhakti, not punya
**Why:** it teaches the main point of the research through the game itself.
**What:** Vaikuntha's gate changes from "Satyaloka walked and the punya to reach it" to devotion: darshan of every
form of Vishnu met on the walks, and all six enemies overcome. The locked page quotes Gita 8.16.
**Files:** `js/game/yatra.js` (`gate()`), the locked view.
**Effort:** half a day.

### Considered and set aside
- **"Kshine punye" in the main game:** staying in Svarga would use up punya until the yatri falls back to Bhurloka.
  It teaches the idea well but takes progress from players, so it belongs only inside Janma.

### Care in the telling
- **Traditions differ.** In Advaita moksha is not a place; Shaiva traditions point to Kailasa; Vaishnava schools
  differ on how grace works. Present Janma as "as told in the Bhagavata and Garuda Puranas", with sources on each
  choice.
- **The narakas stay purifying, not gory:** brief, symbolic, with the lesson clear. Many players are children.
- **No castes or real social groups in the verdicts or rebirths.** Some texts describe rebirth that way; leave it out.

---

## Order and rough total
| Phase | Items | Effort |
|---|---|---|
| 1 | Guided first walk, low graphics mode | 2 to 3 days |
| 2 | Daily darshan and streak, devata cards | 3 to 4 days |
| 3 | Hindi and Tamil, share cards | 4 to 5 days, plus translation |
| 4 | Art consistency | 1 to 4 days |
| 5 | Janma (one lifetime), papa, Vaikuntha by bhakti | 2 to 3 weeks |

All five phases are done.
