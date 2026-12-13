import { GREEN_LEVEL_PALETTE } from './appearance.js';
import type { GameComponents } from '../components.js';
import { SpawnPreset } from '../entities/spawn_presets.js';
import { SpawnBehavior } from '../actors/action.js';
import type { ScriptSequence } from '../scripting.js';
import { Level, type LevelDefinition, type LevelScrollGate } from './level.js';

export const LEVEL_THREE_DEFINITION = {
  id: 3,
  nextId: 4,
  timeLimitSeconds: 150,
  backgroundLayout: 2,
  colors: GREEN_LEVEL_PALETTE,
} as const satisfies LevelDefinition;

export type LevelThreeCheckpoint = 'opening' | 'second-encounter' | 'final-encounter';

/** Restart progress selects a fresh encounter script for this original stage variant. */
export class LevelThree extends Level {
  constructor(
    game: GameComponents,
    readonly entryCheckpoint: LevelThreeCheckpoint,
    scrollGate: LevelScrollGate,
  ) {
    super(game, LEVEL_THREE_DEFINITION, scrollGate);
  }

  protected override *execute(): ScriptSequence<boolean> {
    yield this.spawnPlayer('initialize-player');

    if (this.entryCheckpoint === 'opening') {
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'opening.spawn-01-mafioso-a',
        SpawnBehavior.FastApproach,
      );
      yield this.spawn(
        SpawnPreset.MafiosoB,
        'opening.spawn-02-mafioso-b',
        SpawnBehavior.FastApproach,
      );
      yield this.absoluteProgressWait(50, 'opening.progress-50');
      this.triggerEnemyTimeouts();
      yield this.spawn(SpawnPreset.Scalper, 'opening.spawn-03-scalper');
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'opening.spawn-04-mafioso-a',
        SpawnBehavior.FastApproach,
      );
      yield this.absoluteProgressWait(60, 'opening.progress-60');
      this.triggerEnemyTimeouts();
      yield this.spawn(SpawnPreset.MafiosoA, 'opening.spawn-05-mafioso-a', SpawnBehavior.Patrol);
      yield this.spawn(SpawnPreset.GrannyA, 'opening.spawn-06-granny-a');
      yield this.absoluteProgressWait(70, 'opening.progress-70');
      this.triggerEnemyTimeouts();
      yield this.spawn(SpawnPreset.GrannyB, 'opening.spawn-07-granny-b');
      yield this.spawn(SpawnPreset.MafiosoA, 'opening.spawn-08-mafioso-a');
      yield this.absoluteProgressWait(80, 'opening.progress-80');
      this.encounter.scrollGate = 'encounter-paused';
      this.triggerEnemyTimeouts();
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'opening.spawn-09-mafioso-a',
        SpawnBehavior.FastApproach,
      );
      yield this.spawn(
        SpawnPreset.MafiosoB,
        'opening.spawn-10-mafioso-b',
        SpawnBehavior.FastApproach,
      );
      yield this.waitForEnemies(SpawnPreset.MafiosoA, 'opening.clear-mafioso-a');
      this.encounter.scrollGate = 'scrolling';
      this.advanceCheckpoint();
    }

    if (this.entryCheckpoint !== 'final-encounter') {
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'second.spawn-01-mafioso-a',
        SpawnBehavior.FastApproach,
      );
      yield this.spawn(SpawnPreset.Bulldog, 'second.spawn-02-bulldog');
      yield this.absoluteProgressWait(100, 'second.progress-100');
      this.triggerEnemyTimeouts();
      yield this.spawn(SpawnPreset.MafiosoA, 'second.spawn-03-mafioso-a', SpawnBehavior.Patrol);
      yield this.spawn(SpawnPreset.Bulldog, 'second.spawn-04-bulldog');
      yield this.absoluteProgressWait(110, 'second.progress-110');
      this.triggerEnemyTimeouts(SpawnPreset.Bulldog);
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'second.spawn-05-mafioso-a',
        SpawnBehavior.SlowApproach,
      );
      yield this.absoluteProgressWait(120, 'second.progress-120');
      this.triggerEnemyTimeouts();
      yield this.spawn(SpawnPreset.GrannyA, 'second.spawn-06-granny-a');
      yield this.spawn(SpawnPreset.MafiosoA, 'second.spawn-07-mafioso-a', SpawnBehavior.Patrol);
      yield this.absoluteProgressWait(130, 'second.progress-130');
      this.triggerEnemyTimeouts();
      yield this.spawn(SpawnPreset.Scalper, 'second.spawn-08-scalper');
      yield this.spawn(SpawnPreset.Bulldog, 'second.spawn-09-bulldog');
      yield this.absoluteProgressWait(140, 'second.progress-140');
      this.triggerEnemyTimeouts(SpawnPreset.Bulldog);
      this.encounter.scrollGate = 'encounter-paused';
      yield this.spawn(SpawnPreset.KarateGuy, 'second.spawn-10-karate-guy');
      yield this.waitForEnemies(SpawnPreset.KarateGuy, 'second.clear-karate-guy');
      this.encounter.scrollGate = 'scrolling';
      this.advanceCheckpoint();
    }

    this.triggerEnemyTimeouts();
    yield this.spawn(SpawnPreset.MafiosoA, 'final.spawn-01-mafioso-a');
    yield this.spawn(SpawnPreset.MafiosoB, 'final.spawn-02-mafioso-b', SpawnBehavior.SlowApproach);
    yield this.spawn(SpawnPreset.GrannyB, 'final.spawn-03-granny-b');
    do {
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'final.spawn-04-mafioso-a',
        SpawnBehavior.FastApproach,
      );
    } while (yield this.repeatUntilProgress(160, 'final.wave-through-160'));

    this.triggerEnemyTimeouts();
    yield this.spawn(SpawnPreset.GrannyB, 'final.spawn-05-granny-b');
    yield this.spawn(SpawnPreset.KarateGuy, 'final.spawn-06-karate-guy');
  }
}
