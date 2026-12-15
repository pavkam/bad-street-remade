# Architecture: a tour of `src/`

This is a guided walk for a new contributor. It follows one frame of play from the clock to the pixels, then says where each kind of content lives. The vocabulary is the one the code is moving to:

- A **street** is an authored place: its definition, panorama, background layout and encounter script.
- A **stage** is a street being played: the session's active run through it.
- An **encounter** is the script of a street: the generator that spawns enemies, waits for the player and opens checkpoints.

Earlier commits, tapes and fixtures call a street a "level" or a "variant" and the encounter host `Level`; the code now says `streetId`, `StreetDefinition` and `Encounter`. Artwork "variants" (`ArtworkVariant`, `assetVariant`) are a different thing: they claim regions of the sprite budget and keep their name.

## The shape of the program

```text
index.html
  └── BrowserGame  (src/game.ts)        DOM events, Canvas, Web Audio, the clock
        └── BadstrGame  (src/game/controller.ts)   the session loop and key polling
              ├── flow/        title menu, stage play, attract demo
              ├── components   one GameComponents object holds every subsystem
              │     ├── session/   players, scores, HUD, high scores
              │     ├── streets    registry, encounter host, StageDirector (world/)
              │     ├── actors/    one class per enemy kind, the scheduler
              │     ├── entities/  the five-slot entity pool, motion, geometry, assets
              │     ├── rendering/ scene, raster (CGA, EGA), sprites, presenter
              │     ├── audio/     score player, speaker
              │     └── input/     keyboard, controls
              └── data/ and scenarios/   authored content, outside the engine
```

`src/game.ts` is the only file that touches the page. Everything under `src/game/` runs the same in a browser and in the Node tests, because it talks to the page through small interfaces (a clock, a presenter, a speaker, a key source). `src/game/components.ts` builds the subsystems; most classes take that `GameComponents` object and reach the others through it, so a class's dependencies are the `this.game.…` expressions in its body.

## How a frame is produced

```mermaid
flowchart TD
  clock["clock: 18 ticks a second (clock.ts)"] --> play
  play["stage play loop (flow/stage-play.ts)"] --> follow["follow the player: score, street cues, camera, encounter"]
  follow --> encounter["encounter script spawns and waits (world/stage.ts, encounter host)"]
  encounter --> deaths["player death or stage completion (session/players.ts)"]
  deaths --> panels["timer and stamina panels (session/hud.ts)"]
  panels --> frame["render the frame (controller.ts renderFrame)"]
  frame --> prep["render preparation (rendering/scene/render-preparation.ts)"]
  prep --> compose["scene composition (rendering/scene/frame.ts, sprite-composition.ts)"]
  compose --> present["presenter: indices to RGBA on Canvas (game.ts, rendering/display.ts)"]
  present --> actors["next frame: advance animations, choose actions (actors/registry.ts, scheduler.ts)"]
  actors --> clock
```

1. **The clock.** [`src/game/clock.ts`](../src/game/clock.ts) counts the original's 18 ticks a second. Waits and frame pacing are measured in ticks; the browser supplies a monotonic time source and tests inject their own.
2. **The stage loop.** [`runStageFrames`](../src/game/flow/stage-play.ts) is the heart of play. Each pass follows the player (score, street cues, the camera and the encounter), handles death or completion, updates the timer and stamina panels, renders until no frame is pending, and prepares the next frame.
3. **The encounter.** [`StageDirector`](../src/game/world/stage.ts) advances the active street's encounter once a frame. The encounter is a generator written in TypeScript under [`src/scenarios`](../src/scenarios): it performs its effects in methods (`spawn`, `waitPast`, `pauseScrolling`…) and yields a small scheduling signal; [`src/game/scripting.ts`](../src/game/scripting.ts) resumes it on the next update or when a wait is satisfied.
4. **The actors, in slot order.** The entity pool holds five slots ([`pool.ts`](../src/game/entities/pool.ts)). Slots are visited from the highest down, and that order is part of the game: [`ActorRoster.prepareActions`](../src/game/actors/registry.ts) lets each live actor choose its next action, and [`ActorScheduler.advanceEntityActionFrames`](../src/game/actors/scheduler.ts) advances their animations. An actor is an instance of one class per kind, created from the kind registered in [`registry.ts`](../src/game/actors/registry.ts); its data (poses, moves, hits, spawn presets) stays outside the class.
5. **Render preparation.** [`RenderPreparation`](../src/game/rendering/scene/render-preparation.ts) snapshots every entity's geometry, applies the pending horizontal motion, refreshes the artwork owner records and places the street prop. It is the bridge from game state to what will be drawn.
6. **Scene composition.** [`SceneFrames`](../src/game/rendering/scene/frame.ts) compares what each actor would show now with what it last showed, builds a repaint box for every changed one, scrolls with the camera, and repaints the HUD band and the street band. [`sprite-composition.ts`](../src/game/rendering/scene/sprite-composition.ts) paints the sprites over the background of one rectangle; [`renderer.ts`](../src/game/rendering/scene/renderer.ts) holds the shared state (tile planes, clip rectangle, layers). Both graphics profiles draw into one 320 × 200 picture of palette indices; [`raster/`](../src/game/rendering/raster) holds the CGA and EGA specifics (the dither, the ink table).
7. **The presenter.** [`BrowserGame.present`](../src/game.ts) hands the index picture to [`decodeVideoFrame`](../src/game/rendering/display.ts), which maps indices to RGBA, and puts the result on the Canvas. Sound requests go to [`web-audio-speaker.ts`](../src/game/audio/web-audio-speaker.ts) in the same order they were made.

