import { GameParameters } from './parameters.js';
import { FIRST_STREET, type PlayerName, PlayerState } from './player-state.js';
import type { SoundSystem } from './audio/index.js';
import { extraLife } from './sounds/extra-life.js';
import type { GameSound } from './sounds/game-sound.js';
import { type Street, streetById } from './streets/street.js';

/** The seconds left are credited in this many rounds of ones, tens and hundreds. */
const TIME_BONUS_ROUNDS = 10;
/**
 * Points on top of the tens addition after an extra life earned in a ones addition drew the lives
 * bar. Approved departure: both players earn it (player two's original 7,300 and its stray digit are gone).
 */
const EXTRA_LIFE_POINTS = 5000;

/**
 * The streets the menu offers: streets 1 to 3 at first, then each street reached, but progress is
 * remembered only up to street 8, so streets beyond that never extend the menu. Provenance:
 * `furthestVariant` at the tag `dos-verification-v1` (`controller.ts` sets 3, `GameSession` raises it below 8).
 */
const REMEMBERED_STREETS = { offeredAtStart: 3, trackedBelow: 8 } as const;
/** Frames in one second on the stage clock; a real second is 18 (`GameParameters.clock`). */
const FRAMES_PER_CLOCK_SECOND = 17;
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

/** What a session needs of the game: its streets, and the sound of an extra life. */
interface GameSessionContext {
  readonly streets: readonly Street[];
  readonly audio: Pick<SoundSystem<GameSound>, 'playing' | 'playEffect'>;
}

export abstract class GameSession {
  /** The two players' states; they stay where they are and the turn passes between them. */
  readonly players: readonly [PlayerState, PlayerState];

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

  /** What is on: the demo, or a game of one or two players. */
  abstract readonly mode: SessionMode;

  /** Whether the demo is on: no player has the controls. */
  abstract readonly isDemo: boolean;

  /** Whether both players are in the game (not one player, and not the demo). */
  abstract readonly isTwoPlayerGame: boolean;

  /** Whose turn it is: nobody's before the first game, and it stays where the last game left it. */
  turn: PlayerName | undefined;
  /** The stage clock's whole seconds left; the HUD shows them as three decimal digits. */
  secondsRemaining: number;
  /** Frames left until the clock shows the next second; reloaded when it reaches zero. */
  private framesToNextSecond: number;
  furthestStreetId: number;

  /**
   * A session after `previous` (the title menu and the demo hand the same players, turn, clock and
   * menu progress from one session to the next; the first session starts them all empty).
   */
  constructor(
    protected readonly game: GameSessionContext,
    previous?: GameSession,
  ) {
    this.players = previous?.players ?? [new PlayerState(), new PlayerState()];
    this.turn = previous?.turn;
    this.secondsRemaining = previous?.secondsRemaining ?? 0;
    this.framesToNextSecond = previous?.framesToNextSecond ?? 0;
    this.furthestStreetId = previous?.furthestStreetId ?? 0;
  }

  /** The session of a mode, taking over the players, turn, clock and menu progress of `previous`. */
  static of(mode: SessionMode, game: GameSessionContext, previous?: GameSession): GameSession {
    if (mode.kind === 'demo') {
      return new DemoGameSession(game, previous);
    }

    return mode.count === 1
      ? new OnePlayerGameSession(game, previous)
      : new TwoPlayerGameSession(game, previous);
  }

  /**
   * A game, or the demo, begins: every rule of a new game is here. A game starts with player one's
   * turn and every player's lives full, the stage clock at zero. The demo plays the first street with
   * what the last game left: its turn, its lives and its clock. In both, scores and checkpoints start
   * over and neither player's street is started.
   */
  abstract startGame(): void;

  /** A game of players begins: player one's turn, full lives, the stage clock at zero. */
  protected startPlayerGame(): void {
    for (const player of this.players) {
      player.startGame(GameParameters.player.startingLives);
    }

    this.turn = 'first';
    this.secondsRemaining = 0;
  }

  /** A stage starts: the clock holds the street's time limit less its restart point's penalty. */
  startClock(street: Street, checkpoint: number): void {
    const restartPoint = street.restartAt(checkpoint);

    if (restartPoint === undefined) {
      throw new RangeError(
        `Street ${String(street.id)} has no restart point ${String(checkpoint)}`,
      );
    }

    // `street()` refuses a street whose penalties leave nothing of its limit.
    this.secondsRemaining = street.timeLimitSeconds - restartPoint.timePenaltySeconds;
  }

  /** A frame passes: the countdown to the next second runs down, to zero and no further. */
  passClockFrame(): void {
    this.framesToNextSecond = Math.max(0, this.framesToNextSecond - 1);
  }

  /**
   * One frame of the stage. When a second is up the clock runs down; once the time has run out each
   * further second costs the player one point of health, until none is left.
   */
  updateClock(player: { health: number }): void {
    if (this.framesToNextSecond !== 0) {
      return;
    }

    this.framesToNextSecond = FRAMES_PER_CLOCK_SECOND;

    if (this.secondsRemaining !== 0) {
      this.secondsRemaining--;
    } else if (player.health > 0) {
      player.health--;
    }
  }

  /** The turn goes to the other player if there is one with a life left; whether it did. */
  switchPlayerState(): boolean {
    return false;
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
      // It plays over any sound but itself: a second life while it plays does not start it again.
      if (this.game.audio.playing !== extraLife) {
        this.game.audio.playEffect(extraLife);
      }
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

/** The attract demo: no player has the controls. */
export class DemoGameSession extends GameSession {
  readonly mode = { kind: 'demo' } as const;
  readonly isDemo = true;
  readonly isTwoPlayerGame = false;

  startGame(): void {
    for (const player of this.players) {
      player.startGame(player.lives);
    }

    this.active.streetId = FIRST_STREET;
  }
}

/** A game of one player. */
export class OnePlayerGameSession extends GameSession {
  readonly mode = { kind: 'players', count: 1 } as const;
  readonly isDemo = false;
  readonly isTwoPlayerGame = false;

  startGame(): void {
    this.startPlayerGame();
  }
}

/** A game of two players, who play in turn. */
export class TwoPlayerGameSession extends GameSession {
  readonly mode = { kind: 'players', count: 2 } as const;
  readonly isDemo = false;
  readonly isTwoPlayerGame = true;

  startGame(): void {
    this.startPlayerGame();
  }

  override switchPlayerState(): boolean {
    if (this.alternate.lives === 0) {
      return false;
    }

    this.turn = this.turn === 'first' ? 'second' : 'first';
    this.active.earnsTimeBonus = false;

    return true;
  }
}
