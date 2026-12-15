import { bulldog } from '../game/actors/bulldog/spawn.js';
import { granny } from '../game/actors/granny/spawn.js';
import { karateGuy } from '../game/actors/karate/spawn.js';
import { mafioso } from '../game/actors/mafioso/spawn.js';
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
  // World units (before the margin) within which enemies act on the player.
  // From the fourth street on, enemies engage from 64 units, the longest reach.
  enemyReach: 64,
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
    yield scene.spawn(mafioso, 'Margin mafioso', {
      from: 'right',
      behavior: SpawnBehavior.MarginApproach,
    });
    yield scene.spawn(mafioso, 'Rushing mafioso', {
      from: 'left',
      behavior: SpawnBehavior.FastApproach,
    });
    yield scene.waitPast(landmarks.grannyAndSlowMafiosi);
    scene.triggerEnemyTimeouts();
    yield scene.spawn(granny, 'Granny', { from: 'left' });
    do {
      yield scene.spawn(mafioso, 'Slow mafioso wave', {
        from: 'right',
        behavior: SpawnBehavior.SlowApproach,
      });
    } while (yield scene.repeatThrough(landmarks.repeatedMafioso));

    yield scene.spawn(mafioso, 'Repeated mafioso', {
      from: 'right',
      behavior: SpawnBehavior.RepeatedApproach,
    });
    // This street has no fight that pauses scrolling; the checkpoint simply follows the wave.
    scene.advanceCheckpoint();
  }

  yield scene.spawn(bulldog, 'Checkpoint bulldog');
  yield scene.spawn(granny, 'Checkpoint granny', { from: 'right' });
  yield scene.waitPast(landmarks.marginMafiosoWave);
  do {
    yield scene.spawn(mafioso, 'Margin mafioso wave', {
      from: 'right',
      behavior: SpawnBehavior.MarginApproach,
    });
  } while (yield scene.repeatThrough(landmarks.karateGuy));

  yield scene.spawn(karateGuy, 'Karate guy');
  // Mafiosi keep arriving for as long as the karate guy is alive.
  do {
    yield scene.spawn(mafioso, 'Mafioso beside the karate guy', {
      from: 'right',
      behavior: SpawnBehavior.RepeatedApproach,
    });
  } while (yield scene.repeatWhileEnemiesRemain(karateGuy, 'Karate guy reinforcements'));

  scene.triggerEnemyTimeouts();
}
