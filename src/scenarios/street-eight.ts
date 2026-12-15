import { cast } from './cast.js';
import { SpawnBehavior } from '../game/actors/action.js';
import { GREEN_STREET_PALETTE } from '../game/streets/appearance.js';
import type { StreetDefinition, StreetLandmark } from '../game/streets/definition.js';
import { percent } from '../game/streets/progress.js';
import type { EncounterScene } from '../game/streets/encounter.js';
import type { ScriptSequence } from '../game/scripting.js';

/** The progression visits variant 8 after variant 9, as the original stage order does. */
export const eighthStreet = {
  id: 8,
  nextId: 10,
  timeLimitSeconds: 140,
  // Pixels (before the margin) within which enemies act on the player.
  // From the fourth street on, enemies engage from 32 pixels, the longest reach.
  enemyReach: 32,
  fastMomentum: true,
  backgroundLayout: 2,
  colors: GREEN_STREET_PALETTE,
} as const satisfies StreetDefinition;

export type EighthStreetEntry = 'opening' | 'second-encounter' | 'final-encounter';

const landmarks = {
  bulldogAmbush: { name: 'Bulldog ambush', at: percent(31.61) },
  grannyAndRepeatedMafiosi: { name: 'Granny and repeated mafiosi', at: percent(37.36) },
  karateFight: { name: 'Karate fight', at: percent(45.98) },
  repeatedMafioso: { name: 'Repeated mafioso', at: percent(68.97) },
  karatePairFight: { name: 'Karate pair fight', at: percent(80.46) },
  karateTrio: { name: 'Karate trio', at: percent(94.83) },
} as const satisfies Record<string, StreetLandmark>;

export function* playEighthStreet(
  scene: EncounterScene,
  entry: EighthStreetEntry,
): ScriptSequence<boolean> {
  yield scene.spawnPlayer('Enter the eighth street');

  if (entry === 'opening') {
    yield scene.spawn(cast.karateGuy, 'Opening karate guy');
    yield scene.spawn(cast.leftFacingMafioso, 'Margin mafioso', SpawnBehavior.MarginApproach);
    yield scene.waitPast(landmarks.bulldogAmbush);
    scene.triggerEnemyTimeouts(cast.leftFacingMafioso);
    yield scene.spawn(cast.bulldog, 'Bulldog ambush');
    yield scene.waitPast(landmarks.grannyAndRepeatedMafiosi);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(cast.rightFacingGranny, 'Granny');
    do {
      yield scene.spawn(
        cast.leftFacingMafioso,
        'Repeated mafioso wave',
        SpawnBehavior.RepeatedApproach,
      );
    } while (yield scene.repeatThrough(landmarks.karateFight));

    scene.pauseScrolling();
    yield scene.spawn(cast.karateGuy, 'Checkpoint karate guy', SpawnBehavior.Patrol);
    // Grannies keep arriving for as long as the karate guy is alive.
    do {
      yield scene.spawn(cast.leftFacingGranny, 'Granny reinforcement');
    } while (yield scene.repeatWhileEnemiesRemain(cast.karateGuy, 'Karate guy reinforcements'));

    scene.triggerEnemyTimeouts();
    scene.resumeAtNextCheckpoint();
  }

  if (entry !== 'final-encounter') {
    do {
      yield scene.spawn(cast.karateGuy, 'Karate guy wave');
    } while (yield scene.repeatThrough(landmarks.repeatedMafioso));

    scene.triggerEnemyTimeouts();
    yield scene.spawn(cast.leftFacingMafioso, 'Repeated mafioso', SpawnBehavior.RepeatedApproach);
    do {
      yield scene.spawn(cast.karateGuy, 'Second karate guy wave');
    } while (yield scene.repeatThrough(landmarks.karatePairFight));

    scene.triggerEnemyTimeouts();
    scene.pauseScrolling();
    yield scene.spawn(cast.karateGuy, 'Patrolling karate guard', SpawnBehavior.Patrol);
    yield scene.spawn(cast.karateGuy, 'Second karate guard');
    yield scene.waitForEnemies(cast.karateGuy, 'Clear the karate guys');
    scene.resumeAtNextCheckpoint();
  }

  yield scene.spawn(cast.scalper, 'Final scalper');
  do {
    yield scene.spawn(
      cast.leftFacingMafioso,
      'Repeated mafioso wave',
      SpawnBehavior.RepeatedApproach,
    );
  } while (yield scene.repeatThrough(landmarks.karateTrio));

  scene.triggerEnemyTimeouts();
  yield scene.spawn(cast.karateGuy, 'First patrolling karate guy', SpawnBehavior.Patrol);
  yield scene.spawn(cast.karateGuy, 'Second patrolling karate guy', SpawnBehavior.Patrol);
  yield scene.spawn(cast.karateGuy, 'Third patrolling karate guy', SpawnBehavior.Patrol);
}
