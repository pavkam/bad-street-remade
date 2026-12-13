import {
  ASSET_COLUMN_OFFSETS,
  ASSET_CONFLICT_MASKS,
  ASSET_FALLBACK_VARIANTS,
  HEIGHT_LANE_OFFSETS,
} from '../../data/entity-rules.js';
import { COMMAND_ACTIONS } from '../../data/command-actions.js';
import { ACTION_SCRIPTS } from '../../data/action-scripts.js';
import {
  ActionMode,
  CallbackStatus,
  ENTITY_CAPACITY,
  EntityRole,
  Facing,
  FrameState,
  MotionPhase,
} from '../game-rules.js';

import { BYTE_HIGH_BIT, BYTE_MASK, requiredAt } from '../encoding.js';

import type { GameComponents } from '../components.js';
import { EntityKind } from './kinds.js';

export interface AssetAvailability {
  available: boolean;
  variant: number;
  negativeBlock: boolean;
}
export interface SpawnResult {
  initialized: boolean;
  accepted: boolean;
  entity: number;
}
/** EntityAssets owns this subsystem's values and operations. */
export class EntityAssets {
  constructor(readonly game: GameComponents) {}
  findEntityUsingAssetVariantOrGroup(inputVariant: number): AssetAvailability {
    let variant = inputVariant;

    variant &= BYTE_MASK;
    this.game.entities.requestedAssetVariant = variant & 255;

    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      const current = requiredAt(this.game.entities.items, entity).assetVariant;

      if (variant < 8) {
        if (current >= 8) {
          continue;
        }

        const overlap =
          requiredAt(ASSET_CONFLICT_MASKS, current) &
          requiredAt(this.game.definitions.variants, variant).storageMask;

        if (overlap) {
          return { available: false, variant, negativeBlock: Boolean(overlap & BYTE_HIGH_BIT) };
        }
      } else if (variant === current) {
        return { available: false, variant, negativeBlock: false };
      }
    }

