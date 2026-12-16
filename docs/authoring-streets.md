# Authoring a street

Older commits, tapes and fixtures call a street a "level" or a "variant" (and its encounter host `Level`); the code says `streetId`, `StreetDefinition` and `Encounter`.

A street is three things: a **definition** (identity, successor, time limit, palette), a **scenario** (a TypeScript generator that spawns the cast and gates scrolling) and **art** (a panorama, with optional checkpoint patches). The engine needs no changes to play a street built from those three.

[tests/synthetic-street.test.mjs](../tests/synthetic-street.test.mjs) is the worked example: a street 11 that reuses street 6's panorama and cast, follows street 10 and loops back to street 6.

## Terms

- **Entry.** Three lists use the word, for three different things: the street's **checkpoints** it can be entered at
  (`'opening'`, `'second-encounter'`, ...), which are the names of its scenery's `checkpoints` and nowhere else; a
  panorama manifest's `entries` are the **art** of each of those (which columns show, and an optional patch); and an
  enemy cast's `entries` are the **edges** an enemy comes in from (`right`, `left`). The `entry` argument of a
  scenario is the first kind: one of the names in the street's `scenery.checkpoints`.
- **Wave.** One group of spawns a scenario repeats: `do { spawn... } while (yield repeatThrough(landmark))` runs
  again until the camera passes the landmark, or while an enemy of a preset is alive. A spawn that finds no
  room inside a repeating wave is skipped; outside one, it waits.
- **Five entities.** The game holds five entity slots, the player among them (`ENTITY_CAPACITY`). An enemy, a
  thrown blade or a purse each take one, so a wave never has more than four enemies and their throws alive
  together; a `spawn` with no free slot retries on the next update. The artwork rules can delay it too: two artwork
  variants that overlap in the sprite budget never share the screen (see the enemies guide).
- **Units.** A position along the street is a landmark: a percentage of its length (`percent(20.83)`), turned into a
  column of the panorama (`columnWidth` in its manifest; the camera shows 40). Durations are in updates, one per frame, and the time limit is in seconds.

## Imports

A scenario file imports these (relative to `src/scenarios/` with the compiled-output suffix, as the shipped streets do; the paths below are the sources):

