# Architecture: a tour of `src/`

This is a guided walk for a new contributor. It follows one frame of play from the clock to the pixels, then says where each kind of content lives. The vocabulary is:

- A **street** is an authored place: its definition (with the scenery it draws), panorama and encounter script.
- A **stage** is a street being played: the session's active run through it.
- An **encounter** is the script of a street: the generator that spawns enemies, waits for the player and opens checkpoints.

The recorded fixtures and tapes still call a street a "level" or a "variant" and the encounter host `Level`, because they are never regenerated; the code says `streetId`, `Street` and `Encounter`. Sizes (`ActorSize`) are a different thing: they say how much of the street's room an actor needs.

## The shape of the program

```text
index.html
  └── BrowserGame  (src/game.ts)        DOM events, Web Audio, the clock
        ├── CanvasPresenter  (src/canvas-presenter.ts)   the picture on the Canvas and its size
        └── BadstrGame  (src/game/controller.ts)   the session loop and key polling
              ├── flow/        title menu, stage play, attract demo
              ├── components   one GameComponents object holds every subsystem
              │     ├── session/   players, scores, HUD, high scores
              │     ├── streets    registry, encounter host, StageDirector (world/)
              │     ├── actors/    one class per enemy kind, the scheduler
              │     ├── entities/  the five-slot entity pool, motion, geometry, assets
              │     ├── rendering/ scene, drawing, palette
              │     ├── audio/     score player, speaker
              │     └── input/     keyboard, controls
              └── scenarios/             the streets' encounters, outside the engine
```

`src/game.ts` and `src/canvas-presenter.ts` are the only files that touch the page. Everything under `src/game/` runs the same in a browser and in the Node tests, because it talks to the page through small interfaces (a clock, a presenter, a speaker, a key source). `src/game/components.ts` builds the subsystems; most classes take that `GameComponents` object and reach the others through it, so a class's dependencies are the `this.game.…` expressions in its body.

## How a frame is produced

```mermaid
flowchart TD
  clock["clock: 18 ticks a second (clock.ts)"] --> play
  play["stage play loop (flow/stage-play.ts)"] --> follow["follow the player: score, street cues, camera, encounter"]
  follow --> encounter["encounter script spawns and waits (world/stage.ts, encounter host)"]
  encounter --> deaths["player death or stage completion (session/players.ts)"]
  deaths --> panels["timer and stamina panels (session/hud.ts)"]
  panels --> frame["render the frame (controller.ts renderFrame)"]
  frame --> compose["scene preparation and composition (rendering/scene/frame.ts, compose.ts)"]
  compose --> present["presenter: indices to RGBA on Canvas (canvas-presenter.ts)"]
  present --> actors["next frame: advance animations, choose actions (actors/registry.ts, scheduler.ts)"]
  actors --> clock
```

