import { DEFAULT_LEVEL_PALETTE } from './appearance.js';
import type { GameComponents } from '../components.js';
import { SpawnPreset } from '../entities/spawn_presets.js';
import { SpawnBehavior } from '../actors/action.js';
import type { ScriptSequence } from '../scripting.js';
import { Level, type LevelDefinition, type LevelScrollGate } from './level.js';

export const LEVEL_SIX_DEFINITION = {
  id: 6,
  nextId: 7,
  timeLimitSeconds: 120,
  backgroundLayout: 0,
  colors: DEFAULT_LEVEL_PALETTE,
} as const satisfies LevelDefinition;

export type LevelSixCheckpoint = 'opening' | 'second-encounter';

/** Restart progress selects a fresh encounter script for this original stage variant. */
export class LevelSix extends Level {
  constructor(
    game: GameComponents,
    readonly entryCheckpoint: LevelSixCheckpoint,
    scrollGate: LevelScrollGate,
  ) {
    super(game, LEVEL_SIX_DEFINITION, scrollGate);
  }

  protected override *execute(): ScriptSequence<boolean> {
    yield this.spawnPlayer('initialize-player');

    if (this.entryCheckpoint === 'opening') {
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'opening.spawn-01-mafioso-a',
        SpawnBehavior.MarginApproach,
      );
      yield this.spawn(
        SpawnPreset.MafiosoB,
        'opening.spawn-02-mafioso-b',
        SpawnBehavior.FastApproach,
      );
      yield this.absoluteProgressWait(55, 'opening.progress-55');
      this.triggerEnemyTimeouts();
      yield this.spawn(SpawnPreset.GrannyB, 'opening.spawn-03-granny-b');
      do {
        yield this.spawn(
          SpawnPreset.MafiosoA,
          'opening.spawn-04-mafioso-a',
          SpawnBehavior.SlowApproach,
        );
      } while (yield this.repeatUntilProgress(80, 'opening.wave-through-80'));

      yield this.spawn(
        SpawnPreset.MafiosoA,
        'opening.spawn-05-mafioso-a',
        SpawnBehavior.RepeatedApproach,
      );
      this.advanceCheckpoint();
    }

    yield this.spawn(SpawnPreset.Bulldog, 'second.spawn-01-bulldog');
    yield this.spawn(SpawnPreset.GrannyA, 'second.spawn-02-granny-a');
    yield this.absoluteProgressWait(90, 'second.progress-90');
    do {
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'second.spawn-03-mafioso-a',
        SpawnBehavior.MarginApproach,
      );
    } while (yield this.repeatUntilProgress(114, 'second.wave-through-114'));

    yield this.spawn(SpawnPreset.KarateGuy, 'second.spawn-04-karate-guy');
    do {
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'second.spawn-05-mafioso-a',
        SpawnBehavior.RepeatedApproach,
      );
    } while (
      yield this.repeatWhileEnemiesRemain(SpawnPreset.KarateGuy, 'second.reinforce-karate-guy')
    );

    this.triggerEnemyTimeouts();
  }
}
