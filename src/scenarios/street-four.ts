import { bulldog } from '../game/actors/bulldog/spawn.js';
import { BRICK_SHOPFRONTS } from './sceneries.js';
import { fatty } from '../game/actors/fatty/spawn.js';
import { gorilla } from '../game/actors/gorilla/spawn.js';
import { granny } from '../game/actors/granny/spawn.js';
import { karateGuy } from '../game/actors/karate/spawn.js';
import { mafioso } from '../game/actors/mafioso/spawn.js';
import { scalper } from '../game/actors/scalper/spawn.js';
import { fightCheckpointGuard } from './checkpoint-fight.js';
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
  rushFromLeft,
  rushFromRight,
  slowFromRight,
  type Stretch,
} from './street-beats.js';

export const fourthStreet = {
  id: 4,
  nextId: 5,
  timeLimitSeconds: 150,
  // World units (before the margin) within which enemies act on the player.
  // From the fourth street on, enemies engage from 64 units, the longest reach.
  enemyReach: 64,
  fastMomentum: false,
  strikes: { family: 'heldLinked', sweep: true },
  scenery: BRICK_SHOPFRONTS,
  colors: DEFAULT_STREET_PALETTE,
} as const satisfies StreetDefinition;

export type FourthStreetEntry = 'opening' | 'second-encounter' | 'final-encounter';

// Each landmark is named for the encounter it releases. The opening, the second encounter
// and the final stretch each have their own run of landmarks.
const landmarks = {
  grannyAndGorilla: { name: 'Granny and gorilla', at: { percent: 21.19 } },
  gorillaAmbush: { name: 'Gorilla ambush', at: { percent: 25.42 } },
  bulldogAmbush: { name: 'Bulldog ambush', at: { percent: 29.66 } },
  secondGrannyAndGorilla: { name: 'Second granny and gorilla', at: { percent: 33.9 } },
  lastGorillaBeforeKarate: { name: 'Last gorilla before the karate guy', at: { percent: 38.14 } },
  karateFight: { name: 'Karate fight', at: { percent: 42.8 } },
  bulldogAndGranny: { name: 'Bulldog and granny', at: { percent: 63.56 } },
  marginMafioso: { name: 'Margin mafioso', at: { percent: 67.8 } },
  bulldogAndSlowMafioso: { name: 'Bulldog and slow mafioso', at: { percent: 78.39 } },
  fattyFight: { name: 'Fatty fight', at: { percent: 82.2 } },
  finalGranny: { name: 'Final granny', at: { percent: 88.98 } },
  slowMafiosoWave: { name: 'Slow mafioso wave', at: { percent: 93.22 } },
  finalMarginMafioso: { name: 'Final margin mafioso', at: { percent: 95.34 } },
  finalFatty: { name: 'Final fatty', at: { percent: 97.46 } },
} as const satisfies Record<string, StreetLandmark>;

const opening: Stretch = function* (scene) {
  yield scene.spawn(mafioso, 'Opening rush', rushFromLeft);
  yield scene.spawn(gorilla, 'Opening gorilla');
  yield* arriveAt(scene, landmarks.grannyAndGorilla);
  yield scene.spawn(granny, 'Granny', fromRight);
  yield scene.spawn(gorilla, 'Gorilla with granny');
  yield* arriveAt(scene, landmarks.gorillaAmbush);
  yield scene.spawn(gorilla, 'Gorilla ambush');
  yield scene.waitPast(landmarks.bulldogAmbush);
  yield scene.spawn(bulldog, 'Bulldog ambush');
  yield* arriveAt(scene, landmarks.secondGrannyAndGorilla);
  yield scene.spawn(granny, 'Second granny', fromRight);
  yield scene.spawn(gorilla, 'Gorilla with second granny');
  yield* arriveAt(scene, landmarks.lastGorillaBeforeKarate);
  yield scene.spawn(gorilla, 'Last gorilla before the karate guy');
  yield* arriveAt(scene, landmarks.karateFight);
  yield* fightCheckpointGuard(scene, karateGuy, {
    guard: 'Karate checkpoint guard',
    cleared: 'Clear the karate guy',
  });
  // The scalper arrives after scrolling resumes, and only then is the checkpoint earned.
  scene.resumeScrolling();
  yield scene.spawn(scalper, 'Checkpoint scalper', patrolling);
  scene.advanceCheckpoint();
};

const secondEncounter: Stretch = function* (scene) {
  yield scene.spawn(granny, 'Checkpoint granny', fromLeft);
  do {
    yield scene.spawn(gorilla, 'Gorilla wave');
  } while (yield scene.repeatThrough(landmarks.bulldogAndGranny));

  scene.triggerEnemyTimeouts();
  yield scene.spawn(bulldog, 'Bulldog');
  yield scene.spawn(granny, 'Granny with bulldog', fromLeft);
  yield* arriveAt(scene, landmarks.marginMafioso);
  yield scene.spawn(mafioso, 'Margin mafioso', marginFromRight);
  do {
    yield scene.spawn(mafioso, 'Mafioso wave', rushFromRight);
  } while (yield scene.repeatThrough(landmarks.bulldogAndSlowMafioso));

  scene.triggerEnemyTimeouts();
  yield scene.spawn(bulldog, 'Bulldog with slow mafioso');
  yield scene.spawn(mafioso, 'Slow mafioso', slowFromRight);
  yield* arriveAt(scene, landmarks.fattyFight);
  scene.pauseScrolling();
  yield scene.spawn(gorilla, 'Gorilla beside the fatty');
  yield scene.spawn(fatty, 'Fatty checkpoint guard');
  yield scene.waitForEnemies(fatty, 'Clear the fatty');
  scene.resumeAtNextCheckpoint();
};

const finalEncounter: Stretch = function* (scene) {
  yield scene.spawn(scalper, 'Final scalper');
  yield scene.spawn(mafioso, 'Final rush', rushFromRight);
  yield scene.waitPast(landmarks.finalGranny);
  yield scene.spawn(granny, 'Final granny', fromRight);
  yield scene.waitPast(landmarks.slowMafiosoWave);
  do {
    yield scene.spawn(mafioso, 'Slow mafioso wave', slowFromRight);
  } while (yield scene.repeatThrough(landmarks.finalMarginMafioso));

  yield scene.spawn(mafioso, 'Final margin mafioso', marginFromRight);
  yield scene.waitPast(landmarks.finalFatty);
  yield scene.spawn(fatty, 'Final fatty');
};

export function* playFourthStreet(
  scene: EncounterScene,
  entry: FourthStreetEntry,
): ScriptSequence<boolean> {
  yield scene.spawnPlayer('Enter the fourth street');
  yield* playFrom(scene, entry, {
    opening,
    'second-encounter': secondEncounter,
    'final-encounter': finalEncounter,
  });
}
