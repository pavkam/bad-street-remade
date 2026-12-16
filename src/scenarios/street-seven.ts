import { fatty } from '../game/actors/fatty/fatty.js';
import { BRICK_ROWHOUSES } from './sceneries.js';
import { gorilla } from '../game/actors/gorilla/gorilla.js';
import { granny } from '../game/actors/granny/granny.js';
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
  slowFromRight,
  type Stretch,
} from './street-beats.js';

/** The progression visits variant 9 before variant 8, as the original stage order does. */
export const seventhStreet = {
  id: 7,
  nextId: 9,
  timeLimitSeconds: 130,
  // World units (before the margin) within which enemies act on the player.
  // From the fourth street on, enemies engage from 64 units, the longest reach.
  enemyReach: 64,
  fastMomentum: true,
  strikes: { family: 'repeated', sweep: false },
  scenery: BRICK_ROWHOUSES,
  colors: DEFAULT_STREET_PALETTE,
} as const satisfies StreetDefinition;

export type SeventhStreetEntry = 'opening' | 'second-encounter';

const landmarks = {
  openingMafiosoWave: { at: { percent: 40.54 } },
  gorillaFight: { at: { percent: 68.92 } },
  secondMafiosoWave: { at: { percent: 81.08 } },
  closingGorilla: { at: { percent: 97.3 } },
} as const satisfies Record<string, StreetLandmark>;

const opening: Stretch = function* (scene) {
  yield scene.spawn(granny.cast, 'Opening granny', fromRight);
  yield scene.spawn(granny.cast, 'Second opening granny', fromLeft);
  yield* arriveAt(scene, landmarks.openingMafiosoWave);
  do {
    yield scene.spawn(mafioso.cast, 'Slow mafioso wave', slowFromRight);
  } while (yield scene.repeatThrough(landmarks.gorillaFight));

  scene.pauseScrolling();
  yield scene.spawn(gorilla.cast, 'Checkpoint gorilla', patrolling);
  // Mafiosi keep arriving for as long as the gorilla is alive.
  do {
    yield scene.spawn(mafioso.cast, 'Margin mafioso', marginFromRight);
  } while (yield scene.repeatWhileEnemiesRemain(gorilla.cast, 'Gorilla reinforcements'));

  scene.triggerEnemyTimeouts();
  scene.resumeAtNextCheckpoint();
};

const secondEncounter: Stretch = function* (scene) {
  yield scene.spawn(scalper.cast, 'Checkpoint scalper');
  yield scene.spawn(granny.cast, 'Checkpoint granny', fromRight);
  yield* arriveAt(scene, landmarks.secondMafiosoWave);
  do {
    yield scene.spawn(mafioso.cast, 'Slow mafioso wave', slowFromRight);
  } while (yield scene.repeatThrough(landmarks.closingGorilla));

  scene.triggerEnemyTimeouts();
  yield scene.spawn(gorilla.cast, 'Closing gorilla', patrolling);
  yield scene.spawn(fatty.cast, 'Closing fatty');
  yield scene.spawn(granny.cast, 'Closing granny', fromLeft);
};

export function* playSeventhStreet(
  scene: EncounterScene,
  entry: SeventhStreetEntry,
): ScriptSequence<boolean> {
  yield scene.spawnPlayer('Enter the seventh street');
  yield* playFrom(scene, entry, {
    opening,
    'second-encounter': secondEncounter,
  });
}
