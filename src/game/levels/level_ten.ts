import { DEFAULT_LEVEL_PALETTE } from './appearance.js';
import type { GameComponents } from '../components.js';
import { SpawnPreset } from '../entities/spawn_presets.js';
import { SpawnBehavior } from '../actors/action.js';
import type { ScriptSequence } from '../scripting.js';
import { Level, type LevelDefinition, type LevelScrollGate } from './level.js';

export const LEVEL_TEN_DEFINITION = {
  id: 10,
  nextId: 6,
  timeLimitSeconds: 150,
  backgroundLayout: 4,
  colors: DEFAULT_LEVEL_PALETTE,
} as const satisfies LevelDefinition;

export type LevelTenCheckpoint = 'opening' | 'second-encounter' | 'final-encounter';

/** Restart progress selects a fresh encounter script for this original stage variant. */
export class LevelTen extends Level {
  constructor(
    game: GameComponents,
    readonly entryCheckpoint: LevelTenCheckpoint,
    scrollGate: LevelScrollGate,
  ) {
    super(game, LEVEL_TEN_DEFINITION, scrollGate);
  }

  protected override *execute(): ScriptSequence<boolean> {
    yield this.spawnPlayer('initialize-player');

    if (this.entryCheckpoint === 'opening') {
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'opening.spawn-01-mafioso-a',
        SpawnBehavior.RepeatedApproach,
      );
      yield this.spawn(SpawnPreset.GrannyA, 'opening.spawn-02-granny-a');
      yield this.absoluteProgressWait(50, 'opening.progress-50');
      this.triggerEnemyTimeouts();
      yield this.spawn(SpawnPreset.BasketBaller, 'opening.spawn-03-basket-baller');
      do {
        yield this.spawn(
          SpawnPreset.MafiosoA,
          'opening.spawn-04-mafioso-a',
          SpawnBehavior.MarginApproach,
        );
      } while (yield this.repeatUntilProgress(94, 'opening.wave-through-94'));

      this.encounter.scrollGate = 'encounter-paused';
      yield this.spawn(SpawnPreset.Motorcyclist, 'opening.spawn-05-motorcyclist');
      yield this.waitForEnemies(SpawnPreset.Motorcyclist, 'opening.clear-motorcyclist');
      this.encounter.scrollGate = 'scrolling';
      yield this.spawn(SpawnPreset.Scalper, 'opening.spawn-06-scalper');
      this.advanceCheckpoint();
    }

    if (this.entryCheckpoint !== 'final-encounter') {
      yield this.absoluteProgressWait(99, 'second.progress-99');
      this.triggerEnemyTimeouts();
      do {
        yield this.spawn(SpawnPreset.Motorcyclist, 'second.spawn-01-motorcyclist');
      } while (yield this.repeatUntilProgress(172, 'second.wave-through-172'));

      this.encounter.scrollGate = 'encounter-paused';
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'second.spawn-02-mafioso-a',
        SpawnBehavior.MarginApproach,
      );
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'second.spawn-03-mafioso-a',
        SpawnBehavior.RepeatedApproach,
      );
      yield this.spawn(SpawnPreset.BasketBaller, 'second.spawn-04-basket-baller');
      yield this.waitForEnemies(SpawnPreset.BasketBaller, 'second.clear-basket-baller');
      this.encounter.scrollGate = 'scrolling';
      this.triggerEnemyTimeouts();
      this.advanceCheckpoint();
    }

    yield this.spawn(
      SpawnPreset.MafiosoA,
      'final.spawn-01-mafioso-a',
      SpawnBehavior.RepeatedApproach,
    );
    yield this.spawn(SpawnPreset.GrannyA, 'final.spawn-02-granny-a');
    do {
      yield this.spawn(SpawnPreset.Motorcyclist, 'final.spawn-03-motorcyclist');
    } while (yield this.repeatUntilProgress(218, 'final.wave-through-218'));

    yield this.spawn(SpawnPreset.BasketBaller, 'final.spawn-04-basket-baller');
    yield this.spawn(SpawnPreset.Fatty, 'final.spawn-05-fatty');
    yield this.spawn(
      SpawnPreset.MafiosoA,
      'final.spawn-06-mafioso-a',
      SpawnBehavior.RepeatedApproach,
    );
    yield this.spawn(
      SpawnPreset.MafiosoA,
      'final.spawn-07-mafioso-a',
      SpawnBehavior.MarginApproach,
    );
    yield this.spawn(SpawnPreset.Motorcyclist, 'final.spawn-08-motorcyclist');
    yield this.spawn(SpawnPreset.Motorcyclist, 'final.spawn-09-motorcyclist');
  }
}
