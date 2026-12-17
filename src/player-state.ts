import { GameParameters } from './parameters.js';

/** The finished stage keeps running this long after its last opponent is gone. */
const CLEAR_DELAY_FRAMES = 25;
/** A score inside one of these bands (first and last points) earns a bonus life: 50,000 to 59,999 and 100,000 to 109,999. */
const EXTRA_LIFE_BANDS = [
  { first: 50_000, last: 59_999 },
  { first: 100_000, last: 109_999 },
] as const;

/** The two players. Each has a panel at their side of the screen. */
export type PlayerName = 'first' | 'second';

/**
 * Where a player is with their street. A new game has `not-started` it; it is played (`held`) until
 * the last opponent is gone, then the clear delay counts down (`clearing`, with `clearDelayLeft`), and
 * when the count runs out the street is `finished`. Leaving a street that is clearing or finished leaves
 * it `cleared`: the player's next stage entry goes on to the next street. The recorded runs store this as
 * one byte; the tests read it through tests/adapters/stage-completion.mjs.
 */
export type Stage = 'not-started' | 'held' | 'clearing' | 'finished' | 'cleared';

/** A score is six decimal places; it wraps past 999,999 as the original's three packed bytes did. */
const SCORE_PLACES = 6;
const SCORE_LIMIT = 10 ** SCORE_PLACES;

/** The street a game starts on unless the menu says otherwise, and the one the demo plays. */
export const FIRST_STREET = 1;

/**
 * One player: lives, score and where they are with their street.
 *
 * The score is whole points, 0 to 999,999. The original keeps it as three packed decimal bytes and adds
 * with a decimal adjust per byte. For every operand the game feeds it but one, that is plain addition
 * modulo a million (proved over every score and every award by tests/score-places.test.mjs, against the
 * byte-wise form kept in tests/adapters/bcd-score.mjs). The exception, the time bonus's extra-life
 * corner, is the rule for a bonus life during the count (see `GameSession.awardTimeBonus`).
 */
export class PlayerState {
  /** How many decimal places the score has on the panel and in the high-score table. */
  static readonly scorePlaces = SCORE_PLACES;

  lives = 0;
  score = 0;
  /** The street being played (its `Street.id`). */
  streetId = FIRST_STREET;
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
  stageNumber = 0;

  /** A game, or the demo, begins: nothing scored, reached or started; the street and stage number stay. */
  startGame(lives: number): void {
    this.lives = lives;
    this.score = 0;
    this.stage = 'not-started';
    this.earnsTimeBonus = false;
    this.checkpoint = 0;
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

  /** The player died: one life less; whether none is left (the high-score table follows). */
  takeLife(): boolean {
    this.lives--;

    return this.lives === 0;
  }

  /** Adds points to the score, which wraps past 999,999. */
  addPoints(points: number): void {
    this.score = (this.score + points) % SCORE_LIMIT;
  }

  /** Whether the score is in one of the bands where a life is awarded. */
  inExtraLifeBand(): boolean {
    return EXTRA_LIFE_BANDS.some(({ first, last }) => this.score >= first && this.score <= last);
  }

  /** Adds the points, and a life if they bring the score into an extra-life band; whether one was added. */
  award(points: number): boolean {
    this.addPoints(points);

    const bonusLife = this.inExtraLifeBand() && this.lives !== GameParameters.player.maxLives;

    if (bonusLife) {
      this.lives++;
    }

    return bonusLife;
  }
}