1. **The clock.** [`src/game/clock.ts`](../src/game/clock.ts) counts the original's 18 ticks a second. Waits and frame pacing are measured in ticks; the browser supplies a monotonic time source and tests inject their own.
2. **The stage loop.** [`runStageFrames`](../src/game/flow/stage-play.ts) is the heart of play. Each pass follows the player (score, street cues, the camera and the encounter), handles death or completion, updates the timer and stamina panels, renders until no frame is pending, and prepares the next frame.
3. **The encounter.** [`StageDirector`](../src/game/world/stage.ts) advances the active street's encounter once a frame. The encounter is a generator written in TypeScript under [`src/scenarios`](../src/scenarios): it performs its effects in methods (`spawn`, `waitPast`, `pauseScrolling`…) and yields a small scheduling signal; [`src/game/scripting.ts`](../src/game/scripting.ts) resumes it on the next update or when a wait is satisfied.
4. **The actors, in slot order.** The entity pool holds five slots ([`pool.ts`](../src/game/entities/pool.ts)). Slots are visited from the highest down, and that order is part of the game: [`ActorRoster.prepareActions`](../src/game/actors/registry.ts) lets each live actor choose its next action, and [`ActorScheduler.advanceEntityActionFrames`](../src/game/actors/scheduler.ts) advances their animations. An actor is an instance of one class per kind, built by [`ActorRoster.create`](../src/game/actors/registry.ts) from the class its family names for the kind ([`families.ts`](../src/game/actors/families.ts)); its data (poses, moves, hits, spawn presets) stays outside the class.
5. **The frame: first the update, then the picture.** [`StreetRun.update`](../src/game/streets/street-run.ts) moves the camera on and then the entities ([`EntityMotion.update`](../src/game/entities/motion.ts): what is seen of each, its step across the street, its projected place). Drawing only reads the result: [`SceneFrames`](../src/game/rendering/scene/frame.ts) scrolls the street's underlay with the camera and calls [`composePicture`](../src/game/rendering/scene/compose.ts), which draws the whole picture every frame: the status panel's rows painted from its record of values with the text writer ([`hud-paint.ts`](../src/game/rendering/scene/hud-paint.ts)), the street from its panorama (the stage's plain background before the street enters), the text of the screen being shown (title, stage card, high scores) from its record of lines, then every entity's sprite over them, placed from the entity alone. What the picture keeps between frames is the player's origin correction. [`renderer.ts`](../src/game/rendering/scene/renderer.ts) holds that state; the picture and its backdrop are made in [`panorama.ts`](../src/game/rendering/scene/panorama.ts). The game draws into one 320 × 200 picture of palette indices; [`drawing.ts`](../src/game/rendering/drawing.ts) holds what can be drawn into it: a sprite, text and another picture.
6. **The presenter.** [`CanvasPresenter.present`](../src/canvas-presenter.ts) (called by `BrowserGame.present`) hands the index picture to [`decodePicture`](../src/canvas-presenter.ts), which maps indices to RGBA, and puts the result on the Canvas. Sound requests go to [`web-audio-speaker.ts`](../src/game/audio/web-audio-speaker.ts) in the same order they were made.

Frames outside play (the title, the high-score entry, the attract demo, the stage cards) use the same loop through [`waitWithSceneUpdates`](../src/game/controller.ts) and the other flows in [`src/game/flow`](../src/game/flow).

## The playfield

Positions run along x in world units on a ring of 512 that wraps (two pages of 256); the street is on the first page and the rest of the ring is off-screen, where opponents leave and re-enter. [`world/playfield.ts`](../src/game/world/playfield.ts) names every landmark once, with the picture; `isLeftOf` there is the one "left of" on a ring, cut open at the split between the two off-screen sides.

The picture, with every landmark numbered, is the header of that file.

## Where content lives

| Kind of content                                                                                          | Where                                                                                                                                                                                                                                                        | What to touch to add one                                                                                                                                           |
| -------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| A street's encounter (who spawns, when)                                                                  | [`src/scenarios`](../src/scenarios), one file per street                                                                                                                                                                                                     | A generator over the encounter scene; [Authoring a street](authoring-streets.md)                                                                                   |
| The list of playable streets                                                                             | [`original-streets.ts`](../src/scenarios/original-streets.ts)                                                                                                                                                                                                | Add the street; progression is each definition's `nextId`                                                                                                          |
| A street's picture and background                                                                        | [`panorama.ts`](../src/game/rendering/scene/panorama.ts), [`assets/graphics/panoramas`](../assets/graphics/panoramas)                                                                                                                                        | Panorama files plus the street's `panorama` name                                                                                                                   |
| Time limits, momentum, checkpoints                                                                       | the street's definition in its scenario file                                                                                                                                                                                                                 | Fields of the definition                                                                                                                                           |
| An enemy's poses and frames                                                                              | `src/game/actors/<family>/poses.ts` (built with [`pose-sheet.ts`](../src/game/actors/shared/pose-sheet.ts), assembled in [`sheets.ts`](../src/game/actors/sheets.ts)), bitmaps in [`assets/graphics/sprites`](../assets/graphics/sprites)                    | A pose sheet (`poseSheet(...)`) and its BMP files; [Authoring an enemy](authoring-enemies.md)                                                                      |
| An enemy's moves                                                                                         | `src/game/actors/<family>/moves.ts`; moves several families share are in [`src/game/actors/shared`](../src/game/actors/shared)                                                                                                                               | A move table in the family's `moves.ts`, read by its actor                                                                                                         |
| An enemy's behaviour                                                                                     | `src/game/actors/<family>/actor.ts`, named by its kind in [`families.ts`](../src/game/actors/families.ts)                                                                                                                                                    | An actor class, registered for its kind in the family                                                                                                              |
| Hits, damage and reactions                                                                               | `src/game/actors/<family>/hits.ts` for the families that have hits, [`interactions.ts`](../src/game/actors/interactions.ts) (the hit names and the table), [`families.ts`](../src/game/actors/families.ts)                                                   | The family's hit table, and an interaction id for each hit it can take                                                                                             |
| Spawn presets and positions                                                                              | `src/game/actors/<family>/spawn.ts`, [`families.ts`](../src/game/actors/families.ts), [`spawn-presets.ts`](../src/game/entities/spawn-presets.ts)                                                                                                            | A preset: starting health, scene position, facing and optional expiry                                                                                              |
| Sizes and places (room for two enemies)                                                                  | [`street-room.ts`](../src/game/entities/street-room.ts)                                                                                                                                                                                                      | A size; the street has room for two and each size says whom it fits beside                                                                                         |
| Sound cues and music                                                                                     | [`sound-cues.ts`](../src/game/audio/sound-cues.ts), [`score.ts`](../src/game/audio/score.ts), [`assets/music`](../assets/music)                                                                                                                              | A cue id, a priority and a score file                                                                                                                              |
| Tunable values (lives, clock and checkpoint penalties, time-bonus rounds, menu, table and attract waits) | [`parameters.ts`](../src/game/parameters.ts), one documented object per subject, pinned by `tests/parameters.test.mjs`                                                                                                                                       | A field of that object; byte wraps and layout geometry stay beside their code                                                                                      |
| The demo player's moves                                                                                  | [`input/attract-gestures.ts`](../src/game/input/attract-gestures.ts) (the demo's flow is `flow/attract-demo.ts`)                                                                                                                                             | A weighted gesture: the buttons to hold and how many polls to read them before choosing again                                                                      |
| Screen text, font, HUD layout                                                                            | [`screen-text.ts`](../src/game/ui/screen-text.ts), [`font.ts`](../src/game/ui/font.ts) (the glyph manifest: one `font.png` cell per drawn glyph), [`hud-layout.ts`](../src/game/ui/hud-layout.ts), [`assets/graphics/font.png`](../assets/graphics/font.png) | Text rows, tile codes, a glyph cell and its manifest entry                                                                                                         |
| Palettes and colours                                                                                     | [`palette.json`](../assets/graphics/palette.json), [`parameters.ts`](../src/game/parameters.ts)                                                                                                                                                              | The game palette (256 colours) and, under `colours`, the few the game paints itself                                                                                |
| Title and splash pictures                                                                                | [`assets/graphics`](../assets/graphics)                                                                                                                                                                                                                      | BMP files; the build decodes them ([`tools/build/shipped-artwork.mjs`](../tools/build/shipped-artwork.mjs)) and [`resources.ts`](../src/resources.ts) exposes them |

## Rules that hold everywhere

- **Byte arithmetic is explicit.** `x` lives in a 512-unit world that wraps; position and row quantities wrap at 256; health and pending steps are signed. Use the helpers in [`coordinates.ts`](../src/game/entities/coordinates.ts) and [`projection.ts`](../src/game/world/projection.ts) rather than unbounded arithmetic.
- **Update order is part of the game.** Descending slot order, facing at refresh, linked follow-ups and the order of sound requests are pinned by the replays; do not reorder them without a recording that shows the original does.
- **Change one component at a time,** and run the gates in the [README](../README.md): `npm run verify`, the browser suite and, for anything that changes gameplay, rendering or sound, the locked `verify:reference`.
- **The evidence stays out of `src/`.** DOS registers, packed banks and planes belong in the test adapters; `src/` speaks in streets, stages, encounters and actors.
