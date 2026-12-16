import { DECIMAL_BASE } from '../encoding.js';
import { GameParameters } from '../parameters.js';
import type { ScorePlayer } from '../audio/score-player.js';
import type { PlayerSession } from './players.js';
import { PlayerOrdinal } from './player-ordinal.js';
import { addPoints, isInExtraLifeBand, type Score } from './score-value.js';

/** The seconds left are credited a decimal place at a time; a clock past 999 wraps as the panel does. */
const SECONDS_PER_HUNDRED = DECIMAL_BASE ** 2;

/*
 * A bonus life earned while the time bonus is counted does two things to the count: the rounds left
 * start again at the new number of lives, and if a ones addition earned it, the tens addition that
 * follows is worth `timeBonus.extraLifePoints` more.
 *
 * Verified original behaviour (executable's time-bonus loop; see tests/pins/time-bonus/time-bonus-cases.mjs),
 * where both came from redrawing the lives bar. Approved departure (Alex, 2026-12-16, task #734): in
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
