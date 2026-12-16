import type { PurseBonus } from '../actors/granny/purse-bonus.js';
import { DECIMAL_BASE } from '../encoding.js';
import { EntityKind } from '../entities/kinds.js';

import type { EntityPool } from '../entities/pool.js';
import type { StreetRegistry } from '../streets/registry.js';
import type { SceneRenderer } from '../rendering/scene/renderer.js';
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
/** The '1' key leaves a stage for the attract demo (the menu's one-player key, still down). */
const LEAVE_STAGE_KEY = '1';
/** The stage counter shows two digits, so it wraps back to zero after 99. */
const STAGE_NUMBER_LIMIT = DECIMAL_BASE ** STAGE_NUMBER_CELLS;
/** A street's time limit counts down from a whole number of tens of seconds. */
const TIME_LIMIT_STEP_SECONDS = 10;

/** What a step of the game's flow decides: carry on, or leave for the title menu. */
export type FlowStep = 'continue' | 'to-menu';
export type LifecycleOutcome = 'continue' | 'restart-stage' | 'attract' | 'end-demo';
export interface LifecycleServices {
  pollKey(): string | undefined;
  redrawLives(): void;
  markTimerTilesDirty(): void;
  /** Whether the street has sent its last wave and holds the scroll at its end. */
  streetHeldAtEnd(): boolean;
  /** Shows the high-score table for the finished game; `returnToMenu` when a key there leaves for the menu. */
  enterHighScore(): Promise<{ readonly returnToMenu: boolean }>;
}
/** Both players' state, the stage counter and the turn, death and stage-completion rules. */
export interface PlayerState {
  lives: number;
  score: Score;
  /** The street being played (its `StreetDefinition.id`; 0 before the first). */
  streetId: number;
  /**
   * Whether the player has passed a stage (a passed stage earns the time-bonus screen). The
   * original kept the ones digit of the stage passed here; nothing read the digit, so the tests
   * rebuild it (`tests/adapters/session-probe.mjs`).
   */
  hasPassedStage: boolean;
  /** How the street being played ends: held, its clear delay counting down, or finished. */
  completion: StageCompletion;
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
      count: number;
    };

function createPlayerState(): PlayerState {
  return {
    lives: 0,
    score: NO_SCORE,
    streetId: 0,
    hasPassedStage: false,
    completion: STAGE_CLEARED,
    checkpoint: 0,
    stageNumber: 0,
  };
}

/** What the players need of the game: the entity pool, streets, stage director and renderer responses. */
export interface PlayerSessionContext {
  readonly entities: Pick<
    EntityPool,
    'allSlots' | 'player' | 'playerEntitySlot' | 'countActiveNonplayerEntities'
  >;
  readonly streets: Pick<StreetRegistry, 'definition'>;
  readonly renderer: Pick<SceneRenderer, 'response'>;
  /** The grannies' purse counters start every session from nothing. */
  readonly purse: Pick<PurseBonus, 'reset'>;
}

export class PlayerSession {
  /** The two players' states; they stay where they are and the turn passes between them. */
  readonly players: readonly [PlayerState, PlayerState] = [
    createPlayerState(),
    createPlayerState(),
  ];

  /**
   * The player whose turn it is: player two when the ordinal says so, else player one (also before a
   * game starts, when the demo uses the first record). The original kept the live player in one block
   * of memory and swapped the two blocks at each hand-over, so which of its blocks a player was in
   * depended on the games before; a game then restarted the ordinal at one without swapping back. Here
   * a player stays in their record. The two records are interchangeable at a game's start: the
   * session setup (`GameHud.initializePlayerSessionState` and the title menu) sets every field of both
   * before anything reads one, and the stage number is read only by the stage card.
   */
  get active(): PlayerState {
    return this.players[this.activePlayerOrdinal === PlayerOrdinal.Second ? 1 : 0];
  }

  /** The other player. */
  get alternate(): PlayerState {
    return this.players[this.activePlayerOrdinal === PlayerOrdinal.Second ? 0 : 1];
  }

