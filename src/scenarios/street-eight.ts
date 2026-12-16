import { bulldog } from '../game/actors/bulldog/bulldog.js';
import { PARK_FENCE } from './sceneries.js';
import { granny } from '../game/actors/granny/granny.js';
import { karateGuy } from '../game/actors/karate/karate.js';
import { mafioso } from '../game/actors/mafioso/mafioso.js';
import { scalper } from '../game/actors/scalper/scalper.js';
import { GREEN_STREET_PALETTE } from '../game/streets/appearance.js';
import type { StreetDefinition, StreetLandmark } from '../game/streets/definition.js';
import type { EncounterScene } from '../game/streets/encounter.js';
import type { ScriptSequence } from '../game/scripting.js';
import {
  arriveAt,
  fromLeft,
  fromRight,
  marginFromRight,
  patrolling,
  playFrom,
  repeatedFromRight,
  type Stretch,
} from './street-beats.js';

/** The progression visits variant 8 after variant 9, as the original stage order does. */
export const eighthStreet = {
  id: 8,
  nextId: 10,
  timeLimitSeconds: 140,
  // World units (before the margin) within which enemies act on the player.
  // From the fourth street on, enemies engage from 64 units, the longest reach.
  enemyReach: 64,
  fastMomentum: true,
  strikes: { family: 'rising', sweep: false },
  scenery: PARK_FENCE,
  colors: GREEN_STREET_PALETTE,
} as const satisfies StreetDefinition;

export type EighthStreetEntry = 'opening' | 'second-encounter' | 'final-encounter';

const landmarks = {
  bulldogAmbush: { at: { percent: 31.61 } },
  grannyAndRepeatedMafiosi: { at: { percent: 37.36 } },
  karateFight: { at: { percent: 45.98 } },
  repeatedMafioso: { at: { percent: 68.97 } },
  karatePairFight: { at: { percent: 80.46 } },
  karateTrio: { at: { percent: 94.83 } },
} as const satisfies Record<string, StreetLandmark>;

const opening: Stretch = function* (scene) {
  yield scene.spawn(karateGuy.cast, 'Opening karate guy');
  yield scene.spawn(mafioso.cast, 'Margin mafioso', marginFromRight);
  yield scene.waitPast(landmarks.bulldogAmbush);
  scene.triggerEnemyTimeouts(mafioso.cast, fromRight);
  yield scene.spawn(bulldog.cast, 'Bulldog ambush');
  yield* arriveAt(scene, landmarks.grannyAndRepeatedMafiosi);
  yield scene.spawn(granny.cast, 'Granny', fromLeft);
  do {
    yield scene.spawn(mafioso.cast, 'Repeated mafioso wave', repeatedFromRight);
  } while (yield scene.repeatThrough(landmarks.karateFight));

  scene.pauseScrolling();
  yield scene.spawn(karateGuy.cast, 'Checkpoint karate guy', patrolling);
  // Grannies keep arriving for as long as the karate guy is alive.
  do {
    yield scene.spawn(granny.cast, 'Granny reinforcement', fromRight);
  } while (yield scene.repeatWhileEnemiesRemain(karateGuy.cast, 'Karate guy reinforcements'));

  scene.triggerEnemyTimeouts();
  scene.resumeAtNextCheckpoint();
};

const secondEncounter: Stretch = function* (scene) {
  do {
    yield scene.spawn(karateGuy.cast, 'Karate guy wave');
  } while (yield scene.repeatThrough(landmarks.repeatedMafioso));

  scene.triggerEnemyTimeouts();
  yield scene.spawn(mafioso.cast, 'Repeated mafioso', repeatedFromRight);
  do {
    yield scene.spawn(karateGuy.cast, 'Second karate guy wave');
  } while (yield scene.repeatThrough(landmarks.karatePairFight));

  scene.triggerEnemyTimeouts();
  scene.pauseScrolling();
  yield scene.spawn(karateGuy.cast, 'Patrolling karate guard', patrolling);
  yield scene.spawn(karateGuy.cast, 'Second karate guard');
  yield scene.waitForEnemies(karateGuy.cast, 'Clear the karate guys');
  scene.resumeAtNextCheckpoint();
};

const finalEncounter: Stretch = function* (scene) {
  yield scene.spawn(scalper.cast, 'Final scalper');
  do {
    yield scene.spawn(mafioso.cast, 'Repeated mafioso wave', repeatedFromRight);
  } while (yield scene.repeatThrough(landmarks.karateTrio));

  scene.triggerEnemyTimeouts();
  yield scene.spawn(karateGuy.cast, 'First patrolling karate guy', patrolling);
  yield scene.spawn(karateGuy.cast, 'Second patrolling karate guy', patrolling);
  yield scene.spawn(karateGuy.cast, 'Third patrolling karate guy', patrolling);
};

export function* playEighthStreet(
  scene: EncounterScene,
  entry: EighthStreetEntry,
): ScriptSequence<boolean> {
  yield scene.spawnPlayer('Enter the eighth street');
  yield* playFrom(scene, entry, {
    opening,
    'second-encounter': secondEncounter,
    'final-encounter': finalEncounter,
  });
}
