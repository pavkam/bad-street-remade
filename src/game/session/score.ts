import { GameParameters } from '../parameters.js';
import { SoundSequence } from '../audio/sound-cues.js';
import type { ScorePlayer } from '../audio/score-player.js';
import type { PlayerSession } from './players.js';
import type { DrawnLivesBar } from '../ui/hud-view.js';
import {
  additionForHundreds,
  additionForOnes,
  additionForTens,
  addWithDecimalAdjust,
  isInExtraLifeBand,
  type Score,
  type ScoreAddition,
} from './score-value.js';

/** The seconds left are credited a decimal place at a time; a clock past 999 wraps as the panel does. */
const DECIMAL_BASE = 10;
const HUNDRED = 100;

/**
 * Verified original behaviour (executable's time-bonus loop; see tests/time-bonus-cases.mjs):
 * drawing the lives bar is not only display, it feeds back into the bonus in two ways.
 *
 * - After a redraw the loop restarts its count of rounds left at the number of lives just drawn.
 * - The tile index of the cell left of the new bar becomes the tens addition's middle byte. Player
 *   two's bar ends in column 36 of row 2, so with five lives that cell is 0x6d (109); player one's
 *   is below it. This is why the same score and lives produce different totals for the two players.
 *
 * Both effects are reproduced here by name so the HUD never has to be redrawn to get the right
 * score, and only a drawn bar (an active player ordinal) takes part.
 */
const LivesBarRedrawRule = {
  /** The operand when no bar was redrawn during the addition. */
  noRedrawCell: 0,
  roundsAfterRedraw: (bar: DrawnLivesBar): number => bar.lives,
  cellOperandAfterRedraw: (bar: DrawnLivesBar): number => bar.cellBeforeBar,
} as const;

export interface ScoreResult {
  bonusLife: boolean;
  lives: number;
  score: Score;
}

/** What scoring reads of the game: the players, and the sound sequence it requests. */
export interface PlayerScoreContext {
  readonly session: Pick<PlayerSession, 'active'>;
  readonly audio: Pick<ScorePlayer, 'soundSequence'>;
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
    const hundreds = Math.floor(seconds / HUNDRED) % DECIMAL_BASE;
    const tens = Math.floor(seconds / DECIMAL_BASE) % DECIMAL_BASE;
    const ones = seconds % DECIMAL_BASE;
    let roundsLeft: number = GameParameters.timeBonus.rounds;

    const credit = (addition: ScoreAddition): number => {
      let barCell: number = LivesBarRedrawRule.noRedrawCell;

      this.award(addition, () => {
        const bar = redrawLives();

        if (bar) {
          roundsLeft = LivesBarRedrawRule.roundsAfterRedraw(bar);
          barCell = LivesBarRedrawRule.cellOperandAfterRedraw(bar);
        }
      });

      return barCell;
    };

    while (roundsLeft > 0) {
      const barCell = credit(additionForOnes(ones));

      // Only the tens addition inherits the cell the previous addition's redraw left behind.
      credit(additionForTens(tens, barCell));
      credit(additionForHundreds(hundreds));
      roundsLeft--;
    }
  }

  award(addition: ScoreAddition, redrawLives: () => void): ScoreResult {
    const { active } = this.game.session;

    active.score = addWithDecimalAdjust(active.score, addition);
    const bonusLife =
      isInExtraLifeBand(active.score) && active.lives !== GameParameters.player.maxLives;

    if (bonusLife) {
      active.lives++;
      this.game.audio.soundSequence = SoundSequence.ExtraLife;
      redrawLives();
    }

    return { bonusLife, lives: active.lives, score: active.score };
  }
}
