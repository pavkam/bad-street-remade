import { GameParameters } from './parameters.js';
import type { ScorePlayer } from './audio/score-player.js';
import { StageClock } from './streets/stage-clock.js';
import { type Street, streetById } from './streets/street.js';

/** The finished stage keeps running this long after its last opponent is gone. */
const CLEAR_DELAY_FRAMES = 25;
/** The seconds left are credited in this many rounds of ones, tens and hundreds. */
const TIME_BONUS_ROUNDS = 10;
/**
 * Points on top of the tens addition after an extra life earned in a ones addition drew the lives
 * bar. Approved departure: both players earn it (player two's original 7,300 and its stray digit are gone).
 */
const EXTRA_LIFE_POINTS = 5000;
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
const FIRST_STREET = 1;

/**
 * One player: lives, score and where they are with their street.
 *
 * The score is whole points, 0 to 999,999. The original keeps it as three packed decimal bytes and adds
 * with a decimal adjust per byte. For every operand the game feeds it but one, that is plain addition
 * modulo a million (proved over every score and every award by tests/score-places.test.mjs, against the
 * byte-wise form kept in tests/adapters/bcd-score.mjs). The exception, the time bonus's extra-life
 * corner, is the rule for a bonus life during the count (see `PlayerSession.awardTimeBonus`).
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

/**
 * The streets the menu offers: streets 1 to 3 at first, then each street reached, but progress is
 * remembered only up to street 8, so streets beyond that never extend the menu. Provenance:
 * `furthestVariant` at the tag `dos-verification-v1` (`controller.ts` sets 3, `PlayerSession` raises it below 8).
 */
const REMEMBERED_STREETS = { offeredAtStart: 3, trackedBelow: 8 } as const;
/** The stage counter shows two digits, so it wraps back to zero after 99. */
const STAGE_NUMBER_LIMIT = 100;

/** A session is either the demo or a player session. */
export type SessionMode =
  | {
      kind: 'demo';
    }
  | {
      kind: 'players';
      count: 1 | 2;
    };

/** What the players need of the game: its streets, and the sound of an extra life. */
interface PlayerSessionContext {
  readonly streets: readonly Street[];
  readonly audio: Pick<ScorePlayer, 'playExtraLife'>;
}

export class PlayerSession {
  /** The two players' states; they stay where they are and the turn passes between them. */
  readonly players: readonly [PlayerState, PlayerState] = [new PlayerState(), new PlayerState()];

  /**
   * The player whose turn it is: player one also before a game
   * starts, when the demo uses the first record. A player stays in their own record
   * for the whole game. The two records are interchangeable at a game's start: the
   * session setup (`startGame` and the title menu) sets every field of both
   * before anything reads one, and the stage number is read only by the stage card.
   */
  get active(): PlayerState {
    return this.players[this.turn === 'second' ? 1 : 0];
  }

  /** The other player. */
  get alternate(): PlayerState {
    return this.players[this.turn === 'second' ? 0 : 1];
  }

  /**
   * Whether the demo or a game of one or two players is on: the one form of the number of players (the
   * demo has none). The title menu keeps the player count it offers and puts it here when it opens.
   */
  mode: SessionMode = { kind: 'demo' };

  /** Whether the demo is on: no player has the controls. */
  get isDemo(): boolean {
    return this.mode.kind === 'demo';
  }

  /** Whether both players are in the game (not one player, and not the demo). */
  get isTwoPlayerGame(): boolean {
    return this.mode.kind === 'players' && this.mode.count === 2;
  }

  /** Whose turn it is: nobody's before the first game, and it stays where the last game left it. */
  turn: PlayerName | undefined = undefined;
  /** The stage clock; the HUD draws it. */
  readonly clock = new StageClock();
  furthestStreetId = 0;
  constructor(private readonly game: PlayerSessionContext) {}

  /**
   * A game, or the demo, begins: every rule of a new game is here. A game starts with player one's
   * turn and every player's lives full, the stage clock at zero. The demo plays the first street with
   * what the last game left: its turn, its lives and its clock. In both, scores and checkpoints start
   * over and neither player's street is started.
   */
  startGame(mode: SessionMode): void {
    this.mode = mode;

    for (const player of this.players) {
      const lives = mode.kind === 'demo' ? player.lives : GameParameters.player.startingLives;

      player.startGame(lives);
    }

    if (mode.kind === 'demo') {
      this.active.streetId = FIRST_STREET;
    } else {
      this.turn = 'first';
      this.clock.secondsRemaining = 0;
    }
  }

