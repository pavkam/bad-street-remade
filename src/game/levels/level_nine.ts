import { DEFAULT_LEVEL_PALETTE } from './appearance.js';
import type { GameComponents } from '../components.js';
import { SpawnPreset } from '../entities/spawn_presets.js';
import { SpawnBehavior } from '../actors/action.js';
import type { ScriptSequence } from '../scripting.js';
import { Level, type LevelDefinition, type LevelScrollGate } from './level.js';

export const LEVEL_NINE_DEFINITION = {
  id: 9,
  nextId: 8,
  timeLimitSeconds: 150,
  backgroundLayout: 3,
  colors: DEFAULT_LEVEL_PALETTE,
} as const satisfies LevelDefinition;

export type LevelNineCheckpoint = 'opening' | 'second-encounter' | 'final-encounter';

/** Restart progress selects a fresh encounter script for this original stage variant. */
export class LevelNine extends Level {
  constructor(
    game: GameComponents,
    readonly entryCheckpoint: LevelNineCheckpoint,
    scrollGate: LevelScrollGate,
  ) {
    super(game, LEVEL_NINE_DEFINITION, scrollGate);
  }

  protected override *execute(): ScriptSequence<boolean> {
    yield this.spawnPlayer('initialize-player');

    if (this.entryCheckpoint === 'opening') {
      yield this.spawn(SpawnPreset.Gorilla, 'opening.spawn-01-gorilla');
      yield this.spawn(SpawnPreset.Gorilla, 'opening.spawn-02-gorilla', SpawnBehavior.Patrol);
      yield this.absoluteProgressWait(55, 'opening.progress-55');
      this.triggerEnemyTimeouts();
      yield this.spawn(SpawnPreset.KarateGuy, 'opening.spawn-03-karate-guy');
      yield this.spawn(SpawnPreset.GrannyA, 'opening.spawn-04-granny-a');
      yield this.absoluteProgressWait(65, 'opening.progress-65');
      this.triggerEnemyTimeouts(SpawnPreset.GrannyA);
      yield this.spawn(SpawnPreset.KarateGuy, 'opening.spawn-05-karate-guy', SpawnBehavior.Patrol);
      yield this.absoluteProgressWait(80, 'opening.progress-80');
      this.triggerEnemyTimeouts();
      yield this.spawn(SpawnPreset.KarateGuy, 'opening.spawn-06-karate-guy', SpawnBehavior.Patrol);
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'opening.spawn-07-mafioso-a',
        SpawnBehavior.RepeatedApproach,
      );
      yield this.absoluteProgressWait(101, 'opening.progress-101');
      this.encounter.scrollGate = 'encounter-paused';
      yield this.spawn(SpawnPreset.Gorilla, 'opening.spawn-08-gorilla', SpawnBehavior.Patrol);
      do {
        yield this.spawn(
          SpawnPreset.KarateGuy,
          'opening.spawn-09-karate-guy',
          SpawnBehavior.Patrol,
        );
      } while (
        yield this.repeatWhileEnemiesRemain(SpawnPreset.Gorilla, 'opening.reinforce-gorilla')
      );

      this.encounter.scrollGate = 'scrolling';
      this.triggerEnemyTimeouts();
      this.advanceCheckpoint();
    }

    if (this.entryCheckpoint !== 'final-encounter') {
      yield this.spawn(SpawnPreset.KarateGuy, 'second.spawn-01-karate-guy', SpawnBehavior.Patrol);
      do {
        yield this.spawn(SpawnPreset.Gorilla, 'second.spawn-02-gorilla', SpawnBehavior.Patrol);
      } while (yield this.repeatUntilProgress(175, 'second.wave-through-175'));

      this.triggerEnemyTimeouts();
      yield this.spawn(SpawnPreset.Scalper, 'second.spawn-03-scalper');
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'second.spawn-04-mafioso-a',
        SpawnBehavior.RepeatedApproach,
      );
      yield this.absoluteProgressWait(194, 'second.progress-194');
      this.triggerEnemyTimeouts();
      this.encounter.scrollGate = 'encounter-paused';
      yield this.spawn(SpawnPreset.Fatty, 'second.spawn-05-fatty');
      yield this.spawn(SpawnPreset.Fatty, 'second.spawn-06-fatty');
      yield this.spawn(SpawnPreset.Gorilla, 'second.spawn-07-gorilla', SpawnBehavior.Patrol);
      do {
        yield this.waitForEnemies(SpawnPreset.Fatty, 'second.clear-fatty');
      } while (
        yield this.repeatWhileEnemiesRemain(SpawnPreset.Gorilla, 'second.reinforce-gorilla')
      );

      this.encounter.scrollGate = 'scrolling';
      this.advanceCheckpoint();
    }

    yield this.spawn(
      SpawnPreset.MafiosoA,
      'final.spawn-01-mafioso-a',
      SpawnBehavior.MarginApproach,
    );
    yield this.spawn(SpawnPreset.GrannyB, 'final.spawn-02-granny-b');
    yield this.spawn(SpawnPreset.Bulldog, 'final.spawn-03-bulldog');
    yield this.spawn(SpawnPreset.Scalper, 'final.spawn-04-scalper');
    do {
      yield this.spawn(SpawnPreset.KarateGuy, 'final.spawn-05-karate-guy', SpawnBehavior.Patrol);
    } while (yield this.repeatUntilProgress(234, 'final.wave-through-234'));

    yield this.spawn(SpawnPreset.KarateGuy, 'final.spawn-06-karate-guy', SpawnBehavior.Patrol);
    yield this.spawn(SpawnPreset.Fatty, 'final.spawn-07-fatty');
    yield this.spawn(
      SpawnPreset.MafiosoA,
      'final.spawn-08-mafioso-a',
      SpawnBehavior.MarginApproach,
    );
  }
}
