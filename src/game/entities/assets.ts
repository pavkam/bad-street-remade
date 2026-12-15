import type { ActorSpawn } from './entry.js';
import type { SpawnPreset } from './spawn-presets.js';
import { ActionMode, SpawnBehavior } from '../actors/action.js';
import {
  ALTERNATE_ARTWORK,
  artworkCells,
  artworkRegionsOverlap,
  ArtworkVariant,
  type AssetVariantDefinition,
  holdsArtwork,
  NO_ARTWORK_VARIANT,
  NO_LANE,
  NO_OWNER,
  SHARED_ARTWORK_VARIANT_COUNT,
} from './artwork-rules.js';
import {
  HEIGHT_LANE_COUNT,
  LANE_BAND_HEIGHT,
  ownerRecordSlot,
  SCENE_BASE_HEIGHT,
  STANDING_ROW,
} from './entity-rules.js';
import {
  ActorDirection,
  BoundaryMode,
  Facing,
  FramePhase,
  FrameState,
  MotionPhase,
} from './motion-rules.js';
import { ENTITY_CAPACITY, EntityRole } from './entity-slots.js';

import { BYTE_MASK, requiredAt } from '../encoding.js';
import { wrapRows } from './coordinates.js';

import type { EntityRoleDefinition } from '../actors/families.js';
import type { ActorRoster } from '../actors/registry.js';
import type { SceneRenderer } from '../rendering/scene/renderer.js';
import type { EntityPool } from './pool.js';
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

/** Hands out the sprite artwork variants, spawns actors into free slots and releases them. */
export class EntityAssets {
  constructor(
    private readonly entities: EntityPool,
    private readonly actors: ActorRoster,
    private readonly variants: readonly AssetVariantDefinition[],
    private readonly roles: readonly EntityRoleDefinition[],
    private readonly spawns: Readonly<Record<number, ActorSpawn>>,
    private readonly renderer: Pick<SceneRenderer, 'ownerCells' | 'drawPropWithDoubledLines'>,
  ) {}

  /**
   * Scan the slots from the last to the first for an actor whose artwork blocks `inputVariant`.
   * A shared variant is blocked by any actor holding shared artwork that overlaps its cells,
   * including its own variant. A direct variant (the player's or a prop's) is blocked only by
   * another actor holding that same variant.
   */
  findEntityUsingAssetVariantOrGroup(inputVariant: number): AssetAvailability {
    const variant = inputVariant & BYTE_MASK;

    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      const current = this.entities.slot(entity).assetVariant;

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
    for (const { cell } of artworkCells(inputVariant)) {
      const slot = ownerRecordSlot(cell);

      if (slot !== undefined) {
        requiredAt(this.renderer.ownerCells, slot).owner = owner;
      }
    }
  }

  releaseEntityAssetStorage(entity: number): void {
    const variant = this.entities.slot(entity).assetVariant;

    this.assignAssetVariantStorageOwner(variant, NO_OWNER);
  }

  /** Retain the current artwork allocation before acquiring and configuring its replacement. */
  replaceEntityAssetVariant(entity: number, requested: number): boolean {
    const actor = this.entities.slot(entity);

    const previous = actor.assetVariant;

    actor.previousAssetVariant = previous;
    actor.assetVariant = NO_ARTWORK_VARIANT;
    const allocation = this.selectAvailableAssetVariant(requested);

    actor.assetVariant = previous;

    if (!allocation.available) {
      return false;
    }

    this.releaseEntityAssetStorage(entity);
    this.assignAssetVariantStorageOwner(allocation.variant, entity);
    actor.assetVariant = allocation.variant;
    const lane = requiredAt(this.variants, allocation.variant).spawnLane;

    actor.y = wrapRows(requiredAt(this.entities.laneBaselines, lane) + LANE_BAND_HEIGHT);
    actor.framePhase = FramePhase.Pending;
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
      const actor = this.entities.slot(entity);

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
    this.actors.clear();

    for (const record of this.renderer.ownerCells) {
      record.savedOwner = NO_OWNER;
      record.owner = NO_OWNER;
    }

    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      const actor = this.entities.slot(entity);

      actor.motionPhase = MotionPhase.Inactive;
      actor.role = EntityRole.Unused;
      actor.assetVariant = NO_ARTWORK_VARIANT;
      actor.xFraction = 0;
      actor.x = 0;
    }

    this.entities.playerEntitySlot = 0;
  }

  initializeEntityActionState(entity: number, behavior: SpawnBehavior): void {
    this.actors.release(entity);

    const actor = this.entities.slot(entity);

    actor.direction = ActorDirection.Right;
    actor.actionMode = ActionMode.Interruptible;
    actor.timeoutTrigger = 0;
    actor.frameDuration = 0;
    actor.frameSelector = FrameState.Uninitialized;
    actor.framePhase = FramePhase.Unused;
    const created = this.actors.create(entity);

    created.initializeBehavior(behavior);
  }

  initializeEntityFromDescriptor(
    entity: number,
    preset: SpawnPreset,
    behavior: SpawnBehavior = SpawnBehavior.Default,
  ): SpawnResult {
    const definition = this.spawns[preset];

    if (definition === undefined) {
      throw new RangeError(`Missing spawn preset ${String(preset)}`);
    }

    const role = definition.role;

    const actor = this.entities.slot(entity);

    actor.health = definition.health;

    if (holdsArtwork(actor.assetVariant)) {
      return { initialized: false, accepted: true, entity };
    }

    const allocation = this.selectAvailableAssetVariant(requiredAt(this.roles, role).assetVariant);

    if (!allocation.available) {
      return { initialized: false, accepted: !allocation.retryLater, entity };
    }

    const variant = allocation.variant;

    this.assignAssetVariantStorageOwner(variant, entity);
    actor.spawnPreset = preset;
    actor.role = role;

    if (role === EntityKind.Player) {
      this.entities.playerEntitySlot = entity;
    }

    actor.linkedSlot = this.entities.playerEntitySlot;
    actor.assetVariant = variant;
    actor.previousAssetVariant = variant;

    if (variant === ArtworkVariant.Prop) {
      this.renderer.drawPropWithDoubledLines();
    }

    actor.animationFrame = 0;
    actor.horizontalDelta = 0;
    actor.boundaryState = 'unset';
    actor.boundaryMode = BoundaryMode.Offscreen;
    actor.actionLockTicks = 1;
    actor.framePhase = FramePhase.Resolved;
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
    const lane = requiredAt(this.variants, variant).heightLane;
    let height = SCENE_BASE_HEIGHT;

    if (lane !== NO_LANE) {
      // Lane 0 is the highest lane, the last one stands on the row itself.
      height = STANDING_ROW - (HEIGHT_LANE_COUNT - 1 - lane) * LANE_BAND_HEIGHT;
    }

    actor.y = height;
    actor.groundRow = height;

    return { initialized: true, accepted: true, entity };
  }
}
