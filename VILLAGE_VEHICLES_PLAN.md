# Plan: the village, Kailasa, and three ways to travel

Written 22 December 2026. The models are made with Sculta (`tools/models/*.sculta`, built by `node tools/models/build.mjs`).

## What was wrong

| Seen in play | Cause in the code |
|---|---|
| The ghat at Varaha is at the wrong level | The paved way was one flat slab at the station's height, the steps began about 2 m lower, and neither had a floor to stand on: the yatri walked on the ground under them (`realWorlds.js`, story1) |
| Cows on the roofs | Each house was one solid block whose top was the ridge of its roof. A cow asks "how high is the ground here?", and was told the ridge. Cows also walked in a straight line, through houses |
| Houses cannot be entered | The same solid block |

## What is built

### 1. Sculta models
| File | Parts |
|---|---|
| `house_kit` | `house_tiled` (walls with a doorway, windows and a veranda), `roof_tiled` and `roof_thatch` as separate parts, `room` (cot, hearth, lamp niche, shelf) |
| `village_kit` | `granary`, `well`, `gaushala` (cattle shed), `fence`, `trough`, `haystack`, `chaupal` (the platform round the banyan), `tulsi`, `matkas` (water pots) |
| `cart_kit` | The bullock cart: `cart_body` and `cart_wheel`, so its wheels turn |
| `ride_kit` | `nauka` and `nauka_oar`, `rath` and `rath_wheel` |
| `viman_kit` | `viman` |
| `ghat_kit` | `sea_way`, `sea_step`, `sea_terrace`, `chhatri` (pavilion), `jetty`, `giri_dvara` (the gate at the foot of Kailasa) |

### 2. The village
- Level ground, one lane through it, the well at its centre, six houses facing it, the cattle shed and its pen at the back, the banyan with its platform by the way in.
- Each house has five wall pieces and a floor instead of one block. While the yatri is inside, the roof is hidden and the camera looks down into the room.
- Creatures use their own ground height, which never counts a wall or a roof. Cows steer round walls and each has a place in the pen.
- The new bullock cart stands in the village and is also Ekachakra's cart, now drawn by two bullocks.

### 3. The ghat at Varaha
- The land there is laid level, and the way lies on it. It meets a terrace, and even steps go from the terrace into the sea. Every piece has a floor at the height it is drawn.

### 4. Shiva on Kailasa
- The shrine stands on a level top with snow peaks behind it.
- A way about 5 paces to either side of its middle winds once and a quarter round the mountain, from a gate on the main path (where the shrine used to be) to the top, with lamps along it.
- The place keeps its id, so tapas, missions, prapti and old saves go on working.

### 5. Travel (`js/scene/vehicles.js`)
| | Where it waits | Where it goes |
|---|---|---|
| Nauka | Jetties at Varaha's ghat and at the southern landing | The ocean and the wide river mouths |
| Rath, two horses | The village and the southern landing | Land, twice as fast as running |
| Pushpaka viman | Beside Shiva's shrine: the climb earns it | Anywhere, Space to rise and C to descend |

- E (or a button on a touch screen) gets on and off. Getting off is allowed only where there is ground to stand on, so no one is stranded.
- A vehicle left far behind goes back to where it waits.
- The land’s monsters do not hunt a yatri at sea or in the air. The ocean and the sky have monsters of their own (added later: [SKY_SEA_MONSTERS_PLAN.md](SKY_SEA_MONSTERS_PLAN.md)).
- What there is to find: three of the small islands the Bhagavata names round Jambudvipa (5.19.29–30), each with a conch, and five flowers of Nandana in the sky. Both are new sets in the collection.

## Checks
All five test suites; then in the browser: walk the ghat, lead a cow home, enter a house, climb Kailasa, and use each vehicle.
