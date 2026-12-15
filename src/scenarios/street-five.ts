import { basketBaller } from '../game/actors/basket-baller/spawn.js';
import { bulldog } from '../game/actors/bulldog/spawn.js';
import { fatty } from '../game/actors/fatty/spawn.js';
import { granny } from '../game/actors/granny/spawn.js';
import { mafioso } from '../game/actors/mafioso/spawn.js';
import { motorcyclist } from '../game/actors/motorcyclist/spawn.js';
import { scalper } from '../game/actors/scalper/spawn.js';
import { fightCheckpointGuard } from './checkpoint-fight.js';
import { SpawnBehavior } from '../game/actors/action.js';
import { DEFAULT_STREET_PALETTE } from '../game/streets/appearance.js';
import type { StreetDefinition, StreetLandmark } from '../game/streets/definition.js';
import { percent } from '../game/streets/progress.js';
import type { EncounterScene } from '../game/streets/encounter.js';
import type { ScriptSequence } from '../game/scripting.js';

export const fifthStreet = {
  id: 5,
  nextId: 6,
  timeLimitSeconds: 150,
  // World units (before the margin) within which enemies act on the player.
  // From the fourth street on, enemies engage from 64 units, the longest reach.
  enemyReach: 64,
  fastMomentum: false,
  backgroundLayout: 4,
  colors: DEFAULT_STREET_PALETTE,
} as const satisfies StreetDefinition;

export type FifthStreetEntry = 'opening' | 'second-encounter' | 'final-encounter';

const landmarks = {
  slowMafiosoWave: { name: 'Slow mafioso wave', at: percent(23.61) },
  mafiosoCheckpointFight: { name: 'Mafioso checkpoint fight', at: percent(40.34) },
  bulldogAndRepeatedMafiosi: { name: 'Bulldog and repeated mafiosi', at: percent(64.38) },
  basketBallerFight: { name: 'Basket baller fight', at: percent(73.82) },
  motorcyclistFinale: { name: 'Motorcyclist finale', at: percent(94.42) },
} as const satisfies Record<string, StreetLandmark>;

export function* playFifthStreet(
  scene: EncounterScene,
  entry: FifthStreetEntry,
): ScriptSequence<boolean> {
  yield scene.spawnPlayer('Enter the fifth street');

  if (entry === 'opening') {
    yield scene.spawn(fatty, 'Opening fatty');
    yield scene.spawn(mafioso, 'Opening mafioso', {
      from: 'right',
      behavior: SpawnBehavior.SlowApproach,
    });
    yield scene.waitPast(landmarks.slowMafiosoWave);
    scene.triggerEnemyTimeouts(mafioso, { from: 'right' });
    do {
      yield scene.spawn(mafioso, 'Slow mafioso wave', {
        from: 'right',
        behavior: SpawnBehavior.SlowApproach,
      });
    } while (yield scene.repeatThrough(landmarks.mafiosoCheckpointFight));

    scene.pauseScrolling();
    yield scene.spawn(mafioso, 'First checkpoint mafioso', {
      from: 'right',
      behavior: SpawnBehavior.RepeatedApproach,
    });
    yield scene.spawn(mafioso, 'Second checkpoint mafioso', {
      from: 'right',
      behavior: SpawnBehavior.RepeatedApproach,
    });
    yield scene.waitForEnemies(mafioso, 'Clear the mafiosi', { from: 'right' });
    // The scalper arrives after scrolling resumes, and only then is the checkpoint earned.
    scene.resumeScrolling();
    yield scene.spawn(scalper, 'Checkpoint scalper');
    scene.advanceCheckpoint();
  }

  if (entry !== 'final-encounter') {
    yield scene.spawn(granny, 'Checkpoint granny', { from: 'left' });
    do {
      yield scene.spawn(mafioso, 'Slow mafioso wave', {
        from: 'right',
        behavior: SpawnBehavior.SlowApproach,
      });
    } while (yield scene.repeatThrough(landmarks.bulldogAndRepeatedMafiosi));

    scene.triggerEnemyTimeouts();
    yield scene.spawn(bulldog, 'Bulldog');
    do {
      yield scene.spawn(mafioso, 'Repeated mafioso wave', {
        from: 'right',
        behavior: SpawnBehavior.RepeatedApproach,
      });
    } while (yield scene.repeatThrough(landmarks.basketBallerFight));

    yield* fightCheckpointGuard(scene, basketBaller, {
      guard: 'Basket baller checkpoint guard',
      cleared: 'Clear the basket baller',
    });
    // Stragglers time out and a scalper follows before the checkpoint is earned.
    scene.resumeScrolling();
    scene.triggerEnemyTimeouts();
    yield scene.spawn(scalper, 'Checkpoint scalper');
    scene.advanceCheckpoint();
  }

  yield scene.spawn(granny, 'Final granny', { from: 'left' });
  do {
    yield scene.spawn(mafioso, 'Slow mafioso wave', {
      from: 'right',
      behavior: SpawnBehavior.SlowApproach,
    });
  } while (yield scene.repeatThrough(landmarks.motorcyclistFinale));

  scene.triggerEnemyTimeouts();
  yield scene.spawn(motorcyclist, 'Final motorcyclist');
}
