import { cast } from './cast.js';
import { fightCheckpointGuard } from './checkpoint-fight.js';
import { SpawnBehavior } from '../game/actors/action.js';
import { GREEN_STREET_PALETTE } from '../game/streets/appearance.js';
import type { StreetDefinition, StreetLandmark } from '../game/streets/definition.js';
import { percent } from '../game/streets/progress.js';
import type { EncounterScene } from '../game/streets/encounter.js';
import type { ScriptSequence } from '../game/scripting.js';

export const thirdStreet = {
  id: 3,
  nextId: 4,
  timeLimitSeconds: 150,
  // Pixels (before the margin) within which enemies act on the player.
  // The second and third streets engage from 30 pixels.
  enemyReach: 30,
  fastMomentum: false,
  backgroundLayout: 2,
  colors: GREEN_STREET_PALETTE,
} as const satisfies StreetDefinition;

export type ThirdStreetEntry = 'opening' | 'second-encounter' | 'final-encounter';

const landmarks = {
  scalperPair: { name: 'Scalper pair', at: percent(28.74) },
  grannyPatrol: { name: 'Granny patrol', at: percent(34.48) },
  returningGranny: { name: 'Returning granny', at: percent(40.23) },
  checkpointGuards: { name: 'Checkpoint guards', at: percent(45.98) },
  bulldogPatrol: { name: 'Bulldog patrol', at: percent(57.47) },
  rushingMafioso: { name: 'Rushing mafioso', at: percent(63.22) },
  grannyPair: { name: 'Granny pair', at: percent(68.97) },
  scalperAndBulldog: { name: 'Scalper and bulldog', at: percent(74.71) },
  karateFight: { name: 'Karate fight', at: percent(80.46) },
  finalKarateGuy: { name: 'Final karate guy', at: percent(91.95) },
} as const satisfies Record<string, StreetLandmark>;

export function* playThirdStreet(
  scene: EncounterScene,
  entry: ThirdStreetEntry,
): ScriptSequence<boolean> {
  yield scene.spawnPlayer('Enter the third street');

  if (entry === 'opening') {
    yield scene.spawn(cast.leftFacingMafioso, 'First rushing mafioso', SpawnBehavior.FastApproach);
    yield scene.spawn(
      cast.rightFacingMafioso,
      'Second rushing mafioso',
      SpawnBehavior.FastApproach,
    );
    yield scene.waitPast(landmarks.scalperPair);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(cast.scalper, 'Scalper');
    yield scene.spawn(cast.leftFacingMafioso, 'Scalper escort', SpawnBehavior.FastApproach);
    yield scene.waitPast(landmarks.grannyPatrol);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(cast.leftFacingMafioso, 'Patrol', SpawnBehavior.Patrol);
    yield scene.spawn(cast.leftFacingGranny, 'Granny with patrol');
    yield scene.waitPast(landmarks.returningGranny);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(cast.rightFacingGranny, 'Returning granny');
    yield scene.spawn(cast.leftFacingMafioso, 'Granny escort');
    yield scene.waitPast(landmarks.checkpointGuards);
    scene.pauseScrolling();
    scene.triggerEnemyTimeouts();
    yield scene.spawn(cast.leftFacingMafioso, 'First checkpoint guard', SpawnBehavior.FastApproach);
    yield scene.spawn(
      cast.rightFacingMafioso,
      'Second checkpoint guard',
      SpawnBehavior.FastApproach,
    );
    yield scene.waitForEnemies(cast.leftFacingMafioso, 'Clear the left facing mafioso');
    scene.resumeAtNextCheckpoint();
  }

  if (entry !== 'final-encounter') {
    yield scene.spawn(cast.leftFacingMafioso, 'Checkpoint rush', SpawnBehavior.FastApproach);
    yield scene.spawn(cast.bulldog, 'Bulldog');
    yield scene.waitPast(landmarks.bulldogPatrol);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(cast.leftFacingMafioso, 'Patrol', SpawnBehavior.Patrol);
    yield scene.spawn(cast.bulldog, 'Patrol bulldog');
    yield scene.waitPast(landmarks.rushingMafioso);
    scene.triggerEnemyTimeouts(cast.bulldog);
    yield scene.spawn(cast.leftFacingMafioso, 'Rushing mafioso', SpawnBehavior.SlowApproach);
    yield scene.waitPast(landmarks.grannyPair);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(cast.leftFacingGranny, 'Granny');
    yield scene.spawn(cast.leftFacingMafioso, 'Granny escort', SpawnBehavior.Patrol);
    yield scene.waitPast(landmarks.scalperAndBulldog);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(cast.scalper, 'Scalper');
    yield scene.spawn(cast.bulldog, 'Bulldog with scalper');
    yield scene.waitPast(landmarks.karateFight);
    scene.triggerEnemyTimeouts(cast.bulldog);
    yield* fightCheckpointGuard(scene, cast.karateGuy, {
      guard: 'Karate checkpoint guard',
      cleared: 'Clear the karate guy',
    });
    scene.resumeAtNextCheckpoint();
  }

  scene.triggerEnemyTimeouts();
  yield scene.spawn(cast.leftFacingMafioso, 'First mafioso');
  yield scene.spawn(cast.rightFacingMafioso, 'Slow approach', SpawnBehavior.SlowApproach);
  yield scene.spawn(cast.rightFacingGranny, 'Granny');
  do {
    yield scene.spawn(cast.leftFacingMafioso, 'Mafioso wave', SpawnBehavior.FastApproach);
  } while (yield scene.repeatThrough(landmarks.finalKarateGuy));

  scene.triggerEnemyTimeouts();
  yield scene.spawn(cast.rightFacingGranny, 'Returning granny');
  yield scene.spawn(cast.karateGuy, 'Final karate guy');
}
