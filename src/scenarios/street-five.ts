import { cast } from './cast.js';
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
  // Pixels (before the margin) within which enemies act on the player.
  // From the fourth street on, enemies engage from 32 pixels, the longest reach.
  enemyReach: 32,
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
    yield scene.spawn(cast.fatty, 'Opening fatty');
    yield scene.spawn(cast.leftFacingMafioso, 'Opening mafioso', SpawnBehavior.SlowApproach);
    yield scene.waitPast(landmarks.slowMafiosoWave);
    scene.triggerEnemyTimeouts(cast.leftFacingMafioso);
    do {
      yield scene.spawn(cast.leftFacingMafioso, 'Slow mafioso wave', SpawnBehavior.SlowApproach);
    } while (yield scene.repeatThrough(landmarks.mafiosoCheckpointFight));

    scene.pauseScrolling();
    yield scene.spawn(
      cast.leftFacingMafioso,
      'First checkpoint mafioso',
      SpawnBehavior.RepeatedApproach,
    );
    yield scene.spawn(
      cast.leftFacingMafioso,
      'Second checkpoint mafioso',
      SpawnBehavior.RepeatedApproach,
    );
    yield scene.waitForEnemies(cast.leftFacingMafioso, 'Clear the mafiosi');
    // The scalper arrives after scrolling resumes, and only then is the checkpoint earned.
    scene.resumeScrolling();
    yield scene.spawn(cast.scalper, 'Checkpoint scalper');
    scene.advanceCheckpoint();
  }

  if (entry !== 'final-encounter') {
    yield scene.spawn(cast.rightFacingGranny, 'Checkpoint granny');
    do {
      yield scene.spawn(cast.leftFacingMafioso, 'Slow mafioso wave', SpawnBehavior.SlowApproach);
    } while (yield scene.repeatThrough(landmarks.bulldogAndRepeatedMafiosi));

    scene.triggerEnemyTimeouts();
    yield scene.spawn(cast.bulldog, 'Bulldog');
    do {
      yield scene.spawn(
        cast.leftFacingMafioso,
        'Repeated mafioso wave',
        SpawnBehavior.RepeatedApproach,
      );
    } while (yield scene.repeatThrough(landmarks.basketBallerFight));

    yield* fightCheckpointGuard(scene, cast.basketBaller, {
      guard: 'Basket baller checkpoint guard',
      cleared: 'Clear the basket baller',
    });
    // Stragglers time out and a scalper follows before the checkpoint is earned.
    scene.resumeScrolling();
    scene.triggerEnemyTimeouts();
    yield scene.spawn(cast.scalper, 'Checkpoint scalper');
    scene.advanceCheckpoint();
  }

  yield scene.spawn(cast.rightFacingGranny, 'Final granny');
  do {
    yield scene.spawn(cast.leftFacingMafioso, 'Slow mafioso wave', SpawnBehavior.SlowApproach);
  } while (yield scene.repeatThrough(landmarks.motorcyclistFinale));

  scene.triggerEnemyTimeouts();
  yield scene.spawn(cast.motorcyclist, 'Final motorcyclist');
}
