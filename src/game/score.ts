import { DECIMAL_BASE } from './ui/font.js';
import { GameParameters } from './parameters.js';
import type { ScorePlayer } from './audio/score-player.js';
import { PlayerOrdinal, type PlayerSession } from './players.js';

/**
 * A player's score: whole points, 0 to 999,999 (six decimal places on the panel).
 *
 * The original keeps the score as three packed decimal bytes and adds with a decimal adjust per
 * byte. For every operand the game feeds it but one, that is plain addition modulo a million
 * (proved over every score and every award by tests/score-places.test.mjs, against the byte-wise
 * form kept in tests/adapters/bcd-score.mjs). The exception, the time bonus's extra-life corner, is
 * the rule for a bonus life during the count, below (its points are `GameParameters.timeBonus.extraLifePoints`).
 */
export type Score = number;

/** A score is six decimal places; it wraps past 999,999 as the three bytes did. */
export const SCORE_PLACES = 6;
const SCORE_LIMIT = DECIMAL_BASE ** SCORE_PLACES;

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

/** The seconds left are credited a decimal place at a time; a clock past 999 wraps as the panel does. */
const SECONDS_PER_HUNDRED = DECIMAL_BASE ** 2;

/*
 * A bonus life earned while the time bonus is counted does two things to the count: the rounds left
 * start again at the new number of lives, and if a ones addition earned it, the tens addition that
 * follows is worth `timeBonus.extraLifePoints` more.
 *
 * Verified original behaviour (executable's time-bonus loop; see tests/pins/time-bonus/time-bonus-cases.mjs),
 * where both came from redrawing the lives bar. Approved departure (Alex, 2026-12-16): in
 * the original player two's extra points were 7,300 and left a stray digit glyph in the score; both
 * players get player one's 5,000. tests/score-places.test.mjs proves the rest over every score and award.
 */

interface ScoreResult {
  bonusLife: boolean;
  lives: number;
  score: Score;
}

/** What scoring reads of the game: the players, and the sound sequence it requests. */
interface PlayerScoreContext {
  readonly session: Pick<PlayerSession, 'active' | 'activePlayerOrdinal'>;
  readonly audio: Pick<ScorePlayer, 'playExtraLife'>;
}

/** Adds points to the active player, awards the time bonus and grants extra lives. */
export class PlayerScore {
  constructor(private readonly game: PlayerScoreContext) {}
  /**
   * Credit the seconds left on the clock, in rounds of ones, tens and hundreds additions; whether a
   * bonus life came of it.
   */
  awardTimeBonus(seconds: number): boolean {
    let earnedLife = false;
    const hundreds = Math.floor(seconds / SECONDS_PER_HUNDRED) % DECIMAL_BASE;
    const tens = Math.floor(seconds / DECIMAL_BASE) % DECIMAL_BASE;
    const ones = seconds % DECIMAL_BASE;
    let roundsLeft: number = GameParameters.timeBonus.rounds;

    /** One addition; the points it gives on top to a tens addition that follows. */
    const credit = (points: number): number => {
      const { bonusLife, lives } = this.award(points);

      earnedLife ||= bonusLife;

      // While it is nobody's turn (a demo before the first game) the count runs all its rounds.
      if (!bonusLife || this.game.session.activePlayerOrdinal === PlayerOrdinal.None) {
        return 0;
      }

      roundsLeft = lives;

      return GameParameters.timeBonus.extraLifePoints;
    };

    while (roundsLeft > 0) {
      const extra = credit(ones);

      // Only the tens addition inherits what the previous addition's redraw left behind.
      credit(tens * DECIMAL_BASE + extra);
      credit(hundreds * SECONDS_PER_HUNDRED);
      roundsLeft--;
    }

    return earnedLife;
  }

  /** Adds the points, and a life if they bring the score into an extra-life band. */
  award(points: number): ScoreResult {
    const { active } = this.game.session;

    active.score = addPoints(active.score, points);
    const bonusLife =
      isInExtraLifeBand(active.score, GameParameters.player.extraLifeBands) &&
      active.lives !== GameParameters.player.maxLives;

    if (bonusLife) {
      active.lives++;
      this.game.audio.playExtraLife();
    }

    return { bonusLife, lives: active.lives, score: active.score };
  }
}
