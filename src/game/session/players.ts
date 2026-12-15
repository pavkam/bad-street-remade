import { RESPONSE_IDLE } from '../rendering/scene/view.js';
import { HEIGHT_LANE_COUNT, LANE_BAND_HEIGHT, STANDING_ROW } from '../../data/entity-rules.js';
import { requiredAt } from '../encoding.js';
import { ENTITY_CAPACITY, EntityRole, isUnusedEntityRole } from '../entities/entity-slots.js';

import type { EntityPool } from '../entities/pool.js';
import type { StreetRegistry } from '../streets/registry.js';
import type { StageDirector } from '../world/stage.js';
import type { SceneRenderer } from '../rendering/scene/renderer.js';
import { NO_SCORE, type Score } from './score-value.js';
import {
  countdownAfterLeavingStage,
  STAGE_FINISHED_COUNTDOWN,
  stagePhase,
  stepClearCountdown,
} from './stage-completion.js';
import { GameParameters } from '../parameters.js';
import { STAGE_NUMBER_CELLS } from '../ui/hud-layout.js';

/** The checkpoint penalties wrap after the last one (three checkpoints, four entries). */
const DIFFICULTY_WRAP_MASK = GameParameters.stage.checkpointTimePenaltySeconds.length - 1;
/** Health is a signed byte in the original: 128 and up is below zero, where the drain stops. */
const FIRST_NEGATIVE_HEALTH = 128;
/** Rows between the baselines of neighbouring entity height lanes. */
const LANE_SPACING = LANE_BAND_HEIGHT;
/** The row on which opponents stand: height lane baselines step up from it, and the scene starts at the player's row. */

/** Each player record keeps one spawn byte per spawnable actor kind. */
export const SPAWN_MEMORY_SLOTS = 20;
/** The menu only remembers streets before the Encounter 8 content as reached; later ones loop. */
/**
 * The menu offers a street only up to the furthest one reached, and the original keeps that
 * record for the first eight streets; later streets never raise it. Streets added beyond the
 * original ten fall in the untracked range.
 */
const FIRST_UNTRACKED_STREET = 8;

/** A new game offers the first three streets in the menu before any has been reached. */
export const INITIAL_FURTHEST_STREET = 3;
/** The decimal base of the stage counter's digits. */
const DECIMAL_BASE = 10;
/** A street's time limit counts down from a whole number of tens of seconds. */
const TIME_LIMIT_STEP_SECONDS = 10;
const PLAYER_ORDINAL_SWAP = 3;

/** Player one and player two trade places; ordinal 1 becomes 2 and 2 becomes 1. */
function otherPlayerOrdinal(ordinal: number): number {
  return ordinal ^ PLAYER_ORDINAL_SWAP;
}

export type LifecycleOutcome = 'continue' | 'restart-stage' | 'attract' | 'end-demo';
export interface LifecycleServices {
  pollKey(): string | undefined;
  redrawLives(): void;
  markTimerTilesDirty(): void;
  enterHighScore(): Promise<void>;
}
/** Both players' state, the stage counter and the turn, death and stage-completion rules. */
export interface PlayerState {
  lives: number;
  score: Score;
  spawnMemory: number[];
  /** The street being played (its `StreetDefinition.id`; 0 before the first). */
  streetId: number;
  /**
   * The ones digit of the stage number the player last passed; undefined until one is. Only
   * whether it is set matters (a passed stage earns the time-bonus screen), but the digit is
   * kept because the original's record of it is pinned.
   */
  passedStageDigit: number | undefined;
  completionCountdown: number;
  difficulty: number;
  bonusCounter: number;
  rewardCounter: number;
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
    spawnMemory: Array.from({ length: SPAWN_MEMORY_SLOTS }, () => 0),
    streetId: 0,
    passedStageDigit: undefined,
    completionCountdown: 0,
    difficulty: 0,
    bonusCounter: 0,
    rewardCounter: 0,
    stageNumber: 0,
  };
}

