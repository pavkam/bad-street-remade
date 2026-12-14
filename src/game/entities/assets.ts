import type { SpawnPreset } from './spawn_presets.js';
import { SpawnBehavior } from '../actors/action.js';
import {
  ALTERNATE_ARTWORK,
  artworkCells,
  artworkRegionsOverlap,
  ArtworkVariant,
  holdsArtwork,
  NO_ARTWORK_VARIANT,
  NO_LANE,
  NO_OWNER,
  SHARED_ARTWORK_VARIANT_COUNT,
} from '../../data/artwork-rules.js';
import { HEIGHT_LANE_COUNT, SCENE_BASE_HEIGHT, STANDING_ROW } from '../../data/entity-rules.js';
import {
  ActionMode,
  ActorDirection,
  BoundaryMode,
  ENTITY_CAPACITY,
  EntityRole,
  Facing,
  FrameState,
  LANE_BAND_HEIGHT,
  MotionPhase,
} from '../game-rules.js';

import { BYTE_MASK, requiredAt } from '../encoding.js';
import { wrapRows } from './coordinates.js';

import type { GameComponents } from '../components.js';
import { EntityKind } from './kinds.js';

interface AssetAvailability {
  available: boolean;
  /** The variant that was granted, or the last one tried when none was free. */
  variant: number;
  /**
   * A denied spawn is dropped from the encounter's schedule unless this is set, in which case
   * the spawn is reported as not accepted and the level may retry it. It is set when the last
   * variant tried was TallLeft or has no alternative.
   */
  retryLater: boolean;
}

interface SpawnResult {
  initialized: boolean;
  accepted: boolean;
  entity: number;
}

/** EntityAssets owns this subsystem's values and operations. */
export class EntityAssets {
  constructor(readonly game: GameComponents) {}
  /**
   * Scan the slots from the last to the first for an actor whose artwork blocks `inputVariant`.
   * A shared variant is blocked by any actor holding shared artwork that overlaps its cells,
   * including its own variant. A direct variant (the player's or a prop's) is blocked only by
   * another actor holding that same variant.
   */
  findEntityUsingAssetVariantOrGroup(inputVariant: number): AssetAvailability {
    const variant = inputVariant & BYTE_MASK;

    this.game.entities.requestedAssetVariant = variant;

    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      const current = this.game.entities.slot(entity).assetVariant;

      if (variant < SHARED_ARTWORK_VARIANT_COUNT) {
        if (current >= SHARED_ARTWORK_VARIANT_COUNT) {
          continue;
        }

        if (artworkRegionsOverlap(current, variant)) {
          return { available: false, variant, retryLater: variant === ArtworkVariant.TallLeft };
        }
      } else if (variant === current) {
        return { available: false, variant, retryLater: false };
      }
    }

