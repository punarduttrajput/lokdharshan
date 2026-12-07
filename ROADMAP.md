# Lokdharshan roadmap: suggestions from the playtest

The playtest of December 2026 (a fresh yatra on desktop and phone) found ten problems. All of them are fixed: place labels, the
compass and diya trail, the hidden site menu inside worlds, the enemy panel, enemies no longer passed on autopilot, resuming
where you left off, the world select screen, the phone layout, Lila's Meru, and better quiz options.

This file plans the seven suggestions that came with it. They are ordered by value for effort; each phase stands on its own
and can ship by itself.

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

## Order and rough total
| Phase | Items | Effort |
|---|---|---|
| 1 | Guided first walk, low graphics mode | 2 to 3 days |
| 2 | Daily darshan and streak, devata cards | 3 to 4 days |
| 3 | Hindi and Tamil, share cards | 4 to 5 days, plus translation |
| 4 | Art consistency | 1 to 4 days |

About three working weeks in all. Phase 1 is worth doing before anything else.
