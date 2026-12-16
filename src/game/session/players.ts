import { DECIMAL_BASE } from '../encoding.js';

import type { EntityPool } from '../entities/pool.js';
import type { StreetRegistry } from '../streets/registry.js';
import { NO_SCORE, type Score } from './score-value.js';
import {
  afterLeavingStage,
  STAGE_CLEARED,
  type StageCompletion,
  startClearing,
  stepClearing,
} from './stage-completion.js';
import { GameParameters } from '../parameters.js';
import { otherPlayerOrdinal, PlayerOrdinal } from './player-ordinal.js';
import { STAGE_NUMBER_CELLS } from '../ui/hud-layout.js';

/**
 * The streets the menu offers: streets 1 to 3 at first, then each street reached, but progress is
 * remembered only up to street 8, so streets beyond that never extend the menu. Provenance:
 * `furthestVariant` at the tag `dos-verification-v1` (`controller.ts` sets 3, `players.ts` raises it below 8).
 */
const REMEMBERED_STREETS = { offeredAtStart: 3, trackedBelow: 8 } as const;
/** The stage counter shows two digits, so it wraps back to zero after 99. */
const STAGE_NUMBER_LIMIT = DECIMAL_BASE ** STAGE_NUMBER_CELLS;

/**
 * The stage clock: whole seconds left, and the updates until the next second is up. It counts; the
 * panel that shows it and the rule for running out of time are elsewhere.
 */
class StageClock {
  /** Whole seconds left; the panel shows them as three decimal digits. */
  secondsRemaining = 0;
  /** Updates left until the clock shows the next second; reloaded when it reaches zero. */
  private updatesToNextSecond = 0;

  /** Updates pass: the countdown to the next second runs down, to zero and no further. */
  advance(updates: number): void {
    this.updatesToNextSecond = Math.max(0, this.updatesToNextSecond - updates);
  }

  /** One update: whether a second is up, that is the countdown had reached zero (it is reloaded). */
  tick(updatesPerSecond: number): boolean {
    if (this.updatesToNextSecond !== 0) {
      return false;
    }

    this.updatesToNextSecond = updatesPerSecond;

    return true;
  }
}

/** What a step of the game's flow decides: carry on, or leave for the title menu. */
export type FlowStep = 'continue' | 'to-menu';
/** Both players' state, the stage counter and the turn, life and stage-completion rules. */
export interface PlayerState {
  lives: number;
  score: Score;
  /** The street being played (its `StreetDefinition.id`; 0 before the first). */
  streetId: number;
  /** How the street being played ends: held, its clear delay counting down, or finished. */
  completion: StageCompletion;
  /** The restart point reached in the street: 0 is the opening, then one more per checkpoint. */
  checkpoint: number;
  /** Stages passed so far, shown on the panel as two digits. */
  stageNumber: number;
}
/** A session is either the original attract sequence or a player session. */
type SessionMode =
  | {
      kind: 'attract';
    }
  | {
      kind: 'players';
      count: 1 | 2;
    };

function createPlayerState(): PlayerState {
  return {
    lives: 0,
    score: NO_SCORE,
    streetId: 0,
    completion: STAGE_CLEARED,
    checkpoint: 0,
    stageNumber: 0,
  };
}

/** What the players need of the game: the player's entity (time running out hurts it) and the streets. */
export interface PlayerSessionContext {
  readonly entities: Pick<EntityPool, 'player'>;
  readonly streets: Pick<StreetRegistry, 'definition'>;
}

export class PlayerSession {
  /** The two players' states; they stay where they are and the turn passes between them. */
  readonly players: readonly [PlayerState, PlayerState] = [
    createPlayerState(),
    createPlayerState(),
  ];

  /**
   * The player whose turn it is: player two when the ordinal says so, else player one (also before a
   * game starts, when the demo uses the first record). A player stays in their own record
   * for the whole game. The two records are interchangeable at a game's start: the
   * session setup (`startGame` and the title menu) sets every field of both
   * before anything reads one, and the stage number is read only by the stage card.
   */
  get active(): PlayerState {
    return this.players[this.activePlayerOrdinal === PlayerOrdinal.Second ? 1 : 0];
  }

  /** The other player. */
  get alternate(): PlayerState {
    return this.players[this.activePlayerOrdinal === PlayerOrdinal.Second ? 0 : 1];
  }

  /**
   * Whether the demo or a game of one or two players is on: the one form of the number of players (the
   * demo has none). The title menu keeps the player count it offers and puts it here when it opens.
   */
  mode: SessionMode = { kind: 'attract' };

  /** Whether the demo is on: no player has the controls. */
  get isDemo(): boolean {
    return this.mode.kind === 'attract';
  }

  /** Whether both players are in the game (not one player, and not the demo). */
  get isTwoPlayerGame(): boolean {
    return this.mode.kind === 'players' && this.mode.count === 2;
  }

