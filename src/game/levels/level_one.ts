import { DEFAULT_LEVEL_PALETTE } from './appearance.js';
import type { GameComponents } from '../components.js';
import { SpawnPreset } from '../entities/spawn_presets.js';
import { SpawnBehavior } from '../actors/action.js';
import type { ScriptSequence } from '../scripting.js';
import { Level, type LevelDefinition, type LevelScrollGate } from './level.js';

export const LEVEL_ONE_DEFINITION = {
  id: 1,
  nextId: 2,
  timeLimitSeconds: 160,
  backgroundLayout: 0,
  colors: DEFAULT_LEVEL_PALETTE,
} as const satisfies LevelDefinition;

export type LevelOneCheckpoint = 'opening' | 'second-encounter';

/** The two reachable restart points are encounter entry points, never serialized generators. */
export class LevelOne extends Level {
  constructor(
    game: GameComponents,
    readonly entryCheckpoint: LevelOneCheckpoint,
    scrollGate: LevelScrollGate,
  ) {
    super(game, LEVEL_ONE_DEFINITION, scrollGate);
  }

  protected override *execute(): ScriptSequence<boolean> {
    yield this.spawnPlayer('initialize-player');

    if (this.entryCheckpoint === 'opening') {
      yield this.spawn(SpawnPreset.MafiosoA, 'opening.first-enemy');
      yield this.absoluteProgressWait(50, 'opening.progress-50');
      yield this.spawn(SpawnPreset.MafiosoA, 'opening.second-enemy');
      yield this.absoluteProgressWait(60, 'opening.progress-60');

      this.triggerEnemyTimeouts();
      yield this.spawn(SpawnPreset.MafiosoA, 'opening.third-enemy');
      yield this.spawn(SpawnPreset.GrannyA, 'opening.granny');
      yield this.absoluteProgressWait(70, 'opening.progress-70');

      this.triggerEnemyTimeouts();
      yield this.spawn(SpawnPreset.MafiosoA, 'opening.command-01', SpawnBehavior.Patrol);
      yield this.absoluteProgressWait(80, 'opening.progress-80');

      this.encounter.scrollGate = 'encounter-paused';
      this.triggerEnemyTimeouts();
      yield this.spawn(SpawnPreset.MafiosoA, 'opening.command-02', SpawnBehavior.FastApproach);
      yield this.waitForEnemies(SpawnPreset.MafiosoA, 'opening.clear-mafioso');

      this.encounter.scrollGate = 'scrolling';
      this.advanceCheckpoint();
    }

    yield this.spawn(SpawnPreset.MafiosoA, 'second.first-enemy');
    yield this.absoluteProgressWait(90, 'second.progress-90');
    yield this.spawn(SpawnPreset.MafiosoB, 'second.mafioso-b', SpawnBehavior.Patrol);
    yield this.absoluteProgressWait(100, 'second.progress-100');

    this.triggerEnemyTimeouts();
    yield this.spawn(SpawnPreset.GrannyB, 'second.granny-b');
    yield this.spawn(SpawnPreset.MafiosoA, 'second.mafioso-a');
    yield this.spawn(SpawnPreset.Bulldog, 'second.bulldog');
    yield this.waitForEnemies(SpawnPreset.Bulldog, 'second.clear-bulldog');
    yield this.spawn(SpawnPreset.MafiosoA, 'second.final-enemy', SpawnBehavior.SlowApproach);
  }
}
