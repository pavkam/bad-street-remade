import { getLevelDefinition } from '../levels/registry.js';
import { BYTE_HIGH_BIT, BYTE_MASK, requiredAt } from '../encoding.js';
import { ENTITY_CAPACITY, EntityRole, isUnusedEntityRole } from '../game-rules.js';

import type { GameComponents } from '../components.js';
import { NO_SCORE, type Score } from './score-value.js';

// The existing HUD timer stores one decimal digit per cell.
const SECONDS_PER_HUNDRED = 100;
const SECONDS_PER_TEN = 10;
const DECIMAL_BASE = 10;
const DIFFICULTY_TIME_PENALTIES_TENS = [0, 3, 4, 6] as const;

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
  stageTens: number;
  stageOnes: number;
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
    stageTens: 0,
    stageOnes: 0,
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
  timeDigits: number[] = Array.from({ length: 3 }, () => 0);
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

    this.activePlayerOrdinal = (this.activePlayerOrdinal ^ 3) & 255;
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

  advanceStageState(): {
    variant: number;
    displayedDigits: readonly [number, number];
  } {
    let ones = (this.active.stageOnes + 1) & BYTE_MASK;

    this.active.progress = ones & 255;

    if (ones >= 58) {
      ones = 48;
      let tens = (this.active.stageTens + 1) & BYTE_MASK;

      if (tens >= 58) {
        tens = 48;
      }

      this.active.stageTens = tens & 255;
    }

    this.active.stageOnes = ones & 255;
    const variant = getLevelDefinition(this.active.variant).nextId;

    this.active.variant = variant & 255;

    if (variant < 8 && variant >= this.furthestVariant) {
      this.furthestVariant = variant & 255;
    }

    return { variant, displayedDigits: [this.active.stageTens, ones] };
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
      this.stageTimerTickCountdown = 50;
      const remaining =
        requiredAt(this.timeDigits, 0) |
        requiredAt(this.timeDigits, 1) |
        requiredAt(this.timeDigits, 2);

      if (remaining !== 0) {
        for (let digit = 2; digit >= 0; digit--) {
          const next = (requiredAt(this.timeDigits, digit) - 1) & BYTE_MASK;

          this.timeDigits[digit] = next & 255;

          if (!(next & BYTE_HIGH_BIT)) {
            break;
          }

          this.timeDigits[digit] = 9;
        }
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

    this.timeDigits[0] = Math.floor(timeLimitSeconds / SECONDS_PER_HUNDRED);
    this.timeDigits[1] = Math.floor(timeLimitSeconds / SECONDS_PER_TEN) % DECIMAL_BASE;
    this.timeDigits[2] = 0;
    const penalty = requiredAt(DIFFICULTY_TIME_PENALTIES_TENS, this.active.difficulty & 3);
    const oldMiddle = requiredAt(this.timeDigits, 1);
    let middle = (oldMiddle - penalty) & BYTE_MASK;

    if (oldMiddle < penalty) {
      middle = (middle + 10) & BYTE_MASK;
      const tens = (requiredAt(this.timeDigits, 0) - 1) & BYTE_MASK;

      if (tens & BYTE_HIGH_BIT) {
        middle = 3;
      } else {
        this.timeDigits[0] = tens & 255;
      }
    }

    this.timeDigits[1] = middle & 255;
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

      if (countdown & BYTE_HIGH_BIT) {
        if (
          this.game.stage.encounter.scrollGate === 'background-held' &&
          this.game.stage.encounter.finished &&
          this.countNonplayers() === 0
        ) {
          this.active.completionCountdown = 25;
        }

        return 'continue';
      }

      this.active.completionCountdown = (countdown - 1) & BYTE_MASK;

      if (!(this.active.completionCountdown & BYTE_HIGH_BIT)) {
        return 'continue';
      }

      this.active.difficulty = 0;
    }

    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      requiredAt(this.game.entities.items, entity).motionPhase = 0;
    }

    this.game.renderer.rendererResponseCount = 255;
    this.game.renderer.sceneCallbackFlag = (this.game.renderer.sceneCallbackFlag + 1) & BYTE_MASK;
    this.active.completionCountdown = (this.active.completionCountdown + 1) & BYTE_MASK;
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
