import { getLevelDefinition } from '../levels/registry.js';
import { BYTE_HIGH_BIT, BYTE_MASK, requiredAt } from '../encoding.js';
import { ENTITY_CAPACITY, EntityRole, isUnusedEntityRole } from '../game-rules.js';

import type { GameComponents } from '../components.js';
import { NO_SCORE, type Score } from './score-value.js';
import { countdownAfterLeavingStage, stagePhase, stepClearCountdown } from './stage-completion.js';
import { nextStageNumber, progressAfterStage } from './stage-number.js';

/** Seconds the original takes off a street's time limit for each difficulty, which wraps after three. */
const DIFFICULTY_TIME_PENALTY_SECONDS = [0, 30, 40, 60] as const;
const DIFFICULTY_WRAP_MASK = 3;
const SECONDS_PER_TEN = 10;
/** A penalty larger than the limit leaves this many seconds; no shipped street time reaches it. */
const MINIMUM_PENALIZED_SECONDS = 30;
const TICKS_PER_CLOCK_SECOND = 50;
/** Updates the finished stage keeps running after its last opponent is gone, before the next one starts. */
const STAGE_CLEAR_DELAY_UPDATES = 25;
const PLAYER_ORDINAL_SWAP = 3;

/** Player one and player two trade places; ordinal 1 becomes 2 and 2 becomes 1. */
function otherPlayerOrdinal(ordinal: number): number {
  return (ordinal ^ PLAYER_ORDINAL_SWAP) & BYTE_MASK;
}

export type LifecycleOutcome = 'continue' | 'restart-stage' | 'attract' | 'end-demo';
export interface LifecycleServices {
  pollKey(): string | undefined;
  redrawLives(): void;
  markTimerTilesDirty(): void;
  enterHighScore(): Promise<void>;
}
/** PlayerSession owns this subsystem's values and operations. */
export interface PlayerState {
  lives: number;
  score: Score;
  spawnMemory: number[];
  variant: number;
  progress: number;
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
    spawnMemory: Array.from({ length: 20 }, () => 0),
    variant: 0,
    progress: 0,
    completionCountdown: 0,
    difficulty: 0,
    bonusCounter: 0,
    rewardCounter: 0,
    stageNumber: 0,
  };
}

export class PlayerSession {
  active = createPlayerState();
  alternate = createPlayerState();
  mode: SessionMode = { kind: 'attract' };
  get playerCount(): number {
    return this.mode.kind === 'attract' ? 0 : this.mode.count;
  }

  set playerCount(count: number) {
    const players = count & 255;

    this.mode = players === 0 ? { kind: 'attract' } : { kind: 'players', count: players };
  }

  activePlayerOrdinal = 0;
  savedPlayerCountBeforeDemo = 0;
  /** Whole seconds left on the stage clock; the panel shows them as three decimal digits. */
  stageSecondsRemaining = 0;
  stageTimerTickCountdown = 0;
  furthestVariant = 0;
  stageEntryDepth = 0;
  attractCountdown = 0;
  menuStageCharacter = 0;
  menuPlayerMarker = 0;
  menuDeviceMarker = 0;
  constructor(readonly game: GameComponents) {}
  switchPlayerState(): boolean {
    if (this.playerCount === 1 || this.alternate.lives === 0) {
      return false;
    }

    this.activePlayerOrdinal = otherPlayerOrdinal(this.activePlayerOrdinal);
    const incomingProgress = this.alternate.progress;

    [this.active, this.alternate] = [this.alternate, this.active];
    // Original progress is copied to both player records; it is deliberately not a swap.
    this.active.progress = incomingProgress;
    this.alternate.progress = incomingProgress;

    return true;
  }

  initializeEntityHeightLanes(): void {
    let height = 227;

    for (let lane = 3; lane >= 0; lane--) {
      height = (height - 42) & BYTE_MASK;
      this.game.entities.laneBaselines[lane] = height & 255;
    }

    this.game.renderer.baseHeight = 236;
  }

