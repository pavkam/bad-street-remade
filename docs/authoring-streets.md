# Authoring a street

A street is one file. It names its units, picture, time limit and player attacks, then describes what happens from each checkpoint. The same definition can appear anywhere in a campaign. The game supplies the clock and input. The [playfield](../src/playfield/playfield.ts) runs the script and resolves arrivals, movement, combat and departures.

The [street skill](../.agents/skills/authoring-streets/SKILL.md) gives a short script, the scenery rules and focused checks. For an enemy's own behavior use the [unit skill](../.agents/skills/authoring-units/SKILL.md).

## The street

Start with [the first street](../src/streets/street-one.ts) or the [Lurker example](../examples/lurker/street.ts). Import each enemy from its own file. Include it once in `units` and pass it directly to `scene.spawn`. A unit brings its own entrances, companions and pictures. Two streets can share the same definition. Two different definitions claiming the same name cause an error when the game starts.

The example below fits in a file under `src/streets/`. The guard fight holds the camera. Defeating the guard releases it and earns the next checkpoint. Restarting there skips the opening and deducts 30 seconds.

```ts
import { thug } from '../units/enemies/thug.js';
import { punchCombo, headbutt, spinKick } from '../units/player.js';
import { fromRight, panorama, street } from './engine/index.js';
import pizzaShop from '../../assets/graphics/panoramas/pizza-shop.png';
import fireEscape from '../../assets/graphics/panoramas/fire-escape.png';
import clothesline from '../../assets/graphics/panoramas/clothesline.png';
import brownstones from '../../assets/graphics/panoramas/brownstones.png';
import toZoo from '../../assets/graphics/panoramas/to-zoo.png';

export const guardStreet = street({
  units: [thug],
  timeLimitSeconds: 160,
  enemyReach: 54,
  attacks: { up: punchCombo, forward: headbutt, back: spinKick },
  panorama: panorama('guard-street', pizzaShop, fireEscape, clothesline, brownstones, toZoo),
  marks: [
    { id: 'reinforcements', percent: 43.1 },
    { id: 'checkpoint-fight', percent: 68.97 },
    { id: 'returning-patrol', percent: 77.59 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(thug, 'First opponent', fromRight);
        yield* scene.arriveAt('reinforcements');
        yield* scene.spawn(thug, 'Reinforcement', fromRight);
        yield* scene.arriveAt('checkpoint-fight');
        yield* scene.focus('Checkpoint thug', function* (focus) {
          const guard = yield* focus.spawn(thug, 'Checkpoint thug', fromRight);

          yield focus.defeated(guard);
        });
      },
    },
    {
      at: 34.48,
      timePenaltySeconds: 30,
      *play(scene) {
        yield* scene.arriveAt('returning-patrol');
        yield* scene.spawn(thug, 'Returning patrol', fromRight);
      },
    },
  ],
});
```

- **timeLimitSeconds** is the countdown when the street is entered, a whole number of seconds from 1 to 999; the `street()` factory throws a `RangeError` for any other.
- **enemyReach** is how near the player must be, in world units, before the shipped enemies act. **fastMomentum** is about the player: the running-jump momentum fades faster (`GameParameters.jump.momentumDecay`). **attacks** are the player's attacks here, what the attack button does with a direction held: `up` and `forward`, and, where the street has them, `back` and `upForward`. Use a generator from [the player](../src/units/player.ts) or supply your own `PlayerAction`.
- **marks** are the places the script names, each declared once with its percent: `arriveAt('reinforcements')`. The ids are a type the street infers from this list, so a mistyped id does not compile.
- **panorama** holds one imported picture or a row of [scenery sections](../assets/graphics/panoramas/README.md). The engine measures the finished picture in world columns (`street.columns`).
- **checkpoints** are the restart points in the order the player earns them. `at` says where one lies along the street, in percent of its length like every mark (left out at the opening, which lies at 0); `timePenaltySeconds` is taken off the time limit when a stage starts there (left out: 0); `gate` says where the end gate holds the picture when it is not the street's end; `panorama` gives a picture of the same size to show from that restart on, where the street has changed its looks. A stage that starts at checkpoint _n_ plays the stretches from _n_ on; the engine earns the next restart point when a stretch ends (the last stretch earns none), so a stretch holds no call for it.

A position is a percent of the street's length with two decimals; the engine turns it into the nearest column (`Street.columnAt` in [the street engine](../src/streets/engine/index.ts)), so two decimals reach every column of the longest street. Declare each one once, as a mark.

**Cleared.** A street is cleared when its last stretch has returned, the camera holds at the end gate and no enemy is left. The clear delay then runs, the time bonus is paid and the game selects the next street. A street with no enemy (the promenade) is cleared by walking right to the gate.

### Choosing attacks

Use the moves exported by [the player](../src/units/player.ts) in `attacks`. The keys `up`, `forward`, `back` and `upForward` choose what happens when the player holds that direction and presses Attack. Forward follows the player’s facing. Down always selects `lowGrab`.

