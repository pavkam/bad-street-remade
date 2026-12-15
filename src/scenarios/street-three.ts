import { bulldog } from '../game/actors/bulldog/spawn.js';
import { granny } from '../game/actors/granny/spawn.js';
import { karateGuy } from '../game/actors/karate/spawn.js';
import { mafioso } from '../game/actors/mafioso/spawn.js';
import { scalper } from '../game/actors/scalper/spawn.js';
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
  // World units (before the margin) within which enemies act on the player.
  // The second and third streets engage from 60 units.
  enemyReach: 60,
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
    yield scene.spawn(mafioso, 'First rushing mafioso', {
      from: 'right',
      behavior: SpawnBehavior.FastApproach,
    });
    yield scene.spawn(mafioso, 'Second rushing mafioso', {
      from: 'left',
      behavior: SpawnBehavior.FastApproach,
    });
    yield scene.waitPast(landmarks.scalperPair);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(scalper, 'Scalper');
    yield scene.spawn(mafioso, 'Scalper escort', {
      from: 'right',
      behavior: SpawnBehavior.FastApproach,
    });
    yield scene.waitPast(landmarks.grannyPatrol);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(mafioso, 'Patrol', { from: 'right', behavior: SpawnBehavior.Patrol });
    yield scene.spawn(granny, 'Granny with patrol', { from: 'right' });
    yield scene.waitPast(landmarks.returningGranny);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(granny, 'Returning granny', { from: 'left' });
    yield scene.spawn(mafioso, 'Granny escort', { from: 'right' });
    yield scene.waitPast(landmarks.checkpointGuards);
    scene.pauseScrolling();
    scene.triggerEnemyTimeouts();
    yield scene.spawn(mafioso, 'First checkpoint guard', {
      from: 'right',
      behavior: SpawnBehavior.FastApproach,
    });
    yield scene.spawn(mafioso, 'Second checkpoint guard', {
      from: 'left',
      behavior: SpawnBehavior.FastApproach,
    });
    yield scene.waitForEnemies(mafioso, 'Clear the left facing mafioso', { from: 'right' });
    scene.resumeAtNextCheckpoint();
  }

  if (entry !== 'final-encounter') {
    yield scene.spawn(mafioso, 'Checkpoint rush', {
      from: 'right',
      behavior: SpawnBehavior.FastApproach,
    });
    yield scene.spawn(bulldog, 'Bulldog');
    yield scene.waitPast(landmarks.bulldogPatrol);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(mafioso, 'Patrol', { from: 'right', behavior: SpawnBehavior.Patrol });
    yield scene.spawn(bulldog, 'Patrol bulldog');
    yield scene.waitPast(landmarks.rushingMafioso);
    scene.triggerEnemyTimeouts(bulldog);
    yield scene.spawn(mafioso, 'Rushing mafioso', {
      from: 'right',
      behavior: SpawnBehavior.SlowApproach,
    });
    yield scene.waitPast(landmarks.grannyPair);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(granny, 'Granny', { from: 'right' });
    yield scene.spawn(mafioso, 'Granny escort', { from: 'right', behavior: SpawnBehavior.Patrol });
    yield scene.waitPast(landmarks.scalperAndBulldog);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(scalper, 'Scalper');
    yield scene.spawn(bulldog, 'Bulldog with scalper');
    yield scene.waitPast(landmarks.karateFight);
    scene.triggerEnemyTimeouts(bulldog);
    yield* fightCheckpointGuard(scene, karateGuy, {
      guard: 'Karate checkpoint guard',
      cleared: 'Clear the karate guy',
    });
    scene.resumeAtNextCheckpoint();
  }

  scene.triggerEnemyTimeouts();
  yield scene.spawn(mafioso, 'First mafioso', { from: 'right' });
  yield scene.spawn(mafioso, 'Slow approach', {
    from: 'left',
    behavior: SpawnBehavior.SlowApproach,
  });
  yield scene.spawn(granny, 'Granny', { from: 'left' });
  do {
    yield scene.spawn(mafioso, 'Mafioso wave', {
      from: 'right',
      behavior: SpawnBehavior.FastApproach,
    });
  } while (yield scene.repeatThrough(landmarks.finalKarateGuy));

  scene.triggerEnemyTimeouts();
  yield scene.spawn(granny, 'Returning granny', { from: 'left' });
  yield scene.spawn(karateGuy, 'Final karate guy');
}
