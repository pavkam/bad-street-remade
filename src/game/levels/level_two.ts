import { DEFAULT_LEVEL_PALETTE } from './appearance.js';
import type { GameComponents } from '../components.js';
import { SpawnPreset } from '../entities/spawn_presets.js';
import { SpawnBehavior } from '../actors/action.js';
import type { ScriptSequence } from '../scripting.js';
import { Level, type LevelDefinition, type LevelScrollGate } from './level.js';

export const LEVEL_TWO_DEFINITION = {
  id: 2,
  nextId: 3,
  timeLimitSeconds: 150,
  backgroundLayout: 1,
  colors: DEFAULT_LEVEL_PALETTE,
} as const satisfies LevelDefinition;

export type LevelTwoCheckpoint = 'opening' | 'second-encounter';

/** Restart progress selects a fresh encounter script for this original stage variant. */
export class LevelTwo extends Level {
  constructor(
    game: GameComponents,
    readonly entryCheckpoint: LevelTwoCheckpoint,
    scrollGate: LevelScrollGate,
  ) {
    super(game, LEVEL_TWO_DEFINITION, scrollGate);
  }

  protected override *execute(): ScriptSequence<boolean> {
    yield this.spawnPlayer('initialize-player');

    if (this.entryCheckpoint === 'opening') {
      yield this.spawn(SpawnPreset.MafiosoA, 'opening.spawn-01-mafioso-a');
      yield this.spawn(SpawnPreset.GrannyA, 'opening.spawn-02-granny-a');
      yield this.absoluteProgressWait(50, 'opening.progress-50');
      this.triggerEnemyTimeouts();
      do {
        yield this.spawn(SpawnPreset.MafiosoA, 'opening.spawn-03-mafioso-a', SpawnBehavior.Patrol);
      } while (yield this.repeatUntilProgress(60, 'opening.wave-through-60'));

      this.triggerEnemyTimeouts();
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'opening.spawn-04-mafioso-a',
        SpawnBehavior.FastApproach,
      );
      yield this.absoluteProgressWait(70, 'opening.progress-70');
      this.triggerEnemyTimeouts();
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'opening.spawn-05-mafioso-a',
        SpawnBehavior.FastApproach,
      );
      yield this.spawn(SpawnPreset.Scalper, 'opening.spawn-06-scalper', SpawnBehavior.Patrol);
      yield this.absoluteProgressWait(80, 'opening.progress-80');
      this.triggerEnemyTimeouts(SpawnPreset.MafiosoA);
      yield this.spawn(SpawnPreset.MafiosoA, 'opening.spawn-07-mafioso-a', SpawnBehavior.Patrol);
      yield this.absoluteProgressWait(90, 'opening.progress-90');
      this.triggerEnemyTimeouts();
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'opening.spawn-08-mafioso-a',
        SpawnBehavior.FastApproach,
      );
      yield this.absoluteProgressWait(102, 'opening.progress-102');
      this.triggerEnemyTimeouts();
      this.encounter.scrollGate = 'encounter-paused';
      yield this.spawn(SpawnPreset.Gorilla, 'opening.spawn-09-gorilla');
      yield this.waitForEnemies(SpawnPreset.Gorilla, 'opening.clear-gorilla');
      this.encounter.scrollGate = 'scrolling';
      this.advanceCheckpoint();
    }

    this.triggerEnemyTimeouts();
    yield this.spawn(SpawnPreset.MafiosoA, 'second.spawn-01-mafioso-a', SpawnBehavior.FastApproach);
    yield this.spawn(SpawnPreset.MafiosoB, 'second.spawn-02-mafioso-b', SpawnBehavior.Patrol);
    yield this.absoluteProgressWait(110, 'second.progress-110');
    this.triggerEnemyTimeouts();
    yield this.spawn(SpawnPreset.MafiosoB, 'second.spawn-03-mafioso-b');
    yield this.spawn(SpawnPreset.MafiosoA, 'second.spawn-04-mafioso-a', SpawnBehavior.FastApproach);
    yield this.absoluteProgressWait(125, 'second.progress-125');
    this.triggerEnemyTimeouts();
    yield this.spawn(SpawnPreset.Scalper, 'second.spawn-05-scalper');
    do {
      yield this.spawn(
        SpawnPreset.MafiosoA,
        'second.spawn-06-mafioso-a',
        SpawnBehavior.FastApproach,
      );
    } while (yield this.repeatUntilProgress(140, 'second.wave-through-140'));

    this.triggerEnemyTimeouts();
    yield this.spawn(SpawnPreset.MafiosoA, 'second.spawn-07-mafioso-a', SpawnBehavior.FastApproach);
    yield this.spawn(SpawnPreset.Gorilla, 'second.spawn-08-gorilla');
    yield this.waitForEnemies(SpawnPreset.Gorilla, 'second.clear-gorilla');
    this.triggerEnemyTimeouts();
  }
}