| Move             | What the player does                                |
| ---------------- | --------------------------------------------------- |
| `punchCombo`     | Throws two short punches. Only the first can hit.   |
| `twoHandedPunch` | Winds up and lunges with both fists.                |
| `headbutt`       | Grabs, leans back and strikes with the forehead.    |
| `kneeDrive`      | Knees a held opponent repeatedly.                   |
| `turningKnee`    | Turns through the opponent with one raised knee.    |
| `risingLowBlow`  | Rises while striking low.                           |
| `spinKick`       | Steps back, turns and kicks from the ground.        |
| `slap`           | An open hand across the face: quick and light.      |
| `earClap`        | Both palms on the ears at once: stops the victim.   |
| `dustKick`       | Scuffs dirt into a face from afar: blinds, no harm. |
| `uppercut`       | Sinks, then a fist to the jaw that throws him back. |
| `jumpKick`       | Leaps and kicks in flight.                          |
| `swingOpponent`  | Swings the opponent from side to side while held.   |
| `overheadThrow`  | Holds the opponent overhead and throws on release.  |
| `piledriver`     | Lifts and slams the opponent down.                  |

## The scene

Each checkpoint runs a generator. Use `yield*` to run a sequence, `yield` to wait on one signal and a plain call for an immediate effect. Do not add waiting of your own.

| Scene call                                                                  | Meaning                                                                                                                             |
| --------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `yield* spawn(unit, label, { from?, behavior? })`                           | Requests one arrival and returns a handle for `defeated`. The playfield decides whether the arrival fits.                           |
| `yield waitPast(mark)`                                                      | Waits until the camera has passed the mark.                                                                                         |
| `do { ... } while (yield repeatThrough(mark))`                              | A wave that repeats until the camera passes the mark.                                                                               |
| `do { ... } while (yield repeatWhileEnemiesRemain(unit, label, { from? }))` | Repeats a wave while one of those enemies remains.                                                                                  |
| `yield waitForEnemies(unit, label, { from? })`                              | Waits for the last of those enemies to leave.                                                                                       |
| `yield* focus(label, function* (focus) { ... })`                            | A fight that holds the camera: scrolling stops, the block plays on `focus` (the same calls), and scrolling resumes when it returns. |
| `yield defeated(spawned)`                                                   | Waits until the last enemy using that entrance has left.                                                                            |
| `triggerEnemyTimeouts(unit?, { from? })`                                    | Makes lingering enemies leave: all of them, or one kind. The player and props are exempt.                                           |

`from` narrows a call to the enemies that came in from one side.

Use `yield* scene.arriveAt(mark, leaving?)` to wait for a mark and let what is left of the previous wave leave in the same update. The ways to come in are `fromRight`, `fromLeft`, `rushFromRight`, `rushFromLeft`, `patrolFromRight`, `patrolFromLeft`, `slowFromRight`, `slowFromLeft`, `marginFromRight`, `repeatedFromRight` and `patrolling` (from [`src/streets/engine/index.ts`](../src/streets/engine/index.ts)). The player enters before the first stretch; the engine does it.

A **wave** is a run of spawns with no wait, repeat or timeout between them. The street holds the player and four others, and at most two of those are enemies. While two are out, the script waits with the next spawn until one leaves. A wave that repeats skips it instead. A biker takes both places: he waits until both are free, and an ordinary or tall enemy sent in beside him is dropped. Wait for the last rider before the next fight. [`checkStreetArtwork`](../tools/gates/artwork-check.mjs) runs a street with a test scene and names every spawn that will wait or be skipped. Given the game's spawns it also refuses a spawn, wait or repeat that names a cast the game does not have (by street and label, as play would), and a stretch that makes no end in 10,000 calls (a loop that waits for a yes the check never gives). Run it for each new street.

After `npm run build`, run the check from the repository root. Replace the first import with the street being authored. Each finding identifies the checkpoint, wave and blocked arrival.

```sh
node --input-type=module <<'JS'
import { firstStreet as myStreet } from './dist/streets/street-one.js';
import { checkStreetArtwork } from './tools/gates/artwork-check.mjs';
import { cast } from './dist/playfield/cast.js';

const { kinds, spawns } = cast([], [myStreet]);
const findings = checkStreetArtwork(myStreet, (kind) => kinds[kind]?.attributes, spawns);
console.log(JSON.stringify({ columns: myStreet.columns, findings }));
JS
```

[tests/artwork-check.test.mjs](../tests/artwork-check.test.mjs) lists the findings of the shipped streets. Look at [src/streets/street-five.ts](../src/streets/street-five.ts) for fights that pause scrolling.

## The picture

Choose [scenery](../assets/graphics/panoramas/README.md) from left to right. Give the assembled panorama a unique name so tests can substitute scenery of the same size. Each section must be opaque, share a height and span whole columns. The engine joins them once before play. The camera can scroll across any join without starting an encounter or resetting the clock.