  /** A game of one or two players: the title menu offers this many, and a stage starts with them. */
  playGame(count: 1 | 2): void {
    this.mode = { kind: 'players', count };
  }

  switchPlayerState(): boolean {
    if (!this.isTwoPlayerGame || this.alternate.lives === 0) {
      return false;
    }

    this.turn = this.turn === 'first' ? 'second' : 'first';
    this.active.earnsTimeBonus = false;

    return true;
  }

  /** A player's first stage entry of a game: they play the street they start on. */
  startFirstStreet(): void {
    this.active.hold();
    this.active.earnsTimeBonus = true;
    this.rememberStreet(this.active.streetId);
  }

  /** The street being played: the one place that asks for it. */
  get street(): Street {
    return streetById(this.game.streets, this.active.streetId);
  }

  /** The player goes on from a cleared street to the next one. */
  advanceStageState(): void {
    this.active.earnsTimeBonus = true;
    this.active.stageNumber = (this.active.stageNumber + 1) % STAGE_NUMBER_LIMIT;
    const streetId = this.street.nextId;

    this.active.streetId = streetId;

    this.rememberStreet(streetId);
  }

  /** A new game offers the first streets in the menu before any has been reached. */
  offerOpeningStreets(): void {
    this.furthestStreetId = REMEMBERED_STREETS.offeredAtStart;
  }

  private rememberStreet(streetId: number): void {
    if (streetId < REMEMBERED_STREETS.trackedBelow && streetId >= this.furthestStreetId) {
      this.furthestStreetId = streetId;
    }
  }

  /**
   * The next game is played from `streetId`, which is also the stage number it starts with. Neither
   * player's street is started from here on, not only from `startGame`: the menu shows it.
   */
  selectStartingStage(streetId: number): void {
    for (const player of this.players) {
      player.streetId = streetId;
      player.stageNumber = streetId;
      player.stage = 'not-started';
    }
  }

  /** The active player died: one life less; whether none is left (the high-score table follows). */
  takeLife(): boolean {
    return this.active.takeLife();
  }

  /** Whether the game is over: the player whose turn it is has no life left (after the hand-over). */
  get gameOver(): boolean {
    return this.active.lives === 0;
  }

  /** Adds points to the active player, and a life if they earn one, with its sound; whether they did. */
  award(points: number): boolean {
    const bonusLife = this.active.award(points);

    if (bonusLife) {
      this.game.audio.playExtraLife();
    }

    return bonusLife;
  }

  /**
   * Credit the seconds left on the clock to the active player, in rounds of ones, tens and hundreds
   * additions (a clock past 999 wraps as the panel does); whether a bonus life came of it.
   *
   * A bonus life earned while the time bonus is counted does two things to the count: the rounds left
   * start again at the new number of lives, and if a ones addition earned it, the tens addition that
   * follows is worth `EXTRA_LIFE_POINTS` more. Verified original behaviour (executable's
   * time-bonus loop; see tests/pins/time-bonus/time-bonus-cases.mjs), where both came from redrawing the
   * lives bar. Approved departure (Alex, 2026-12-16): in the original player two's extra points were
   * 7,300 and left a stray digit glyph in the score; both players get player one's 5,000.
   * tests/score-places.test.mjs proves the rest over every score and award.
   */
  awardTimeBonus(seconds: number): boolean {
    let earnedLife = false;
    const hundreds = Math.floor(seconds / 100) % 10;
    const tens = Math.floor(seconds / 10) % 10;
    const ones = seconds % 10;
    let roundsLeft: number = TIME_BONUS_ROUNDS;

    /** One addition; the points it gives on top to a tens addition that follows. */
    const credit = (points: number): number => {
      const bonusLife = this.award(points);

      earnedLife ||= bonusLife;

      // While it is nobody's turn (a demo before the first game) the count runs all its rounds.
      if (!bonusLife || this.turn === undefined) {
        return 0;
      }

      roundsLeft = this.active.lives;

      return EXTRA_LIFE_POINTS;
    };

    while (roundsLeft > 0) {
      const extra = credit(ones);

      // Only the tens addition inherits what the previous addition's redraw left behind.
      credit(tens * 10 + extra);
      credit(hundreds * 100);
      roundsLeft--;
    }

    return earnedLife;
  }
}
