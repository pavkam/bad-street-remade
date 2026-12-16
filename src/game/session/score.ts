import { DECIMAL_BASE } from '../encoding.js';
import { GameParameters } from '../parameters.js';
import type { ScorePlayer } from '../audio/score-player.js';
import type { PlayerSession } from './players.js';
import type { DrawnLivesBar } from '../ui/hud-view.js';
import { addPoints, isInExtraLifeBand, type Score } from './score-value.js';

/** The seconds left are credited a decimal place at a time; a clock past 999 wraps as the panel does. */
const SECONDS_PER_HUNDRED = DECIMAL_BASE ** 2;

/**
 * Verified original behaviour (executable's time-bonus loop; see tests/pins/time-bonus/time-bonus-cases.mjs):
 * drawing the lives bar is not only display, it feeds back into the bonus in two ways.
 *
 * - After a redraw the loop restarts its count of rounds left at the number of lives just drawn.
 * - The tens addition that follows a redraw adds the cell number left of the new bar as its middle
 *   byte. Player one's cell is 0x50, which is 5,000 points.
 *
 * Approved departure (Alex, 2026-12-16, task #734): in the original player two's cell was 0x6d
 * (109), which added 7,300 points and left a stray digit glyph in the score. Both players get what
 * player one got in DOS, 5,000 points, whatever their panel. Everything else is as the original
 * had it; tests/score-places.test.mjs proves that over every score and award for player one.
 *
 * Both effects are reproduced here by name so the HUD never has to be redrawn to get the right
 * score, and only a drawn bar (an active player ordinal) takes part.
 */
const LivesBarRedrawRule = {
  roundsAfterRedraw: (bar: DrawnLivesBar): number => bar.lives,
  /** The points the tens addition gains after an extra life drew the bar (0x50 in the byte). */
  pointsAfterRedraw: 5000,
} as const;

export interface ScoreResult {
  bonusLife: boolean;
  lives: number;
  score: Score;
}

/** What scoring reads of the game: the players, and the sound sequence it requests. */
export interface PlayerScoreContext {
  readonly session: Pick<PlayerSession, 'active'>;
  readonly audio: Pick<ScorePlayer, 'playExtraLife'>;
}

/** Adds points to the active player, awards the time bonus and grants extra lives. */
export class PlayerScore {
  constructor(private readonly game: PlayerScoreContext) {}
  /**
   * Credit the seconds left on the clock, ten rounds of ones, tens and hundreds additions.
   * The original ties this loop to the lives panel. A bonus life during an addition redraws the
   * bar, and each redraw feeds back into the score (see `LivesBarRedrawRule`). A hidden panel
   * (no active player ordinal) never redraws, so all ten rounds always run.
   */
  awardTimeBonus(seconds: number, redrawLives: () => DrawnLivesBar | undefined): void {
    const hundreds = Math.floor(seconds / SECONDS_PER_HUNDRED) % DECIMAL_BASE;
    const tens = Math.floor(seconds / DECIMAL_BASE) % DECIMAL_BASE;
    const ones = seconds % DECIMAL_BASE;
    let roundsLeft: number = GameParameters.timeBonus.rounds;

    const credit = (points: number): number => {
      let extra = 0;

      this.award(points, () => {
        const bar = redrawLives();

        if (bar) {
          roundsLeft = LivesBarRedrawRule.roundsAfterRedraw(bar);
          extra = LivesBarRedrawRule.pointsAfterRedraw;
        }
      });

      return extra;
    };

    while (roundsLeft > 0) {
      const extra = credit(ones);

      // Only the tens addition inherits what the previous addition's redraw left behind.
      credit(tens * DECIMAL_BASE + extra);
      credit(hundreds * SECONDS_PER_HUNDRED);
      roundsLeft--;
    }
  }

  award(points: number, redrawLives: () => void): ScoreResult {
    const { active } = this.game.session;

    active.score = addPoints(active.score, points);
    const bonusLife =
      isInExtraLifeBand(active.score) && active.lives !== GameParameters.player.maxLives;

    if (bonusLife) {
      active.lives++;
      this.game.audio.playExtraLife();
      redrawLives();
    }

    return { bonusLife, lives: active.lives, score: active.score };
  }
}
