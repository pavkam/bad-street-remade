import { DECIMAL_BASE } from '../encoding.js';

import type { EntityPool } from '../entities/pool.js';
import { restartAt, type Street, streetById } from '../streets/street.js';
import { NO_SCORE, type Score } from './score-value.js';
import {
  afterLeavingStage,
  STAGE_HELD,
  STAGE_NOT_STARTED,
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
/** The street a game starts on unless the menu says otherwise, and the one the demo plays. */
const FIRST_STREET = 1;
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
  /** The street being played (its `Street.id`). */
  streetId: number;
  /** Where the player is with that street: not started, played, being won, or won. */
  completion: StageCompletion;
  /**
   * Whether the street the player clears next pays for the seconds left: from the stage entry that
   * brought them to a new street, until the turn comes back to them after the other player's (a
   * street they come back to pays nothing, as in the original).
   */
  earnsTimeBonus: boolean;
  /** The restart point reached in the street: 0 is the opening, then one more per checkpoint. */
  checkpoint: number;
  /** Stages passed so far, shown on the panel as two digits. */
  stageNumber: number;
}
/** A session is either the original attract sequence or a player session. */
export type SessionMode =
  | {
      kind: 'attract';
    }
  | {
      kind: 'players';
      count: 1 | 2;
    };

/** A player as a new game, or the demo, finds them: the given fields kept, nothing scored, reached or started. */
function newPlayer(
  kept: Pick<PlayerState, 'lives' | 'streetId' | 'stageNumber'> = {
    lives: 0,
    streetId: FIRST_STREET,
    stageNumber: 0,
  },
): PlayerState {
  return {
    lives: kept.lives,
    score: NO_SCORE,
    streetId: kept.streetId,
    completion: STAGE_NOT_STARTED,
    earnsTimeBonus: false,
    checkpoint: 0,
    stageNumber: kept.stageNumber,
  };
}

/** What the players need of the game: the player's entity (time running out hurts it) and the streets. */
export interface PlayerSessionContext {
  readonly entities: Pick<EntityPool, 'player'>;
  readonly streets: readonly Street[];
}

export class PlayerSession {
  /** The two players' states; they stay where they are and the turn passes between them. */
  readonly players: readonly [PlayerState, PlayerState] = [newPlayer(), newPlayer()];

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
      const lives = mode.kind === 'attract' ? player.lives : GameParameters.player.startingLives;

      Object.assign(player, newPlayer({ ...player, lives }));
    }

    if (mode.kind === 'attract') {
      this.active.streetId = FIRST_STREET;
    } else {
      this.activePlayerOrdinal = PlayerOrdinal.First;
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

    this.activePlayerOrdinal = otherPlayerOrdinal(this.activePlayerOrdinal);
    this.active.earnsTimeBonus = false;

    return true;
  }

  /** A player's first stage entry of a game: they play the street they start on. */
  startFirstStreet(): void {
    this.active.completion = STAGE_HELD;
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
      player.completion = STAGE_NOT_STARTED;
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
    const { timeLimitSeconds: limit } = this.street;
    // Each restart point of the street states its own penalty.
    const { streetId, checkpoint } = this.active;
    const restartPoint = restartAt(streetById(this.game.streets, streetId), checkpoint);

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

  /** `player` leaves their street, by a lost life or because it is finished. */
  leaveStage(player: PlayerState = this.active): void {
    player.completion = afterLeavingStage(player.completion);
  }
}
