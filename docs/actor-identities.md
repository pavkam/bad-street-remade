# Actor and sprite identities

Names supplied by the user are used throughout actor classes, animation data, spawn presets, level scripts and bundled artwork. The original content IDs remain unchanged. Every sprite is still an independent BMP; renaming changes neither pixels nor frame order.

| Content ID | Type                  | Asset folder                    | Evidence / scope                                                                                                                                 |
| ---------- | --------------------- | ------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------ |
| 0          | `Player`              | `sprites/player/`               | Player images are player-00.bmp through player-32.bmp.                                                                                           |
| 1          | `Mafioso`             | `sprites/mafioso/`              | Character identified by the user.                                                                                                                |
| 2          | `BasketBaller`        | `sprites/basket-baller/`        | Character identified by the user.                                                                                                                |
| 3          | `MafiosoBlade`        | `sprites/mafioso-blade/`        | Mafioso blade: horizontal and diagonal images.                                                                                                   |
| 4          | `Granny`              | `sprites/granny/`               | Character identified by the user.                                                                                                                |
| 5          | `Gorilla`             | `sprites/gorilla/`              | Character identified by the user.                                                                                                                |
| 6          | `Bulldog`             | `sprites/bulldog/`              | Character identified by the user.                                                                                                                |
| 7          | `KarateGuy`           | `sprites/karate-guy/`           | Character identified by the user.                                                                                                                |
| 8          | `GorillaAttack`       | `sprites/gorilla-attack/`       | Gorilla arms (two images) and the spinning banana. Linked mode uses the arms; the independent throw uses the banana.                             |
| 9          | `GrannyPurse`         | `sprites/granny-purse/`         | Granny purse, confirmed by the granny’s linked spawn.                                                                                            |
| 10         | `KarateHands`         | `sprites/karate-hands/`         | Karate guy’s two hand images.                                                                                                                    |
| 11         | `Basketball`          | `sprites/basketball/`           | Basketball, confirmed by the basket-baller’s linked spawn and the ball image.                                                                    |
| 12         | `Fatty`               | `sprites/fatty/`                | Character identified by the user.                                                                                                                |
| 13         | `SpeechBubble`        | `sprites/speech-bubble/`        | Exclamation, NICE DOG! and BRUTE bubbles, in that order.                                                                                         |
| 14         | `Motorcyclist`        | `sprites/motorcyclist/`         | Four visible images plus a blank hidden image.                                                                                                   |
| 15         | `InvisibleScalper`    | `sprites/invisible-scalper/`    | Nine blank images; shares scalper behavior. No authored level spawns this preset. The name describes behavior, not a newly identified character. |
| 16         | `FlyingHeart`         | `sprites/flying-heart/`         | Two heart images. The existing collectible behavior restores stamina and awards points; this rename does not add lives.                          |
| 17         | `InvisibleProjectile` | `sprites/invisible-projectile/` | One blank image; shares thrown-object behavior. No authored level spawns this preset. Its specific intended role remains unknown.                |
| 18         | `Scalper`             | `sprites/scalper/`              | Scalper drops a bomb or a flying heart, retaining the original mutually exclusive choice.                                                        |
| 19         | `Bomb`                | `sprites/bomb/`                 | Two fuse images and an explosion.                                                                                                                |

Folders are relative to `assets/graphics/`. Ordinary frames use local two-digit numbers, such as `mafioso/mafioso-00.bmp`. Distinct pieces have descriptive filenames: `mafioso-blade/horizontal.bmp`, `gorilla-attack/banana.bmp`, `speech-bubble/nice-dog.bmp`, `motorcyclist/hidden.bmp` and `bomb/explosion.bmp`.

The former role 11 is the basketball: `basketBallerPatrol` spawns `SpawnPreset.Basketball`. Granny’s projectile attack spawns `SpawnPreset.GrannyPurse`. Gorilla’s projectile and jump attacks both spawn `SpawnPreset.GorillaAttack`, whose selected behavior distinguishes the banana from the arms. These relationships are checked in [identity tests](../tests/actor-identities.test.mjs).

Blank images are retained deliberately: original frame 122, frames 123–131 and frame 134. They still occupy authored animation ranges and participate in lifecycle behavior. InvisibleScalper and InvisibleProjectile are descriptive names for unresolved invisible variants, not claims about an unseen character design. Shared behavior remains in `ScalperBaseActor` and `ThrownObjectActor`.

`MafiosoA`/`MafiosoB` and `GrannyA`/`GrannyB` are distinct spawn presets for the same actor identity; their original starting values remain distinct. Historical `kind_XX` filenames and entry names survive only in frozen verification evidence and original provenance. Production code uses the named classes and records.

Re-extraction uses the same names through `tools/extract-artwork.mjs`. The [verification report](verification/actor-identities.json) records the accepted checks and checkpoint. The broader [actor documentation](actors.md) describes behavior ownership and parity limits.
