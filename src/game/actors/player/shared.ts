/**
 * What the player's actions share across the game: the jump momentum. There is one player actor at
 * a time and both players' turns use the one value, so it is not the actor's own: the scheduler
 * decays it every update, the stage start and a new session set it to zero.
 */
export interface PlayerShared {
  /** How much momentum the player's jumps have built, 0 to 255. */
  jumpMomentum: number;
}

/** The player's shared values at the start of a game. */
export function newPlayerShared(): PlayerShared {
  return { jumpMomentum: 0 };
}
