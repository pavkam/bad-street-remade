import { GameParameters } from '../parameters.js';

/**
 * Where a player is with their street. A new game has `not-started` it; it is played (`held`) until
 * the last opponent is gone, then the clear delay counts down (`clearing`), and when the count runs
 * out the street is `finished`. Leaving a street that is clearing or finished leaves it `cleared`:
 * the player's next stage entry goes on to the next street. The recorded runs store this as one byte;
 * the tests read it through tests/adapters/stage-completion.mjs.
 */
export type StageCompletion =
  | { readonly kind: 'not-started' }
  | { readonly kind: 'held' }
  | { readonly kind: 'clearing'; readonly remaining: number }
  | { readonly kind: 'finished' }
  | { readonly kind: 'cleared' };

/** A game begins: the first stage entry plays the street the player starts on. */
export const STAGE_NOT_STARTED: StageCompletion = { kind: 'not-started' };

/** A street being played: it stays until its last opponent is gone. */
export const STAGE_HELD: StageCompletion = { kind: 'held' };

/** A street that is won and left: the next stage entry is the next street. */
export const STAGE_CLEARED: StageCompletion = { kind: 'cleared' };

/** The street's last opponent is gone: the clear delay starts. */
export function startClearing(): StageCompletion {
  return { kind: 'clearing', remaining: GameParameters.stage.clearDelayUpdates };
}

/** One update of the clear delay: it counts down to zero, and the update after that finishes the street. */
export function stepClearing(remaining: number): StageCompletion {
  return remaining > 0 ? { kind: 'clearing', remaining: remaining - 1 } : { kind: 'finished' };
}

/**
 * The player leaves the street, by a lost life or by the end of the count. The street is won from the
 * moment its last opponent is gone: a life lost during the clear delay replays nothing, the player goes
 * on to the next street (as in the original).
 */
export function afterLeavingStage(completion: StageCompletion): StageCompletion {
  switch (completion.kind) {
    case 'not-started':
    case 'held':
    case 'cleared':
      return completion;
    case 'clearing':
    case 'finished':
      return STAGE_CLEARED;
  }
}
