import { DEFAULT_LEVEL_PALETTE } from './appearance.js';
import type { GameComponents } from '../components.js';
import { SpawnPreset } from '../entities/spawn_presets.js';
import { SpawnBehavior } from '../actors/action.js';
import type { ScriptSequence } from '../scripting.js';
import { Level, type LevelDefinition, type LevelScrollGate } from './level.js';

export const LEVEL_FOUR_DEFINITION = {
  id: 4,
  nextId: 5,
  timeLimitSeconds: 150,
  backgroundLayout: 3,
  colors: DEFAULT_LEVEL_PALETTE,
} as const satisfies LevelDefinition;

export type LevelFourCheckpoint = 'opening' | 'second-encounter' | 'final-encounter';

/** Restart progress selects a fresh encounter script for this original stage variant. */
export class LevelFour extends Level {
  constructor(
    game: GameComponents,
    readonly entryCheckpoint: LevelFourCheckpoint,
    scrollGate: LevelScrollGate,
  ) {
    super(game, LEVEL_FOUR_DEFINITION, scrollGate);
  }

  protected override *execute(): ScriptSequence<boolean> {
    yield this.spawnPlayer('initialize-player');

    if (this.entryCheckpoint === 'opening') {
      yield this.spawn(
        SpawnPreset.MafiosoB,
        'opening.spawn-01-mafioso-b',
        SpawnBehavior.FastApproach,
      );
      yield this.spawn(SpawnPreset.Gorilla, 'opening.spawn-02-gorilla');
      yield this.absoluteProgressWait(50, 'opening.progress-50');
      this.triggerEnemyTimeouts();
      yield this.spawn(SpawnPreset.GrannyA, 'opening.spawn-03-granny-a');
      yield this.spawn(SpawnPreset.Gorilla, 'opening.spawn-04-gorilla');
      yield this.absoluteProgressWait(60, 'opening.progress-60');
      this.triggerEnemyTimeouts();
      yield this.spawn(SpawnPreset.Gorilla, 'opening.spawn-05-gorilla');
      yield this.absoluteProgressWait(70, 'opening.progress-70');
      yield this.spawn(SpawnPreset.Bulldog, 'opening.spawn-06-bulldog');
      yield this.absoluteProgressWait(80, 'opening.progress-80');
      this.triggerEnemyTimeouts();
      yield this.spawn(SpawnPreset.GrannyA, 'opening.spawn-07-granny-a');
      yield this.spawn(SpawnPreset.Gorilla, 'opening.spawn-08-gorilla');
      yield this.absoluteProgressWait(90, 'opening.progress-90');
      this.triggerEnemyTimeouts();
      yield this.spawn(SpawnPreset.Gorilla, 'opening.spawn-09-gorilla');
      yield this.absoluteProgressWait(101, 'opening.progress-101');
      this.triggerEnemyTimeouts();
      this.encounter.scrollGate = 'encounter-paused';
      yield this.spawn(SpawnPreset.KarateGuy, 'opening.spawn-10-karate-guy');
      yield this.waitForEnemies(SpawnPreset.KarateGuy, 'opening.clear-karate-guy');
      this.encounter.scrollGate = 'scrolling';
      yield this.spawn(SpawnPreset.Scalper, 'opening.spawn-11-scalper', SpawnBehavior.Patrol);
      this.advanceCheckpoint();
    }

    if (this.entryCheckpoint !== 'final-encounter') {
      yield this.spawn(SpawnPreset.GrannyB, 'second.spawn-01-granny-b');
      do {
        yield this.spawn(SpawnPreset.Gorilla, 'second.spawn-02-gorilla');
      } while (yield this.repeatUntilProgress(150, 'second.wave-through-150'));

      this.triggerEnemyTimeouts();
      yield this.spawn(SpawnPreset.Bulldog, 'second.spawn-03-bulldog');
      yield this.spawn(SpawnPreset.GrannyB, 'second.spawn-04-granny-b');
      yield this.absoluteProgressWait(160, 'second.progress-160');
      this.triggerEnemyTimeouts();
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'second.spawn-05-mafioso-a',
        SpawnBehavior.MarginApproach,
      );
      do {
        yield this.spawn(
          SpawnPreset.MafiosoA,
          'second.spawn-06-mafioso-a',
          SpawnBehavior.FastApproach,
        );
      } while (yield this.repeatUntilProgress(185, 'second.wave-through-185'));

      this.triggerEnemyTimeouts();
      yield this.spawn(SpawnPreset.Bulldog, 'second.spawn-07-bulldog');
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'second.spawn-08-mafioso-a',
        SpawnBehavior.SlowApproach,
      );
      yield this.absoluteProgressWait(194, 'second.progress-194');
      this.triggerEnemyTimeouts();
      this.encounter.scrollGate = 'encounter-paused';
      yield this.spawn(SpawnPreset.Gorilla, 'second.spawn-09-gorilla');
      yield this.spawn(SpawnPreset.Fatty, 'second.spawn-10-fatty');
      yield this.waitForEnemies(SpawnPreset.Fatty, 'second.clear-fatty');
      this.encounter.scrollGate = 'scrolling';
      this.advanceCheckpoint();
    }

    yield this.spawn(SpawnPreset.Scalper, 'final.spawn-01-scalper');
    yield this.spawn(SpawnPreset.MafiosoA, 'final.spawn-02-mafioso-a', SpawnBehavior.FastApproach);
    yield this.absoluteProgressWait(210, 'final.progress-210');
    yield this.spawn(SpawnPreset.GrannyA, 'final.spawn-03-granny-a');
    yield this.absoluteProgressWait(220, 'final.progress-220');
    do {
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'final.spawn-04-mafioso-a',
        SpawnBehavior.SlowApproach,
      );
    } while (yield this.repeatUntilProgress(225, 'final.wave-through-225'));

    yield this.spawn(
      SpawnPreset.MafiosoA,
      'final.spawn-05-mafioso-a',
      SpawnBehavior.MarginApproach,
    );
    yield this.absoluteProgressWait(230, 'final.progress-230');
    yield this.spawn(SpawnPreset.Fatty, 'final.spawn-06-fatty');
  }
}
