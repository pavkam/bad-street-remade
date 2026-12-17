import type { Button } from '../keyboard/index.js';
import type { Session, SessionOptions } from './index.js';
import { Player, type PlayerName, type PlayerStart } from './player.js';

/** Frames in one second on the stage clock; a real second is 18 (`GameParameters.clock`). */
const FRAMES_PER_CLOCK_SECOND = 17;
/** The time bonus pays the seconds left this many times over, a round at a time. */
const TIME_BONUS_ROUNDS = 10;
/** The stage counter shows two digits, so it wraps back to zero after 99. */
const STAGE_NUMBER_LIMIT = 100;

/** What the demo and the games share: the two players' records, the clock, and what earns a life. */
export abstract class BaseSession implements Session {
  readonly players: readonly [Player, Player];
  secondsRemaining = 0;
  /** Frames left until the clock shows the next second; reloaded when it reaches zero. */
  private framesToNextSecond = 0;
  abstract turn: PlayerName | undefined;
  abstract readonly isDemo: boolean;
  abstract readonly isTwoPlayerGame: boolean;

  constructor(
    private readonly options: SessionOptions,
    start: PlayerStart,
  ) {
    this.players = [new Player(start), new Player(start)];
  }

  get active(): Player {
    return this.players[this.turn === 'second' ? 1 : 0];
  }

  get alternate(): Player {
    return this.players[this.turn === 'second' ? 0 : 1];
  }

  get gameOver(): boolean {
    return this.active.lives === 0;
  }

  startClock(seconds: number): void {
    this.secondsRemaining = seconds;
  }

  passClockFrame(): void {
    this.framesToNextSecond = Math.max(0, this.framesToNextSecond - 1);
  }

  updateClock(): boolean {
    if (this.framesToNextSecond !== 0) {
      return false;
    }

    this.framesToNextSecond = FRAMES_PER_CLOCK_SECOND;

    if (this.secondsRemaining === 0) {
      return true;
    }

    this.secondsRemaining--;

    return false;
  }

  startFirstStreet(): void {
    this.active.hold();
    this.active.earnsTimeBonus = true;
  }

  moveOnTo(streetId: number): void {
    this.active.earnsTimeBonus = true;
    this.active.stageNumber = (this.active.stageNumber + 1) % STAGE_NUMBER_LIMIT;
    this.active.streetId = streetId;
  }

  takeLife(): boolean {
    this.active.lives--;

    return this.active.lives === 0;
  }

  /** Only two players pass the turn. */
  passTurn(): boolean {
    return false;
  }

  award(points: number): boolean {
    const { active } = this;
    const { rules } = this.options;

    active.addPoints(points);

    const earnsLife =
      active.lives !== rules.maxLives &&
      rules.extraLifeBands.some(({ first, last }) => active.score >= first && active.score <= last);

    if (earnsLife) {
      active.lives++;
      this.options.onExtraLife();
    }

    return earnsLife;
  }

  /**
   * Pays the seconds left on the clock, ten points each, in ten rounds of ones, tens and hundreds;
   * whether a life came of it.
   *
   * A round that earns a life changes the count: as many rounds follow as the player then has lives,
   * less this one, and a life earned by the ones adds `extraLifePoints` to the tens. So near an
   * extra life the bonus pays more than its ten points a second. Verified original behaviour (the
   * executable's time-bonus loop; see tests/pins/time-bonus/time-bonus-cases.mjs), where both came from
   * redrawing the lives bar. Approved departure (Alex, 2026-12-16): the original added 7,300 points for
   * player two and left a stray digit glyph in the score; both players get player one's 5,000.
   * tests/score-places.test.mjs proves the rest over every score.
   */
  awardTimeBonus(seconds: number): boolean {
    const ones = seconds % 10;
    const tens = (seconds % 100) - ones;
    const hundreds = seconds - tens - ones;
    let earnedLife = false;
    let roundsLeft = TIME_BONUS_ROUNDS;

    while (roundsLeft > 0) {
      const byOnes = this.award(ones);
      const byTens = this.award(tens + (byOnes ? this.options.rules.extraLifePoints : 0));
      const byHundreds = this.award(hundreds);

      if (byOnes || byTens || byHundreds) {
        earnedLife = true;
        roundsLeft = this.active.lives;
      }

      roundsLeft--;
    }

    return earnedLife;
  }

  /** A person plays. */
  readButtons(): ReadonlySet<Button> | undefined {
    return undefined;
  }

  /** A game lasts as long as its players do. */
  timeIsUp(): boolean {
    return false;
  }
}

/** A game of one or two players: player one's turn, and everyone's lives full. */
export abstract class PlayerSession extends BaseSession {
  turn: PlayerName = 'first';
  readonly isDemo = false;

  constructor(options: SessionOptions) {
    const { rules, streetId } = options;

    super(options, { lives: rules.startingLives, streetId, stageNumber: streetId });
  }
}
