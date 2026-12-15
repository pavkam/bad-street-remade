import type { EnemyCast } from '../game/entities/entry.js';
import type { StreetCheckpoint, StreetLandmark } from '../game/streets/definition.js';
import { STREET_CHECKPOINTS } from '../game/streets/definition.js';
import type { EncounterScene } from '../game/streets/encounter.js';
import type { ScriptSequence } from '../game/scripting.js';

/** One stretch of a street: what happens from a restart point until the next one. */
export type Stretch = (scene: EncounterScene) => ScriptSequence<boolean>;

/**
 * Plays a street from the restart point `entry`: that checkpoint's stretch, then each later one. A
 * street is its stretches in order, so a checkpoint only chooses where to begin.
 */
export function* playFrom(
  scene: EncounterScene,
  entry: StreetCheckpoint,
  stretches: Readonly<Partial<Record<StreetCheckpoint, Stretch>>>,
): ScriptSequence<boolean> {
  for (const checkpoint of STREET_CHECKPOINTS.slice(STREET_CHECKPOINTS.indexOf(entry))) {
    const stretch = stretches[checkpoint];

    if (stretch) {
      yield* stretch(scene);
    }
  }
}

/**
 * The camera reaches a landmark: what is left of the previous wave leaves (only `leaving`, when
 * given), and the next wave may enter in the same update.
 */
export function* arriveAt(
  scene: EncounterScene,
  landmark: StreetLandmark,
  leaving?: EnemyCast,
): ScriptSequence<boolean> {
  yield scene.waitPast(landmark);
  scene.triggerEnemyTimeouts(leaving);
}
