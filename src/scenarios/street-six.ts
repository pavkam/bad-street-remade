import { bulldog } from '../game/actors/bulldog/bulldog.js';
import { GREY_STOOPS } from './sceneries.js';
import { granny } from '../game/actors/granny/granny.js';
import { karateGuy } from '../game/actors/karate/karate.js';
import { mafioso } from '../game/actors/mafioso/mafioso.js';
import { DEFAULT_STREET_PALETTE } from '../game/streets/appearance.js';
import type { StreetDefinition, StreetLandmark } from '../game/streets/definition.js';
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
  // Streets 5 and 10 come before this one and have a third restart point. Entered there, the
  // original plays this street from its opening with that point's 40 seconds off the clock
  // (tools/reference/observations/unlisted-restart-point.mjs).
  unlistedRestartPoint: { timePenaltySeconds: 40 },
  colors: DEFAULT_STREET_PALETTE,
} as const satisfies StreetDefinition;

export type SixthStreetEntry = 'opening' | 'second-encounter';

const landmarks = {
  grannyAndSlowMafiosi: { at: { percent: 47.41 } },
  repeatedMafioso: { at: { percent: 68.97 } },
  marginMafiosoWave: { at: { percent: 77.59 } },
  karateGuy: { at: { percent: 98.28 } },
} as const satisfies Record<string, StreetLandmark>;

const opening: Stretch = function* (scene) {
  yield scene.spawn(mafioso.cast, 'Margin mafioso', marginFromRight);
  yield scene.spawn(mafioso.cast, 'Rushing mafioso', rushFromLeft);
  yield* arriveAt(scene, landmarks.grannyAndSlowMafiosi);
  yield scene.spawn(granny.cast, 'Granny', fromLeft);
  do {
    yield scene.spawn(mafioso.cast, 'Slow mafioso wave', slowFromRight);
  } while (yield scene.repeatThrough(landmarks.repeatedMafioso));

  yield scene.spawn(mafioso.cast, 'Repeated mafioso', repeatedFromRight);
  // This street has no fight that pauses scrolling; the checkpoint simply follows the wave.
  scene.advanceCheckpoint();
};

const secondEncounter: Stretch = function* (scene) {
  yield scene.spawn(bulldog.cast, 'Checkpoint bulldog');
  yield scene.spawn(granny.cast, 'Checkpoint granny', fromRight);
  yield scene.waitPast(landmarks.marginMafiosoWave);
  do {
    yield scene.spawn(mafioso.cast, 'Margin mafioso wave', marginFromRight);
  } while (yield scene.repeatThrough(landmarks.karateGuy));

  yield scene.spawn(karateGuy.cast, 'Karate guy');
  // Mafiosi keep arriving for as long as the karate guy is alive.
  do {
    yield scene.spawn(mafioso.cast, 'Mafioso beside the karate guy', repeatedFromRight);
  } while (yield scene.repeatWhileEnemiesRemain(karateGuy.cast, 'Karate guy reinforcements'));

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
