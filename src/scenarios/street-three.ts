import { bulldog } from '../game/actors/bulldog/bulldog.js';
import { PARK_FENCE } from './sceneries.js';
import { granny } from '../game/actors/granny/granny.js';
import { karateGuy } from '../game/actors/karate/karate.js';
import { mafioso } from '../game/actors/mafioso/mafioso.js';
import { scalper } from '../game/actors/scalper/scalper.js';
import { fightCheckpointGuard } from './checkpoint-fight.js';
import { GREEN_STREET_PALETTE } from '../game/streets/appearance.js';
import type { StreetDefinition, StreetLandmark } from '../game/streets/definition.js';
import type { EncounterScene } from '../game/streets/encounter.js';
import type { ScriptSequence } from '../game/scripting.js';
import {
  arriveAt,
  fromLeft,
  fromRight,
  patrolFromRight,
  playFrom,
  rushFromLeft,
  rushFromRight,
  slowFromLeft,
  slowFromRight,
  type Stretch,
} from './street-beats.js';

export const thirdStreet = {
  id: 3,
  nextId: 4,
  timeLimitSeconds: 150,
  // World units (before the margin) within which enemies act on the player.
  // The second and third streets engage from 60 units.
  enemyReach: 60,
  fastMomentum: false,
  strikes: { family: 'rising', sweep: true },
  scenery: PARK_FENCE,
  colors: GREEN_STREET_PALETTE,
} as const satisfies StreetDefinition;

export type ThirdStreetEntry = 'opening' | 'second-encounter' | 'final-encounter';

const landmarks = {
  scalperPair: { at: { percent: 28.74 } },
  grannyPatrol: { at: { percent: 34.48 } },
  returningGranny: { at: { percent: 40.23 } },
  checkpointGuards: { at: { percent: 45.98 } },
  bulldogPatrol: { at: { percent: 57.47 } },
  rushingMafioso: { at: { percent: 63.22 } },
  grannyPair: { at: { percent: 68.97 } },
  scalperAndBulldog: { at: { percent: 74.71 } },
  karateFight: { at: { percent: 80.46 } },
  finalKarateGuy: { at: { percent: 91.95 } },
} as const satisfies Record<string, StreetLandmark>;

/** The first stretch, up to the first checkpoint fight. */
const opening: Stretch = function* (scene) {
  yield scene.spawn(mafioso.cast, 'First rushing mafioso', rushFromRight);
  yield scene.spawn(mafioso.cast, 'Second rushing mafioso', rushFromLeft);
  yield* arriveAt(scene, landmarks.scalperPair);
  yield scene.spawn(scalper.cast, 'Scalper');
  yield scene.spawn(mafioso.cast, 'Scalper escort', rushFromRight);
  yield* arriveAt(scene, landmarks.grannyPatrol);
  yield scene.spawn(mafioso.cast, 'Patrol', patrolFromRight);
  yield scene.spawn(granny.cast, 'Granny with patrol', fromRight);
  yield* arriveAt(scene, landmarks.returningGranny);
  yield scene.spawn(granny.cast, 'Returning granny', fromLeft);
  yield scene.spawn(mafioso.cast, 'Granny escort', fromRight);
  yield* arriveAt(scene, landmarks.checkpointGuards);
  scene.pauseScrolling();
  yield scene.spawn(mafioso.cast, 'First checkpoint guard', rushFromRight);
  yield scene.spawn(mafioso.cast, 'Second checkpoint guard', rushFromLeft);
  yield scene.waitForEnemies(mafioso.cast, 'Clear the left facing mafioso', fromRight);
  scene.resumeAtNextCheckpoint();
};

/** From the first checkpoint to the karate fight. */
const secondEncounter: Stretch = function* (scene) {
  yield scene.spawn(mafioso.cast, 'Checkpoint rush', rushFromRight);
  yield scene.spawn(bulldog.cast, 'Bulldog');
  yield* arriveAt(scene, landmarks.bulldogPatrol);
  yield scene.spawn(mafioso.cast, 'Patrol', patrolFromRight);
  yield scene.spawn(bulldog.cast, 'Patrol bulldog');
  yield* arriveAt(scene, landmarks.rushingMafioso, bulldog.cast);
  yield scene.spawn(mafioso.cast, 'Rushing mafioso', slowFromRight);
  yield* arriveAt(scene, landmarks.grannyPair);
  yield scene.spawn(granny.cast, 'Granny', fromRight);
  yield scene.spawn(mafioso.cast, 'Granny escort', patrolFromRight);
  yield* arriveAt(scene, landmarks.scalperAndBulldog);
  yield scene.spawn(scalper.cast, 'Scalper');
  yield scene.spawn(bulldog.cast, 'Bulldog with scalper');
  yield* arriveAt(scene, landmarks.karateFight, bulldog.cast);
  yield* fightCheckpointGuard(scene, karateGuy.cast, {
    guard: 'Karate checkpoint guard',
    cleared: 'Clear the karate guy',
  });
  scene.resumeAtNextCheckpoint();
};

/** From the second checkpoint to the end gate. */
const finalEncounter: Stretch = function* (scene) {
  scene.triggerEnemyTimeouts();
  yield scene.spawn(mafioso.cast, 'First mafioso', fromRight);
  yield scene.spawn(mafioso.cast, 'Slow approach', slowFromLeft);
  yield scene.spawn(granny.cast, 'Granny', fromLeft);
  do {
    yield scene.spawn(mafioso.cast, 'Mafioso wave', rushFromRight);
  } while (yield scene.repeatThrough(landmarks.finalKarateGuy));

  scene.triggerEnemyTimeouts();
  yield scene.spawn(granny.cast, 'Returning granny', fromLeft);
  yield scene.spawn(karateGuy.cast, 'Final karate guy');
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
