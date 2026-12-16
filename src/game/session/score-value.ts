import { DECIMAL_BASE } from '../encoding.js';

/**
 * A player's score: whole points, 0 to 999,999 (six decimal places on the panel).
 *
 * The original keeps the score as three packed decimal bytes and adds with a decimal adjust per
 * byte. For every operand the game feeds it but one, that is plain addition modulo a million
 * (proved over every score and every award by tests/score-places.test.mjs, against the byte-wise
 * form kept in tests/adapters/bcd-score.mjs). The exception, the time bonus's extra-life corner, is
 * the rule for a bonus life during the count, in score.ts (its points are `GameParameters.timeBonus.extraLifePoints`).
 */
export type Score = number;

/** A score is six decimal places; it wraps past 999,999 as the three bytes did. */
export const SCORE_PLACES = 6;
const SCORE_LIMIT = DECIMAL_BASE ** SCORE_PLACES;

export const NO_SCORE: Score = 0;

/** Whether no points have been scored. */
export function isNoScore(score: Score): boolean {
  return score === NO_SCORE;
}

/** The score after an award of points. */
export function addPoints(score: Score, points: number): Score {
  return (score + points) % SCORE_LIMIT;
}

/** The six decimal digits of a score, most significant first, for the panel and the table. */
export function placesOf(score: Score): number[] {
  return Array.from(
    { length: SCORE_PLACES },
    (_, index) => Math.floor(score / DECIMAL_BASE ** (SCORE_PLACES - 1 - index)) % DECIMAL_BASE,
  );
}

/** A band of scores in which a life is awarded: its first and last points. */
interface ExtraLifeBand {
  readonly first: number;
  readonly last: number;
}

/** Whether the score is in one of the bands where a life is awarded (`GameParameters.player.extraLifeBands`). */
export function isInExtraLifeBand(score: Score, bands: readonly ExtraLifeBand[]): boolean {
  return bands.some(({ first, last }) => score >= first && score <= last);
}
