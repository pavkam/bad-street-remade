# Authoring a street

Older commits, tapes and fixtures call a street a "level" or a "variant" (and its encounter host `Level`); the code says `streetId`, `Street` and `Encounter`.

A street is **one value in one file**, an instance of `Street` (`new Street({ … })`): its identity, successor, time limit, the picture it draws and its restart points, each with the stretch of the street that follows it. The engine needs no change to play it. [tests/synthetic-street.test.mjs](../tests/synthetic-street.test.mjs) is a worked example: a street 11 that reuses street 6's picture, follows street 10 and loops back to street 6. [examples/promenade/street.ts](../examples/promenade/street.ts) is the smallest street that can be played from the menu.

## The street

Import `Street` and the entrance presets from the [street engine](../src/streets/engine/index.ts). Set `attacks` to the actions available to the player. Import the participating enemies from their own modules and pass each enemy’s `cast` to `scene.spawn` where it should enter. Those calls define the cast for the street, so there is no second list to maintain.

Each checkpoint supplies a generator that receives an `EncounterScene`. Use the scene to request entries, wait for a landmark or an enemy to leave, and pause scrolling for a fight. The [encounter](../src/streets/engine/encounter.ts) handles retries and resumes. The game handles input, movement, combat and drawing.

```ts
import { mafioso } from '../units/enemies/mafioso.js';
import { CombinationStrike, ForwardStrike, Sweep } from '../units/player/actions/index.js';
import { fromRight, Street } from './engine/index.js';
import streetPicture from '../../assets/graphics/panoramas/street-1.png';

export const firstStreet = new Street({
  id: 1,
  nextId: 2,
  timeLimitSeconds: 160,
  enemyReach: 54,
  attacks: { up: CombinationStrike, forward: ForwardStrike, back: Sweep },
  panorama: streetPicture,
  marks: [
    { id: 'reinforcements', percent: 43.1 },
    { id: 'checkpoint-fight', percent: 68.97 },
    { id: 'returning-patrol', percent: 77.59 },
  ],
  checkpoints: [
    {
      *play(scene) {
        yield* scene.spawn(mafioso.cast, 'First opponent', fromRight);
        yield* scene.arriveAt('reinforcements');
        yield* scene.spawn(mafioso.cast, 'Reinforcement', fromRight);
        yield* scene.arriveAt('checkpoint-fight');
        yield* scene.focus('Checkpoint mafioso', function* (focus) {
          const guard = yield* focus.spawn(mafioso.cast, 'Checkpoint mafioso', fromRight);

          yield focus.defeated(guard);
        });
      },
    },
    {
      at: 34.48,
      timePenaltySeconds: 30,
      *play(scene) {
        yield* scene.arriveAt('returning-patrol');
        yield* scene.spawn(mafioso.cast, 'Returning patrol', fromRight);
      },
    },
  ],
});
```

- **id** identifies the street; **nextId** is the whole of progression (the order 7 → 9 → 8 → 10 → 6 is data too). The displayed stage number only counts the streets played.
- **timeLimitSeconds** is the countdown when the street is entered, a whole number of seconds from 1 to 999; the `Street` constructor throws a `RangeError` for any other.
- **enemyReach** is how near the player must be, in world units, before the shipped enemies act. **fastMomentum** is about the player: the running-jump momentum fades faster (`GameParameters.jump.momentumDecay`). **attacks** are the player's attacks here, what the attack button does with a direction held: `up` and `forward`, and, where the street has them, `back` and `upForward`. Each is an action of [`src/units/player/actions`](../src/units/player/actions/index.ts), one file each, so a street can bring an attack of its own (a class that extends `Attack`). Down throws on every street, and moving is the same on all of them.
- **marks** are the places the script names, each declared once with its percent: `arriveAt('reinforcements')`. The ids are a type the street infers from this list, so a mistyped id does not compile.
- **panorama** is the picture, imported from its file under [`assets/graphics/panoramas`](../assets/graphics/panoramas); its width is the street's length in world columns (`street.columns`).
- **checkpoints** are the restart points in the order the player earns them. `at` says where one lies along the street, in percent of its length like every mark (left out at the opening, which lies at 0); `timePenaltySeconds` is taken off the time limit when a stage starts there (left out: 0); `gate` says where the end gate holds the picture when it is not the street's end. A stage that starts at checkpoint _n_ plays the stretches from _n_ on; the engine earns the next restart point when a stretch ends (the last stretch earns none), so a stretch holds no call for it.

A position is a percent of the street's length with two decimals; the engine turns it into the nearest column (`Street.columnAt` in [the street engine](../src/streets/engine/index.ts)), so two decimals reach every original column. Declare each one once, as a mark.

**Cleared.** A street is cleared when its last stretch has returned, the camera holds at the end gate and no enemy is left. The clear delay then runs, the time bonus is paid and the street `nextId` names is entered. A street with no enemy (the promenade) is cleared by walking right to the gate.

## The scene

A stretch is a generator over the scene; it yields scheduling signals and performs effects in methods, so same-update continuations and next-update pauses follow the engine's order. Do not add waiting of your own.

