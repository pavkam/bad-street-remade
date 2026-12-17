# Authoring a street

Older commits, tapes and fixtures call a street a "level" or a "variant" (and its encounter host `Level`); the code says `streetId`, `Street` and `Encounter`.

A street is **one value in one file**, an instance of `Street` (`new Street({ … })`): its identity, successor, time limit, the picture it draws and its restart points, each with the stretch of the street that follows it. The engine needs no change to play it. [tests/synthetic-street.test.mjs](../tests/synthetic-street.test.mjs) is a worked example: a street 11 that reuses street 6's picture, follows street 10 and loops back to street 6. [examples/promenade/street.ts](../examples/promenade/street.ts) is the smallest street that can be played from the menu.

## The street

The class [`Street`](../src/streets/street.ts) holds everything about a level: its picture, its parameters and its script. Its methods answer what the engine asks of it (`restartAt`, `columnAt`). The entrances streets share are in [`src/actors/entry.ts`](../src/actors/entry.ts), and the type of the scene a stretch plays on (`EncounterScene`) is in [`street.ts`](../src/streets/street.ts). The enemies come from their own modules (`src/actors/<family>/<family>.ts`), whose `cast` is what a stretch spawns.

```ts
import { mafioso } from '../actors/mafioso.js';
import { fromRight } from '../actors/entry.js';
import greyStoops from '../../assets/graphics/panoramas/grey-stoops.png';
import { Street } from './street.js';

const reinforcements = 43.1;
const returningPatrol = 77.59;

export const firstStreet = new Street({
  id: 1,
  nextId: 2,
  timeLimitSeconds: 160,
  enemyReach: 54,
  strikes: { family: 'combination', sweep: true },
  panorama: greyStoops,
  checkpoints: [
    {
      *play(scene) {
        yield scene.spawn(mafioso.cast, 'First opponent', fromRight);
        yield* scene.arriveAt(reinforcements);
        yield scene.spawn(mafioso.cast, 'Reinforcement', fromRight);
      },
    },
    {
      at: 34.48,
      timePenaltySeconds: 30,
      *play(scene) {
        yield* scene.arriveAt(returningPatrol);
        yield scene.spawn(mafioso.cast, 'Returning patrol', fromRight);
      },
    },
  ],
});
```

- **id** identifies the street; **nextId** is the whole of progression (the order 7 → 9 → 8 → 10 → 6 is data too). The displayed stage number only counts the streets played.
- **timeLimitSeconds** is the countdown when the street is entered, a whole number of seconds from 1 to 999; the `Street` constructor throws a `RangeError` for any other.
- **enemyReach** is how near the player must be, in world units, before the shipped enemies act. **fastMomentum** is about the player: the running-jump momentum fades faster (`GameParameters.jump.momentumDecay`). **strikes** names the player's attacks here: a `family` and whether the player may `sweep`.
- **panorama** is the picture, imported from its file under [`assets/graphics/panoramas`](../assets/graphics/panoramas); its width is the street's length in world columns (`street.columns`).
- **checkpoints** are the restart points in the order the player earns them. `at` says where one lies along the street, in percent of its length like every landmark (left out at the opening, which lies at 0); `timePenaltySeconds` is taken off the time limit when a stage starts there (left out: 0); `gate` says where the end gate holds the picture when it is not the street's end; `panorama` names the picture shown from there on when part of the street looks different (left out: the street's picture). A stage that starts at checkpoint _n_ plays the stretches from _n_ on; the engine earns the next restart point when a stretch ends (the last stretch earns none), so a stretch holds no call for it.

A position is a percent of the street's length with two decimals; the engine turns it into the nearest column (`Street.columnAt` in [street.ts](../src/streets/street.ts)), so two decimals reach every original column. Write each one as a constant of its own above the street.

**Cleared.** A street is cleared when its last stretch has returned, the camera holds at the end gate and no enemy is left. The clear delay then runs, the time bonus is paid and the street `nextId` names is entered. A street with no enemy (the promenade) is cleared by walking right to the gate.

## The scene

A stretch is a generator over the scene; it yields scheduling signals and performs effects in methods, so same-update continuations and next-update pauses follow the engine's order. Do not add waiting of your own.

| Scene call                                                       | Meaning                                                                                                                                                                                                       |
| ---------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `yield spawn(cast, label, { from?, behavior? })`                 | Spawns one actor. `from` picks the edge for the families with two entries; the beats below are the usual arguments. A spawn that finds no room retries on the next update, or is skipped in a repeating wave. |
| `yield waitPast(landmark)`                                       | Waits until the camera has passed the landmark.                                                                                                                                                               |
| `do { ... } while (yield repeatThrough(landmark))`               | A wave that repeats until the camera passes the landmark.                                                                                                                                                     |
| `do { ... } while (yield repeatWhileEnemiesRemain(cast, label))` | A wave that repeats while an actor of that cast is alive.                                                                                                                                                     |
| `yield waitForEnemies(cast, label)`                              | Waits until none of that cast is alive.                                                                                                                                                                       |
| `pauseScrolling()` / `resumeScrolling()`                         | Hold the camera for a fight and release it (`fightCheckpointGuard` is a whole fight).                                                                                                                         |
| `triggerEnemyTimeouts(cast?)`                                    | Makes lingering enemies (all, or one cast) leave; the player and props are exempt.                                                                                                                            |

