import { DEFAULT_LEVEL_PALETTE } from './appearance.js';
import type { GameComponents } from '../components.js';
import { SpawnPreset } from '../entities/spawn_presets.js';
import { SpawnBehavior } from '../actors/action.js';
import type { ScriptSequence } from '../scripting.js';
import { Level, type LevelDefinition, type LevelScrollGate } from './level.js';

export const LEVEL_FIVE_DEFINITION = {
  id: 5,
  nextId: 6,
  timeLimitSeconds: 150,
  backgroundLayout: 4,
  colors: DEFAULT_LEVEL_PALETTE,
} as const satisfies LevelDefinition;

export type LevelFiveCheckpoint = 'opening' | 'second-encounter' | 'final-encounter';

/** Restart progress selects a fresh encounter script for this original stage variant. */
export class LevelFive extends Level {
  constructor(
    game: GameComponents,
    readonly entryCheckpoint: LevelFiveCheckpoint,
    scrollGate: LevelScrollGate,
  ) {
    super(game, LEVEL_FIVE_DEFINITION, scrollGate);
  }

  protected override *execute(): ScriptSequence<boolean> {
    yield this.spawnPlayer('initialize-player');

    if (this.entryCheckpoint === 'opening') {
      yield this.spawn(SpawnPreset.Fatty, 'opening.spawn-01-fatty');
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'opening.spawn-02-mafioso-a',
        SpawnBehavior.SlowApproach,
      );
      yield this.absoluteProgressWait(55, 'opening.progress-55');
      this.triggerEnemyTimeouts(SpawnPreset.MafiosoA);
      do {
        yield this.spawn(
          SpawnPreset.MafiosoA,
          'opening.spawn-03-mafioso-a',
          SpawnBehavior.SlowApproach,
        );
      } while (yield this.repeatUntilProgress(94, 'opening.wave-through-94'));

      this.encounter.scrollGate = 'encounter-paused';
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'opening.spawn-04-mafioso-a',
        SpawnBehavior.RepeatedApproach,
      );
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'opening.spawn-05-mafioso-a',
        SpawnBehavior.RepeatedApproach,
      );
      yield this.waitForEnemies(SpawnPreset.MafiosoA, 'opening.clear-mafioso-a');
      this.encounter.scrollGate = 'scrolling';
      yield this.spawn(SpawnPreset.Scalper, 'opening.spawn-06-scalper');
      this.advanceCheckpoint();
    }

    if (this.entryCheckpoint !== 'final-encounter') {
      yield this.spawn(SpawnPreset.GrannyB, 'second.spawn-01-granny-b');
      do {
        yield this.spawn(
          SpawnPreset.MafiosoA,
          'second.spawn-02-mafioso-a',
          SpawnBehavior.SlowApproach,
        );
      } while (yield this.repeatUntilProgress(150, 'second.wave-through-150'));

      this.triggerEnemyTimeouts();
      yield this.spawn(SpawnPreset.Bulldog, 'second.spawn-03-bulldog');
      do {
        yield this.spawn(
          SpawnPreset.MafiosoA,
          'second.spawn-04-mafioso-a',
          SpawnBehavior.RepeatedApproach,
        );
      } while (yield this.repeatUntilProgress(172, 'second.wave-through-172'));

      this.encounter.scrollGate = 'encounter-paused';
      yield this.spawn(SpawnPreset.BasketBaller, 'second.spawn-05-basket-baller');
      yield this.waitForEnemies(SpawnPreset.BasketBaller, 'second.clear-basket-baller');
      this.encounter.scrollGate = 'scrolling';
      this.triggerEnemyTimeouts();
      yield this.spawn(SpawnPreset.Scalper, 'second.spawn-06-scalper');
      this.advanceCheckpoint();
    }

    yield this.spawn(SpawnPreset.GrannyB, 'final.spawn-01-granny-b');
    do {
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'final.spawn-02-mafioso-a',
        SpawnBehavior.SlowApproach,
      );
    } while (yield this.repeatUntilProgress(220, 'final.wave-through-220'));

    this.triggerEnemyTimeouts();
    yield this.spawn(SpawnPreset.Motorcyclist, 'final.spawn-03-motorcyclist');
  }
}