/** What the players need of the game: the entity pool, streets, stage director and renderer responses. */
export interface PlayerSessionContext {
  readonly entities: Pick<EntityPool, 'items' | 'playerEntitySlot' | 'laneBaselines'>;
  readonly streets: Pick<StreetRegistry, 'definition'>;
  readonly stage: Pick<StageDirector, 'encounter' | 'startEncounter'>;
  readonly renderer: Pick<SceneRenderer, 'rendererResponseCount' | 'holdBoundaryResponse'>;
}

export class PlayerSession {
  active = createPlayerState();
  alternate = createPlayerState();
  mode: SessionMode = { kind: 'attract' };
  get playerCount(): number {
    return this.mode.kind === 'attract' ? 0 : this.mode.count;
  }

  set playerCount(count: number) {
    this.mode = count === 0 ? { kind: 'attract' } : { kind: 'players', count };
  }

  activePlayerOrdinal = 0;
  savedPlayerCountBeforeDemo = 0;
  /** Whole seconds left on the stage clock; the panel shows them as three decimal digits. */
  stageSecondsRemaining = 0;
  stageTimerTickCountdown = 0;
  furthestStreetId = 0;
  attractCountdown = 0;
  /** The street the menu offers to start on, counted from zero. */
  menuStreet = 0;
  /** The player count the menu last showed; "PLAYER" takes an S unless it is one. */
  menuPlayers = 0;
  constructor(private readonly game: PlayerSessionContext) {}

  /** Forget the players, their scores and progress, and the demo bookkeeping of the last session. */
  resetForNewSession(): void {
    this.playerCount = 0;
    this.activePlayerOrdinal = 0;
    this.savedPlayerCountBeforeDemo = 0;
    this.stageSecondsRemaining = 0;
    this.stageTimerTickCountdown = 0;
    this.furthestStreetId = 0;
    this.attractCountdown = 0;

    for (const player of [this.active, this.alternate]) {
      player.streetId = 0;
      player.passedStageDigit = undefined;
      player.completionCountdown = STAGE_FINISHED_COUNTDOWN;
      player.lives = 0;
      player.score = NO_SCORE;
      player.difficulty = 0;
      player.bonusCounter = 0;
      player.rewardCounter = 0;
    }

    this.alternate.stageNumber = 0;
  }

  switchPlayerState(): boolean {
    if (this.playerCount === 1 || this.alternate.lives === 0) {
      return false;
    }

    this.activePlayerOrdinal = otherPlayerOrdinal(this.activePlayerOrdinal);
    const incomingPassedStage = this.alternate.passedStageDigit;

    [this.active, this.alternate] = [this.alternate, this.active];
    // The incoming player's passed stage is copied to both records; it is deliberately not a swap.
    this.active.passedStageDigit = incomingPassedStage;
    this.alternate.passedStageDigit = incomingPassedStage;

    return true;
  }

  initializeEntityHeightLanes(): void {
    let height = STANDING_ROW;

    for (let lane = HEIGHT_LANE_COUNT - 1; lane >= 0; lane--) {
      height -= LANE_SPACING;
      this.game.entities.laneBaselines[lane] = height;
    }
  }

  advanceStageState(): { streetId: number } {
    // The progress digit is the ones place of the stage number just completed.
    this.active.passedStageDigit = this.active.stageNumber % DECIMAL_BASE;
    // The counter shows two digits, so it wraps back to zero after 99.
    this.active.stageNumber = (this.active.stageNumber + 1) % 10 ** STAGE_NUMBER_CELLS;
    const streetId = this.game.streets.definition(this.active.streetId).nextId;

    this.active.streetId = streetId;

    if (streetId < FIRST_UNTRACKED_STREET && streetId >= this.furthestStreetId) {
      this.furthestStreetId = streetId;
    }

    return { streetId };
  }

  /** Start the next game at `streetId`, which also seeds the displayed stage count. */
  selectStartingStage(streetId: number): void {
    for (const player of [this.active, this.alternate]) {
      player.streetId = streetId;
      player.stageNumber = streetId;
    }
  }

  initializeStageSpawnStream(): void {
    if (!this.game.stage.startEncounter(this.active.streetId, this.active.difficulty)) {
      throw new RangeError(
        `Unsupported stage ${String(this.active.streetId)} checkpoint ${String(this.active.difficulty)}`,
      );
    }
  }

