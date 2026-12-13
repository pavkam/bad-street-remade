# Levels and scripts

All ten original stage variants execute ordinary TypeScript generators under [src/game/levels](../src/game/levels). Each file defines its configuration, restart entries and encounter sequence. The [registry](../src/game/levels/registry.ts) constructs a fresh level for each entry; it never restores a suspended generator from a previous life or player.

| Variant | Class/file                                      | Next variant | Time limit  | Restart entries |
| ------- | ----------------------------------------------- | ------------ | ----------- | --------------- |
| 1       | [LevelOne](../src/game/levels/level_one.ts)     | 2            | 160 seconds | 2               |
| 2       | [LevelTwo](../src/game/levels/level_two.ts)     | 3            | 150 seconds | 2               |
| 3       | [LevelThree](../src/game/levels/level_three.ts) | 4            | 150 seconds | 3               |
| 4       | [LevelFour](../src/game/levels/level_four.ts)   | 5            | 150 seconds | 3               |
| 5       | [LevelFive](../src/game/levels/level_five.ts)   | 6            | 150 seconds | 3               |
| 6       | [LevelSix](../src/game/levels/level_six.ts)     | 7            | 120 seconds | 2               |
| 7       | [LevelSeven](../src/game/levels/level_seven.ts) | 9            | 130 seconds | 2               |
| 8       | [LevelEight](../src/game/levels/level_eight.ts) | 10           | 140 seconds | 3               |
| 9       | [LevelNine](../src/game/levels/level_nine.ts)   | 8            | 150 seconds | 3               |
| 10      | [LevelTen](../src/game/levels/level_ten.ts)     | 6            | 150 seconds | 3               |

Names follow content variant IDs. The displayed stage counter advances independently: the original progression is **1 → 2 → 3 → 4 → 5 → 6 → 7 → 9 → 8 → 10 → 6**, then repeats the last five variants. Variant zero is startup metadata, not another playable level.

[Level](../src/game/levels/level.ts) owns the pending player spawn, typed spawn command, retry policy, scrolling gate and completion. Per-player checkpoint progress stays in `PlayerSession`. [StageDirector](../src/game/world/stage.ts) assembles the active level and exposes the same encounter record to background and lifecycle consumers. There are no stage-table cursors, saved stage-call returns, relative-progress scratch fields or duplicate mutable encounter records in production.

Scene setup, stage progression and timer initialization read the authored definitions directly through `getLevelDefinition` in the [registry](../src/game/levels/registry.ts). There is no second stage configuration table. Startup variant zero retains its separate metadata and has no encounter script.

[Level palettes](../src/game/levels/appearance.ts) share the default foreground, secondary and backdrop colors. Variants three and eight override only the primary foreground. [Scene color names](../src/game/rendering/scene/colors.ts) describe the game's configured EGA palette slots; CGA maps those same slots to its original patterns. These are not standard BIOS color indices. Each definition also selects one of five typed background layout IDs, repeated across variants six through ten. Per-column tile colors remain in the background layouts.

The [configuration comparisons](../tests/level-configuration.test.mjs) check every startup/level value against the frozen original table, verify palette names against the actual display colors, and compare progression and timer penalties against the saved readers. The full-game comparisons below also freeze those readers and scene setup choices on their reference side. Actor rules, input, drawing algorithms and sound sequencing retain their verified behavior.

## Execution rules

[Level](../src/game/levels/level.ts) extends [Script](../src/game/scripting.ts) directly. Each level implements its own generator; there is no separate `LevelOneScript` wrapper, `LevelStep` request object or `perform(step)` switch. Spawning, progress checks and enemy waits are protected instance methods. Calling a method performs its work immediately, before the generator yields.

```ts
yield this.spawnPlayer('initialize-player');
yield this.spawn(SpawnPreset.MafiosoA, 'opening.first-enemy');
yield this.absoluteProgressWait(50, 'opening.progress-50');
```

The yielded value is a primitive scheduling signal with no game command or payload:

- `Continue` resumes the generator in the same update.
- `Pause` defers following code until the next simulation update.
- `Wait` suspends a method that has registered its own retry closure. The closure retries only that operation on later updates; earlier generator effects do not replay.

