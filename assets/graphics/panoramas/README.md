# Street panoramas

Each street has one continuous background, `street-<n>.png`. Streets 1–5 take place by day and 6–10 at dusk or after dark. The numbers below match the filenames. The [street order](../../../src/streets/shipped-streets.ts) changes late in the game.

| Street              | Landmarks                                                                             |
| ------------------- | ------------------------------------------------------------------------------------- |
| [1](street-1.png)   | A pizza shop with a leaning stack of boxes, a clothesline and a busted dumpster       |
| [2](street-2.png)   | A zoo entrance, bent enclosure bars and a trail of discarded bananas                  |
| [3](street-3.png)   | A laundromat, a rubber duck mural and a knot of drainpipes                            |
| [4](street-4.png)   | A fish market, a tugboat and a dock crane lifting a single fish                       |
| [5](street-5.png)   | A sneaker mural under the elevated tracks, a basketball court and a motorcycle garage |
| [6](street-6.png)   | A rain-soaked cinema with spilled popcorn, discarded seats and a projection booth     |
| [7](street-7.png)   | A scrapyard where a crane magnet has picked up the kitchenware                        |
| [8](street-8.png)   | A lantern-lit noodle counter and a training hall with a hole in the paper screen      |
| [9](street-9.png)   | A boarded-up funhouse, a broken carousel and a bent strength tester                   |
| [10](street-10.png) | A riverside bridge, a shipment of boxing gloves and a battered gym                    |

## Repainting a street

Keep each file opaque and 8-bit indexed, with up to 256 colors. Preserve its width and 168-pixel height. Every eight pixels across the picture represent one world column. Each [street script](../../../src/streets/) places its checkpoints by percentage along that distance. All its checkpoints use the same picture.

Check a 320-pixel stretch at a time as the camera scrolls. Keep the pavement level and the middle of the walking lane quiet. Put litter against the wall or near the bottom edge so a can, a sock or a discarded shoe stays clear of the fighters' feet. The [art direction guide](../../../docs/art-direction.md) covers silhouettes and color.

The [size test](../../../tests/panorama-sizes.test.mjs) compares the dimensions with the [original layouts](../../../tests/assets/street-layouts/). Drawing comparisons use stand-in scenery of the same size, so repainting a street needs no new replay baselines.