    return { available: true, variant, negativeBlock: false };
  }

  assignAssetVariantStorageOwner(inputVariant: number, owner: number): void {
    let variant = inputVariant;

    variant &= BYTE_MASK;
    let first = requiredAt(this.game.definitions.variants, variant).firstCell;
    const rows = requiredAt(this.game.definitions.variants, variant).rows || 256;

    for (let row = 0; row < rows; row++) {
      let cell = first;
      const columns = requiredAt(this.game.definitions.variants, variant).columns || 256;

      for (let column = 0; column < columns; column++) {
        requiredAt(this.game.renderer.ownerCells, cell).owner = owner & 255;
        requiredAt(this.game.renderer.ownerCells, cell).offset = requiredAt(
          ASSET_COLUMN_OFFSETS,
          column & BYTE_MASK,
        );
        cell = (cell + 1) & BYTE_MASK;
      }

      first = (first + requiredAt(this.game.definitions.variants, variant).cellStride) & BYTE_MASK;
    }

    this.game.renderer.workspace.assetColumns = first & 255;
    this.game.renderer.workspace.assetRow = 0;
    this.game.renderer.workspace.assetColumn = 0;
  }

  releaseEntityAssetStorage(entity: number): void {
    this.game.renderer.workspace.temporaryValues[0] = 255;
    const variant = requiredAt(this.game.entities.items, entity).assetVariant;

    this.game.entities.requestedAssetVariant = variant & 255;
    this.assignAssetVariantStorageOwner(variant, 255);
  }

  /** Action 68: retain the interrupted variant, then acquire and configure its replacement. */
  replaceEntityAssetVariant(entity: number, requested: number): boolean {
    const actor = requiredAt(this.game.entities.items, entity);

    const previous = actor.assetVariant;

    actor.previousAssetVariant = previous & 255;
    actor.assetVariant = 255;
    const allocation = this.selectAvailableAssetVariant(requested);

    actor.assetVariant = previous & 255;

    if (!allocation.available) {
      return false;
    }

    this.releaseEntityAssetStorage(entity);
    this.game.entities.requestedAssetVariant = allocation.variant & 255;
    this.game.renderer.workspace.temporaryValues[0] = entity & 255;
    this.assignAssetVariantStorageOwner(allocation.variant, entity);
    this.game.assetActions.configureEntityAssetAndActions(allocation.variant, actor.role);
    actor.assetVariant = allocation.variant & 255;
    const lane = requiredAt(this.game.definitions.variants, allocation.variant).spawnLane;

    actor.y = (requiredAt(this.game.entities.laneBaselines, lane) + 42) & 255;
    actor.framePhase = 0;
    actor.animationFrame = 0;

    return true;
  }

  removeConflictingRoleThirteenEntity(requested: number): void {
    if (requested >= 3 && (requested < 6 || requested >= 8)) {
      return;
    }

    const savedOwner = requiredAt(this.game.renderer.workspace.temporaryValues, 0);

    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      const actor = requiredAt(this.game.entities.items, entity);

      if (actor.role !== 13) {
        continue;
      }

      this.releaseEntityAssetStorage(entity);
      actor.role = EntityRole.Unused;
      actor.assetVariant = 255;
      break;
    }

    this.game.renderer.workspace.temporaryValues[0] = savedOwner & 255;
  }

  selectAvailableAssetVariant(inputRequested: number): AssetAvailability {
    let requested = inputRequested;

    requested &= BYTE_MASK;
    this.removeConflictingRoleThirteenEntity(requested);
    const first = this.findEntityUsingAssetVariantOrGroup(requested);

    if (first.available) {
      return first;
    }

    const fallback = requiredAt(ASSET_FALLBACK_VARIANTS, requested);

    if (fallback & BYTE_HIGH_BIT) {
      return { available: false, variant: requested, negativeBlock: true };
    }

    return this.findEntityUsingAssetVariantOrGroup(fallback);
  }

  resetEntityPool(): void {
    this.game.actors.clear();

    for (let cell = 25; cell >= 0; cell--) {
      requiredAt(this.game.renderer.ownerCells, cell).savedOwner = 255;
      requiredAt(this.game.renderer.ownerCells, cell).owner = 255;
    }

    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      const actor = requiredAt(this.game.entities.items, entity);

      actor.motionPhase = MotionPhase.Inactive;
      actor.role = EntityRole.Unused;
      actor.assetVariant = 255;
      actor.xFraction = 0;
      actor.x = 0;
      actor.actionAuxiliary = 0;
      actor.workspaceCell = 0;
      actor.actionCounter = 1;
    }

    this.game.entities.playerEntitySlot = 0;
  }

  initializeEntityActionState(entity: number, actionSet: number): void {
    this.game.actors.release(entity);
    const actions = requiredAt(COMMAND_ACTIONS, actionSet);

    const actor = requiredAt(this.game.entities.items, entity);

    actor.commandActions = actions;

    actor.direction = 0;
    actor.scriptCursor = null;
    actor.scriptFlags = 0;
    actor.actionMode = ActionMode.Interruptible;
    actor.commandInterrupt = 0;
    actor.timeoutTrigger = 0;
    actor.frameDuration = 0;
    actor.frameSelector = FrameState.Uninitialized;
    actor.framePhase = 255;
    actor.callbackFlagA = CallbackStatus.Disabled;
    actor.callbackFlagB = CallbackStatus.Disabled;
    actor.pendingCommand = 127;
    const command = actor.baseCommand;

    actor.previousCommand = command & 255;
    actor.aiCommand = command & 255;
    const action = this.game.commands.actionForCommand(entity, command);

    actor.scriptCursor = requiredAt(ACTION_SCRIPTS, action & 127);
  }

  initializeEntityFromDescriptor(
    entity: number,
    inputDescriptor: number,
    inputInitialCommand: number,
  ): SpawnResult {
    let descriptor = inputDescriptor;
    let initialCommand = inputInitialCommand;

    descriptor &= BYTE_MASK;
    initialCommand &= BYTE_MASK;

    this.game.renderer.workspace.temporaryValues[0] = entity & 255;
    this.game.renderer.workspace.tileCursor = (descriptor | (initialCommand << 8)) & 65535;
    const definition = requiredAt(
      this.game.definitions.descriptors,
      ((descriptor * 4) & BYTE_MASK) / 4,
    );
    const role = definition.role;

    this.game.renderer.workspace.temporaryValues[1] = role & 255;
    const actor = requiredAt(this.game.entities.items, entity);

    actor.health = definition.health & 255;

    if (!(actor.assetVariant & BYTE_HIGH_BIT)) {
      return { initialized: false, accepted: true, entity };
    }

    const allocation = this.selectAvailableAssetVariant(
      requiredAt(this.game.definitions.roles, role).assetVariant,
    );

    if (!allocation.available) {
      return { initialized: false, accepted: !allocation.negativeBlock, entity };
    }

    const variant = allocation.variant;

    this.assignAssetVariantStorageOwner(variant, entity);
    actor.descriptorKind = descriptor & 255;
    actor.role = role & 255;

    if (role === EntityKind.Player) {
      this.game.entities.playerEntitySlot = entity & 255;
    }

    actor.linkedSlot = this.game.entities.playerEntitySlot & 255;
    actor.baseCommand = initialCommand & 255;
    actor.assetVariant = variant & 255;
    actor.previousAssetVariant = variant & 255;

    if (variant === 9) {
      this.game.renderer.rendererControl = 255;
    }

    this.game.assetActions.configureEntityAssetAndActions(variant, role);
    actor.animationFrame = 0;
    actor.commandRefresh = 0;
    actor.workspaceCell = 0;
    actor.horizontalDelta = 0;
    actor.boundaryState = 0;
    actor.callbackMode = 1;
    actor.actionLockTicks = 1;
    actor.framePhase = 1;
    actor.renderMode = 4;
    actor.frameSelector = FrameState.Uninitialized;
    actor.motionPhase = MotionPhase.Inactive;
    actor.targetSlot = 255;

    if (variant !== 9 && variant !== 2) {
      actor.actionLockTicks = 0;
    }

    this.initializeEntityActionState(entity, definition.actionSet);
    actor.timeout = definition.baseCommand & 255;
    const startingX = definition.startingX;
    const doubled = startingX * 2;

    actor.x = doubled & 65535;
    const mirrored = startingX >= 80 && startingX < 195;

    actor.facing = mirrored ? Facing.Left : Facing.Right;
    actor.geometryFacing = mirrored ? Facing.Left : Facing.Right;
    actor.direction = (mirrored ? 255 : 0) & 255;
    const lane = requiredAt(this.game.definitions.variants, variant).heightLane;
    let height = 236;

    if (!(lane & BYTE_HIGH_BIT)) {
      const offset = requiredAt(HEIGHT_LANE_OFFSETS, lane);

      if (offset <= 227) {
        height = 227 - offset;
      }
    }

    actor.y = height & 255;
    actor.initialYOrYCopy = height & 255;

    return { initialized: true, accepted: true, entity };
  }
}