The runner knows nothing about actors, positions, allocation or world progress. It never receives an action record to interpret. It uses no promises, timers or independent update loop. Cancellation removes the pending retry and closes the suspended generator once.

A repeated wave uses ordinary `do…while` code. `yield this.repeatUntilProgress(...)` and `yield this.repeatWhileEnemiesRemain(...)` preserve a boolean reply across the pause: true repeats on the next update; false continues immediately. The method has already evaluated the condition and updated the retry policy. A player spawn still consumes its update; an ordinary accepted enemy spawn may continue in the same update. These distinctions retain the allocation attempts and skip/retry ordering.

The entity timeout pass still runs once before encounter execution. All spawns use the original capacity and asset-allocation methods, including the distinction between an accepted request and an initialized actor. An accepted request without a new actor is consumed according to the original rules. Targeted timeout requests still distinguish spawn presets that share an actor kind.

`absoluteProgressWait(50)` waits while the existing world-column counter is at or below 50. It includes the 40-column background prefill and retains the counter's original period. It does not mean 50 pixels, frames or columns after visible play begins. The former spawn-position operand selects the actor's starting and fallback behavior, now an explicit argument to the spawn method. Its numeric meaning depends on the actor kind.

## Identities

[EntityKind](../src/game/entities/kinds.ts) preserves the 20 actor-role identities, including the player. [SpawnPreset](../src/game/entities/spawn_presets.ts) preserves the 22 descriptor identities. `MafiosoA` and `MafiosoB`, for example, share an actor kind but retain different starting values. A preset is not a live actor instance.

The [actor identities](actor-identities.md) name characters, their linked attacks and effects throughout level definitions. Numeric identities, preset values and sprite pixels remain unchanged. Mafioso and granny A/B presets retain their distinct starting health, timeout and position.

## Verification and limits

```sh
npm run test:levels
npm run verify
```

[Schedule comparisons](../tests/levels.test.mjs), together with [Level One's comparisons](../tests/level-one.test.mjs), cover all 26 reachable checkpoint entries under normal progression, capacity backpressure, allocation outcomes and wrapped world-column values. They compare every capacity/allocation attempt and full projected state on every update, through schedule completion. Level One uses 480 updates per case; the remaining variants use 960. The backpressure fixture forces short stalls even in waves whose asset mix does not naturally fill the shared pool.

[Whole-game comparisons](../tests/levels-game.test.mjs), together with [Level One's comparisons](../tests/level-one-game.test.mjs), cover 72 CGA/EGA scenarios. They compare every presented frame and tick, projected state on each gameplay frame, random-call order and actual timed speaker requests. Each scenario runs 240 gameplay frames and exercises alternating players, checkpoint restart or transition to the original successor. Sound-timer servicing stays enabled. Existing original-instruction game and lifecycle comparisons remain in place.

[Generator tests](../tests/scripting.test.mjs) check wait retention, delayed execution, response values, completion and cancellation. [Offline continuation projection](../tests/level-projection.mjs) records original correspondence; no original step numbers or addresses drive native scripts.

The [frozen interpreter](../tools/verification/levels/stage-reference.ts) and [476 original stage records](../tools/verification/levels/stage-programs.ts) are verification-only. Original custom stage-command probes exercise that frozen interpreter; they do not establish production support for arbitrary bytecode. The browser supports the authored stage variants and reachable checkpoints, and rejects invalid entries explicitly.

These comparisons establish the documented scenarios, not every possible playthrough or electrical audio output. [All actor kinds now use native behavior](actors.md). Recoverable checkpoints are under `.analysis/all-stages-2026-10-19`; Level One's earlier evidence remains under `.analysis/level-one-2026-10-19`.

The historical stage-migration verification run passed all **268 test groups** with zero lint warnings. Re-extraction reproduced all 481 generated files byte for byte. [The verification report](verification/stages.json) records the source hashes, comparison matrix, browser smoke checks and recoverable checkpoint locations. The frozen interpreter and archived custom-command probes are explicitly separate from native stage coverage.

The [direct-method scripting report](verification/direct-scripts.json) records the current 516-group verification, source hashes and before/accepted checkpoints for removal of yielded command objects. Earlier stage and actor reports describe their historical migration steps.
