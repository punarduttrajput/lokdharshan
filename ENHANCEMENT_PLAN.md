# Lokdharshan: market research and enhancement plan

Written 22 December 2026. Status: proposed, nothing built yet.

## The plan in short

**Do not add more worlds yet. Make the first 15 minutes fast, smooth and memorable, then test it with strangers.**

1. Fix the known bugs.
2. Make it run and load on ordinary phones and laptops.
3. Bring a new player to Yama's court in about 12 minutes, not up to an hour.
4. Measure 500 strangers, then decide whether to grow, change or stop.

Paid content comes only after step 4.

## 1. What the market says

### There is an audience, but this kind of game is unproven

| Finding | Figure | What it means here |
|---|---|---|
| Indian games market, excluding real-money games | About $1.5 billion in 2025, forecast $3.2 billion by 2030 (Lumikai, [via Digital in Asia][dia]). Niko Partners says about $1 billion, counting player spending only | A growing market, with low spending per player |
| Gamers in India | About 555 million (Lumikai); 95% play on mobile (Niko), [same source][dia] | A phone must be the main target |
| Faith, spirituality and astrology apps | Nearly 80 million monthly users in 2026, more than double 2023 ([Sensor Tower][st]) | Interest in the subject is large and growing |
| *Mahavatar Narsimha*, animated film, 2025 | About ₹294.5 crore worldwide ([Pinkvilla][pv]) | People pay for Puranic stories when they are well made |
| *Raji: An Ancient Epic*, PC game, 2020 | Third-party estimates run from about 48,000 to 240,000 Steam copies ([Gamalytic][gl]: 79,000) | An Indian mythology game can sell, but modestly |
| A Krishna stories and puzzles app | 10,000+ Google Play downloads ([listing][kr]) | One small example; the subject alone does not bring players |

Devotional apps and films show interest in the subject. They do not show demand for this game. Only a test can.

### Competitors

- **[Raji: Kaliyuga][rk]**, a third-person sequel, is announced for Xbox, PS5 and PC, with Game Pass on day one.
- **[Unleash the Avatar][ua]** is an Indian PC action game from a studio of about 40.

Lokdharshan cannot beat these on graphics or combat. Its advantages are different: **no install, a life judged by your
own deeds, cited sources, and Hindi and Tamil.** Yama's court is the scene to build the marketing around.

### What good looks like

From GameAnalytics' 2026 benchmarks for mobile games ([summary][ga]):

| | Median | Top 25% | Top 10% |
|---|---|---|---|
| Return next day | About 22%* | Just above 30% | 40% |
| Return after 7 days | Just under 4% | 6–7% | 11–12% |
| Return after 30 days | 0.7–0.8% | 1.6–1.8% | Not given |

*From a search summary, not confirmed on the page.

This corrects the bar I gave earlier. I asked for 30% next day and 10% after a week; 10% is close to the top tenth of
mobile games, which is too strict for a first test.

### Loading time costs players

In a Poki survey of 2,000 weekly web gamers in the US and UK, **46% had quit a mobile game because it took too long to
open** ([report][pk]). Poki sells web gaming, so treat this as a direction, not a precise figure.

### Rules to respect

This is a reading of summaries, not legal advice.

- **Online gaming rules (from 1 May 2026):** a free game with no stakes does not appear to need registration, and
  one-time purchases are "permissible in principle" ([law firm summary][tta]). The summary also lists user-safety duties
  such as age gating and grievance tools. Check whether they apply here.
- **Children's data (from mid-May 2027):** processing the data of anyone under 18 will need verifiable parental consent,
  and tracking children is restricted ([overview][dp]). This affects email sign-in and the leaderboard. Guest play is
  the safer default.
- **Faith:** *Smite* drew protests for making Hindu deities playable and for its image of Kali ([PC Gamer][sm]).
  Keep the present rule that the player is a yatri who never plays as, or fights, a devata.

## 2. Where the game stands

Measured on 22 December 2026 on an Intel UHD laptop, in the app's browser pane. Repeat on real phones before relying on
the exact numbers.