For a new shipped block, copy the edge strips from a compatible section. Preserve the first two and last two pixel columns on every row so the drainpipe and sidewalk meet. Match the curb height, perspective, light direction and scale of neighboring doors. Give the block one landmark. Keep the walking surface readable. The [section catalogue](../assets/graphics/panoramas/README.md#paint-a-section) specifies the indexed PNG format and dimensions.

Reuse a section or a whole stretch to extend a street. For example, give the landlord a second block of laundry to deal with.

```ts
const apartments = panorama('apartments', fireEscape, clothesline, brownstones);
const longStreet = panorama('double-rent', pizzaShop, apartments, apartments, toZoo);
```

Set `panorama: longStreet` in the street. Revisit the time limit, encounter marks, checkpoints and gates after changing the length. Their percentages now refer to the entire new picture. Keep the exit sign in sight at every gate and point it toward the next district in [playing order](../src/streets/shipped-streets.ts). The stage transition still happens between streets.

For a single fixed view, pass one screen-sized image directly, as in [Punch Lab](../examples/punch-lab/README.md).

[Adding a panorama](../assets/README.md#add-a-panorama) covers the build steps. [Shared geometry](../src/geometry.ts) scales the panorama to the full 200-unit camera height before converting its width to columns. At the shipped height of 200 pixels, each column spans eight pixels. The HUD overlays the first 32 rows. Paint all of them. A jump can reveal 16 rows, with another four visible during an impact. An image at twice the width and height covers the same street.

Keep restart points in percent.

## Choosing the order

Pass a list to `game({ streets })` or `browserGame({ streets })`. For a custom list, finishing a street advances to the following entry and the last loops to the first. A one-street game starts at index `0` and repeats that street. The player's record keeps the `streetIndex` and checkpoint.

For another order, supply `streetOrder`, a list of street indexes that names each street once at most. The [title menu](../src/lobby/lobby.ts) offers the streets in that order, a game started on a street shows its place there as the stage number, and play goes from each to the next. After the last it begins again. Only the [shipped route](../src/streets/shipped-streets.ts), `SHIPPED_ROUTE`, ends there, and the game is won. A list that swaps one shipped street for its own passes `streetOrder: SHIPPED_ROUTE`, as the [Lurker page](../examples/lurker/page.ts) does.

For a route that does not simply follow the order, supply `nextStreetIndex(currentIndex)`. It runs when a player clears a street. Return an integer from `0` through `streets.length - 1`, or `undefined` when the street just cleared is the last: the game is then won. The game checks the destination before it changes the player's progress. Restarting after a death keeps the same index.

This example adds a street after the last of the shipped route and loops from it to street six. The other streets keep their [shipped order](../src/streets/shipped-streets.ts), including the turn from street seven to nine.

```ts
import { game } from '../game/game.js';
import { guardStreet } from './guard-street.js';
import { nextShippedStreetIndex, SHIPPED_STREETS } from './shipped-streets.js';

const extra = SHIPPED_STREETS.length;
const instance = game({
  streets: [...SHIPPED_STREETS, guardStreet],
  nextStreetIndex(index) {
    if (index === extra) {
      return 5;
    }
    // The shipped route ends with nothing to follow: go on to the extra street instead.
    return nextShippedStreetIndex(index) ?? extra;
  },
});
instance.startSession(instance.newGame(extra));
```

The menu offers the first three streets of its order, then every street the player has reached. In [god mode](../examples/punch-lab/README.md#god-mode) it offers them all. The displayed stage number advances after each clear, independently of the route.

## Testing it

The [Lurker street test](../tests/lurker-enemy.test.mjs) supplies only the player as a shared unit. The street brings the Lurker and its escort. The Lurker brings its pebble. The test checks that the projectile appears during play and that another game never receives those custom units or their pictures.

1. Run the script from each checkpoint with [`startStreet`](../tests/adapters/play-stage.mjs). Check the first wave, a blocked spawn, a repeated wave and the exit. See the [authoring trial](../tests/authoring-trial.test.mjs).
2. Exercise the street through the controller. [The synthetic street](../tests/synthetic-street.test.mjs) verifies arrivals, a clear and a lost life. Check [the route](../tests/street-configuration.test.mjs) and the displayed stage number separately.
3. For a shipped street, write the expected guard, wave and checkpoint sequence in [the itinerary](../tests/gameplay/streets.json). Each stretch describes one part of the street. Check [the game loop](../tests/streets-game.test.mjs) from every entry. Include the intended successor, columns held by live guards and any special end gate. See [the testing guide](verifying-gameplay.md#streets).
4. Review the joins and gate in the browser. The [promenade test](../tests/browser-e2e/promenade-page.spec.mjs) plays a custom street from the menu to the exit.
5. Run `npm run test:gameplay`, then follow [project verification](../AGENTS.md#verification).
