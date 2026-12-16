import { gorilla } from '../game/actors/gorilla/gorilla.js';
import { BRICK_ROWHOUSES } from './sceneries.js';
import { granny } from '../game/actors/granny/granny.js';
import { mafioso } from '../game/actors/mafioso/mafioso.js';
import { scalper } from '../game/actors/scalper/scalper.js';
import { fightCheckpointGuard } from './checkpoint-fight.js';
import { DEFAULT_STREET_PALETTE } from '../game/streets/appearance.js';
import type { StreetDefinition, StreetLandmark } from '../game/streets/definition.js';
import type { EncounterScene } from '../game/streets/encounter.js';
import type { ScriptSequence } from '../game/scripting.js';
import {
  arriveAt,
  fromLeft,
  fromRight,
  patrolFromLeft,
  patrolFromRight,
  patrolling,
  playFrom,
  rushFromRight,
  type Stretch,
} from './street-beats.js';

export const secondStreet = {
  id: 2,
  nextId: 3,
  timeLimitSeconds: 150,
  // World units (before the margin) within which enemies act on the player.
  // The second and third streets engage from 60 units.
  enemyReach: 60,
  fastMomentum: false,
  strikes: { family: 'repeated', sweep: true },
  scenery: BRICK_ROWHOUSES,
  colors: DEFAULT_STREET_PALETTE,
} as const satisfies StreetDefinition;

export type SecondStreetEntry = 'opening' | 'second-encounter';

const landmarks = {
  patrolWave: { at: { percent: 33.78 } },
  rushingMafioso: { at: { percent: 40.54 } },
  scalperPatrol: { at: { percent: 47.3 } },
  returningPatrol: { at: { percent: 54.05 } },
  checkpointApproach: { at: { percent: 60.81 } },
  gorillaFight: { at: { percent: 68.92 } },
  crossingPair: { at: { percent: 74.32 } },
  scalperWave: { at: { percent: 84.46 } },
  lastGorilla: { at: { percent: 94.59 } },
} as const satisfies Record<string, StreetLandmark>;

const opening: Stretch = function* (scene) {
  yield scene.spawn(mafioso.cast, 'First mafioso', fromRight);
  yield scene.spawn(granny.cast, 'Opening granny', fromRight);
  yield* arriveAt(scene, landmarks.patrolWave);
  do {
    yield scene.spawn(mafioso.cast, 'Patrol wave', patrolFromRight);
  } while (yield scene.repeatThrough(landmarks.rushingMafioso));

  scene.triggerEnemyTimeouts();
  yield scene.spawn(mafioso.cast, 'Rushing mafioso', rushFromRight);
  yield* arriveAt(scene, landmarks.scalperPatrol);
  yield scene.spawn(mafioso.cast, 'Scalper escort', rushFromRight);
  yield scene.spawn(scalper.cast, 'Scalper patrol', patrolling);
  yield scene.waitPast(landmarks.returningPatrol);
  scene.triggerEnemyTimeouts(mafioso.cast, fromRight);
  yield scene.spawn(mafioso.cast, 'Returning patrol', patrolFromRight);
  yield* arriveAt(scene, landmarks.checkpointApproach);
  yield scene.spawn(mafioso.cast, 'Checkpoint approach', rushFromRight);
  yield* arriveAt(scene, landmarks.gorillaFight);
  yield* fightCheckpointGuard(scene, gorilla.cast, {
    guard: 'Checkpoint gorilla',
    cleared: 'Clear the gorilla',
  });
  scene.resumeAtNextCheckpoint();
};

const secondEncounter: Stretch = function* (scene) {
  scene.triggerEnemyTimeouts();
  yield scene.spawn(mafioso.cast, 'Opening rush', rushFromRight);
  yield scene.spawn(mafioso.cast, 'Crossing patrol', patrolFromLeft);
  yield* arriveAt(scene, landmarks.crossingPair);
  yield scene.spawn(mafioso.cast, 'Returning mafioso', fromLeft);
  yield scene.spawn(mafioso.cast, 'Second rush', rushFromRight);
  yield* arriveAt(scene, landmarks.scalperWave);
  yield scene.spawn(scalper.cast, 'Scalper');
  do {
    yield scene.spawn(mafioso.cast, 'Mafioso wave', rushFromRight);
  } while (yield scene.repeatThrough(landmarks.lastGorilla));

  scene.triggerEnemyTimeouts();
  yield scene.spawn(mafioso.cast, 'Final rush', rushFromRight);
  yield scene.spawn(gorilla.cast, 'Last gorilla');
  yield scene.waitForEnemies(gorilla.cast, 'Clear the gorilla');
  scene.triggerEnemyTimeouts();
};

export function* playSecondStreet(
  scene: EncounterScene,
  entry: SecondStreetEntry,
): ScriptSequence<boolean> {
  yield scene.spawnPlayer('Enter the second street');
  yield* playFrom(scene, entry, {
    opening,
    'second-encounter': secondEncounter,
  });
}