| Scene call                                                       | Meaning                                                                                                                             |
| ---------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- |
| `yield* spawn(cast, label, { from?, behavior? })`                | Spawns one unit and gives it back (`const guard = yield* spawn(...)`). $1                                                           |
| `yield waitPast(mark)`                                           | Waits until the camera has passed the mark.                                                                                         |
| `do { ... } while (yield repeatThrough(mark))`                   | A wave that repeats until the camera passes the mark.                                                                               |
| `do { ... } while (yield repeatWhileEnemiesRemain(cast, label))` | A wave that repeats while a unit of that cast is alive.                                                                             |
| `yield waitForEnemies(cast, label)`                              | Waits until none of that cast is alive.                                                                                             |
| `yield* focus(label, function* (focus) { ... })`                 | A fight that holds the camera: scrolling stops, the block plays on `focus` (the same calls), and scrolling resumes when it returns. |
| `yield defeated(spawned)`                                        | Waits until no enemy of the spawned one's kind is left.                                                                             |
| `triggerEnemyTimeouts(cast?)`                                    | Makes lingering enemies (all, or one cast) leave; the player and props are exempt.                                                  |

The beats of the scene: `scene.arriveAt(mark, leaving?)` waits for a mark and lets what is left of the previous wave leave in the same update; the entrances `fromRight`, `fromLeft`, `rushFromRight`, `rushFromLeft`, `patrolFromRight`, `patrolFromLeft`, `slowFromRight`, `slowFromLeft`, `marginFromRight`, `repeatedFromRight` and `patrolling` (from [`src/streets/engine/index.ts`](../src/streets/engine/index.ts)). The player enters before the first stretch; the engine does it.

A **wave** is a run of spawns with no wait, repeat or timeout between them. The game holds five units (the player among them) and the street has room for two enemies at once (a motorcyclist takes both), so a third spawn waits. [`checkStreetArtwork`](../tools/gates/artwork-check.mjs) plays a street against a recording scene and names every spawn that will wait or be skipped. Given the game's spawns it also refuses a spawn, wait or repeat that names a cast the game does not have (by street and label, as play would), and a stretch that makes no end in 10,000 calls (a loop that waits for a yes the check never gives). Run it on every new street:

```js
import { checkStreetArtwork } from './tools/gates/artwork-check.mjs';
import { FAMILIES } from './dist/units/families.js';
import { rolesOf, spawnsOf } from './dist/units/cast.js';

const families = [...FAMILIES, myFamily];
const roles = rolesOf(families);

for (const finding of checkStreetArtwork(myStreet, (kind) => roles[kind], spawnsOf(families))) {
  console.log(finding.message);
}
```

[tests/artwork-check.test.mjs](../tests/artwork-check.test.mjs) lists the findings of the shipped ten. Look at [src/streets/street-five.ts](../src/streets/street-five.ts) for fights that pause scrolling.

## The picture

A street draws one of the panoramas in [assets/graphics/panoramas](../assets/graphics/panoramas), which it imports (`import streetPicture from '../../assets/graphics/panoramas/street-1.png'`; the build decodes the file and stops with its name if it is wrong). Each of the shipped ten has its own. A picture of your own is a PNG there, its width the street's length (8 pixels to a column): [assets/README.md](../assets/README.md#add-a-panorama) lists the steps. The street states its restart points in percent. [tests/street-scenery.test.mjs](../tests/street-scenery.test.mjs) checks the shipped ten's places against the original's columns. The camera can scroll one column past the art where the original repeats the scenery (`SCENERY_LOOP_COLUMNS` in `src/playfield/street-scenery.ts`); a new street that scrolls past its art needs that period measured. The originals' measured layouts are in [tests/assets/street-layouts](../tests/assets/street-layouts/README.md).

## Adding it

Write a file in `src/streets/`, append the street to `SHIPPED_STREETS` in [shipped-streets.ts](../src/streets/shipped-streets.ts) and point the preceding street's `nextId` to its id. To try a custom list, pass it to the [game factory](../src/game/game.ts) with `game({ streets, families })`. Give each street a unique positive integer id. If the list only contains street 11, start a session there with `instance.startSession(instance.newGame(1, 11))`. The following test keeps the shipped ten intact.

```js
const streets = [
  ...SHIPPED_STREETS.map((original) =>
    original === tenthStreet ? { ...tenthStreet, nextId: 11 } : original,
  ),
  syntheticStreet,
];
```

The [title menu](../src/lobby/lobby.ts) starts with streets 1 through 3. It remembers progress through street 7, as in the original game. Players reach later streets through `nextId`.

## Testing it

1. **Component level.** [`startStreet({ streets, families, streetId, checkpoint })`](../tests/adapters/play-stage.mjs) enters a street without the menu; [tests/authoring-trial.test.mjs](../tests/authoring-trial.test.mjs) is a worked example.
2. **Through the controller.** [tests/synthetic-street.test.mjs](../tests/synthetic-street.test.mjs) enters the street at each checkpoint, lets frames run and asserts the cast spawned, then clears the street or kills the player.
3. **Progression.** `game.stagePlay.enterNextStreet()` goes on to each next street; assert the loop closes.
4. **A tape.** For a street with no DOS original, record from the candidate, review the frames and check in the observations as a new fixture. Never edit the observations of the original streets (README, "Check gameplay").
5. **A browser.** [tests/browser-e2e/promenade-page.spec.mjs](../tests/browser-e2e/promenade-page.spec.mjs) plays the promenade page from the menu to the end gate.
6. **The gates.** `npm run verify` and `npm run test:e2e:browser`; the gameplay tapes of the shipped ten must stay on their baseline.