    return { available: true, variant, retryLater: false };
  }

  assignAssetVariantStorageOwner(inputVariant: number, owner: number): void {
    for (const { cell, columnOffset } of artworkCells(inputVariant)) {
      requiredAt(this.game.renderer.ownerCells, cell).owner = owner;
      requiredAt(this.game.renderer.ownerCells, cell).offset = columnOffset;
    }
  }

  releaseEntityAssetStorage(entity: number): void {
    const variant = this.game.entities.slot(entity).assetVariant;

    this.game.entities.requestedAssetVariant = variant;
    this.assignAssetVariantStorageOwner(variant, NO_OWNER);
  }

  /** Retain the current artwork allocation before acquiring and configuring its replacement. */
  replaceEntityAssetVariant(entity: number, requested: number): boolean {
    const actor = this.game.entities.slot(entity);

    const previous = actor.assetVariant;

    actor.previousAssetVariant = previous;
    actor.assetVariant = NO_ARTWORK_VARIANT;
    const allocation = this.selectAvailableAssetVariant(requested);

    actor.assetVariant = previous;

    if (!allocation.available) {
      return false;
    }

    this.releaseEntityAssetStorage(entity);
    this.game.entities.requestedAssetVariant = allocation.variant;
    this.assignAssetVariantStorageOwner(allocation.variant, entity);
    actor.assetVariant = allocation.variant;
    const lane = requiredAt(this.game.definitions.variants, allocation.variant).spawnLane;

    actor.y = wrapRows(requiredAt(this.game.entities.laneBaselines, lane) + LANE_BAND_HEIGHT);
    actor.framePhase = 0;
    actor.animationFrame = 0;

    return true;
  }

  /**
   * A speech bubble gives way to any shared artwork that needs its cells. Only the last such
   * slot is cleared, and it is cleared before anyone knows whether the request will succeed.
   */
  removeSpeechBubbleOverlapping(requested: number): void {
    if (
      requested >= SHARED_ARTWORK_VARIANT_COUNT ||
      !artworkRegionsOverlap(requested, ArtworkVariant.UpperBand)
    ) {
      return;
    }

    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      const actor = this.game.entities.slot(entity);

      if (actor.role !== EntityKind.SpeechBubble) {
        continue;
      }

      this.releaseEntityAssetStorage(entity);
      actor.role = EntityRole.Unused;
      actor.assetVariant = NO_ARTWORK_VARIANT;
      break;
    }
  }

  selectAvailableAssetVariant(inputRequested: number): AssetAvailability {
    let requested = inputRequested;

    requested &= BYTE_MASK;
    this.removeSpeechBubbleOverlapping(requested);
    const first = this.findEntityUsingAssetVariantOrGroup(requested);

    if (first.available) {
      return first;
    }

    const alternate = ALTERNATE_ARTWORK[requested];

    if (alternate === undefined) {
      return { available: false, variant: requested, retryLater: true };
    }

    return this.findEntityUsingAssetVariantOrGroup(alternate);
  }

  resetEntityPool(): void {
    this.game.actors.clear();

    for (let cell = 25; cell >= 0; cell--) {
      requiredAt(this.game.renderer.ownerCells, cell).savedOwner = NO_OWNER;
      requiredAt(this.game.renderer.ownerCells, cell).owner = NO_OWNER;
    }

    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      const actor = this.game.entities.slot(entity);

      actor.motionPhase = MotionPhase.Inactive;
      actor.role = EntityRole.Unused;
      actor.assetVariant = NO_ARTWORK_VARIANT;
      actor.xFraction = 0;
      actor.x = 0;
      actor.actionAuxiliary = 0;
      actor.workspaceCell = 0;
      actor.actionCounter = 1;
    }

    this.game.entities.playerEntitySlot = 0;
  }

  initializeEntityActionState(entity: number, behavior: SpawnBehavior): void {
    this.game.actors.release(entity);

    const actor = this.game.entities.slot(entity);

    actor.direction = ActorDirection.Right;
    actor.actionMode = ActionMode.Interruptible;
    actor.timeoutTrigger = 0;
    actor.frameDuration = 0;
    actor.frameSelector = FrameState.Uninitialized;
    actor.framePhase = 255;
    const native = this.game.actors.create(entity);

    native.initializeBehavior(behavior);
  }

  initializeEntityFromDescriptor(
    entity: number,
    preset: SpawnPreset,
    behavior: SpawnBehavior = SpawnBehavior.Default,
  ): SpawnResult {
    const definition = this.game.definitions.spawns[preset];

    if (definition === undefined) {
      throw new RangeError(`Missing spawn preset ${String(preset)}`);
    }

    const role = definition.role;

    const actor = this.game.entities.slot(entity);

    actor.health = definition.health;

    if (holdsArtwork(actor.assetVariant)) {
      return { initialized: false, accepted: true, entity };
    }

    const allocation = this.selectAvailableAssetVariant(
      requiredAt(this.game.definitions.roles, role).assetVariant,
    );

    if (!allocation.available) {
      return { initialized: false, accepted: !allocation.retryLater, entity };
    }

    const variant = allocation.variant;

    this.assignAssetVariantStorageOwner(variant, entity);
    actor.descriptorKind = preset;
    actor.role = role;

    if (role === EntityKind.Player) {
      this.game.entities.playerEntitySlot = entity;
    }

    actor.linkedSlot = this.game.entities.playerEntitySlot;
    actor.assetVariant = variant;
    actor.previousAssetVariant = variant;

    if (variant === ArtworkVariant.Prop) {
      this.game.renderer.rendererControl = 255;
    }

    actor.animationFrame = 0;
    actor.workspaceCell = 0;
    actor.horizontalDelta = 0;
    actor.boundaryState = 0;
    actor.boundaryMode = BoundaryMode.Offscreen;
    actor.actionLockTicks = 1;
    actor.framePhase = 1;
    actor.renderMode = 4;
    actor.frameSelector = FrameState.Uninitialized;
    actor.motionPhase = MotionPhase.Inactive;
    actor.targetSlot = 255;

    if (variant !== ArtworkVariant.Prop && variant !== ArtworkVariant.UpperBand) {
      actor.actionLockTicks = 0;
    }

    this.initializeEntityActionState(entity, behavior);
    actor.timeout = definition.timeoutSteps ?? null;
    actor.x = definition.entry.sceneX;
    actor.facing = definition.entry.facing;
    actor.geometryFacing = definition.entry.facing;
    actor.direction =
      definition.entry.facing === Facing.Left ? ActorDirection.Left : ActorDirection.Right;
    const lane = requiredAt(this.game.definitions.variants, variant).heightLane;
    let height = SCENE_BASE_HEIGHT;

    if (lane !== NO_LANE) {
      // Lane 0 is the highest lane, the last one stands on the row itself.
      height = STANDING_ROW - (HEIGHT_LANE_COUNT - 1 - lane) * LANE_BAND_HEIGHT;
    }

    actor.y = height;
    actor.initialYOrYCopy = height;

    return { initialized: true, accepted: true, entity };
  }
}
