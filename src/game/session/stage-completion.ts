import { GameParameters } from '../parameters.js';

/**
 * How a street ends, as a player sees it: it is played (`held`) until the last opponent is gone, then
 * its clear delay counts down to zero (`clearing`), and when the count runs out the street is
 * `finished` and the game leaves it. The state replaces the original's one byte whose high bit meant
 * "the street is not finished" (250 while played, 25 down to 0 while clearing, the wrap to 255 at the
 * end); the pins that record that byte read it through tests/adapters/stage-completion.mjs.
 */
export type StageCompletion =
  | { readonly kind: 'held' }
  | { readonly kind: 'clearing'; readonly remaining: number }
  | { readonly kind: 'finished' };

/** A street being played: it stays until its last opponent is gone. */
export const STAGE_HELD: StageCompletion = { kind: 'held' };

/**
 * No count left to run: what a new session starts with and what a finished street is left as. The next
 * stage setup moves on to the next street when it finds the stage here.
 */
export const STAGE_CLEARED: StageCompletion = { kind: 'clearing', remaining: 0 };

/** The street's last opponent is gone: the clear delay starts. */
export function startClearing(): StageCompletion {
  return { kind: 'clearing', remaining: GameParameters.stage.clearDelayUpdates };
}

/** One update of the clear delay: it counts down to zero, and the update after that finishes the street. */
export function stepClearing(remaining: number): StageCompletion {
  return remaining > 0 ? { kind: 'clearing', remaining: remaining - 1 } : { kind: 'finished' };
}

/**
 * The state after the street is left, by a lost life or the end of the count: a street still held is
 * replayed, a count in progress goes on from one more (the original adds one to its byte), and a
 * finished street is left cleared so the next setup moves on.
 */
export function afterLeavingStage(completion: StageCompletion): StageCompletion {
  switch (completion.kind) {
    case 'held':
      return completion;
    case 'clearing':
      return { kind: 'clearing', remaining: completion.remaining + 1 };
    case 'finished':
      return STAGE_CLEARED;
  }
}
