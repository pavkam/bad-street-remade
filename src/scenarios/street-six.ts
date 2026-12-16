import { bulldog } from '../game/actors/bulldog/spawn.js';
import { GREY_STOOPS } from './sceneries.js';
import { granny } from '../game/actors/granny/spawn.js';
import { karateGuy } from '../game/actors/karate/spawn.js';
import { mafioso } from '../game/actors/mafioso/spawn.js';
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
  playFrom,
  repeatedFromRight,
  rushFromLeft,
  slowFromRight,
  type Stretch,
} from './street-beats.js';

/**
 * Variant 6 is the first street of the second half. It reuses the first street's background
 * layout and is also where the tenth variant loops back to.
 */
export const sixthStreet = {
  id: 6,
  nextId: 7,
  timeLimitSeconds: 120,
  // World units (before the margin) within which enemies act on the player.
  // From the fourth street on, enemies engage from 64 units, the longest reach.
  enemyReach: 64,
  fastMomentum: true,
  strikes: { family: 'combination', sweep: false },
  scenery: GREY_STOOPS,
  colors: DEFAULT_STREET_PALETTE,
} as const satisfies StreetDefinition;

export type SixthStreetEntry = 'opening' | 'second-encounter';

const landmarks = {
  grannyAndSlowMafiosi: { name: 'Granny and slow mafiosi', at: percent(47.41) },
  repeatedMafioso: { name: 'Repeated mafioso', at: percent(68.97) },
  marginMafiosoWave: { name: 'Margin mafioso wave', at: percent(77.59) },
  karateGuy: { name: 'Karate guy', at: percent(98.28) },
} as const satisfies Record<string, StreetLandmark>;

const opening: Stretch = function* (scene) {
  yield scene.spawn(mafioso, 'Margin mafioso', marginFromRight);
  yield scene.spawn(mafioso, 'Rushing mafioso', rushFromLeft);
  yield* arriveAt(scene, landmarks.grannyAndSlowMafiosi);
  yield scene.spawn(granny, 'Granny', fromLeft);
  do {
    yield scene.spawn(mafioso, 'Slow mafioso wave', slowFromRight);
  } while (yield scene.repeatThrough(landmarks.repeatedMafioso));

  yield scene.spawn(mafioso, 'Repeated mafioso', repeatedFromRight);
  // This street has no fight that pauses scrolling; the checkpoint simply follows the wave.
  scene.advanceCheckpoint();
};

const secondEncounter: Stretch = function* (scene) {
  yield scene.spawn(bulldog, 'Checkpoint bulldog');
  yield scene.spawn(granny, 'Checkpoint granny', fromRight);
  yield scene.waitPast(landmarks.marginMafiosoWave);
  do {
    yield scene.spawn(mafioso, 'Margin mafioso wave', marginFromRight);
  } while (yield scene.repeatThrough(landmarks.karateGuy));

  yield scene.spawn(karateGuy, 'Karate guy');
  // Mafiosi keep arriving for as long as the karate guy is alive.
  do {
    yield scene.spawn(mafioso, 'Mafioso beside the karate guy', repeatedFromRight);
  } while (yield scene.repeatWhileEnemiesRemain(karateGuy, 'Karate guy reinforcements'));

  scene.triggerEnemyTimeouts();
};

export function* playSixthStreet(
  scene: EncounterScene,
  entry: SixthStreetEntry,
): ScriptSequence<boolean> {
  yield scene.spawnPlayer('Enter the sixth street');
  yield* playFrom(scene, entry, {
    opening,
    'second-encounter': secondEncounter,
  });
}
