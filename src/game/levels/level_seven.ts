import { DEFAULT_LEVEL_PALETTE } from './appearance.js';
import type { GameComponents } from '../components.js';
import { SpawnPreset } from '../entities/spawn_presets.js';
import { SpawnBehavior } from '../actors/action.js';
import type { ScriptSequence } from '../scripting.js';
import { Level, type LevelDefinition, type LevelScrollGate } from './level.js';

export const LEVEL_SEVEN_DEFINITION = {
  id: 7,
  nextId: 9,
  timeLimitSeconds: 130,
  backgroundLayout: 1,
  colors: DEFAULT_LEVEL_PALETTE,
} as const satisfies LevelDefinition;

export type LevelSevenCheckpoint = 'opening' | 'second-encounter';

/** Restart progress selects a fresh encounter script for this original stage variant. */
export class LevelSeven extends Level {
  constructor(
    game: GameComponents,
    readonly entryCheckpoint: LevelSevenCheckpoint,
    scrollGate: LevelScrollGate,
  ) {
    super(game, LEVEL_SEVEN_DEFINITION, scrollGate);
  }

  protected override *execute(): ScriptSequence<boolean> {
    yield this.spawnPlayer('initialize-player');

    if (this.entryCheckpoint === 'opening') {
      yield this.spawn(SpawnPreset.GrannyA, 'opening.spawn-01-granny-a');
      yield this.spawn(SpawnPreset.GrannyB, 'opening.spawn-02-granny-b');
      yield this.absoluteProgressWait(60, 'opening.progress-60');
      this.triggerEnemyTimeouts();
      do {
        yield this.spawn(
          SpawnPreset.MafiosoA,
          'opening.spawn-03-mafioso-a',
          SpawnBehavior.SlowApproach,
        );
      } while (yield this.repeatUntilProgress(102, 'opening.wave-through-102'));

      this.encounter.scrollGate = 'encounter-paused';
      yield this.spawn(SpawnPreset.Gorilla, 'opening.spawn-04-gorilla', SpawnBehavior.Patrol);
      do {
        yield this.spawn(
          SpawnPreset.MafiosoA,
          'opening.spawn-05-mafioso-a',
          SpawnBehavior.MarginApproach,
        );
      } while (
        yield this.repeatWhileEnemiesRemain(SpawnPreset.Gorilla, 'opening.reinforce-gorilla')
      );

      this.triggerEnemyTimeouts();
      this.encounter.scrollGate = 'scrolling';
      this.advanceCheckpoint();
    }

    yield this.spawn(SpawnPreset.Scalper, 'second.spawn-01-scalper');
    yield this.spawn(SpawnPreset.GrannyA, 'second.spawn-02-granny-a');
    yield this.absoluteProgressWait(120, 'second.progress-120');
    this.triggerEnemyTimeouts();
    do {
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'second.spawn-03-mafioso-a',
        SpawnBehavior.SlowApproach,
      );
    } while (yield this.repeatUntilProgress(144, 'second.wave-through-144'));

    this.triggerEnemyTimeouts();
    yield this.spawn(SpawnPreset.Gorilla, 'second.spawn-04-gorilla', SpawnBehavior.Patrol);
    yield this.spawn(SpawnPreset.Fatty, 'second.spawn-05-fatty');
    yield this.spawn(SpawnPreset.GrannyB, 'second.spawn-06-granny-b');
  }
}