Frames outside play (the title, the high-score entry, the attract demo, the stage cards) use the same loop through [`waitWithSceneUpdates`](../src/game/controller.ts) and the other flows in [`src/game/flow`](../src/game/flow).

## Where content lives

| Kind of content                             | Where                                                                                                                                                                                                                                                     | What to touch to add one                                                        |
| ------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------- |
| A street's encounter (who spawns, when)     | [`src/scenarios`](../src/scenarios), one file per street                                                                                                                                                                                                  | A generator over the encounter scene; [Authoring a level](authoring-streets.md) |
| The list of playable streets                | [`original-streets.ts`](../src/scenarios/original-streets.ts)                                                                                                                                                                                             | Add the street; progression is each definition's `nextId`                       |
| A street's picture and background layout    | [`street-cues.ts`](../src/game/world/street-cues.ts), [`panorama.ts`](../src/game/rendering/scene/panorama.ts), [`assets/graphics/panoramas`](../assets/graphics/panoramas)                                                                               | Panorama files plus a layout id                                                 |
| Time limits, palette, momentum, checkpoints | the street's definition in its scenario file                                                                                                                                                                                                              | Fields of the definition                                                        |
| An enemy's poses and frames                 | [`src/data/poses`](../src/data/poses), [`actor-poses.ts`](../src/data/actor-poses.ts), [`assets/graphics/sprites`](../assets/graphics/sprites)                                                                                                            | Sprite BMPs and a pose table                                                    |
| An enemy's animations and moves             | [`src/data/actor-animations`](../src/data/actor-animations)                                                                                                                                                                                               | One file per family                                                             |
| An enemy's behaviour                        | [`src/game/actors`](../src/game/actors) and [`registry.ts`](../src/game/actors/registry.ts)                                                                                                                                                               | One class per kind; [Authoring an enemy](authoring-enemies.md)                  |
| Hits, damage and reactions                  | [`hits.ts`](../src/data/hits.ts), [`entity-rules.ts`](../src/data/entity-rules.ts), [`entity-roles.ts`](../src/data/entity-roles.ts)                                                                                                                      | Tables keyed by the kind                                                        |
| Spawn presets and positions                 | [`spawns.ts`](../src/data/spawns.ts), [`spawn-presets.ts`](../src/game/entities/spawn-presets.ts)                                                                                                                                                         | A preset per cast member                                                        |
| Artwork variants (the sprite budget)        | [`artwork-rules.ts`](../src/data/artwork-rules.ts)                                                                                                                                                                                                        | A region; two variants that can be on screen together must not overlap          |
| Sound cues and music                        | [`sound-cues.ts`](../src/game/audio/sound-cues.ts), [`music.ts`](../src/game/audio/music.ts), [`assets/music`](../assets/music)                                                                                                                           | A cue id, a priority and a score file                                           |
| Screen text, font, HUD layout               | [`screen-text.ts`](../src/game/ui/screen-text.ts), [`font.ts`](../src/game/ui/font.ts) (the glyph manifest: one `font.bmp` cell per drawn glyph), [`hud-layout.ts`](../src/data/hud-layout.ts), [`assets/graphics/font.bmp`](../assets/graphics/font.bmp) | Text rows, tile codes, a glyph cell and its manifest entry                      |
| Palettes and colours                        | [`sprite-colours.ts`](../src/game/rendering/raster/sprite-colours.ts), [`dither.ts`](../src/game/rendering/raster/dither.ts), [`screen.ts`](../src/game/rendering/screen.ts), [`video-format.ts`](../src/game/rendering/video-format.ts)                  | Per-profile ink and dither tables                                               |
| Title and splash pictures                   | [`assets/graphics`](../assets/graphics)                                                                                                                                                                                                                   | BMP files                                                                       |

## Rules that hold everywhere

- **Byte arithmetic is explicit.** `x` lives in a 512-unit world that wraps; pixel and row quantities wrap at 256; health and pending steps are signed. Use the helpers in [`coordinates.ts`](../src/game/entities/coordinates.ts) and [`encoding.ts`](../src/game/encoding.ts) rather than unbounded arithmetic.
- **Update order is part of the game.** Descending slot order, facing at refresh, linked follow-ups and the order of sound requests are pinned by the replays; do not reorder them without a recording that shows the original does.
- **Change one component at a time,** and run the gates in the [README](../README.md): `npm run verify`, the browser suite and, for anything that changes gameplay, rendering or sound, the locked `verify:reference`.
- **The evidence stays out of `src/`.** DOS registers, packed banks and planes belong in the test adapters; `src/` speaks in streets, stages, encounters and actors.

