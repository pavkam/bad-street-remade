# Authoring a unit in motion

Start with [Stomper](../examples/stomper/stomper.ts) for a fighter or [Lurker](../examples/lurker/lurker.ts) for one that throws a [companion](../examples/lurker/pebble.ts). Copy the example and its pictures. You can try the unit before it appears on any street.

## See a stride

Run these commands from the repository root.

```sh
npm run motion
```

Open the generated _test-results/motion/index.html_. Choose **Player → Walk**, press **Play** and switch between **1×** and **¼×**. The strip below shows every change of drawing. Click one and step through the surrounding samples with the arrow keys. The last sample shows the transition back to the first drawing.

![The eight drawings in the player's stride, aligned to the same moving origin.](player-stride.png)

The [player's walk](../src/units/player.ts) uses four poses held for about 167 ms each, with a second drawing halfway through each hold. At 54 world units per second the body advances nine units per pose and 36 per stride. A wide step can become a narrow step without pulling the head back. Look closely at the heel coming down and the knees bending around 500 ms.

## What belongs where

| Owner     | Decisions                                                                                                                                                                     |
| --------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Unit      | Its pictures, poses, vulnerable area, movement scripts, strikes, sounds and reactions. Keep these in its own file. Each arrival gets a fresh object with its own local state. |
| Companion | A projectile, bubble, drop or other independent object has its own poses and behavior. Register it in the owner's `companions`. Keep its PNGs beside the owner’s.             |
| Street    | Choose the cast, entrances, encounter order, landmarks and checkpoints in [the street definition](authoring-streets.md).                                                      |
| Playfield | Drive the street, admit arrivals, apply movement, resolve hits, handle the camera and draw each unit.                                                                         |

The [enemy guide](authoring-enemies.md) covers the factories, generators, hooks and tests. A carried knife belongs in its owner's drawing. Give an object a separate unit when it travels or reacts independently.

## Draw the poses

1. Sketch the whole action from anticipation through contact and recovery. Pick the first and last drawings of a cycle together. Read the [art direction](art-direction.md) and check the silhouette at game size.
2. Draw facing right. Choose a stable landmark, such as the belt buckle or the middle of a wheel. Put the planted foot on a common line. Keep the outline, costume, handedness and light source consistent. Check that the supporting leg changes when the other foot passes it.
3. Save an [indexed PNG](../assets/README.md#add-a-sprite) for each drawing. The shipped path for `WalkHeelFirst` is `assets/graphics/sprites/player/walk-heel-first.png`. Extra drawings share the base PNG's dimensions. Allow room for the highest knee and widest swing when choosing that canvas. Use transparent padding around the shorter drawings.
4. Use a pose for a game decision, such as landing, changing speed or exposing a different hurt box. Add drawings to its `frames` for motion within that decision. A blank pose uses `picture: null` with an explicit anchor and hurt box.
5. Express holds in milliseconds and speeds in world units per second. The game schedules the nearest simulation turn. Each pose divides its hold evenly among its drawings, starting with the base PNG. A one-shot keeps its last drawing. Use `durationMs` and `loop: true` for a repeating motion like a spinning ball.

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

## Try a new family or a specific move

```sh
# Load local TypeScript and its pictures without editing the shipped cast.
npm run motion -- --family examples/stomper/stomper.ts --poses Stand,Walk --hold 167 --speed 54 --extract --out test-results/stomper

# Use a unit's finite, zero-argument generator.
npm run motion -- --unit thug --move fastWalk --out test-results/thug

# Check an individual drawing sequence, including the return to guard.
npm run motion -- --unit player --poses FightingStance,ComboFirstPunch,FightingStance --hold 222 --out test-results/punch
```

Use a trusted local module for `--family`. The tool executes its exports with the game's PNG loaders. Choose `--unit` when the module exports multiple families. After building, `node tools/motion/index.mjs` accepts the same options for quick iterations on an external family. Rebuild after editing shipped pictures or code.

**Pose sheet** shows every declared pose in declaration order. It includes blank poses and shared pictures. Use **Walk**, **Hop**, **Roll** or a named move to check actual timing. The player uses its stride steps, and the fighters use their movement generators. The previews of rides, props and projectiles isolate the drawings and forward speed. A selected pose list applies one hold and speed to the sequence. Use [Punch Lab](../examples/punch-lab/README.md) or a test street to check the owner's release, random flight, real impacts, interruptions and decisions that need a target.

The bubble's **Drift** runs through its last visible drawing and disappearance. Its lettering stays readable on both sides. A move that removes the unit or hands control to another action ends the capture there.

## Review a change

1. Save a run with `--out test-results/before`. Repeat with the same options and `--out test-results/after`. Check both directions and the last-to-first transition.
2. Switch **Follow travel** off to see the full displacement. With it on, the viewer removes the average travel over the clip. This leaves sudden movement visible. Toggle **Previous drawing** to compare poses against the same grid.
3. Check the mint line and yellow marks. They show the lowest point of the clip and every opaque run on the current drawing's lowest row. Two feet can make two marks. During a plant, follow the same shoe. A hand, ball or weapon can become the lowest point instead.
4. The dashed guide follows the mean horizontal position of the top fifth of opaque pixels. For a walking figure, watch the head against the shoulders. The reported backward step measures the change in the center of all visible pixels against the travel direction. Rise measures the highest visible row. Both readings are maxima between adjacent samples. Use the images to distinguish intentional motion from an alignment mistake.
5. Watch again at normal speed on a light street and a dark one. Try starting, stopping, turning, taking a hit mid-step and moving with the camera. Check the release of a thrown object from both sides.

## Extract evidence

Each run writes a viewer, `<output>/motion.json` and one aligned contact sheet per sequence and direction. The viewer works offline. Keep the output directory together for linked downloads. Add `--extract` when an agent needs individual PNGs.

| File                             | Use                                                                                                                                                                                                                                                  |
| -------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `drawings/<owner>/<picture>.png` | Editable indexed PNG at source resolution. Shipped files are copied byte for byte. An external family's palette is reconstructed from its decoded pixels.                                                                                            |
| `<clip-id>/<sample>.png`         | Transparent samples with the same crop for the entire clip. These include scale, mirroring, registration and travel.                                                                                                                                 |
| `<clip-id>.png`                  | The drawings in order, aligned after subtracting average travel.                                                                                                                                                                                     |
| `<output>/motion.json`           | `clips[]` holds the unit, direction, bounds, travel, drawing-change indices and a timestamped `frames[]` list. A blank sample omits the image. Visible samples include the logical image path, placement, center, top, bottom and contact intervals. |

For a specific moment, select the closest `ms` and read its `file` and `image`. This example reads the player walk after an extraction.

```sh
npm run motion -- --unit player --extract --out test-results/player-motion
node --input-type=module <<'JS'
import { readFileSync } from 'node:fs'
const { clips } = JSON.parse(readFileSync('test-results/player-motion/motion.json'))
const clip = clips.find(c => c.id === 'player-walk-right')
const i = clip.frames.findIndex(frame => frame.ms >= 500)
console.table(clip.frames.slice(i - 1, i + 2).map(({ ms, image, file, center, contacts }) =>
  ({ ms, image, file, center, contacts: JSON.stringify(contacts) })))
JS
```

Keep generated reviews under `test-results`. Test timing and placement with controlled actors and stand-in art. Compare playback, game state and audio before refreshing any approved visual recording. Follow [the project checks](../README.md#check-it) and keep the original inputs.
