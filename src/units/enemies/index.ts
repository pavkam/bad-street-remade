import { UnitSize } from '../unit-size.js';
import type { Impact } from '../impact.js';

/** What a blow takes from an enemy, in stamina, and what it scores. */
export interface BlowPrice {
  readonly stamina: number;
  readonly score: number;
}

/** The blows the fighters answer alike (`reactions/`), each with its price. The game states them (`parameters.ts`). */
export type FighterBlows = Readonly<
  Record<
    | 'low'
    | 'upper'
    | 'airborne'
    | 'linked'
    | 'forward'
    | 'stopped'
    | 'small'
    | 'heldStrike'
    | 'heldStrikeEnd'
    | 'slam'
    | 'combination'
    | 'cloudRound',
    BlowPrice
  >
>;

/**
 * What an enemy is like, apart from its pictures and its moves. An enemy states only what differs from
 * `DEFAULT_ATTRIBUTES`; an entrance may state its own health and time.
 */
export interface Attributes {
  /**
   * How much of the street it needs. A picture wider than its size holds is refused when the game is
   * built (`checkFamilies`).
   */
  readonly size: UnitSize;
  readonly health: number;
  /** Milliseconds before the street sends it away. Omit to keep it on the street. */
  readonly timeoutMilliseconds: number | undefined;
  /** The player cannot lift it: he strains against it and collapses, and it shakes off a transformation. */
  readonly tooHeavyToLift: boolean;
  /** Holding it makes the player's hold answer with a speech bubble. */
  readonly answersHoldWithBubble: boolean;
  /** The blows that do not move it: they land, and it goes on as if they had not. */
  readonly unanswered: readonly Impact[];
}

/** An ordinary figure, one of two that fit in the street, that stays until it is beaten and answers every blow. */
export const DEFAULT_ATTRIBUTES: Attributes = {
  size: UnitSize.Ordinary,
  health: 3,
  timeoutMilliseconds: undefined,
  tooHeavyToLift: false,
  answersHoldWithBubble: false,
  unanswered: [],
};
