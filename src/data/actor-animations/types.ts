import type { ActorFrame } from '../../game/actors/actor.js';
import type { ActorInteraction, LinkedSpawn } from '../../game/actors/game-actor.js';

/** Values describe animation content; decisions and sequencing stay in generator code. */
export interface ActorAnimationDefinition {
  readonly frames?: readonly ActorFrame[];
  readonly sounds?: readonly number[];
  readonly repeatCounts?: readonly number[];
  readonly healthCosts?: readonly number[];
  readonly scoreAwards?: readonly number[];
  readonly shifts?: readonly number[];
  readonly spawns?: readonly LinkedSpawn[];
  readonly interactions?: readonly ActorInteraction[];
  readonly variants?: readonly (number | 'previous')[];
  readonly randomThresholds?: readonly number[];
}
