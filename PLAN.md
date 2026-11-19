# Lokdharshan — plan

A web app for exploring the cosmos described in the Hindu Puranas: the Brahmanda (cosmic egg),
its fourteen lokas, Bhu-mandala with Mount Meru and the seven dvipas, the Sun, Moon, grahas and
stars, the devatas and other beings who live in each realm, and cosmic time.

## Principles

- **Textual, not invented.** All content comes from the Puranas, mainly the Bhagavata Purana
  (Canto 5, chapters 16–26) and the Vishnu Purana (Book 2, chapters 2–9). Each record lists its
  sources. Where texts disagree (names of the lower lokas, distances, lists of sages), the app says so.
- **Respectful depiction.** Devatas are shown through their traditional emblems (chakra, trishula,
  vajra, lotus, vahana and so on), drawn as original SVG. No images are copied and no human or divine
  likeness is drawn.
- **No build step.** Static HTML, CSS and ES modules. Three.js 0.160 is loaded from a CDN through an
  import map, and the app runs from any static server.

## Information architecture

| Route | View |
|---|---|
| `#/` | **Brahmanda explorer**: an interactive 3D egg holding all 14 loka discs, Meru's axis, Sun, Moon, grahas, nakshatra band, Saptarishi, Dhruva, the Garbhodaka ocean and Ananta Shesha beneath. Hover a realm to see its name, click to focus it, then choose **Enter**. |
| `#/lokas` | All realms as a vertical "ladder" with summaries |
| `#/loka/:id` | **Entering a loka**: a procedural illustrated scene, overview, position and distance, inhabitants, wonders, rulers (linked devatas), stories, sources, and Ascend/Descend navigation with a mini-map |
| `#/explore/:id` | **Loka yatra**: a walkable 3D world for a realm (js/scene/lokaWorld.js, js/data/worlds.js). A path of lamps links stations; devatas gather out of particles and resolve into their statues. Pitriloka & the 28 narakas are hand-written; every other realm is generated from its record |
| `#/grahas`, `#/graha/:id` | Sun, Moon, Navagraha, nakshatras, Saptarishi, Dhruva: height in yojanas (SB 5.22), chariot, weekday, colour, gem, vahana, story |
| `#/devatas`, `#/devata/:id` | Devatas and other beings (dikpalas, nagas, asuras, rishis), filterable by realm and role, each with an SVG emblem, vahana, consort, attributes and abode |
| `#/bhumandala` | Interactive map of the seven dvipas and seven oceans, zooming into Jambudvipa (nine varshas, Meru, the four buttress mountains, Bharata-varsha) |
| `#/kala` | Cosmic time: an interactive yuga wheel, kalpa/manvantara scale and a "where are we now" calculator by traditional reckoning |
| `#/about` | Sources, the variant readings, credits |

Global features: search (Ctrl+K) across every record, keyboard navigation, deep links, and a
responsive layout that works down to phone width.

## Files

```
index.html            app shell, import map, nav
css/styles.css        design tokens and all view styles
js/main.js            hash router, search, shell
js/data/*.js          lokas, grahas, devatas, dvipas, kala, sources
js/scene/cosmos.js    Three.js Brahmanda explorer
js/views/*.js         one module per route
js/art/emblems.js     SVG emblems for devatas
js/art/lokaScenes.js  procedural SVG illustration for each loka
```

## Phases

1. Research and data (done for the core: SB 5.16–5.26, VP 2.2–2.9).
2. App shell, router, design system.
3. 3D Brahmanda explorer.
4. Loka, graha, devata, Bhu-mandala and kala views.
5. Browser verification at desktop and phone widths.
6. Later: Sanskrit verse excerpts with translations, audio pronunciation, the 28 narakas in
   detail, the nine varshas of Jambudvipa as their own pages, and offline (PWA) support.
