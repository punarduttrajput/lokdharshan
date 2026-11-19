# Lokdharshan · लोकदर्शन

An interactive guide to the cosmos of the Hindu Puranas. Fly around the Brahmanda (the cosmic egg)
in 3D, then enter any of the fourteen lokas to learn who lives there, what it holds, where it sits,
what happens to it at dissolution, and which texts describe it.

## Run it

It is a static site with no build step. Serve the folder with any static server:

```bash
py -3 -m http.server 5600 --directory "D:/New folder/lokdharshan"
```

Then open http://localhost:5600. The 3D view loads Three.js 0.160 from jsDelivr, so it needs an
internet connection; every other page works offline.

## What's inside

- **Brahmanda** (`#/`): a 3D egg holding the 14 loka discs on Meru's axis, the Sun, Moon, Navagraha,
  nakshatras, Saptarishi and Dhruva at their Bhagavata heights, Garbhodaka and Ananta Shesha below,
  and Vaikuntha outside. Click any realm to fly to it, then **Enter**.
- **Lokas** (`#/lokas`, `#/loka/:id`): 14 lokas plus Vaikuntha, Dhruvaloka, Pitriloka, Ananta and
  Garbhodaka, each with its own illustrated scene, facts, inhabitants, devatas, wonders, stories,
  sources, and Ascend/Descend navigation.
- **Grahas** (`#/grahas`, `#/graha/:id`): heights in yojanas (SB 5.22), day, gem, metal, vahana.
- **Devatas** (`#/devatas`, `#/devata/:id`): 33 beings with traditional emblems, filterable by group.
- **Bhu-mandala** (`#/bhumandala`): clickable maps of the seven dvipas and seas, and of Jambudvipa's
  nine varshas around Meru.
- **Kala** (`#/kala`): the yuga wheel, the scale up to Brahma's life, and where we are now.
- **Verses**: 28 Sanskrit verses (Bhagavata Purana, Bhagavad Gita 8.17, Rig Veda 10.121.1) on the
  loka, graha, Bhu-mandala, Kala and About pages: Devanagari, IAST romanization on request, and
  Lokdharshan's own English rendering, with a link to the full verse. A **Listen** button appears when
  the device has a Sanskrit or Hindi voice.
- Search with **Ctrl K** or **/** (also searches verses).

## Editing content

All content is in `js/data/`. Add a loka field, devata or source there and the pages, search and the
3D labels pick it up. Each record lists `sources` by id from `js/data/sources.js`.

See `PLAN.md` for the design principles and the roadmap.