## Where things moved (15 December 2026)

Three branches rearranged the tree on the same day. The first block is on this branch (`work/levels`); the other two are on their own branches and reach `modernization` through the lead, so the paths in the tables above are the ones that hold until each merges. Search for the old path in this list first.

### On `work/levels`

| Was                                                                                                                     | Is                                                                                      | Why                                                                                                                                                                                                       |
| ----------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `rendering/scene/street-picture.ts`, `street-pictures.ts`                                                               | [`rendering/scene/panorama.ts`](../src/game/rendering/scene/panorama.ts)                | One `Panorama` module owns the compiled-art loader and the painter; a checkpoint entry is a patch over the street's opening panorama.                                                                     |
| `session/score-value.ts` (a byte pair plus carry)                                                                       | the same file, now a `Score` of six decimal places with `addWithDecimalAdjust`          | The one observable effect of the original's packed digits (an add on a non-decimal score) is an explicit rule; the byte code lives only in `tests/adapters/bcd-score.mjs`. `drawBcdScore` is `drawScore`. |
| literal masks and sizes in `display.ts`, `tile-lines.ts`, `tiles.ts`, `renderer.ts`, `view.ts`, `sprite-composition.ts` | named constants (`DITHER_COLUMN_MASK` is exported by `raster/dither.ts`)                | Residue sweep; no value changed.                                                                                                                                                                          |
| 21 byte-identical sprite BMPs                                                                                           | one file named by several poses (`assets/graphics/sprites/blank.bmp` for the 14 blanks) | `poseSheet(folder, poses, shared?)`; `tests/adapters/pose-pictures.mjs` rebuilds the former per-pose pictures for the pins.                                                                               |
| `font.bmp` laid out by tile code                                                                                        | 41 drawn glyphs in `FONT_SHEET_TILES` order                                             | The bars and the underscore stay draw rules. `tests/font-sheet.test.mjs` pins the glyph rows.                                                                                                             |
| `assets/music/unreachable/`                                                                                             | `tests/audio-cues/unreachable-cues/`                                                    | Cues no selector reaches are evidence, not shipped content; the build takes the directory as an argument.                                                                                                 |
| `tools/artwork/street-one.mjs`                                                                                          | `tools/artwork/png-image.mjs`                                                           | Named for what it does.                                                                                                                                                                                   |

### Incoming from `work/moves` (actors and entities)

| Was                                                                                     | Becomes                                                                                                                                                                                                                                                                                              |
| --------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/game/actors/<kind>.ts` (one file per enemy)                                        | `actors/<family>/actor.ts`, with `poses.ts`, `moves.ts`, `hits.ts`, `spawn.ts` beside it (families: basket-baller, bulldog, fatty, gorilla, granny, karate, mafioso, motorcyclist, player, props, scalper); helper actors are `ball-actor.ts`, `attack-actor.ts`, `hands-actor.ts`, `blade-actor.ts` |
| `src/data/poses/*`, `src/data/actor-animations/*`, `src/data/actor-poses.ts`            | the family folders, `actors/sheets.ts` and `actors/shared/{pose-sheet,types,frames,combat-moves,movement-moves,recovery-moves,effect-moves}.ts`                                                                                                                                                      |
| `src/data/hits.ts`, `entity-roles.ts`, `entity-rules.ts`, `spawns.ts`, `definitions.ts` | each family's `hits.ts` and `spawn.ts`, `actors/interactions.ts` (ids and the table builder) and `actors/families.ts` (the one registry). `entity-rules.ts` is dissolved into the code that applies each rule (lane rows in `EntityPool`)                                                            |
| `src/data/artwork-rules.ts`                                                             | `entities/artwork-rules.ts`                                                                                                                                                                                                                                                                          |
| `src/scenarios/cast.ts` and `SpawnPreset`                                               | a street spawns a family by name and edge                                                                                                                                                                                                                                                            |
| action names stored on behaviours; `mafiosoPatrol`-style method names                   | an explicit `ActionIdentity`; `patrol`, `standardWalk`, …                                                                                                                                                                                                                                            |

### Incoming from `work/assets` (session, audio, input)

| Was                                    | Becomes                                                                                                  |
| -------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| two cue tables (selectors, priorities) | one `SOUND_CUES` table in `audio/sound-cues.ts`; patches are written in whole frequency units            |
| `PlayerState.spawnMemory`              | removed (traced in [removed-actor-routines.md](removed-actor-routines.md))                               |
| `session/digits.ts`                    | removed; digits are formatted where drawn                                                                |
| `data/hud-layout.ts`                   | `ui/hud-layout.ts`                                                                                       |
| tunable constants spread across flows  | `src/game/parameters.ts` (`GameParameters`)                                                              |
| `ordinal ^ 3`                          | `session/player-ordinal.ts` (`otherPlayerOrdinal`; the review of ordinals 0 and 3 is open on board #453) |

After each merge, update the "Where content lives" rows that name `src/data/poses`, `actor-animations`, `hits.ts`, `entity-rules.ts`, `spawns.ts`, `artwork-rules.ts` and `hud-layout.ts`.