  /** Whose turn it is on the panels: none before a game starts, and it stays where the last game left it. */
  activePlayerOrdinal: PlayerOrdinal = PlayerOrdinal.None;
  /**
   * Whether the player to move has passed a stage since the game began or the last hand-over (a
   * passed stage earns the time-bonus screen). The original kept this in both players' records, as
   * the ones digit of the stage passed (nothing read the digit; the tests rebuild it in
   * `tests/adapters/session-probe.mjs`), and a hand-over copied the incoming player's value to both.
   * The incoming record's value is always "not passed": a game starts both so, only the player to
   * move ever passes a stage, and every hand-over writes the incoming value to both again. So one
   * value is enough, and a hand-over clears it (`tests/passed-stage.test.mjs` plays the old
   * two-record rule beside this one).
   */
  hasPassedStage = false;
  /** The stage clock; the HUD draws it. */
  readonly clock = new StageClock();
  furthestStreetId = 0;
  constructor(private readonly game: PlayerSessionContext) {}

  /**
   * A game, or the demo, begins: every rule of a new game is here. A game starts with player one's
   * turn and every player's lives full, the stage clock at zero, no stage passed, the stage not yet
   * started (a stage entry reads a cleared one and starts the first). The demo keeps the turn, the
   * lives and the clock it had. Scores and checkpoints start over in both.
   */
  startGame(): void {
    if (this.mode.kind !== 'attract') {
      this.activePlayerOrdinal = PlayerOrdinal.First;
      this.clock.secondsRemaining = 0;

      for (const player of this.players) {
        player.lives = GameParameters.player.startingLives;
      }
    }

    this.hasPassedStage = false;

    for (const player of this.players) {
      player.score = NO_SCORE;
      player.checkpoint = 0;
      player.completion = STAGE_CLEARED;
    }
  }

  /** A game of one or two players: the title menu offers this many, and a stage starts with them. */
  playGame(count: 1 | 2): void {
    this.mode = { kind: 'players', count };
  }

  /** The menu has idled long enough: the demo takes over, on the first street. */
  enterDemo(): void {
    this.mode = { kind: 'attract' };
    this.active.streetId = 0;
  }

  switchPlayerState(): boolean {
    if (!this.isTwoPlayerGame || this.alternate.lives === 0) {
      return false;
    }

    this.activePlayerOrdinal = otherPlayerOrdinal(this.activePlayerOrdinal);
    // The original copied the incoming player's passed stage to both records (not a swap); it is
    // always "not passed", see `hasPassedStage`.
    this.hasPassedStage = false;

    return true;
  }

  advanceStageState(): { streetId: number } {
    this.hasPassedStage = true;
    this.active.stageNumber = (this.active.stageNumber + 1) % STAGE_NUMBER_LIMIT;
    const streetId = this.game.streets.definition(this.active.streetId).nextId;

    this.active.streetId = streetId;

    this.rememberStreet(streetId);

    return { streetId };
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

  /** Start the next game at `streetId`, which also seeds the displayed stage count. */
  selectStartingStage(streetId: number): void {
    for (const player of this.players) {
      player.streetId = streetId;
      player.stageNumber = streetId;
    }
  }

  /**
   * Each update: whether the clock counts and shows (it does not in the demo). A second is up when the
   * countdown reaches zero; the clock then runs down, and once the player's time has run out each
   * further second costs the player one point of health, until none is left.
   */
  updateStageClock(): boolean {
    if (this.mode.kind === 'attract') {
      return false;
    }

    if (this.clock.tick(GameParameters.stage.updatesPerClockSecond)) {
      this.passStageSecond();
    }

    return true;
  }

  private passStageSecond(): void {
    if (this.clock.secondsRemaining !== 0) {
      this.clock.secondsRemaining--;

      return;
    }

    const { player } = this.game.entities;

    if (player.health > 0) {
      player.health--;
    }
  }

  /** A stage starts: the clock holds the street's time limit less its restart point's penalty. */
  startStageClock(): void {
    // The registry has refused any limit that is not a whole number of tens of seconds.
    const { timeLimitSeconds: limit } = this.game.streets.definition(this.active.streetId);
    // Each restart point of the street states its own penalty.
    const { streetId, checkpoint } = this.active;
    const restartPoint = this.game.streets.definition(streetId).scenery.checkpoints[checkpoint];

    if (restartPoint === undefined) {
      throw new RangeError(`Street ${String(streetId)} has no restart point ${String(checkpoint)}`);
    }

    const penalty = restartPoint.timePenaltySeconds;

    this.clock.secondsRemaining =
      limit >= penalty ? limit - penalty : GameParameters.stage.minimumPenalizedSeconds;
  }

  /** The active player died: one life less; whether none is left (the high-score table follows). */
  takeLife(): boolean {
    this.active.lives--;

    return this.active.lives === 0;
  }

  /** Whether the game is over: the player whose turn it is has no life left (after the hand-over). */
  get gameOver(): boolean {
    return this.active.lives === 0;
  }

  /**
   * One check of the street's end: while the stage is held, the clear delay starts once the street
   * is empty (`emptyAtEnd` asks, only then); then it counts down. True when it has run down: the
   * checkpoint starts again at the opening of the next street.
   */
  stageCleared(emptyAtEnd: () => boolean): boolean {
    const { completion } = this.active;

    if (completion.kind !== 'clearing') {
      if (emptyAtEnd()) {
        this.active.completion = startClearing();
      }

      return false;
    }

    this.active.completion = stepClearing(completion.remaining);

    if (this.active.completion.kind !== 'finished') {
      return false;
    }

    this.active.checkpoint = 0;

    return true;
  }

  /** A stage is left, lost or cleared: what was finished is held again. */
  leaveStage(): void {
    this.active.completion = afterLeavingStage(this.active.completion);
  }
}
