import { ActorSize } from '../actor-size.js';
import type { Impact } from '../../combat/impact.js';

/**
 * What an enemy is like, apart from its pictures and its moves. An enemy states only what differs from
 * `DEFAULT_ATTRIBUTES`; an entrance may state its own health and time.
 */
export interface Attributes {
  /**
   * How much of the street it needs. A picture wider than its size holds is refused when the game is
   * built (`checkFamilies`).
   */
  readonly size: ActorSize;
  readonly health: number;
  /** Frames before the street's timer sends it away, a multiple of 16; none: it stays. */
  readonly timeoutFrames: number | undefined;
  /** The player cannot lift it: he strains against it and collapses, and it shakes off a transformation. */
  readonly tooHeavyToLift: boolean;
  /** Holding it makes the player's hold answer with a speech bubble. */
  readonly answersHoldWithBubble: boolean;
  /** The blows that do not move it: they land, and it goes on as if they had not. */
  readonly unanswered: readonly Impact[];
}

/** An ordinary figure, one of two that fit in the street, that stays until it is beaten and answers every blow. */
export const DEFAULT_ATTRIBUTES: Attributes = {
  size: ActorSize.Ordinary,
  health: 3,
  timeoutFrames: undefined,
  tooHeavyToLift: false,
  answersHoldWithBubble: false,
  unanswered: [],
};
