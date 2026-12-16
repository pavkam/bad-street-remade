import { fatty } from '../game/actors/fatty/spawn.js';
import { BRICK_ROWHOUSES } from './sceneries.js';
import { gorilla } from '../game/actors/gorilla/spawn.js';
import { granny } from '../game/actors/granny/spawn.js';
import { mafioso } from '../game/actors/mafioso/spawn.js';
import { scalper } from '../game/actors/scalper/spawn.js';
import { DEFAULT_STREET_PALETTE } from '../game/streets/appearance.js';
import type { StreetDefinition, StreetLandmark } from '../game/streets/definition.js';
import { percent } from '../game/streets/progress.js';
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
  openingMafiosoWave: { name: 'Opening mafioso wave', at: percent(40.54) },
  gorillaFight: { name: 'Gorilla fight', at: percent(68.92) },
  secondMafiosoWave: { name: 'Second mafioso wave', at: percent(81.08) },
  closingGorilla: { name: 'Closing gorilla', at: percent(97.3) },
} as const satisfies Record<string, StreetLandmark>;

const opening: Stretch = function* (scene) {
  yield scene.spawn(granny, 'Opening granny', fromRight);
  yield scene.spawn(granny, 'Second opening granny', fromLeft);
  yield* arriveAt(scene, landmarks.openingMafiosoWave);
  do {
    yield scene.spawn(mafioso, 'Slow mafioso wave', slowFromRight);
  } while (yield scene.repeatThrough(landmarks.gorillaFight));

  scene.pauseScrolling();
  yield scene.spawn(gorilla, 'Checkpoint gorilla', patrolling);
  // Mafiosi keep arriving for as long as the gorilla is alive.
  do {
    yield scene.spawn(mafioso, 'Margin mafioso', marginFromRight);
  } while (yield scene.repeatWhileEnemiesRemain(gorilla, 'Gorilla reinforcements'));

  scene.triggerEnemyTimeouts();
  scene.resumeAtNextCheckpoint();
};

const secondEncounter: Stretch = function* (scene) {
  yield scene.spawn(scalper, 'Checkpoint scalper');
  yield scene.spawn(granny, 'Checkpoint granny', fromRight);
  yield* arriveAt(scene, landmarks.secondMafiosoWave);
  do {
    yield scene.spawn(mafioso, 'Slow mafioso wave', slowFromRight);
  } while (yield scene.repeatThrough(landmarks.closingGorilla));

  scene.triggerEnemyTimeouts();
  yield scene.spawn(gorilla, 'Closing gorilla', patrolling);
  yield scene.spawn(fatty, 'Closing fatty');
  yield scene.spawn(granny, 'Closing granny', fromLeft);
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