| Measure | Now | Target |
|---|---|---|
| Download before walking | 24.3 MB, 235 files | Under 10 MB; the rest streams in |
| Wait to enter Bhurloka | About 21 s, **even with files on the same machine** | Under 8 s on a mid-range phone on 4G |
| Frame rate at 1366×768 | About 14 fps on Auto, 16–20 on Low | Steady 30 fps |
| Work per frame | 660–825 draw calls, 2.2–2.7 million triangles | Under 250 draws and 500,000 triangles on Low |
| Time to old age | Near an hour (1.2 years a minute) | First life about 12 minutes |
| Player measurement | None | Seven anonymous counts |

**Lowering resolution alone will not fix the frame rate.** With a quarter of the pixels, a frame still took 67 ms instead
of 150. That suggests about 40 ms per frame does not depend on canvas size, which would cap this laptop near 25 fps. The scene needs
fewer objects and triangles as well as fewer pixels. The estimate rests on two sizes, so profile before cutting.

**The wait is not only download.** Files were local, so much of the 21 seconds is preparing the world.

## 3. The plan

### Phase 1: Fix what is broken

| Work | Where | Done when |
|---|---|---|
| Keep merit, festival progress and lessons after moksha | `js/life/soul.js`, `newCycle` | A test starts a new cycle and finds them kept |
| Show an error and a way back when a world cannot load | `js/life/live.js`, `live()` and `beyond()` | With WebGL blocked, the player gets a message, not an endless 97% |
| Stop panels covering each other | `css/styles.css`, `.life-steps` | Nothing overlaps at 375×667, 375×812, 552×541 and 1366×768 |
| Hide First steps while loading; move the first-fight lesson off the red ring | `js/life/live.js`, CSS | The player and the ring are visible in the first fight |
| Add `js/scene/shade.js` to the offline list and raise VERSION | `sw.js` | A test compares the list with the modules on disk |
| Make Vaikuntha and grace harder to reach (**your decision**, section 5) | `js/life/karma.js`, redeploy `judge` and `birth` | Four darshans alone no longer free the soul |
| Rewrite the README and page description, add a preview image for shared links | `README.md`, `index.html` | A shared link shows the game |

### Phase 2: Make it fast

1. Profile first: split frame time between geometry, shadows, water mirror and effects.
2. Merge or instance trees, rocks and shrine parts. Draw simpler models at a distance.
3. Choose graphics quality **before** the first frame. Auto now starts high and steps down while the player waits.
4. Load only the village and first shrine; stream the rest while the birth scene plays.
5. Test on a real phone in the $100–200 range, the largest price band in India at 40.6% of shipments in the third
   quarter of 2026 ([IDC figures][idc]).

**Done when** the targets in section 2 are met on that phone and this laptop. **If 30 fps still fails**, build a lighter
Bhurloka for Low instead of trimming further.

### Phase 3: A first life of 12 minutes

The best scene, the court, now comes too late unless the player dies early.

| Minute | What happens |
|---|---|
| 0–1 | Birth; one choice to make at once |
| 1–3 | First shrine; first fight |
| 3–6 | A moral choice that the court will later remember |
| 6–9 | First siddhi, with a temptation to show it off |
| 9–11 | Old age; one last choice; the last thought |
| 11–12 | Yama's court reads back the player's own deeds |

- **Only the soul's first life is short.** Later lives keep today's pace.
- **The court names real moments:** "At 14 you spared the serpent." This is what players will retell.
- **End on a reason to return:** show one thing the next birth changes and one ending not yet seen.
- **Put sharing first on the verdict screen.** The verdict card already exists; make its link open the game.
- **Watch for this:** the server checks a life's events against real time at 1.2 years a minute. The faster pace must be
  added to the judge too, or a signed-in player's ages will be cut down and some deeds may not count. Age limits, hunger
  and yearly caps also need retuning.

### Phase 4: Test with strangers

**Measure seven anonymous counts:** opened, entered the world, won the first fight, reached the court, started a second
life, returned next day, returned after seven days. Use no cookies, names or player IDs; the browser works out "returned"
from its own save and sends only the count. Have the children's data rules checked before launch.

**Test in this order:**
1. Watch five people play, without helping. Include at least two on phones and one who prefers Hindi or Tamil.
2. Fix what stopped them.
3. Bring in 500 strangers from two or three sources, such as Reddit, Indian history and mythology communities, and one
   short video of the court scene.
4. Then try CrazyGames' basic launch. It needs a separate build **without email sign-in**, has a 50 MB first-download
   limit (20 MB for the mobile homepage), and pays nothing at this stage ([requirements][cg]).