  advanceStageState(): { variant: number } {
    this.active.progress = progressAfterStage(this.active.stageNumber);
    this.active.stageNumber = nextStageNumber(this.active.stageNumber);
    const variant = getLevelDefinition(this.active.variant).nextId;

    this.active.variant = variant & BYTE_MASK;

    if (variant < 8 && variant >= this.furthestVariant) {
      this.furthestVariant = variant & BYTE_MASK;
    }

    return { variant };
  }

  /** Start the next game at `stage`, a content variant that also seeds the displayed stage count. */
  selectStartingStage(stage: number): void {
    for (const player of [this.active, this.alternate]) {
      player.variant = stage & BYTE_MASK;
      player.stageNumber = stage;
    }
  }

  initializeStageSpawnStream(): void {
    if (!this.game.stage.initializeLevel(this.active.variant, this.active.difficulty)) {
      throw new RangeError(
        `Unsupported stage ${String(this.active.variant)} checkpoint ${String(this.active.difficulty)}`,
      );
    }
  }

  tickStageTimeOrDrainStamina(finishTick: () => void): void {
    if (this.playerCount === 0) {
      return;
    }

    if (this.stageTimerTickCountdown === 0) {
      this.stageTimerTickCountdown = TICKS_PER_CLOCK_SECOND;

      if (this.stageSecondsRemaining !== 0) {
        this.stageSecondsRemaining--;
      } else {
        const player = this.game.entities.playerEntitySlot;
        const stamina = requiredAt(this.game.entities.items, player).health;

        if (stamina !== 0 && !(stamina & BYTE_HIGH_BIT)) {
          requiredAt(this.game.entities.items, player).health = (stamina - 1) & 255;
        }
      }
    }

    finishTick();
  }

  initializeStageTimerDigits(markDirty: () => void, drawDigits: () => void): void {
    const { timeLimitSeconds } = getLevelDefinition(this.active.variant);
    // The original keeps the limit's hundreds and tens digits only; the ones digit starts at zero.
    const limit = Math.floor(timeLimitSeconds / SECONDS_PER_TEN) * SECONDS_PER_TEN;
    const penalty = requiredAt(
      DIFFICULTY_TIME_PENALTY_SECONDS,
      this.active.difficulty & DIFFICULTY_WRAP_MASK,
    );

    this.stageSecondsRemaining = limit >= penalty ? limit - penalty : MINIMUM_PENALIZED_SECONDS;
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

      this.active.lives = (this.active.lives - 1) & BYTE_MASK;
      const exhausted = this.active.lives === 0;

      services.redrawLives();

      if (exhausted) {
        services.markTimerTilesDirty();
        await services.enterHighScore();
      }

      this.switchPlayerState();

      if (this.active.lives === 0) {
        return 'attract';
      }
    } else {
      const countdown = this.active.completionCountdown;

      if (stagePhase(countdown) === 'held') {
        if (
          this.game.stage.encounter.scrollGate === 'background-held' &&
          this.game.stage.encounter.finished &&
          this.countNonplayers() === 0
        ) {
          this.active.completionCountdown = STAGE_CLEAR_DELAY_UPDATES;
        }

        return 'continue';
      }

      const step = stepClearCountdown(countdown);

      this.active.completionCountdown = step.countdown;

      if (!step.finished) {
        return 'continue';
      }

      this.active.difficulty = 0;
    }

    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      requiredAt(this.game.entities.items, entity).motionPhase = 0;
    }

    this.game.renderer.rendererResponseCount = 255;
    this.game.renderer.sceneCallbackFlag = (this.game.renderer.sceneCallbackFlag + 1) & BYTE_MASK;
    this.active.completionCountdown = countdownAfterLeavingStage(this.active.completionCountdown);
    services.markTimerTilesDirty();

    return 'restart-stage';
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
