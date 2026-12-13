import type { EntityRole } from '../game-rules.js';
import { EntityKind } from './kinds.js';
import {
  ActionMode,
  DISABLED_ENTITY_TIMEOUT,
  ENTITY_CAPACITY,
  ENTITY_TIMEOUT_PRESCALER,
  Facing,
  isUnusedEntityRole,
  MAX_SHARED_ASSET_OWNERS,
  SHARED_ASSET_VARIANT_COUNT,
} from '../game-rules.js';
import { BYTE_HIGH_BIT, BYTE_MASK, LOW_NIBBLE_MASK, requiredAt } from '../encoding.js';

import type { GameComponents } from '../components.js';

export type SlotSearch =
  | {
      found: true;
      slot: number;
      status: number;
    }
  | {
      found: false;
    };
export type SpawnCapacity =
  | {
      available: true;
      slot: number;
      occupiedAssets: number;
    }
  | {
      available: false;
      occupiedAssets: number;
    };
/** EntityPool owns this subsystem's values and operations. */
/** Composite Entity state; original encodings are decoded at the format boundary. */
export interface Entity {
  side: number;
  role: EntityKind | typeof EntityRole.Unused;
  timeout: number;
  timeoutTrigger: number;
  health: number;
  direction: number;
  horizontalDelta: number;
  actionMode: ActionMode;
  x: number;
  y: number;
  facing: Facing;
  initialYOrYCopy: number;
  assetVariant: number;
  animationFrame: number;
  descriptorKind: number;
  xFraction: number;
  projectedX: number;
  geometryFrame: number;
  geometryFacing: Facing;
  renderedFrame: number;
  linkedSlot: number;
  linkedState: number;
  actionLockTicks: number;
  targetSlot: number;
  boundaryMode: number;
  boundaryState: number;
  motionPhase: number;
  movingLeft: boolean;
  motionRate: number;
  frameSelector: number;
  framePhase: number;
  frameDuration: number;
  frameDurationCopy: number;
  actionAuxiliary: number;
  renderMode: number;
  workspaceCell: number;
  actionParameter: number;
  actionCounter: number;
  previousAssetVariant: number;
  interactionDescriptor: number;
  linkedAnchorDelta: number;
  linkedAnchorX: number;
  callbackParameter: number;
  retainedAssetVariant: number;
  heightSnapshot: number;
}
export class EntityPool {
  boundaryMeasurement = 0;
  items: Entity[] = Array.from({ length: 5 }, () => ({
    side: 0,
    role: EntityKind.Player,
    timeout: 0,
    timeoutTrigger: 0,
    health: 0,
    direction: 0,
    horizontalDelta: 0,
    actionMode: ActionMode.Interruptible,
    x: 0,
    y: 0,
    facing: Facing.Right,
    initialYOrYCopy: 0,
    assetVariant: 0,
    animationFrame: 0,
    descriptorKind: 0,
    xFraction: 0,
    projectedX: 0,
    geometryFrame: 0,
    geometryFacing: Facing.Right,
    renderedFrame: 0,
    linkedSlot: 0,
    linkedState: 0,
    actionLockTicks: 0,
    targetSlot: 0,
    boundaryMode: 0,
    boundaryState: 0,
    motionPhase: 0,
    movingLeft: false,
    motionRate: 0,
    frameSelector: 0,
    framePhase: 0,
    frameDuration: 0,
    frameDurationCopy: 0,
    actionAuxiliary: 0,
    renderMode: 0,
    workspaceCell: 0,
    actionParameter: 0,
    actionCounter: 0,
    previousAssetVariant: 0,
    interactionDescriptor: 0,
    linkedAnchorDelta: 0,
    linkedAnchorX: 0,
    callbackParameter: 0,
    retainedAssetVariant: 0,
    heightSnapshot: 0,
  }));

  currentEntitySlot = 0;
  playerEntitySlot = 0;
  timeoutPrescaler = 0;
  jumpMomentum = 0;
  linkedCommandBypass = 0;
  laneBaselines: number[] = Array.from({ length: 4 }, () => 0);

