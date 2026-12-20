# Street scenery

Each PNG is a reusable stretch of street. Read the rows in [playing order](../../../src/streets/shipped-streets.ts). Click a street number for its definition or a landmark for its artwork.

| Street                                    | Scenery from left to right                                                                                                                                                                                                             | Next |
| ----------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---- |
| [1](../../../src/streets/street-one.ts)   | [pizza shop](pizza-shop.png) → [fire escape](fire-escape.png) → [clothesline](clothesline.png) → [brownstones](brownstones.png) → [to zoo](to-zoo.png)                                                                                 | 2    |
| [2](../../../src/streets/street-two.ts)   | [park bench](park-bench.png) → [zoo gate](zoo-gate.png) → [bent bars](bent-bars.png) → [snack cart](snack-cart.png) → [to wash](to-wash.png)                                                                                           | 3    |
| [3](../../../src/streets/street-three.ts) | [laundromat](laundromat.png) → [lost socks](lost-socks.png) → [duck mural](duck-mural.png) → [spin dryers](spin-dryers.png) → [to docks](to-docks.png)                                                                                 | 4    |
| [4](../../../src/streets/street-four.ts)  | [anchor inn](anchor-inn.png) → [fish market](fish-market.png) → [tugboat](tugboat.png) → [ice house](ice-house.png) → [dock crane](dock-crane.png) → [to court](to-court.png)                                                          | 5    |
| [5](../../../src/streets/street-five.ts)  | [sneaker wall](sneaker-wall.png) → [el stairs](el-stairs.png) → [basketball court](basketball-court.png) → [moto garage](moto-garage.png) → [to ritz](to-ritz.png) → [film posters](film-posters.png)                                  | 6    |
| [6](../../../src/streets/street-six.ts)   | [cinema](cinema.png) → [moon alley](moon-alley.png) → [projection booth](projection-booth.png) → [to scrap](to-scrap.png)                                                                                                              | 7    |
| [7](../../../src/streets/street-seven.ts) | [junk cars](junk-cars.png) → [breaker yard](breaker-yard.png) → [pot magnet](pot-magnet.png) → [tyre shop](tyre-shop.png) → [to fair](to-fair.png)                                                                                     | 9    |
| [9](../../../src/streets/street-nine.ts)  | [funhouse](funhouse.png) → [ticket booth](ticket-booth.png) → [ferris wheel](ferris-wheel.png) → [carousel](carousel.png) → [prize booth](prize-booth.png) → [mirrors](mirrors.png) → [to ramen](to-ramen.png)                         | 8    |
| [8](../../../src/streets/street-eight.ts) | [noodle bar](noodle-bar.png) → [lanterns](lanterns.png) → [mask shop](mask-shop.png) → [dojo](dojo.png) → [to gym](to-gym.png)                                                                                                         | 10   |
| [10](../../../src/streets/street-ten.ts)  | [sunset bridge](sunset-bridge.png) → [loading bay](loading-bay.png) → [glove truck](glove-truck.png) → [crown shutters](crown-shutters.png) → [boxing gym](boxing-gym.png) → [to ritz](to-ritz.png) → [film posters](film-posters.png) | 6    |

The exit sign frames a glimpse of the next district. Both approaches to the Ritz use the same entrance and film posters. Some restarts hold the camera early, so the sign comes **before** the posters. The route still controls progression. Changing the sign only changes the view.

## Paint a section

Start with a section of similar width. Keep the two outside columns on each side intact. Together the edges form a drainpipe above the pavement and a joint in the slabs below. Keep the feet of the fighters clear. Drop a banana peel by the wall or in the gutter, where someone else can enjoy it.

Use an opaque indexed PNG with up to 256 colors, 200 pixels high and a multiple of eight pixels wide. Each section can have its own palette. For a repaint, preserve its width. For an extension, [assemble a longer panorama](../../../docs/authoring-streets.md#the-picture) and check where the encounters and restarts now fall.

Paint all 200 rows. The HUD covers the first 32 at rest. A jump reveals up to 16 rows behind the HUD. A simultaneous impact reveals four more, bringing rows 12–31 into view. Continue roofs, pipes, cables and sky through that edge. Keep the pavement and the actors’ ground line at the same height when changing a block.

Inspect each join with the camera at rest and raised, including the last screen at each gate. The [section tests](../../../tests/street-pictures.test.mjs) check the edges, order, gate views and scrolling across joins. The [size test](../../../tests/panorama-sizes.test.mjs) checks the assembled dimensions against the [original layouts](../../../tests/assets/street-layouts/). See also the [art direction guide](../../../docs/art-direction.md).
