import type { ActionPolicy, OrderIdentity } from '../action.js';
import type { Facing } from '../facing.js';
import type { PlayerAction } from './actions/index.js';

/**
 * What the player is asked to do: the action, which way he turns to do it (`facingOnRefresh`; none, he
 * stays as he is) and what makes it the same order as another. He never learns which buttons asked for it.
 */
export interface PlayerOrder extends ActionPolicy {
  readonly action: PlayerAction;
  readonly identity: OrderIdentity;
}

/** Who gives the player his orders: the game, by the buttons held and the street being played. */
export interface PlayerOrders {
  /**
   * The order for a player who faces this way, asked each time he is ready for one or wonders whether
   * the last still stands; undefined when there is nothing new, and he goes on with his last.
   */
  current(facing: Facing): PlayerOrder | undefined;
}