  framesPending = 0;
  requestedAssetVariant = 0;
  interactionNear = 0;
  interactionFar = 0;
  playerAnchorCorrection = 0;
  verticalPhase = 0;
  rewardThreshold = 0;
  facingSnapshot = Facing.Right;
  recovery = { x: 0, ticksRemaining: 0 };
  constructor(readonly game: GameComponents) {}
  /** A negative role marks a free slot. The original search includes slot zero. */
  findFreeEntitySlot(): SlotSearch {
    for (let slot = ENTITY_CAPACITY - 1; slot >= 0; slot--) {
      const status = requiredAt(this.items, slot).role;

      if (status & BYTE_HIGH_BIT) {
        return { found: true, slot, status };
      }
    }

    return { found: false };
  }

  findFreeAuxiliarySlotDescending(start: number): SlotSearch {
    let slot = Math.min(start, this.game.background.columns.length - 1);

    for (;;) {
      const status = requiredAt(this.game.background.columns, slot).status;

      if (status & BYTE_HIGH_BIT) {
        return { found: true, slot, status };
      }

      slot = (slot - 1) & BYTE_MASK;

      if (slot & BYTE_HIGH_BIT) {
        return { found: false };
      }
    }
  }

  /** Decrement inactive-opponent timeouts every sixteenth pass; FF is disabled. */
  advanceEntityTimeouts(): void {
    this.timeoutPrescaler = (this.timeoutPrescaler - 1) & BYTE_MASK;

    if (this.timeoutPrescaler !== 0) {
      return;
    }

    this.timeoutPrescaler = ENTITY_TIMEOUT_PRESCALER & 255;

    for (let slot = ENTITY_CAPACITY - 1; slot >= 0; slot--) {
      if (isUnusedEntityRole(requiredAt(this.items, slot).role) || slot === this.playerEntitySlot) {
        continue;
      }

      const timeout = requiredAt(this.items, slot).timeout;

      if (timeout === DISABLED_ENTITY_TIMEOUT) {
        continue;
      }

      const remaining = (timeout - 1) & BYTE_MASK;

      requiredAt(this.items, slot).timeout = remaining & 255;

      if (remaining === 0) {
        requiredAt(this.items, slot).timeoutTrigger = 1;
      }
    }
  }

  countActiveNonplayerEntities(): number {
    let count = 0;

    for (let slot = ENTITY_CAPACITY - 1; slot >= 0; slot--) {
      if (
        !isUnusedEntityRole(requiredAt(this.items, slot).role) &&
        slot !== this.playerEntitySlot
      ) {
        count++;
      }
    }

    return count;
  }

  countActiveEntitiesAndKindMatches(kind: number): {
    active: number;
    matching: number;
  } {
    this.game.renderer.workspace.tileCursor =
      (this.game.renderer.workspace.tileCursor & 65280) | (kind & 255);
    let active = 0;
    let matching = 0;

    for (let slot = ENTITY_CAPACITY - 1; slot >= 0; slot--) {
      if (isUnusedEntityRole(requiredAt(this.items, slot).role) || slot === this.playerEntitySlot) {
        continue;
      }

      active++;

      if (requiredAt(this.items, slot).descriptorKind === (kind & BYTE_MASK)) {
        matching++;
      }
    }

    this.game.renderer.workspace.cursorCopy = (active & 255) | ((matching & 255) << 8);

    return { active, matching };
  }

  checkSpawnCapacityAndFindSlot(): SpawnCapacity {
    let occupiedAssets = 0;

    for (let slot = ENTITY_CAPACITY - 1; slot >= 0; slot--) {
      if (requiredAt(this.items, slot).assetVariant < SHARED_ASSET_VARIANT_COUNT) {
        occupiedAssets++;
      }
    }

    if (occupiedAssets >= MAX_SHARED_ASSET_OWNERS) {
      return { available: false, occupiedAssets };
    }

    for (let slot = 0; slot < ENTITY_CAPACITY; slot++) {
      if (isUnusedEntityRole(requiredAt(this.items, slot).role)) {
        return { available: true, slot, occupiedAssets };
      }
    }

    return { available: false, occupiedAssets };
  }

  classifyDirectionConflict(controls: number): {
    value: number;
    conflicting: boolean;
  } {
    const value = requiredAt(this.game.input.directionConflicts, controls & LOW_NIBBLE_MASK);

    return { value, conflicting: value !== 0 };
  }
}
