# Authoring a street

Create **one definition per file** with `street({ … })`. It holds the picture, time limit, player attacks and checkpoint scripts. A definition can appear at any position in a game's list, even more than once. The [promenade example](../examples/promenade/street.ts) is a complete street with an optional enemy.

## The street

Import `street` and the entrance presets from the [street engine](../src/streets/engine/index.ts). Set `attacks` to the actions available to the player. Import the participating enemies from their own modules and pass each enemy’s `cast` to `scene.spawn` where it should enter. Those calls define the cast for the street, so there is no second list to maintain.

Each checkpoint supplies a generator that receives an `EncounterScene`. Use the scene to request entries, wait for a landmark or an enemy to leave, and pause scrolling for a fight. The [encounter](../src/streets/engine/encounter.ts) handles retries and resumes. The game handles input, movement, combat and drawing.

```ts
import { mafioso } from '../units/enemies/mafioso.js';
import { CombinationStrike, ForwardStrike, Sweep } from '../units/player/actions/index.js';
import { fromRight, street } from './engine/index.js';
import streetPicture from '../../assets/graphics/panoramas/street-1.png';

export const firstStreet = street({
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

- **timeLimitSeconds** is the countdown when the street is entered, a whole number of seconds from 1 to 999; the `street()` factory throws a `RangeError` for any other.
- **enemyReach** is how near the player must be, in world units, before the shipped enemies act. **fastMomentum** is about the player: the running-jump momentum fades faster (`GameParameters.jump.momentumDecay`). **attacks** are the player's attacks here, what the attack button does with a direction held: `up` and `forward`, and, where the street has them, `back` and `upForward`. Each is an action of [`src/units/player/actions`](../src/units/player/actions/index.ts), one file each, so a street can bring an attack of its own (a class that extends `Attack`). Down throws on every street, and moving is the same on all of them.
- **marks** are the places the script names, each declared once with its percent: `arriveAt('reinforcements')`. The ids are a type the street infers from this list, so a mistyped id does not compile.
- **panorama** is the picture, imported from its file under [`assets/graphics/panoramas`](../assets/graphics/panoramas); its width is the street's length in world columns (`street.columns`).
- **checkpoints** are the restart points in the order the player earns them. `at` says where one lies along the street, in percent of its length like every mark (left out at the opening, which lies at 0); `timePenaltySeconds` is taken off the time limit when a stage starts there (left out: 0); `gate` says where the end gate holds the picture when it is not the street's end. A stage that starts at checkpoint _n_ plays the stretches from _n_ on; the engine earns the next restart point when a stretch ends (the last stretch earns none), so a stretch holds no call for it.

A position is a percent of the street's length with two decimals; the engine turns it into the nearest column (`Street.columnAt` in [the street engine](../src/streets/engine/index.ts)), so two decimals reach every original column. Declare each one once, as a mark.

**Cleared.** A street is cleared when its last stretch has returned, the camera holds at the end gate and no enemy is left. The clear delay then runs, the time bonus is paid and the game selects the next street. A street with no enemy (the promenade) is cleared by walking right to the gate.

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

## Choosing the order

Pass a list to `game({ streets })` or `browserGame({ streets })`. For a custom list, finishing a street advances to the following entry and the last loops to the first. A one-street game starts at index `0` and repeats that street. Each player keeps their own `streetIndex` and checkpoint.

For a different route, supply `nextStreetIndex(currentIndex)`. It runs when a player clears a street. Return an integer from `0` through `streets.length - 1`. The game checks the destination before it changes the player's progress. Restarting after a death keeps the same index.

This example adds a street after the shipped ten and loops from it to street six. The other streets keep their [shipped order](../src/streets/shipped-streets.ts), including the turn from street seven to nine.

```ts
import { game } from '../game/game.js';
import { nextShippedStreetIndex, SHIPPED_STREETS } from './shipped-streets.js';

const extra = SHIPPED_STREETS.length;
const instance = game({
  streets: [...SHIPPED_STREETS, syntheticStreet],
  nextStreetIndex(index) {
    if (index === extra - 1) {
      return extra;
    }
    return index === extra ? 5 : nextShippedStreetIndex(index);
  },
});
instance.startSession(instance.newGame(1, extra));
```

The [title menu](../src/lobby/lobby.ts) shows index plus one. It initially offers up to three streets and remembers progress through street seven. The displayed stage number advances after each clear, independently of the route. Recordings use one-based street numbers.

## Testing it

1. **Component level.** [`startStreet({ streets, families, streetIndex, checkpoint })`](../tests/adapters/play-stage.mjs) enters a street without the menu; [tests/authoring-trial.test.mjs](../tests/authoring-trial.test.mjs) is a worked example.
2. **Through the controller.** [tests/synthetic-street.test.mjs](../tests/synthetic-street.test.mjs) enters the street at each checkpoint, lets frames run and asserts the cast spawned, then clears the street or kills the player.
3. **Progression.** Check the sequence of visited indices and the stage counter as in [the route tests](../tests/street-configuration.test.mjs).
4. **A tape.** For a street with no DOS original, record from the candidate, review the frames and check in the observations as a new fixture. Never edit the observations of the original streets (README, "Check gameplay").
5. **A browser.** [tests/browser-e2e/promenade-page.spec.mjs](../tests/browser-e2e/promenade-page.spec.mjs) plays the promenade page from the menu to the end gate.
6. **The gates.** `npm run verify` and `npm run test:e2e:browser`; the gameplay tapes of the shipped ten must stay on their baseline.
