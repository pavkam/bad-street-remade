import { cast } from './cast.js';
import { SpawnBehavior } from '../game/actors/action.js';
import { DEFAULT_STREET_PALETTE } from '../game/streets/appearance.js';
import type { StreetDefinition, StreetLandmark } from '../game/streets/definition.js';
import { percent } from '../game/streets/progress.js';
import type { EncounterScene } from '../game/streets/encounter.js';
import type { ScriptSequence } from '../game/scripting.js';

/**
 * Variant 6 is the first street of the second half. It reuses the first street's background
 * layout and is also where the tenth variant loops back to.
 */
export const sixthStreet = {
  id: 6,
  nextId: 7,
  timeLimitSeconds: 120,
  // Pixels (before the margin) within which enemies act on the player.
  // From the fourth street on, enemies engage from 32 pixels, the longest reach.
  enemyReach: 32,
  fastMomentum: true,
  backgroundLayout: 0,
  colors: DEFAULT_STREET_PALETTE,
} as const satisfies StreetDefinition;

export type SixthStreetEntry = 'opening' | 'second-encounter';

const landmarks = {
  grannyAndSlowMafiosi: { name: 'Granny and slow mafiosi', at: percent(47.41) },
  repeatedMafioso: { name: 'Repeated mafioso', at: percent(68.97) },
  marginMafiosoWave: { name: 'Margin mafioso wave', at: percent(77.59) },
  karateGuy: { name: 'Karate guy', at: percent(98.28) },
} as const satisfies Record<string, StreetLandmark>;

export function* playSixthStreet(
  scene: EncounterScene,
  entry: SixthStreetEntry,
): ScriptSequence<boolean> {
  yield scene.spawnPlayer('Enter the sixth street');

  if (entry === 'opening') {
    yield scene.spawn(cast.leftFacingMafioso, 'Margin mafioso', SpawnBehavior.MarginApproach);
    yield scene.spawn(cast.rightFacingMafioso, 'Rushing mafioso', SpawnBehavior.FastApproach);
    yield scene.waitPast(landmarks.grannyAndSlowMafiosi);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(cast.rightFacingGranny, 'Granny');
    do {
      yield scene.spawn(cast.leftFacingMafioso, 'Slow mafioso wave', SpawnBehavior.SlowApproach);
    } while (yield scene.repeatThrough(landmarks.repeatedMafioso));

    yield scene.spawn(cast.leftFacingMafioso, 'Repeated mafioso', SpawnBehavior.RepeatedApproach);
    // This street has no fight that pauses scrolling; the checkpoint simply follows the wave.
    scene.advanceCheckpoint();
  }

  yield scene.spawn(cast.bulldog, 'Checkpoint bulldog');
  yield scene.spawn(cast.leftFacingGranny, 'Checkpoint granny');
  yield scene.waitPast(landmarks.marginMafiosoWave);
  do {
    yield scene.spawn(cast.leftFacingMafioso, 'Margin mafioso wave', SpawnBehavior.MarginApproach);
  } while (yield scene.repeatThrough(landmarks.karateGuy));

  yield scene.spawn(cast.karateGuy, 'Karate guy');
  // Mafiosi keep arriving for as long as the karate guy is alive.
  do {
    yield scene.spawn(
      cast.leftFacingMafioso,
      'Mafioso beside the karate guy',
      SpawnBehavior.RepeatedApproach,
    );
  } while (yield scene.repeatWhileEnemiesRemain(cast.karateGuy, 'Karate guy reinforcements'));

  scene.triggerEnemyTimeouts();
}