**Before the public test,** have a Sanskrit or Purana scholar and native Hindi and Tamil speakers review the text. The
translations are still drafts.

**Decide on the results:**

| Measure | Stop and rethink | Keep improving | Grow |
|---|---|---|---|
| Enter the world after opening | Under 50% | 50–70% | Over 70% |
| Reach the court | Under 20% | 20–40% | Over 40% |
| Start a second life | Under 10% | 10–25% | Over 25% |
| Return next day | Under 12% | 12–22% | Over 22% |
| Return after 7 days | Under 2% | 2–5% | Over 5% |

The return rates are set against the benchmarks above. The first three rows are my judgement. With 500 players, a 22%
result could really be about 18–26%, so do not react to small differences.

### Phase 5: Grow, only if the test says so

1. **A reason to come back:** the festival calendar. Correct it first against an almanac; Holi 2029 and Deepavali 2031
   look about a month out. Give each large festival one short story.
2. **New stories before new worlds.** Moral choices are cheaper to make than 3D places and are what sets the game apart.
3. **An Android app** wrapping the web game, once it runs well.
4. **Schools and families:** a calm mode with stories and choices, no fights, and sources shown.

## 4. Earning money

| Option | View |
|---|---|
| **One-time "supporter" unlock** (about ₹149, a price to test): extra story chapters, art book, cosmetics | **Recommended**, after Phase 4 |
| Grants and cultural or education partners | Good fit; explore alongside |
| Advertising | Avoid on the main site; it breaks the mood and is difficult with children |
| Selling karma, boons, blessings or revival | **Never.** It contradicts the game and would offend its audience |

**Expect little at first.** If 10,000 people play and 2% pay ₹149, that is ₹29,800 before fees. Treat the next stage as
finding out whether people love it, not as income.

## 5. Decisions needed from you

1. **How hard should Vaikuntha be?** Recommended: require arpana, renouncing the siddhis, or clearly more bhakti than
   four darshans, and let the Name soften heavy papa rather than cancel it. This is also a religious question (Ajamila's
   story supports grace), so ask the scholar.
2. **Is a short first life acceptable?** Recommended: yes, for the first life only.
3. **Who is it for first?** Recommended: ages 18–35 in India and abroad who enjoy mythology. Families and schools second.

## 6. What to leave out for now

New lokas, multiplayer, more siddhis, consoles, raising investment, and paid advertising. None of them answers the open
question: will a stranger finish one life and start another?

## 7. How sure this is

- **Measured directly:** download size, load time, frame rate, draw counts and the bugs, on one laptop only.
- **From published sources:** the market figures. Several come through secondary articles, not the original reports.
- **Estimates:** *Raji*'s sales are third-party guesses that differ about fivefold.
- **Not found:** how many players finish or pay for a browser game like this one. Phase 4 exists to find out.

[dia]: https://digitalinasia.com/india-gaming-market/
[st]: https://sensortower.com/blog/indias-new-growth-playbook-2026
[pv]: https://www.pinkvilla.com/entertainment/box-office/mahavatar-narsimha-worldwide-closing-box-office-biggest-animated-film-in-indian-cinema-history-1396978
[gl]: https://gamalytic.com/game/730390
[kr]: https://play.google.com/store/apps/details?id=com.nextstep_devkatha&hl=en_IN
[rk]: https://www.gematsu.com/2025/11/raji-kaliyuga-announced-for-ps5-xbox-series-and-pc
[ua]: https://respawn.outlookindia.com/amp/story/gaming/gaming-news/indian-studio-unveils-mythology-driven-soulslike
[ga]: https://gamedevreports.substack.com/p/gameanalytics-mobile-and-pc-game
[pk]: https://poki.com/blog/state-of-web-gaming-report-2026
[tta]: https://tta.in/overview-of-the-promotion-and-regulation-of-online-gaming-rules-2026/
[dp]: https://bestmediainfo.com/mediainfo/mediainfo-digital/dpdp-rules-targeted-ads-children-under-18-may-2027-brands-12916938
[sm]: https://www.pcgamer.com/hindu-leader-requests-removal-of-dieties-from-smite-hi-rez-declines/
[idc]: https://iconnect007.com/article/152471/india-smartphone-shipments-drop-233-in-q3-2026-amid-rising-prices/152468/aep
[cg]: https://docs.crazygames.com/requirements/technical/
