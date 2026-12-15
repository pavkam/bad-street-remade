import { bulldog } from '../game/actors/bulldog/spawn.js';
import { granny } from '../game/actors/granny/spawn.js';
import { karateGuy } from '../game/actors/karate/spawn.js';
import { mafioso } from '../game/actors/mafioso/spawn.js';
import { scalper } from '../game/actors/scalper/spawn.js';
import { fightCheckpointGuard } from './checkpoint-fight.js';
import { arriveAt, playFrom, type Stretch } from './street-beats.js';
import { SpawnBehavior } from '../game/actors/action.js';
import { GREEN_STREET_PALETTE } from '../game/streets/appearance.js';
import type { StreetDefinition, StreetLandmark } from '../game/streets/definition.js';
import { percent } from '../game/streets/progress.js';
import type { EncounterScene } from '../game/streets/encounter.js';
import type { ScriptSequence } from '../game/scripting.js';

// How the street's enemies come in.
const rushFromRight = { from: 'right', behavior: SpawnBehavior.FastApproach } as const;
const rushFromLeft = { from: 'left', behavior: SpawnBehavior.FastApproach } as const;
const patrolFromRight = { from: 'right', behavior: SpawnBehavior.Patrol } as const;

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

/** The first stretch, up to the first checkpoint fight. */
const opening: Stretch = function* (scene) {
  yield scene.spawn(mafioso, 'First rushing mafioso', rushFromRight);
  yield scene.spawn(mafioso, 'Second rushing mafioso', rushFromLeft);
  yield* arriveAt(scene, landmarks.scalperPair);
  yield scene.spawn(scalper, 'Scalper');
  yield scene.spawn(mafioso, 'Scalper escort', rushFromRight);
  yield* arriveAt(scene, landmarks.grannyPatrol);
  yield scene.spawn(mafioso, 'Patrol', patrolFromRight);
  yield scene.spawn(granny, 'Granny with patrol', { from: 'right' });
  yield* arriveAt(scene, landmarks.returningGranny);
  yield scene.spawn(granny, 'Returning granny', { from: 'left' });
  yield scene.spawn(mafioso, 'Granny escort', { from: 'right' });
  yield* arriveAt(scene, landmarks.checkpointGuards);
  scene.pauseScrolling();
  yield scene.spawn(mafioso, 'First checkpoint guard', rushFromRight);
  yield scene.spawn(mafioso, 'Second checkpoint guard', rushFromLeft);
  yield scene.waitForEnemies(mafioso, 'Clear the left facing mafioso', { from: 'right' });
  scene.resumeAtNextCheckpoint();
};

/** From the first checkpoint to the karate fight. */
const secondEncounter: Stretch = function* (scene) {
  yield scene.spawn(mafioso, 'Checkpoint rush', rushFromRight);
  yield scene.spawn(bulldog, 'Bulldog');
  yield* arriveAt(scene, landmarks.bulldogPatrol);
  yield scene.spawn(mafioso, 'Patrol', patrolFromRight);
  yield scene.spawn(bulldog, 'Patrol bulldog');
  yield* arriveAt(scene, landmarks.rushingMafioso, bulldog);
  yield scene.spawn(mafioso, 'Rushing mafioso', {
    from: 'right',
    behavior: SpawnBehavior.SlowApproach,
  });
  yield* arriveAt(scene, landmarks.grannyPair);
  yield scene.spawn(granny, 'Granny', { from: 'right' });
  yield scene.spawn(mafioso, 'Granny escort', patrolFromRight);
  yield* arriveAt(scene, landmarks.scalperAndBulldog);
  yield scene.spawn(scalper, 'Scalper');
  yield scene.spawn(bulldog, 'Bulldog with scalper');
  yield* arriveAt(scene, landmarks.karateFight, bulldog);
  yield* fightCheckpointGuard(scene, karateGuy, {
    guard: 'Karate checkpoint guard',
    cleared: 'Clear the karate guy',
  });
  scene.resumeAtNextCheckpoint();
};

/** From the second checkpoint to the end gate. */
const finalEncounter: Stretch = function* (scene) {
  scene.triggerEnemyTimeouts();
  yield scene.spawn(mafioso, 'First mafioso', { from: 'right' });
  yield scene.spawn(mafioso, 'Slow approach', {
    from: 'left',
    behavior: SpawnBehavior.SlowApproach,
  });
  yield scene.spawn(granny, 'Granny', { from: 'left' });
  do {
    yield scene.spawn(mafioso, 'Mafioso wave', rushFromRight);
  } while (yield scene.repeatThrough(landmarks.finalKarateGuy));

  scene.triggerEnemyTimeouts();
  yield scene.spawn(granny, 'Returning granny', { from: 'left' });
  yield scene.spawn(karateGuy, 'Final karate guy');
};

export function* playThirdStreet(
  scene: EncounterScene,
  entry: ThirdStreetEntry,
): ScriptSequence<boolean> {
  yield scene.spawnPlayer('Enter the third street');
  yield* playFrom(scene, entry, {
    opening,
    'second-encounter': secondEncounter,
    'final-encounter': finalEncounter,
  });
}
