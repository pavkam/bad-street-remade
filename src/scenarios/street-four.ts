import { bulldog } from '../game/actors/bulldog/bulldog.js';
import { BRICK_SHOPFRONTS } from './sceneries.js';
import { fatty } from '../game/actors/fatty/fatty.js';
import { gorilla } from '../game/actors/gorilla/gorilla.js';
import { granny } from '../game/actors/granny/granny.js';
import { karateGuy } from '../game/actors/karate/karate.js';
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
  grannyAndGorilla: { at: { percent: 21.19 } },
  gorillaAmbush: { at: { percent: 25.42 } },
  bulldogAmbush: { at: { percent: 29.66 } },
  secondGrannyAndGorilla: { at: { percent: 33.9 } },
  lastGorillaBeforeKarate: { at: { percent: 38.14 } },
  karateFight: { at: { percent: 42.8 } },
  bulldogAndGranny: { at: { percent: 63.56 } },
  marginMafioso: { at: { percent: 67.8 } },
  bulldogAndSlowMafioso: { at: { percent: 78.39 } },
  fattyFight: { at: { percent: 82.2 } },
  finalGranny: { at: { percent: 88.98 } },
  slowMafiosoWave: { at: { percent: 93.22 } },
  finalMarginMafioso: { at: { percent: 95.34 } },
  finalFatty: { at: { percent: 97.46 } },
} as const satisfies Record<string, StreetLandmark>;

const opening: Stretch = function* (scene) {
  yield scene.spawn(mafioso.cast, 'Opening rush', rushFromLeft);
  yield scene.spawn(gorilla.cast, 'Opening gorilla');
  yield* arriveAt(scene, landmarks.grannyAndGorilla);
  yield scene.spawn(granny.cast, 'Granny', fromRight);
  yield scene.spawn(gorilla.cast, 'Gorilla with granny');
  yield* arriveAt(scene, landmarks.gorillaAmbush);
  yield scene.spawn(gorilla.cast, 'Gorilla ambush');
  yield scene.waitPast(landmarks.bulldogAmbush);
  yield scene.spawn(bulldog.cast, 'Bulldog ambush');
  yield* arriveAt(scene, landmarks.secondGrannyAndGorilla);
  yield scene.spawn(granny.cast, 'Second granny', fromRight);
  yield scene.spawn(gorilla.cast, 'Gorilla with second granny');
  yield* arriveAt(scene, landmarks.lastGorillaBeforeKarate);
  yield scene.spawn(gorilla.cast, 'Last gorilla before the karate guy');
  yield* arriveAt(scene, landmarks.karateFight);
  yield* fightCheckpointGuard(scene, karateGuy.cast, {
    guard: 'Karate checkpoint guard',
    cleared: 'Clear the karate guy',
  });
  // The scalper arrives after scrolling resumes, and only then is the checkpoint earned.
  scene.resumeScrolling();
  yield scene.spawn(scalper.cast, 'Checkpoint scalper', patrolling);
  scene.advanceCheckpoint();
};

const secondEncounter: Stretch = function* (scene) {
  yield scene.spawn(granny.cast, 'Checkpoint granny', fromLeft);
  do {
    yield scene.spawn(gorilla.cast, 'Gorilla wave');
  } while (yield scene.repeatThrough(landmarks.bulldogAndGranny));

  scene.triggerEnemyTimeouts();
  yield scene.spawn(bulldog.cast, 'Bulldog');
  yield scene.spawn(granny.cast, 'Granny with bulldog', fromLeft);
  yield* arriveAt(scene, landmarks.marginMafioso);
  yield scene.spawn(mafioso.cast, 'Margin mafioso', marginFromRight);
  do {
    yield scene.spawn(mafioso.cast, 'Mafioso wave', rushFromRight);
  } while (yield scene.repeatThrough(landmarks.bulldogAndSlowMafioso));

  scene.triggerEnemyTimeouts();
  yield scene.spawn(bulldog.cast, 'Bulldog with slow mafioso');
  yield scene.spawn(mafioso.cast, 'Slow mafioso', slowFromRight);
  yield* arriveAt(scene, landmarks.fattyFight);
  scene.pauseScrolling();
  yield scene.spawn(gorilla.cast, 'Gorilla beside the fatty');
  yield scene.spawn(fatty.cast, 'Fatty checkpoint guard');
  yield scene.waitForEnemies(fatty.cast, 'Clear the fatty');
  scene.resumeAtNextCheckpoint();
};

const finalEncounter: Stretch = function* (scene) {
  yield scene.spawn(scalper.cast, 'Final scalper');
  yield scene.spawn(mafioso.cast, 'Final rush', rushFromRight);
  yield scene.waitPast(landmarks.finalGranny);
  yield scene.spawn(granny.cast, 'Final granny', fromRight);
  yield scene.waitPast(landmarks.slowMafiosoWave);
  do {
    yield scene.spawn(mafioso.cast, 'Slow mafioso wave', slowFromRight);
  } while (yield scene.repeatThrough(landmarks.finalMarginMafioso));

  yield scene.spawn(mafioso.cast, 'Final margin mafioso', marginFromRight);
  yield scene.waitPast(landmarks.finalFatty);
  yield scene.spawn(fatty.cast, 'Final fatty');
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
