# Authoring a unit in motion

Start with [Stomper](../examples/stomper/stomper.ts) for a fighter or [Lurker](../examples/lurker/lurker.ts) for one that throws a [companion](../examples/lurker/pebble.ts). Copy the example and its pictures. You can try the unit before it appears on any street.

## Capture a stride

Run from the repository root. Build once, then call the CLI directly to keep stdout as one JSON document. The [unit skill](../.agents/skills/authoring-units/SKILL.md) summarizes the TypeScript used to declare a fighter and play its moves. The [enemy guide](authoring-enemies.md#the-declaration) gives the full vocabulary.

```sh
npm run build
node tools/motion/index.mjs --list --unit player
node tools/motion/index.mjs --unit player --move walk --at 500 --out test-results/before
```

The report points to both contact sheets. The `context` of each clip identifies the samples just before, at and after the requested moment, including the editable PNGs. File paths in a report are relative to its `out` directory. For a build and capture in one command use `npm run --silent motion -- --unit player --move walk`. Rebuild after changing shipped source or art. Local families passed with `--family` are loaded on every invocation.

![The eight drawings in the player's stride, aligned to the same moving origin.](player-stride.png)

The [player's walk](../src/units/player.ts) uses four short poses, with a second drawing halfway through each hold. The body advances the same distance with each pose, so a wide step can become a narrow step without pulling the head back. Look closely at the heel coming down and the knees bending in the middle of the stride.

## What belongs where

| Owner     | Decisions                                                                                                                                                                                                                                                         |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit      | Its pictures, poses, vulnerable area, movement scripts, strikes, sounds and reactions. Keep these in its own file. Each arrival gets a fresh object with its own local state.                                                                                     |
| Companion | A projectile, bubble, drop or other independent object has its own poses and behavior. Register it in the owner's `companions`. Keep its PNGs beside the owner’s. Another enemy that this one calls on or looks after, like the pimp's girls, is a companion too. |
| Street    | Choose the cast, entrances, encounter order, landmarks and checkpoints in [the street definition](authoring-streets.md).                                                                                                                                          |
| Playfield | Drive the street, admit arrivals, apply movement, resolve hits, handle the camera and draw each unit.                                                                                                                                                             |

The [enemy guide](authoring-enemies.md) covers the factories, generators, hooks and tests. A carried knife belongs in its owner's drawing. Give an object a separate unit when it travels or reacts independently.

## Draw the poses

1. Sketch the whole action from anticipation through contact and recovery. Pick the first and last drawings of a cycle together. Read the [art direction](art-direction.md) and check the silhouette at game size.
2. Draw facing right. Choose a stable landmark, such as the belt buckle or the middle of a wheel. Put the planted foot on a common line. Keep the outline, costume, handedness and light source consistent. Check that the supporting leg changes when the other foot passes it. A standing toe should stay on the same spot of the street while the body moves over it. [The planted feet check](../tests/tools/planted-feet.test.mjs) lists each walk it holds to that; run `npm run check:tools`. It also runs [the standing drawings check](../tests/tools/standing-drawings.test.mjs): in a pose that stands still, a foot may lift but not slide or leave the floor, and every drawing shows the same build.
3. Save an [indexed PNG](../assets/README.md#add-a-sprite) for each drawing. The shipped path for `WalkHeelFirst` is `assets/graphics/sprites/player/walk-heel-first.png`. Extra drawings share the base PNG's dimensions. Allow room for the highest knee and widest swing when choosing that canvas. Use transparent padding around the shorter drawings.
4. Use a pose for a game decision, such as landing, changing speed or exposing a different hurt box. Add drawings to its `frames` for motion within that decision. A blank pose uses `picture: null` with an explicit anchor and hurt box.
5. Express holds in milliseconds and speeds in world units per second. The game schedules the nearest simulation turn. Each pose divides its hold evenly among its drawings, starting with the base PNG. A one-shot keeps its last drawing. Use `durationMs` and `loop: true` for a repeating motion like a spinning ball.

The screen stretches pixels a little taller than wide, so draw balls and wheels slightly squat in the PNG and check that they look round at the displayed shape.

A shipped pixel spans one world unit at `artScale: 2`. A family's own pictures default to `artScale: 1`, where one pixel spans two units. Use `pictureOptions: { artScale: 2 }` when bringing your own drawings at the shipped density. The display scales the result to the screen.

## Align the body

The rules apply a whole step at the start of its hold. The renderer spreads the visible travel over that hold and keeps the old drawing's placement until the next drawing takes over. A change in the width of the PNG has no speed of its own.

Use `bearing` to place the base picture horizontally and `bottomInset` to raise it from the ground. Keep `anchor` and `hurt` for the rules. For most extra drawings a filename such as `frames: ['walk-foot-passing']` is enough. An extra drawing that needs a small correction can name it explicitly.

```ts
WalkLongStride: {
  bearing: 4,
  frames: [{ picture: 'walk-heel-lift', offsetX: -4, extraHeight: 1 }],
  anchor: 44,
  hurt: { near: 8, far: 26, floor: 28, ceiling: 80 },
},
```

| Adjustment    | Visible effect in world units                                                                           |
| ------------- | ------------------------------------------------------------------------------------------------------- |
| `offsetX`     | Positive moves forward. Mirroring reverses this adjustment.                                             |
| `offsetY`     | Positive moves down. Use it for clear rows below a foot or shoulder.                                    |
| `extraHeight` | Extends the drawing upward with its bottom fixed. Use sparingly for small differences in crouch height. |

These adjustments affect only the named drawing. If a correction distorts the proportions or masks a missing transition, redraw that part of the movement. When working on a jump, leave the arc in the move script. When working on a roll, follow the center of the body and the point touching the floor.

## Discover a unit and select a move

```sh
node tools/motion/index.mjs --list
node tools/motion/index.mjs --family examples/lurker/lurker.ts --list
node tools/motion/index.mjs --family examples/lurker/lurker.ts --unit pebble --list
node tools/motion/index.mjs --family examples/stomper/stomper.ts --move stomp --at 333 --out test-results/stomp
node tools/motion/index.mjs --family examples/stomper/stomper.ts --poses Stand,Walk --hold 167 --speed 54 --extract --out test-results/stomper
```

- `--list` reports available units, preview moves and pose keys without writing files. Add `--unit` for the PNGs behind each pose and the actor's zero-argument generators. A blank pose has an empty image list.
- `--family` executes a trusted local TypeScript module using the game's PNG loaders. Choose an exported family with `--unit` if several are exported. A single owner also exposes its companions for inspection.
- `--move` runs a named preview, such as `walk`, or a finite zero-argument generator, such as `stomp`. A named preview takes precedence. Generator discovery describes the function signature. Some generators loop, need a partner or depend on an encounter. Use `--poses` for those drawings.
- `--poses` accepts comma-separated pose keys in order, including repeated keys. The optional `--hold` in milliseconds and `--speed` in world units per second apply to this sequence only.
- Omitting a move and pose list captures the named previews and a pose sheet in declaration order. The sheet includes blank poses and shared drawings. Omitting the unit as well captures the whole shipped cast and the fight cloud.

Each clip runs a fresh actor with the game's random integer source fixed at zero. The player uses its stride steps. Fighters run their movement generators. The previews of rides, props and projectiles isolate their drawings and speed. The bubble's drift ends when it disappears. A move that hands control to another action ends the capture at that transition. Check releases, flight, impacts, sound and interruption timing on a test street or in [Punch Lab](../examples/punch-lab/README.md).

## Compare two runs

After an edit to the shipped player, rebuild and repeat the same selection in a new directory.

```sh
npm run build
node tools/motion/index.mjs --unit player --move walk --at 500 --compare test-results/before --out test-results/after
```

The CLI reports errors on stderr and exits nonzero for invalid requests and incompatible comparisons. Compare the same unit, move or pose list, speed and hold. `--at` and `--extract` only select the output files. The full motion is measured in each run.

1. Read both clips' `delta` fields. Values are current minus earlier. For a registration fix, confirm `durationMs` and signed `travel` stayed consistent with the intended move. Travel uses the center of the visible pixels at the two ends of the clip. Inspect the move itself if it ends in a turn, blank or different pose.
2. Inspect `peaks`. Each positive maximum includes the destination sample index, milliseconds and the two logical image names. `reverse` measures movement of the visible center against travel, `rise` measures the top edge moving upward and `floorChange` measures absolute movement of the bottom edge. All are in world units between adjacent visible samples. The measurements can also describe an intentional crouch, jump or turn.
3. Inspect the contact sheets for both facings and check the loop boundary. Request the time of a suspicious peak with `--at`. Compare the same shoe across samples. `contacts` holds every opaque interval on the lowest row. A hand, ball or weapon can be lower than the feet. `crown` tracks the mean horizontal position of the top fifth of opaque pixels.
4. Verify the changed motion at normal speed on light and dark streets. Include starts, stops, turns, camera movement, mid-step hits and the owner's release of any projectile.

For example, locate the worst backward step of the right-facing stride and extract the surrounding samples without reading the full trace into the agent context.

```sh
ms=$(node -p "require('./test-results/after/summary.json').clips.find(c => c.id === 'player-walk-right').peaks.reverse.ms ?? 0")
node tools/motion/index.mjs --unit player --move walk --at "$ms" --out test-results/detail
```

## Output files

| Output                           | Contents                                                                                                                                                                                           |
| -------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `<out>/summary.json`             | Same JSON as stdout. The selection, clip IDs, contact sheet paths, duration, signed travel, peak transitions and optional comparison deltas and context.                                           |
| `<out>/motion.json`              | Full `clips[]` with bounds, drawing-change indices and every timestamped frame. Visible frames record the logical image, placement, center, top, bottom and contacts. Blank frames omit the image. |
| `<clip-id>.png`                  | Drawing changes in reading order with average travel removed. The last sample of a loop is in the trace and repeats the first drawing.                                                             |
| `drawings/<owner>/<picture>.png` | Editable indexed artwork for exported samples. Shipped files are copied byte for byte. An external family's palette is reconstructed from decoded pixels.                                          |
| `<clip-id>/<index>.png`          | Transparent samples with the same crop for the entire clip. These include scale, mirroring, alignment and travel.                                                                                  |

Use `--at` with one move or pose sequence for the nearest sample and its available neighbors, or `--extract` for all samples. Add `--viewer` only for an offline HTML preview. No browser is needed for capture or comparison.

Keep generated reviews under `test-results`. Use stand-in pictures for tests of the renderer. Check [the movement and combat cases](verifying-gameplay.md) after changing a pose. Explain changes to contact, timing or travel before updating an expectation. Follow [the project checks](../AGENTS.md#verification).
