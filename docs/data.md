# Runtime data

All ten stage variants now execute [TypeScript generator code](levels.md). Level classes own their configuration and encounter sequences. Extracted stage records and their interpreter exist only under verification tooling; the browser has no stage-table dependency. All 20 [native actor classes](actors.md) select ordinary generator functions. Their pose/rule data is typed content; original action records and banks are verification-only.

The browser consumes named TypeScript definitions and embedded BMP images. It does not load an executable image, reconstruct DOS memory, or resolve definitions by original addresses. The immutable files in `game/` are offline research inputs.

| Definitions                                                                                                                                                                                                                 | Contents                                                                                                               |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------- |
| [Actor animation data](../src/data/actor-animations)                                                                                                                                                                        | Typed poses, timing, sounds, spawn parameters and rules; native control flow belongs to actor methods.                 |
| [Native level scripts](../src/game/levels/registry.ts)                                                                                                                                                                      | Ten authored level classes and 26 checkpoint entries; original stage records are verification-only.                    |
| [Music](../src/data/music.ts)                                                                                                                                                                                               | 23 sequences, 69 command streams and 78 note patterns. Loops use command indices; notes refer to instruments directly. |
| [Actor classes](../src/game/actors/registry.ts)                                                                                                                                                                             | Direct behavior function choices, including stage-specific player attacks.                                             |
| [Backgrounds](../src/data/backgrounds.ts)                                                                                                                                                                                   | Column definitions with tile-ID arrays, typed layout commands and native start indices.                                |
| [Entities](../src/data/entities.ts), [input](../src/data/input.ts), [instruments](../src/data/instruments.ts)                                                                                                               | Typed rules and content consumed through [GameDefinitions](../src/data/definitions.ts).                                |
| [Tile text](../src/data/tile-text.ts), [HUD layout](../src/data/hud-layout.ts)                                                                                                                                              | Named text cells and tile destinations. Mutable labels read explicit game values.                                      |
| [Entity rules](../src/data/entity-rules.ts), [palettes](../src/data/palettes.ts), [drawing rules](../src/data/drawing-rules.ts), [sound tables](../src/data/sound-tables.ts), [scroll timing](../src/data/scroll-timing.ts) | Semantic constants replacing the mixed memory-range table.                                                             |
| [Defaults](../src/data/defaults.ts)                                                                                                                                                                                         | Independently cloned component records and explicit initial music references.                                          |

Actor and level scripts retain native generator continuations. Original script cursors exist only in verification tooling. Sound cursors count typed commands/events. Background cursors count layout commands or columns. Numeric tile IDs and animation frame IDs identify actual game content. Raster indices refer only to owned pixel/tile buffers.

Level definitions also own progression, time limits, background layout IDs and shared [palettes](../src/game/levels/appearance.ts). Session and scene consumers read them directly; the duplicate `src/data/stages.ts` table and `GameDefinitions.stages` contract are removed. Original table fields and their readers remain offline comparison evidence.

Two original self-modifying operands have explicit meaning: damage selection now returns a local value to the interaction, while `rewardThreshold` remains an explicit chance value for a later random reward branch. Instrument volumes also have separately owned mutable state.

## Artwork

[Artwork ownership](artwork-ownership.md) replaces the former resources modules: SceneRenderer owns tile planes/image references and SceneSetup owns title layers. The controller presents the bundled splash and initializes title/tile artwork directly, preserving opening-screen order and timing. DOS resource IDs, filenames and loading failures exist only in offline evidence.

[The 476 individual BMP assets](artwork.md) contain sprites, city patterns, text glyphs, interface pieces and the two opening screens. They are embedded by the bundler. Sprite folders and local filenames follow the [identified characters and objects](actor-identities.md), including separate blade orientations, gorilla arms/banana, speech bubbles and bomb explosion. Blank animation images retain their original slots. Background columns consume their typed tile-ID arrays directly; no packed level bank is loaded. CGA and EGA keep their separate original drawing algorithms. Packed CGA output and BMP decoding remain genuine image formats.

Frame `255` has explicit geometry constants because its transient values affect original asset replacement. The renderer's glyph-255 edge mask reads the owned tile workspace. Neither case requires retaining instruction bytes or an executable bank.

## Original evidence and extraction

[Native data origins](../analysis/native-data-origins.json) maps record identities to original evidence exclusively for extraction and verification. [Frozen original-format codecs](../tools/verification/data-codecs) and [the test projection](../tests/native-fixture.mjs) live outside production and outside the browser bundle. They let the independent instruction oracle compare meaningful state and pixels.

```sh
npm run build
npm run extract:data
npm run verify
```

[Extraction](../tools/extract-data.mjs) verifies the original hash, regenerates frozen actor/stage evidence and native music records through [the native emitter](../tools/extract-native-programs.mjs), and extracts individual BMPs. Hand-maintained semantic tables, text layouts and component defaults are reviewed source; extraction does not overwrite them with address-based facades. Normal builds need no original files.

[Data tests](../tests/extracted-data.test.mjs) compare every extracted actor/stage operand, branch destination, music command and pattern against original bytes. [Architecture checks](../tests/architecture.test.mjs) reject address fields and memory readers in production. See [verification scope](native-translation.md) for the gameplay comparisons and deliberately retired DOS bookkeeping.
