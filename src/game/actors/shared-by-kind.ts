import { type EffectShared, newEffectShared } from './effect-shared.js';
import { type GorillaShared, newGorillaShared } from './gorilla/shared.js';
import { type GrannyShared, newGrannyShared } from './granny/shared.js';
import { newPlayerShared, type PlayerShared } from './player/shared.js';

/**
 * Values that all actors of a kind share, one record for the game. Each part is declared in its own
 * family's folder, which says what the family shares and why; a family's code reads only its part.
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