  /** Whether the demo or a game of one or two players is on; the one truth `playerCount` is read from. */
  mode: SessionMode = { kind: 'attract' };
  /** Whether both players are in the game (not one player, and not the demo). */
  get isTwoPlayerGame(): boolean {
    return this.playerCount === 2;
  }

  /** The number of players in the game: 0 while the demo runs. */
  get playerCount(): number {
    return this.mode.kind === 'attract' ? 0 : this.mode.count;
  }

  set playerCount(count: number) {
    this.mode = count === 0 ? { kind: 'attract' } : { kind: 'players', count };
  }

  /** Whose turn it is on the panels: none before a game starts, and it stays where the last game left it. */
  activePlayerOrdinal: PlayerOrdinal = PlayerOrdinal.None;
  /** The player count the menu had when the demo took over; the menu gets it back (see `leaveDemo`). */
  savedPlayerCountBeforeDemo = 0;
  /** Whole seconds left on the stage clock; the panel shows them as three decimal digits. */
  stageSecondsRemaining = 0;
  /** Updates left until the stage clock shows the next second; reloaded when it reaches zero. */
  updatesToNextStageSecond = 0;
  furthestStreetId = 0;
  /** Polls the title menu has gone without a key; at `menu.idlePollsBeforeDemo` the demo starts. */
  menuIdlePolls = 0;
  /**
   * Polls the demo has left, set by the demo's start and counted down by each exit check. The high-score
   * table the demo ends on keeps counting the same value: from what is left when the demo's player died,
   * or, from 0, reloaded to `attractDemo.repeatDurationPolls`.
   */
  demoPollsLeft = 0;
  /** The street the menu offers to start on, counted from zero. */
  menuStreet = 0;
  /** The player count the menu last showed; "PLAYER" takes an S unless it is one. */
  menuPlayers = 0;
  constructor(private readonly game: PlayerSessionContext) {}

  /** The menu has idled long enough: the demo takes over, on the first street, for its own length. */
  startDemo(): void {
    this.savedPlayerCountBeforeDemo = this.playerCount;
    this.playerCount = 0;
    this.active.streetId = 0;
    this.demoPollsLeft = GameParameters.attractDemo.durationPolls;
  }

  /** Back at the menu after a demo: the player count the menu had comes back. */
  leaveDemo(): void {
    if (this.mode.kind === 'attract') {
      this.playerCount = this.savedPlayerCountBeforeDemo;
    }
  }

  /** Forget the players, their scores and progress, and the demo bookkeeping of the last session. */
  resetForNewSession(): void {
    this.playerCount = 0;
    this.activePlayerOrdinal = PlayerOrdinal.None;
    this.savedPlayerCountBeforeDemo = 0;
    this.stageSecondsRemaining = 0;
    this.updatesToNextStageSecond = 0;
    this.furthestStreetId = 0;
    this.menuIdlePolls = 0;
    this.demoPollsLeft = 0;

    for (const player of this.players) {
      player.streetId = 0;
      player.hasPassedStage = false;
      player.completion = STAGE_CLEARED;
      player.lives = 0;
      player.score = NO_SCORE;
      player.checkpoint = 0;
    }

    this.alternate.stageNumber = 0;
    this.game.purse.reset();
  }

  switchPlayerState(): boolean {
    if (this.playerCount === 1 || this.alternate.lives === 0) {
      return false;
    }

    const incomingPassedStage = this.alternate.hasPassedStage;

    this.activePlayerOrdinal = otherPlayerOrdinal(this.activePlayerOrdinal);
    // The incoming player's passed stage is copied to both records; it is deliberately not a swap.
    this.active.hasPassedStage = incomingPassedStage;
    this.alternate.hasPassedStage = incomingPassedStage;

    return true;
  }

