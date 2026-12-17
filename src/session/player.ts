/** The finished stage keeps running this long after its last opponent is gone. */
const CLEAR_DELAY_FRAMES = 25;
/** A score is six decimal places; it wraps past 999,999 as the original's three packed bytes did. */
const SCORE_PLACES = 6;
const SCORE_LIMIT = 10 ** SCORE_PLACES;

/** The two players. Each has a panel at their side of the screen. */
export type PlayerName = 'first' | 'second';

/**
 * Where a player is with their street. A new session has `not-started` it; it is played (`held`) until
 * the last opponent is gone, then the clear delay counts down (`clearing`, with `clearDelayLeft`), and
 * when the count runs out the street is `finished`. Leaving a street that is clearing or finished leaves
 * it `cleared`: the player's next stage entry goes on to the next street. The recorded runs store this as
 * one byte; the tests read it through tests/adapters/stage-completion.mjs.
 */
export type Stage = 'not-started' | 'held' | 'clearing' | 'finished' | 'cleared';

/** What a player has when their session starts. */
export interface PlayerStart {
  readonly lives: number;
  readonly streetId: number;
  readonly stageNumber: number;
}

/**
 * What one player has within a session: lives, score and where they are with their street. The rules
 * that span it (what earns a life, whose turn it is) are the session's.
 *
 * The score is whole points, 0 to 999,999. The original keeps it as three packed decimal bytes and adds
 * with a decimal adjust per byte. For every operand the game feeds it but one, that is plain addition
 * modulo a million (proved over every score and every award by tests/score-places.test.mjs, against the
 * byte-wise form kept in tests/adapters/bcd-score.mjs). The exception, the time bonus's extra-life
 * corner, is the rule for a life earned during the count (`awardTimeBonus` in session.ts).
 */
export class Player {
  /** How many decimal places the score has on the panel and in the high-score table. */
  static readonly scorePlaces = SCORE_PLACES;

  lives: number;
  score = 0;
  /** The street being played (its `Street.id`). */
  streetId: number;
  /** Where the player is with that street. */
  stage: Stage = 'not-started';
  /** The frames the clear delay has left; read while the stage is `clearing`. */
  clearDelayLeft = 0;
  /**
   * Whether the street the player clears next pays for the seconds left: from the stage entry that
   * brought them to a new street, until the turn comes back to them after the other player's (a
   * street they come back to pays nothing, as in the original).
   */
  earnsTimeBonus = false;
  /** The restart point reached in the street: 0 is the opening, then one more per checkpoint. */
  checkpoint = 0;
  /** Stages passed so far, shown on the panel as two digits. */
  stageNumber: number;

  constructor({ lives, streetId, stageNumber }: PlayerStart) {
    this.lives = lives;
    this.streetId = streetId;
    this.stageNumber = stageNumber;
  }

  /** The street is played: it stays until its last opponent is gone. */
  hold(): void {
    this.stage = 'held';
  }

  /** The street's last opponent is gone: the clear delay starts. */
  startClearing(): void {
    this.stage = 'clearing';
    this.clearDelayLeft = CLEAR_DELAY_FRAMES;
  }

  /** One frame of the clear delay: it counts down to zero, and the frame after that finishes the street (true). */
  stepClearing(): boolean {
    if (this.clearDelayLeft > 0) {
      this.clearDelayLeft--;

      return false;
    }

    this.stage = 'finished';

    return true;
  }

  /**
   * The player leaves the street, by a lost life or by the end of the count. The street is won from the
   * moment its last opponent is gone: a life lost during the clear delay replays nothing, the player goes
   * on to the next street (as in the original).
   */
  leaveStage(): void {
    if (this.stage === 'clearing' || this.stage === 'finished') {
      this.stage = 'cleared';
    }
  }

  /** Adds points to the score, which wraps past 999,999. */
  addPoints(points: number): void {
    this.score = (this.score + points) % SCORE_LIMIT;
  }
}