  tickStageTimeOrDrainStamina(finishTick: () => void): void {
    if (this.playerCount === 0) {
      return;
    }

    if (this.stageTimerTickCountdown === 0) {
      this.stageTimerTickCountdown = GameParameters.stage.updatesPerClockSecond;

      if (this.stageSecondsRemaining !== 0) {
        this.stageSecondsRemaining--;
      } else {
        const player = this.game.entities.playerEntitySlot;
        const stamina = requiredAt(this.game.entities.items, player).health;

        if (stamina > 0 && stamina < FIRST_NEGATIVE_HEALTH) {
          requiredAt(this.game.entities.items, player).health = stamina - 1;
        }
      }
    }

    finishTick();
  }

  initializeStageTimerDigits(markDirty: () => void, drawDigits: () => void): void {
    const { timeLimitSeconds } = this.game.streets.definition(this.active.streetId);
    // The original keeps the limit's hundreds and tens digits only; the ones digit starts at zero.
    const limit = Math.floor(timeLimitSeconds / TIME_LIMIT_STEP_SECONDS) * TIME_LIMIT_STEP_SECONDS;
    const penalty = requiredAt(
      GameParameters.stage.checkpointTimePenaltySeconds,
      this.active.difficulty & DIFFICULTY_WRAP_MASK,
    );

    this.stageSecondsRemaining =
      limit >= penalty ? limit - penalty : GameParameters.stage.minimumPenalizedSeconds;
    markDirty();
    drawDigits();
  }

  async handlePlayerDeathOrStageCompletion(services: LifecycleServices): Promise<LifecycleOutcome> {
    if (services.pollKey() === '1') {
      return 'attract';
    }

    const player = this.game.entities.playerEntitySlot;

    if (requiredAt(this.game.entities.items, player).role !== EntityRole.Player) {
      if (this.playerCount === 0) {
        return 'end-demo';
      }

      if ((await this.loseLife(services)) === 'game-over') {
        return 'attract';
      }
    } else if (!this.stageCleared()) {
      return 'continue';
    }

    this.leaveStage(services);

    return 'restart-stage';
  }

  /** The player died: take a life (the high-score table follows the last one) and hand over the turn. */
  private async loseLife(services: LifecycleServices): Promise<'game-over' | 'next-turn'> {
    this.active.lives--;
    const exhausted = this.active.lives === 0;

    services.redrawLives();

    if (exhausted) {
      services.markTimerTilesDirty();
      await services.enterHighScore();
    }

    this.switchPlayerState();

    return this.active.lives === 0 ? 'game-over' : 'next-turn';
  }

  /** While the stage is held, start the clear delay once the street is empty; then count it down. */
  private stageCleared(): boolean {
    const countdown = this.active.completionCountdown;

    if (stagePhase(countdown) === 'held') {
      if (
        this.game.stage.encounter.scrollGate === 'background-held' &&
        this.game.stage.encounter.finished &&
        this.countNonplayers() === 0
      ) {
        this.active.completionCountdown = GameParameters.stage.clearDelayUpdates;
      }

      return false;
    }

    const step = stepClearCountdown(countdown);

    this.active.completionCountdown = step.countdown;

    if (!step.finished) {
      return false;
    }

    this.active.difficulty = 0;

    return true;
  }

  private leaveStage(services: LifecycleServices): void {
    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      requiredAt(this.game.entities.items, entity).motionPhase = 0;
    }

    this.game.renderer.rendererResponseCount = RESPONSE_IDLE;
    this.game.renderer.holdBoundaryResponse();
    this.active.completionCountdown = countdownAfterLeavingStage(this.active.completionCountdown);
    services.markTimerTilesDirty();
  }

  countNonplayers(): number {
    let count = 0;

    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      if (
        !isUnusedEntityRole(requiredAt(this.game.entities.items, entity).role) &&
        entity !== this.game.entities.playerEntitySlot
      ) {
        count++;
      }
    }

    return count;
  }
}
