# Plan: monsters of the ocean and the sky

Written 23 December 2026. Until now the nauka and the viman were a safe way out of every fight.

## Who they are

As with Baka, the named ones (Panchajana, Trinavarta, Simhika) are Krishna’s and Hanuman’s to end, not the yatri’s. What hunts the yatri is of their kinds.

| Where | Monster | What it does | Strikes | Blow |
|---|---|---|---|---|
| Ocean | **Makara**, part crocodile, part fish (Varuna’s mount is one) | Swims alongside, then leaps at the boat | 3 | 14 |
| Ocean | **Timingila**, the fish that swallows whales (Bhagavata 12.9) | Slow and vast: rises and crashes down | 5 | 20 |
| Sky | **Khechara**, a rakshasa that goes through the air | Circles, then swoops | 3 | 13 |
| Sky | **Chakravata**, a whirlwind demon, as Trinavarta was (Bhagavata 10.7) | Drags the viman toward it, then runs over it | 4 | 20 |
| Sky over the sea | **Chhayagraha**, who seizes the shadow of what flies above, as Simhika did to Hanuman (Ramayana, Sundara Kanda 1) | Holds the viman by its shadow and draws it down; two strikes make it let go | 4 | 17 |

## How the fight goes

- **F looses an arrow of light.** It finds the monster ahead by itself. The bow works from the nauka, the viman and the rath.
- **Q is a surge**: the vehicle leaps forward, and a blow at that moment passes by. Pressed as the red ring closes, it is a perfect dodge, as on land.
- After it has missed or struck, a monster is open for a moment and an arrow counts double.
- It takes only so much before it is off again (two damage, a heavy one three), so each fight has at least one full turn of wind-up, dodge and reply. One under water cannot be hit.
- The astras reach them too, and so do the siddhis that strike or calm.
- A mark at the edge of the screen points to one that is out of sight, and they show on the map.

## When they come

- Only to one who is eight and has had the first fight; never while on foot.
- A quiet stretch first, then one or two at a time; more often at night and in later years; quiet again after a fight.
- They are lost by going far enough, by coming ashore, or (at sea) in the shallows.

## Karma

As on land: one that attacked you, overcome in defence, is neither punya nor papa; it gives merit. No rule of the judge changes, so the server functions stay as they are.

## Built in

- Models: `tools/models/sea_monsters.sculta` and `sky_monsters.sculta`
- Behaviour: `js/life/skysea.js`; numbers in `js/life/kinds.js`, checked by `tests/balance.test.mjs`
- Small hooks: `vehicles.js` (surge, pull), `system.js` (bow, dodge), `live.js`, `worldMap.js`, styles, Hindi and Tamil
