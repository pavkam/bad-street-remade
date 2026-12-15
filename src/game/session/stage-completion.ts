import { BYTE_HIGH_BIT, BYTE_MASK } from '../encoding.js';

/**
 * The original tracks how a street ends in one byte whose high bit means "the street is not
 * finished": 250 while it is played, a count of 25 down to 0 once the last opponent is gone, and
 * the wrap past 0 that ends the count. These functions are the only readers of that byte, which
 * keeps its unreachable values (the lifecycle pin starts from 1, 0x80 and 0xff) behaving as before.
 *
 * Rule and provenance: the original's stage-completion counter (`stageCompletionCountdown` in the
 * replay harness, `tests/replays/original-camera.mjs`) is decremented, tested by its high bit and
 * incremented on leaving the street. Its byte arithmetic is original behaviour the pins record, so
 * it stays one byte here; see docs/compatibility.md, "Session rules kept as the original computed them".
 */
export type StagePhase = 'held' | 'clearing';

/** The countdown a street starts with; the street is held until its last opponent is gone. */
export const STAGE_HELD_COUNTDOWN = 250;

/** The countdown of a street that is over; the next setup moves on to the next street. */
export const STAGE_FINISHED_COUNTDOWN = 0;

/** A street is held while the high bit is set, and clearing once the countdown runs below it. */
export function stagePhase(countdown: number): StagePhase {
  return (countdown & BYTE_HIGH_BIT) === 0 ? 'clearing' : 'held';
}

export interface ClearCountdownStep {
  countdown: number;
  /** The count has run below zero, which ends the street. */
  finished: boolean;
}

/** One update of the clearing countdown: 0 steps to 255, which has the high bit and ends it. */
export function stepClearCountdown(countdown: number): ClearCountdownStep {
  const next = (countdown - 1) & BYTE_MASK;

  return { countdown: next, finished: stagePhase(next) === 'held' };
}

/**
 * The countdown after the street is left, by a lost life or the end of the count: a held street
 * becomes 251 and is replayed, and a finished count wraps from 255 to 0 and moves on.
 */
export function countdownAfterLeavingStage(countdown: number): number {
  return (countdown + 1) & BYTE_MASK;
}