| Name                                                                                 | Module                                        |
| ------------------------------------------------------------------------------------ | --------------------------------------------- |
| `SpawnBehavior`                                                                      | `src/game/actors/action.ts`                   |
| a family's spawn (`mafioso`, `granny`, ...)                                          | `src/game/actors/<family>/spawn.ts`           |
| `StreetDefinition`, `StreetLandmark`, `StreetScenario`, `StreetCheckpoint`           | `src/game/streets/definition.ts`              |
| `StreetPalette`, `DEFAULT_STREET_PALETTE`                                            | `src/game/streets/appearance.ts`              |
| `Ink` (the palette's colour names)                                                   | `src/game/rendering/raster/sprite-colours.ts` |
| the five sceneries (`GREY_STOOPS`, ...)                                              | `src/scenarios/sceneries.ts`                  |
| `Stretch`, `playFrom`, `arriveAt`, the entrances (`fromRight`, `rushFromRight`, ...) | `src/scenarios/street-beats.ts`               |
| `percent`                                                                            | `src/game/streets/progress.ts`                |
| `EncounterScene`                                                                     | `src/game/streets/encounter.ts`               |
| `ScriptSequence`                                                                     | `src/game/scripting.ts`                       |

A test imports the same modules from the built `dist/` tree and builds a registry with `StreetRegistry`
(`src/game/streets/registry.ts`) and `ORIGINAL_SCENARIOS` (`src/scenarios/original-streets.ts`).

## 1. The definition

```ts
// src/game/streets/definition.ts
export interface StreetDefinition {
  readonly id: number;
  readonly nextId: number;
  readonly timeLimitSeconds: number;
  /** How close the player must be for an enemy of this street to act on it, in world units. */
  readonly enemyReach: number;
  /** Whether the player's jump momentum fades faster here (3 an update, not 2). */
  readonly fastMomentum: boolean;
  /** The player's strikes here; none on a street where the attack buttons only recover or react. */
  readonly strikes: StreetStrikes | undefined;
  /** The picture it draws, how far it scrolls and where it restarts. */
  readonly scenery: StreetScenery;
  readonly colors: StreetPalette;
}
```

The synthetic street's definition:

```js
const syntheticStreet = {
  id: 11,
  nextId: 6,
  timeLimitSeconds: 90,
  enemyReach: 64,
  fastMomentum: true,
  strikes: { family: 'rising', sweep: true },
  scenery: GREY_STOOPS,
  colors: sixthStreet.colors,
};
```

- **id** identifies the content; it is also what the menu's starting-stage choice selects.
- **nextId** is the whole of progression. Street 10 has `nextId: 6`, which is the loop; the order 7 → 9 → 8 → 10 is data too. The displayed stage number only counts streets played (it wraps at 100), so the eighth street shown is street 9. [tests/stage-display.test.mjs](../tests/stage-display.test.mjs) pins both sequences.
- **timeLimitSeconds** starts the countdown shown in the HUD when the street is entered. It is a whole number of seconds from 1 to 999 (the clock counts whole seconds and the panel shows three digits); a `StreetRegistry` refuses any other value with a `RangeError`. The restart point's penalty is taken off it. The original values are 160 for street 1 and 120 for street 6, for example; see each `src/scenarios/level-*.ts`.
- **enemyReach** is how near the player must be, in world units, before the shipped enemies act on it (`isPlayerWithinStageReach()`; an enemy of your own may use it or measure its own distance). The original streets use 54, 60, 60 and then 64 (27, 30, 30 and 32 scene columns of two units); a smaller reach makes a street's enemies wait longer. **fastMomentum** is about the player, not the enemies: the player's running-jump momentum fades 3 an update instead of 2 (`GameParameters.jump.momentumDecay`), so a jump carries less far. The original has it from street 6 on (pinned in [tests/street-configuration.test.mjs](../tests/street-configuration.test.mjs)).
- **strikes** names the player's attacks on the street: a `family` (`'combination'`, `'repeated'`, `'rising'`, `'heldLinked'` or `'jumpKick'`, each a pair of the attack and the forward-plus-attack) and whether the player may `sweep`. The original streets 1 to 5 give one family each with the sweep, streets 6 to 10 repeat them without it. Every street states it; `undefined` (the startup street) knocks the player forward on the attack button and does nothing on forward plus attack.
- **colors** is a `StreetPalette` of three scene colors (`primary` and `secondary` foreground slots and the `backdrop`), in [src/game/streets/appearance.ts](../src/game/streets/appearance.ts). `DEFAULT_STREET_PALETTE` serves eight streets; `GREEN_STREET_PALETTE` changes only the primary slot. These are scene color indices; each graphics profile maps them to its own colors, so one definition serves CGA and EGA.
- **scenery** is the street's whole background (the shipped five are in `src/scenarios/sceneries.ts`; `GREY_STOOPS` and `BRICK_ROWHOUSES` offer two restart points, `opening` and `second-encounter`, the other three also `final-encounter`, and that decides how many stretches the scenario needs), stated once ([src/game/streets/scenery.ts](../src/game/streets/scenery.ts)): `panorama` names the picture under `assets/graphics/panoramas` (`'grey-stoops'`), `endColumn` is the world column where the end gate holds the picture, and `checkpoints` lists the restart points in the order the player earns them, each with the world column it opens at, the seconds it takes off the time limit (`timePenaltySeconds`: 0 at the opening, 30 and 40 at the later two in the shipped streets) and an `endColumn` of its own where the gate holds earlier. The five scenery objects of the shipped ten are in [src/scenarios/sceneries.ts](../src/scenarios/sceneries.ts); the checkpoints a street offers are exactly its scenery's. The picture's manifest states the same columns for the artwork tools, and entering a street throws if the two disagree ([tests/street-scenery.test.mjs](../tests/street-scenery.test.mjs) checks every shipped street).

## 2. The scenario

A scenario is a generator that receives the Scene API and yields scheduling signals. A street is its **stretches** in order: one per restart point it offers (`opening`, `second-encounter`, `final-encounter`), each a generator from that checkpoint to the next.

The play function enters the player and hands the stretches to `playFrom`, which begins at the checkpoint the player restarts from and runs every later one. [src/scenarios/street-three.ts](../src/scenarios/street-three.ts) is the example (the first stretch and the play function):

```ts
const opening: Stretch = function* (scene) {
  yield scene.spawn(mafioso, 'First rushing mafioso', rushFromRight);
  yield scene.spawn(mafioso, 'Second rushing mafioso', rushFromLeft);
  yield* arriveAt(scene, landmarks.scalperPair);
  yield scene.spawn(scalper, 'Scalper');
  yield scene.spawn(mafioso, 'Scalper escort', rushFromRight);
  yield* arriveAt(scene, landmarks.grannyPatrol);
  yield scene.spawn(mafioso, 'Patrol', patrolFromRight);
  // ... to the checkpoint fight, which ends with scene.resumeAtNextCheckpoint()
};

export function* playThirdStreet(
  scene: EncounterScene,
  entry: ThirdStreetEntry,
): ScriptSequence<boolean> {
  yield scene.spawnPlayer('Enter the third street');
  yield* playFrom(scene, entry, {
    opening,
    'second-encounter': secondEncounter,
    'final-encounter': finalEncounter,
  });
}
```

The vocabulary shared by every street is in [src/scenarios/street-beats.ts](../src/scenarios/street-beats.ts):

- `playFrom(scene, entry, stretches)`. The stretches record is typed by the street's entry union, so a street that offers a checkpoint must give it a stretch; a start without one throws. A street with two restart points (streets 1, 2, 6 and 7) has a two-member union and a two-stretch record.
- `arriveAt(scene, landmark, leaving?)`: wait until the camera passes the landmark, then let what is left of the previous wave leave (all enemies, or only `leaving`) in the same update. It replaces `yield waitPast(landmark); triggerEnemyTimeouts(leaving)`.
- The entrances: `fromRight`, `fromLeft`, `rushFromRight`, `rushFromLeft` (fast approach), `patrolFromRight`, `patrolFromLeft`, `slowFromRight`, `slowFromLeft`, `marginFromRight`, `repeatedFromRight`, and `patrolling` for a family with no side. Each is the `{ from?, behavior? }` argument of `spawn`.

| Scene call                                                         | Meaning                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                         |
| ------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `yield spawnPlayer(label)`                                         | Allocates the player. Always first; it consumes the update.                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `yield spawn(cast, label, { from?, behavior? })`                   | Spawns one actor. The cast (an `EnemyCast`: `mafioso`, `granny`, `gorilla`, ... from `src/game/actors/<family>/spawn.ts`, or your own `{ entries: { right: spawn } }`) holds the very `ActorSpawn` object its family registers and states how it enters; `from: 'right' \| 'left'` picks the edge for the two families that have two entries, and `SpawnBehavior` is the approach pattern. When the actor pool is full the spawn retries on the next update (`retry`), unless a wave is repeating, in which case it is skipped. |
| `yield waitPast(landmark)`                                         | Waits until the camera has passed `landmark.at`, a position along the street written as a percentage of its length: `{ name, at: percent(20.83) }`. The column is `round(length * percent / 100)`, where the length is the street's end-gate column (`streetLengthColumns`), so two decimals reach every original column; world columns include the 40-column prefill.                                                                                                                                                          |
| `do { ... } while (yield repeatThrough(landmark))`                 | A wave that repeats until the camera passes the landmark.                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `do { ... } while (yield repeatWhileEnemiesRemain(preset, label))` | A wave that repeats while an actor of that preset is alive.                                                                                                                                                                                                                                                                                                                                                                                                                                                                     |
| `yield waitForEnemies(preset, label)`                              | Waits until none of that preset is alive.                                                                                                                                                                                                                                                                                                                                                                                                                                                                                       |
| `pauseScrolling()` / `resumeScrolling()`                           | Hold the camera for a fight and release it. A fight is: pause, spawn the guard, wait for it, resume (`fightCheckpointGuard`).                                                                                                                                                                                                                                                                                                                                                                                                   |
| `advanceCheckpoint()`                                              | Earns the next restart point (the player's `checkpoint`). `resumeAtNextCheckpoint()` releases scrolling and earns it in one call.                                                                                                                                                                                                                                                                                                                                                                                               |
| `triggerEnemyTimeouts(preset?)`                                    | Makes lingering enemies (all, or one preset) leave; the player and props are exempt.                                                                                                                                                                                                                                                                                                                                                                                                                                            |

The `entry` argument is the checkpoint the street was entered from; `playFrom` skips the earlier stretches. The scenario is the street's whole encounter. **When a street is cleared:** when its generator has returned, the camera holds at the end gate (the scenery's `endColumn`, or the checkpoint's own) and no enemy is left alive; the clear delay then runs, the time bonus is paid and the street `nextId` names is entered. A street with no enemy at all (`src/examples/promenade/street.ts`: a stretch that yields nothing) is cleared by walking right to the gate, which is how the browser trial below proves a street from the menu to its end. Effects happen in methods and only scheduling signals are yielded, so same-update continuations and next-update pauses follow the engine's order; do not add your own waiting.

Look at [src/scenarios/street-five.ts](../src/scenarios/street-five.ts) for a street with fights that pause scrolling and an end-of-street scalper.

### Checking the room in the street and the entity cap

Three limits are invisible in the script. The street has room for two enemies at once (a speech bubble counts as one), so a third waits; only five entities fit (the player takes one); and the motorcyclist fits only when no other enemy is on screen (any two ordinary or tall enemies fit side by side).

When a spawn finds no room the engine retries it on the next update, or skips it in a repeating wave, and nothing says so. (One case the check does not model: an ordinary or tall enemy that arrives while a motorcyclist holds the street is dropped, not retried; `SIZE_MEASURES` says which sizes wait and which are dropped, and why.) [`checkStreetArtwork`](../tools/artwork-check.mjs) runs the scenario against a recording scene and names the street, the entry, the wave (the label of its first spawn), the spawn and the spawns holding what it needs:

```js
import { checkStreetArtwork } from './tools/artwork-check.mjs';
import { FAMILIES } from './dist/game/actors/families.js';
import { rolesOf } from './dist/game/actors/family-tables.js';

const roles = rolesOf([...FAMILIES, myFamily]);

for (const finding of checkStreetArtwork(myScenario, (kind) => roles[kind])) {
  console.log(finding.message);
}
// street 12 (opening), wave "Lead mafioso": Fatty (Fatty) comes while Lead mafioso (Mafioso) and Bulldog (Bulldog) already hold the 2 places for enemies; it waits until one leaves
```

A wave is a run of spawns with no wait, repeat or timeout between them, and it starts empty apart from the player, so actors an earlier wave left alive are not counted. The check changes no behaviour; a finding is information, and [tests/artwork-check.test.mjs](../tests/artwork-check.test.mjs) lists those of the shipped ten with what the engine does for each.

Whether new streets may exceed the original limits is undecided.

## 3. Art

The art of a street lives in [assets/graphics/panoramas/](../assets/graphics/panoramas): one manifest `<name>.json` and one PNG per graphics profile, named for what the picture shows (`grey-stoops`, `brick-rowhouses`, `park-fence`, `brick-shopfronts`, `poster-walls`).

The shipped ten streets use five pictures: a street and the one five places later name the same one in their `scenery`, which is how the original reuses its scenery. Excerpt of `poster-walls.json`:

```json
{
  "origin": { "x": 0, "y": 32 },
  "size": { "width": 1864, "height": 168 },
  "columnWidth": 8,
  "endColumn": 233,
  "images": { "cga": "poster-walls-cga.png", "ega": "poster-walls-ega.png" },
  "entries": {
    "opening": { "firstColumn": 0, "playableColumn": 40 },
    "second-encounter": { "firstColumn": 54, "playableColumn": 94 },
    "final-encounter": {
      "firstColumn": 132,
      "playableColumn": 172,
      "endColumn": 223,
      "patch": {
        "x": 1056,
        "y": 0,
        "width": 728,
        "height": 112,
        "images": {
          "cga": "poster-walls-final-encounter-cga.png",
          "ega": "poster-walls-final-encounter-ega.png"
        }
      }
    }
  }
}
```

- **The name** of the manifest (the file name minus its extension) is what a street's `scenery.panorama` says; the manifest lists no streets.
- **Images** are opaque, lossless RGB PNGs of the displayed pixels, 168 rows tall (display rows 32 to 199), one for CGA and one for EGA. Each is matched to the exact palette of its profile; CGA art contains only the four displayed CGA colors as the original dithers them, EGA art the sixteen RGBI colors. The build converts them to palette indices (CGA 0 to 3, EGA 0 to 15), gzips the lot into the bundle and the game draws those indices; nothing else is stored.
- **Entries** are the street's restart points in order (`opening`, then the checkpoints). `firstColumn` is the world column of the first visible column at entry and `playableColumn` the column where play begins after the 40-column prefill. They must agree with the street's `scenery` (the game checks this on entering).
- **Patches** redraw part of the opening for a later checkpoint (a 728 × 112 rectangle at x = 1056 here). The runtime does not copy the panorama per checkpoint: every entry shares the opening and carries only its rectangle (`src/game/rendering/scene/panorama.ts`, pinned by `tests/street-composition.test.mjs`). Entries without a patch are the opening itself.
- **The 230-column repeat.** Street 5's camera can scroll one column beyond its 233 columns of art. The original repeats the scenery with a period of 230 columns there, so `panorama.ts` reads `worldX - 230 * 8` past the right edge (`SCENERY_LOOP_COLUMNS`). A new street that scrolls past its art needs the period measured on the original, otherwise the read fails loudly.

`tools/artwork/README.md` explains how the original streets were measured and baked, and how to compare art against the original with the reference tooling. For a new street there is no original; check the art by playing it in both profiles.

## 4. Registering the street

Streets are a `StreetRegistry` ([src/game/streets/registry.ts](../src/game/streets/registry.ts)); the shipped ten are listed in [src/scenarios/original-streets.ts](../src/scenarios/original-streets.ts), where a scenario is its definition and its `play`; the checkpoints it supports are its scenery's, so there is no second list:

```ts
export const ORIGINAL_SCENARIOS: readonly StreetScenario[] = [
  { definition: firstStreet, play: playFirstStreet },
  // ...
  { definition: tenthStreet, play: playTenthStreet },
];
```

To add a street to the game: write a new file in `src/scenarios/` (named like the others, for example `street-eleven`) exporting the definition and `play` generator, append it to `ORIGINAL_SCENARIOS` (rename the list if it stops being the original ten), point the street that should lead to it at its id (`nextId`) and, for a loop, point it back.

The street is then reachable by progression and from the stage-select menu. **How an eleventh street is reached today:** by progression only, through `nextId`: the tenth street's `nextId` names it (it names 6, the loop, in the shipped game) and the eleventh names where play goes on, as the registry example below does. The menu only offers streets up to the furthest one reached, and the game remembers that record for streets below 8 only (`REMEMBERED_STREETS.trackedBelow` in `src/game/session/players.ts`, an original rule), so a street numbered 8 or more is never added to the menu's range.

A registry can also be built in a test and given to a game without changing the original ten:

```js
const streets = new StreetRegistry([
  ...ORIGINAL_SCENARIOS.map((scenario) =>
    scenario.definition === tenthStreet
      ? { ...scenario, definition: { ...tenthStreet, nextId: 11 } }
      : scenario,
  ),
  {
    definition: syntheticStreet,
    play: playSyntheticStreet,
  },
]);

await runSession(graphics, onBoundary, { streets });
```

`GameComponents` takes the registry in its options (`new GameComponents(random, { streets, families })`) and `BadstrGame` takes it as `GameEnvironment.streets`, beside `GameEnvironment.families`.

## 5. Testing it

0. **Play it at the component level.** [`tests/adapters/play-stage.mjs`](../tests/adapters/play-stage.mjs) `startStreet({ streets, families, streetId, checkpoint })` enters the street without the menu and `stage.update(n)` / `stage.until(done)` play it in the game's update order (see the enemies guide, section 8). [`tests/authoring-trial.test.mjs`](../tests/authoring-trial.test.mjs) is the worked example: a one-enemy street with its own family, played both ways.
1. **Play it through the real controller.** [tests/synthetic-street.test.mjs](../tests/synthetic-street.test.mjs) enters the street at each checkpoint, checks the street and checkpoint at `stage.enter`, lets 60 frames run and asserts the cast spawned, then either completes the street (the next street is entered) or kills the player (the same street restarts). Copy it and change the definition, cast and expectations. Run it in both profiles.
2. **Walk progression.** `advanceStageState()` on a game built with your registry returns each next street; assert the loop closes.
3. **Record a tape for the street.** Full-route coverage uses recorded input tapes: [tests/replays/ending-routes.mjs](../tests/replays/ending-routes.mjs) lists them (route id, level, checkpoint, frame count and key presses) and [tests/replays/scenarios.mjs](../tests/replays/scenarios.mjs) turns them into replays checked frame by frame against fixed observations. For a street that exists only in this game there is no DOS original to compare with: record the tape from the candidate, review the frames, and check in the observations as a new regression fixture. Never edit the observations of the original streets to make a test pass. See README's "Check gameplay" for how tapes and observations are produced.
4. **Play it in a browser, from the menu to the end gate.** [`tests/browser-e2e/promenade-page.spec.mjs`](../tests/browser-e2e/promenade-page.spec.mjs) bundles a page of its own (`src/examples/promenade/page.ts`, the recipe of the enemies guide's "A page of your own" without pictures or sounds), starts a one-player game from the menu (the street takes the first street's place in the page's registry, since the menu offers only the streets up to the furthest reached, see section 4), holds the right arrow and asserts that the stage number on the panel goes from 1 (the first street shows 1, one more for each street played) to 2, and that the clock started from the street's own limit. A page does not offer its game to the outside (`BrowserGame` keeps it private, and nothing in the game needs more), so the example page leaves its `BrowserGame` in `globalThis.trialGame` and `readGameState` in `tests/browser-e2e/page.mjs` is the one helper that reads the stage number and the clock from it.
5. **Run the gates.** `npm run verify` and `npm run test:e2e:browser`; `npm run verify:reference` compares only the original ten streets and must stay green when a street is added.
