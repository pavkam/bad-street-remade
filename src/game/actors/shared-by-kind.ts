import { type EffectShared, newEffectShared } from './effect-shared.js';
import { type GorillaShared, newGorillaShared } from './gorilla/shared.js';
import { type GrannyShared, newGrannyShared } from './granny/shared.js';
import { newPlayerShared, type PlayerShared } from './player/shared.js';

/**
 * Values that all actors of a kind share, one record for the game. Each part is declared in its own
 * family's folder, which says what the family shares and why; a family's code reads only its part.
 *
 * Only the jump momentum is ever reset (to zero at a new session and at the start of a stage); the
 * other values keep what the last actor left in them, as the original's globals did, so a gorilla's
 * flag or a granny's chance outlives the stage that set it.
 */
export interface SharedByKind {
  readonly effect: EffectShared;
  readonly gorilla: GorillaShared;
  readonly granny: GrannyShared;
  readonly player: PlayerShared;
}

/** The shared values of a new game. */
export function newSharedByKind(): SharedByKind {
  return {
    effect: newEffectShared(),
    gorilla: newGorillaShared(),
    granny: newGrannyShared(),
    player: newPlayerShared(),
  };
}
