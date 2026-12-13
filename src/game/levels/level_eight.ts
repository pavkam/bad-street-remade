import { GREEN_LEVEL_PALETTE } from './appearance.js';
import type { GameComponents } from '../components.js';
import { SpawnPreset } from '../entities/spawn_presets.js';
import { SpawnBehavior } from '../actors/action.js';
import type { ScriptSequence } from '../scripting.js';
import { Level, type LevelDefinition, type LevelScrollGate } from './level.js';

export const LEVEL_EIGHT_DEFINITION = {
  id: 8,
  nextId: 10,
  timeLimitSeconds: 140,
  backgroundLayout: 2,
  colors: GREEN_LEVEL_PALETTE,
} as const satisfies LevelDefinition;

export type LevelEightCheckpoint = 'opening' | 'second-encounter' | 'final-encounter';

/** Restart progress selects a fresh encounter script for this original stage variant. */
export class LevelEight extends Level {
  constructor(
    game: GameComponents,
    readonly entryCheckpoint: LevelEightCheckpoint,
    scrollGate: LevelScrollGate,
  ) {
    super(game, LEVEL_EIGHT_DEFINITION, scrollGate);
  }

  protected override *execute(): ScriptSequence<boolean> {
    yield this.spawnPlayer('initialize-player');

    if (this.entryCheckpoint === 'opening') {
      yield this.spawn(SpawnPreset.KarateGuy, 'opening.spawn-01-karate-guy');
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'opening.spawn-02-mafioso-a',
        SpawnBehavior.MarginApproach,
      );
      yield this.absoluteProgressWait(55, 'opening.progress-55');
      this.triggerEnemyTimeouts(SpawnPreset.MafiosoA);
      yield this.spawn(SpawnPreset.Bulldog, 'opening.spawn-03-bulldog');
      yield this.absoluteProgressWait(65, 'opening.progress-65');
      this.triggerEnemyTimeouts();
      yield this.spawn(SpawnPreset.GrannyB, 'opening.spawn-04-granny-b');
      do {
        yield this.spawn(
          SpawnPreset.MafiosoA,
          'opening.spawn-05-mafioso-a',
          SpawnBehavior.RepeatedApproach,
        );
      } while (yield this.repeatUntilProgress(80, 'opening.wave-through-80'));

      this.encounter.scrollGate = 'encounter-paused';
      yield this.spawn(SpawnPreset.KarateGuy, 'opening.spawn-06-karate-guy', SpawnBehavior.Patrol);
      do {
        yield this.spawn(SpawnPreset.GrannyA, 'opening.spawn-07-granny-a');
      } while (
        yield this.repeatWhileEnemiesRemain(SpawnPreset.KarateGuy, 'opening.reinforce-karate-guy')
      );

      this.triggerEnemyTimeouts();
      this.encounter.scrollGate = 'scrolling';
      this.advanceCheckpoint();
    }

    if (this.entryCheckpoint !== 'final-encounter') {
      do {
        yield this.spawn(SpawnPreset.KarateGuy, 'second.spawn-01-karate-guy');
      } while (yield this.repeatUntilProgress(120, 'second.wave-through-120'));

      this.triggerEnemyTimeouts();
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'second.spawn-02-mafioso-a',
        SpawnBehavior.RepeatedApproach,
      );
      do {
        yield this.spawn(SpawnPreset.KarateGuy, 'second.spawn-03-karate-guy');
      } while (yield this.repeatUntilProgress(140, 'second.wave-through-140'));

      this.triggerEnemyTimeouts();
      this.encounter.scrollGate = 'encounter-paused';
      yield this.spawn(SpawnPreset.KarateGuy, 'second.spawn-04-karate-guy', SpawnBehavior.Patrol);
      yield this.spawn(SpawnPreset.KarateGuy, 'second.spawn-05-karate-guy');
      yield this.waitForEnemies(SpawnPreset.KarateGuy, 'second.clear-karate-guy');
      this.encounter.scrollGate = 'scrolling';
      this.advanceCheckpoint();
    }

    yield this.spawn(SpawnPreset.Scalper, 'final.spawn-01-scalper');
    do {
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'final.spawn-02-mafioso-a',
        SpawnBehavior.RepeatedApproach,
      );
    } while (yield this.repeatUntilProgress(165, 'final.wave-through-165'));

    this.triggerEnemyTimeouts();
    yield this.spawn(SpawnPreset.KarateGuy, 'final.spawn-03-karate-guy', SpawnBehavior.Patrol);
    yield this.spawn(SpawnPreset.KarateGuy, 'final.spawn-04-karate-guy', SpawnBehavior.Patrol);
    yield this.spawn(SpawnPreset.KarateGuy, 'final.spawn-05-karate-guy', SpawnBehavior.Patrol);
  }
}
