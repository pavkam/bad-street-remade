import { bulldog } from '../game/actors/bulldog/bulldog.js';
import { BRICK_SHOPFRONTS } from './sceneries.js';
import { fatty } from '../game/actors/fatty/fatty.js';
import { gorilla } from '../game/actors/gorilla/gorilla.js';
import { granny } from '../game/actors/granny/granny.js';
import { karateGuy } from '../game/actors/karate/karate.js';
import { mafioso } from '../game/actors/mafioso/mafioso.js';
import { scalper } from '../game/actors/scalper/scalper.js';
import { DEFAULT_STREET_PALETTE } from '../game/streets/appearance.js';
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

/** Variant 9 is visited before variant 8 and hands over to it, as the original stage order does. */
export const ninthStreet = {
  id: 9,
  nextId: 8,
  timeLimitSeconds: 150,
  // World units (before the margin) within which enemies act on the player.
  // From the fourth street on, enemies engage from 64 units, the longest reach.
  enemyReach: 64,
  fastMomentum: true,
  strikes: { family: 'heldLinked', sweep: false },
  scenery: BRICK_SHOPFRONTS,
  colors: DEFAULT_STREET_PALETTE,
} as const satisfies StreetDefinition;

export type NinthStreetEntry = 'opening' | 'second-encounter' | 'final-encounter';

const landmarks = {
  karateAndGranny: { at: { percent: 23.31 } },
  patrollingKarateGuy: { at: { percent: 27.54 } },
  karateAndMafioso: { at: { percent: 33.9 } },
  gorillaFight: { at: { percent: 42.8 } },
  scalperAndMafioso: { at: { percent: 74.15 } },
  fattyFight: { at: { percent: 82.2 } },
  closingKarateGuy: { at: { percent: 99.15 } },
} as const satisfies Record<string, StreetLandmark>;

const opening: Stretch = function* (scene) {
  yield scene.spawn(gorilla.cast, 'Opening gorilla');
  yield scene.spawn(gorilla.cast, 'Patrolling gorilla', patrolling);
  yield* arriveAt(scene, landmarks.karateAndGranny);
  yield scene.spawn(karateGuy.cast, 'Karate guy');
  yield scene.spawn(granny.cast, 'Granny', fromRight);
  yield scene.waitPast(landmarks.patrollingKarateGuy);
  scene.triggerEnemyTimeouts(granny.cast, fromRight);
  yield scene.spawn(karateGuy.cast, 'Patrolling karate guy', patrolling);
  yield* arriveAt(scene, landmarks.karateAndMafioso);
  yield scene.spawn(karateGuy.cast, 'Second patrolling karate guy', patrolling);
  yield scene.spawn(mafioso.cast, 'Repeated mafioso', repeatedFromRight);
  yield scene.waitPast(landmarks.gorillaFight);
  // Unlike most fights, nothing is timed out when scrolling pauses.
  scene.pauseScrolling();
  yield scene.spawn(gorilla.cast, 'Checkpoint gorilla', patrolling);
  // Patrolling karate guys keep arriving for as long as the gorilla is alive.
  do {
    yield scene.spawn(karateGuy.cast, 'Reinforcing karate guy', patrolling);
  } while (yield scene.repeatWhileEnemiesRemain(gorilla.cast, 'Gorilla reinforcements'));

  // Scrolling resumes before the leftovers time out, and the checkpoint is earned last.
  scene.resumeScrolling();
  scene.triggerEnemyTimeouts();
  scene.advanceCheckpoint();
};

const secondEncounter: Stretch = function* (scene) {
  yield scene.spawn(karateGuy.cast, 'Checkpoint karate guy', patrolling);
  do {
    yield scene.spawn(gorilla.cast, 'Gorilla wave', patrolling);
  } while (yield scene.repeatThrough(landmarks.scalperAndMafioso));

  scene.triggerEnemyTimeouts();
  yield scene.spawn(scalper.cast, 'Scalper');
  yield scene.spawn(mafioso.cast, 'Repeated mafioso', repeatedFromRight);
  yield* arriveAt(scene, landmarks.fattyFight);
  scene.pauseScrolling();
  yield scene.spawn(fatty.cast, 'First checkpoint fatty');
  yield scene.spawn(fatty.cast, 'Second checkpoint fatty');
  yield scene.spawn(gorilla.cast, 'Checkpoint gorilla', patrolling);
  // The fatties' wait is reissued for as long as the gorilla survives them.
  do {
    yield scene.waitForEnemies(fatty.cast, 'Clear the fatties');
  } while (yield scene.repeatWhileEnemiesRemain(gorilla.cast, 'Gorilla reinforcements'));

  scene.resumeAtNextCheckpoint();
};

const finalEncounter: Stretch = function* (scene) {
  yield scene.spawn(mafioso.cast, 'Final margin mafioso', marginFromRight);
  yield scene.spawn(granny.cast, 'Final granny', fromLeft);
  yield scene.spawn(bulldog.cast, 'Final bulldog');
  yield scene.spawn(scalper.cast, 'Final scalper');
  do {
    yield scene.spawn(karateGuy.cast, 'Patrolling karate wave', patrolling);
  } while (yield scene.repeatThrough(landmarks.closingKarateGuy));

  yield scene.spawn(karateGuy.cast, 'Closing karate guy', patrolling);
  yield scene.spawn(fatty.cast, 'Closing fatty');
  yield scene.spawn(mafioso.cast, 'Closing margin mafioso', marginFromRight);
};

export function* playNinthStreet(
  scene: EncounterScene,
  entry: NinthStreetEntry,
): ScriptSequence<boolean> {
  yield scene.spawnPlayer('Enter the ninth street');
  yield* playFrom(scene, entry, {
    opening,
    'second-encounter': secondEncounter,
    'final-encounter': finalEncounter,
  });
}