  advanceStageState(): { streetId: number } {
    this.active.hasPassedStage = true;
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

  /** Updates pass: the countdown to the next stage-clock second runs down, to zero and no further. */
  advanceStageClock(updates: number): void {
    this.updatesToNextStageSecond = Math.max(0, this.updatesToNextStageSecond - updates);
  }

  /** Each update: a second is up when the countdown reaches zero; the clock is then drawn again. */
  updateStageClock(redraw: () => void): void {
    if (this.mode.kind === 'attract') {
      return;
    }

    if (this.updatesToNextStageSecond === 0) {
      this.updatesToNextStageSecond = GameParameters.stage.updatesPerClockSecond;
      this.passStageSecond();
    }

    redraw();
  }

  /**
   * A stage second passes: the clock runs down, and once it shows zero, time has run out and each
   * further second costs the player one point of health, until none is left.
   */
  private passStageSecond(): void {
    if (this.stageSecondsRemaining !== 0) {
      this.stageSecondsRemaining--;

      return;
    }

    const { player } = this.game.entities;

    if (player.health > 0) {
      player.health--;
    }
  }

  initializeStageTimerDigits(markDirty: () => void, drawDigits: () => void): void {
    const { timeLimitSeconds } = this.game.streets.definition(this.active.streetId);
    // Time limits count in tens of seconds: a limit is rounded down to a multiple of ten.
    const limit = Math.floor(timeLimitSeconds / TIME_LIMIT_STEP_SECONDS) * TIME_LIMIT_STEP_SECONDS;
    // Each restart point of the street states its own penalty.
    const { streetId, checkpoint } = this.active;
    const restartPoint = this.game.streets.definition(streetId).scenery.checkpoints[checkpoint];

    if (restartPoint === undefined) {
      throw new RangeError(`Street ${String(streetId)} has no restart point ${String(checkpoint)}`);
    }

    const penalty = restartPoint.timePenaltySeconds;

    this.stageSecondsRemaining =
      limit >= penalty ? limit - penalty : GameParameters.stage.minimumPenalizedSeconds;
    markDirty();
    drawDigits();
  }

  async stageOutcome(services: LifecycleServices): Promise<LifecycleOutcome> {
    if (services.pollKey() === LEAVE_STAGE_KEY) {
      return 'attract';
    }

    if (this.game.entities.player.role !== EntityKind.Player) {
      if (this.mode.kind === 'attract') {
        return 'end-demo';
      }

      const { gameOver, returnToMenu } = await this.loseLife(services);

      if (gameOver) {
        return 'attract';
      }

      this.leaveStage(services);

      return returnToMenu ? 'attract' : 'restart-stage';
    }

    if (!this.stageCleared(services)) {
      return 'continue';
    }

    this.leaveStage(services);

    return 'restart-stage';
  }

  /** The player died: take a life (the high-score table follows the last one) and hand over the turn. */
  private async loseLife(
    services: LifecycleServices,
  ): Promise<{ gameOver: boolean; returnToMenu: boolean }> {
    this.active.lives--;
    const exhausted = this.active.lives === 0;
    let returnToMenu = false;

    services.redrawLives();

    if (exhausted) {
      services.markTimerTilesDirty();
      ({ returnToMenu } = await services.enterHighScore());
    }

    this.switchPlayerState();

    return { gameOver: this.active.lives === 0, returnToMenu };
  }

  /** While the stage is held, start the clear delay once the street is empty; then count it down. */
  private stageCleared(services: LifecycleServices): boolean {
    const { completion } = this.active;

    if (completion.kind !== 'clearing') {
      if (services.streetHeldAtEnd() && this.game.entities.countActiveNonplayerEntities() === 0) {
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

  private leaveStage(services: LifecycleServices): void {
    for (const { entity } of this.game.entities.allSlots()) {
      entity.motionUpdatesLeft = 0;
    }

    this.game.renderer.response.clear();
    this.game.renderer.response.holdStreetEdge();
    this.active.completion = afterLeavingStage(this.active.completion);
    services.markTimerTilesDirty();
  }
}