The beats of the scene: `scene.arriveAt(landmark, leaving?)` waits for a landmark and lets what is left of the previous wave leave in the same update; the entrances `fromRight`, `fromLeft`, `rushFromRight`, `rushFromLeft`, `patrolFromRight`, `patrolFromLeft`, `slowFromRight`, `slowFromLeft`, `marginFromRight`, `repeatedFromRight` and `patrolling` (from [`src/actors/entry.ts`](../src/actors/entry.ts)). The player enters before the first stretch; the engine does it.

A **wave** is a run of spawns with no wait, repeat or timeout between them. The game holds five actors (the player among them) and the street has room for two enemies at once (a motorcyclist takes both), so a third spawn waits. [`checkStreetArtwork`](../tools/gates/artwork-check.mjs) plays a street against a recording scene and names every spawn that will wait or be skipped. Given the game's spawns it also refuses a spawn, wait or repeat that names a cast the game does not have (by street and label, as play would), and a stretch that makes no end in 10,000 calls (a loop that waits for a yes the check never gives). Run it on every new street:

```js
import { checkStreetArtwork } from './tools/gates/artwork-check.mjs';
import { FAMILIES } from './dist/actors/families.js';
import { rolesOf, spawnsOf } from './dist/actors/cast.js';

const families = [...FAMILIES, myFamily];
const roles = rolesOf(families);

for (const finding of checkStreetArtwork(myStreet, (kind) => roles[kind], spawnsOf(families))) {
  console.log(finding.message);
}
```

[tests/artwork-check.test.mjs](../tests/artwork-check.test.mjs) lists the findings of the shipped ten. Look at [src/streets/street-five.ts](../src/streets/street-five.ts) for fights that pause scrolling.

## The picture

A street draws one of the panoramas in [assets/graphics/panoramas](../assets/graphics/panoramas), which it imports (`import greyStoops from '../../assets/graphics/panoramas/grey-stoops.png'`; the build decodes the file and stops with its name if it is wrong). The shipped ten use five by day and five at dusk. A picture of your own is a PNG there, its width the street's length (8 pixels to a column): [assets/README.md](../assets/README.md#add-a-panorama) lists the steps. The street states its restart points in percent; a checkpoint where the street looks different imports a whole picture of its own (`panorama: greyStoopsSecondEncounter`). [tests/street-scenery.test.mjs](../tests/street-scenery.test.mjs) checks the shipped ten's places against the original's columns. The camera can scroll one column past the art where the original repeats the scenery (`SCENERY_LOOP_COLUMNS` in `panorama.ts`); a new street that scrolls past its art needs that period measured. [tools/artwork/README.md](../tools/artwork/README.md) explains how the originals were measured.

## Adding it

Write a file in `src/streets/`, append the street to `SHIPPED_STREETS` in [game.ts](../src/game.ts) (or give a game its own list: `new Game({ randomInteger: random, streets, families })`, `GameEnvironment.streets`), and point the street that should lead to it at its id. A test builds a list without touching the ten:

```js
const streets = [
  ...SHIPPED_STREETS.map((original) =>
    original === tenthStreet ? { ...tenthStreet, nextId: 11 } : original,
  ),
  syntheticStreet,
];
```

The menu offers only the streets up to the furthest one reached, remembered for streets below 8 only (`REMEMBERED_STREETS.trackedBelow` in `src/lobby/menu.ts`, an original rule), so an eleventh street is reached through `nextId`.

## Testing it

1. **Component level.** [`startStreet({ streets, families, streetId, checkpoint })`](../tests/adapters/play-stage.mjs) enters a street without the menu; [tests/authoring-trial.test.mjs](../tests/authoring-trial.test.mjs) is a worked example.
2. **Through the controller.** [tests/synthetic-street.test.mjs](../tests/synthetic-street.test.mjs) enters the street at each checkpoint, lets frames run and asserts the cast spawned, then clears the street or kills the player.
3. **Progression.** `game.stagePlay.enterNextStreet()` goes on to each next street; assert the loop closes.
4. **A tape.** For a street with no DOS original, record from the candidate, review the frames and check in the observations as a new fixture. Never edit the observations of the original streets (README, "Check gameplay").
5. **A browser.** [tests/browser-e2e/promenade-page.spec.mjs](../tests/browser-e2e/promenade-page.spec.mjs) plays the promenade page from the menu to the end gate.
6. **The gates.** `npm run verify` and `npm run test:e2e:browser`; `npm run verify:reference` compares only the original ten and must stay green.
