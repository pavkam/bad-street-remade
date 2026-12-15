import { timeoutSteps } from './entry.js';
import type { ActorSpawn } from './entry.js';
import { ActionMode, SpawnBehavior } from '../actors/action.js';
import {
  artworkCells,
  artworkRegionsOverlap,
  ArtworkVariant,
  type AssetVariantDefinition,
  ownerRecordSlot,
} from './artwork-rules.js';
import { ActorDirection, BoundaryMode, Facing, FramePhase, MotionPhase } from './motion-rules.js';
import { ENTITY_CAPACITY, EntityRole } from './entity-slots.js';

import { requiredAt } from '../encoding.js';

import type { EntityRoleDefinition } from '../actors/families.js';
import type { ActorRoster } from '../actors/registry.js';
import type { SceneRenderer } from '../rendering/scene/renderer.js';
import type { Entity, EntityPool } from './pool.js';
import { EntityKind } from './kinds.js';

interface AssetAvailability {
  available: boolean;
  /** The variant that was granted, or the last one tried when none was free. */
  variant: AssetVariantDefinition;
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
  findEntityUsingAssetVariantOrGroup(variant: AssetVariantDefinition): AssetAvailability {
    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      const current = this.entities.slot(entity).artwork;

      if (variant.shared) {
        if (current?.shared !== true) {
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

  assignAssetVariantStorageOwner(variant: AssetVariantDefinition, owner: number | undefined): void {
    for (const { cell } of artworkCells(variant)) {
      const slot = ownerRecordSlot(cell);

      if (slot !== undefined) {
        requiredAt(this.renderer.ownerCells, slot).owner = owner;
      }
    }
  }

  releaseEntityAssetStorage(entity: number): void {
    const variant = this.entities.slot(entity).artwork;

    if (variant === undefined) {
      throw new RangeError('The slot holds no artwork');
    }

    this.assignAssetVariantStorageOwner(variant, undefined);
  }

  /** Retain the current artwork allocation before acquiring and configuring its replacement. */
  replaceEntityAssetVariant(
    entity: number,
    requested: AssetVariantDefinition | undefined,
  ): boolean {
    if (requested === undefined) {
      throw new RangeError('No artwork was requested');
    }

    const actor = this.entities.slot(entity);
    const previous = actor.artwork;

    actor.previousArtwork = previous;
    actor.artwork = undefined;
    const allocation = this.selectAvailableAssetVariant(requested);

    actor.artwork = previous;

    if (!allocation.available) {
      return false;
    }

    this.releaseEntityAssetStorage(entity);
    this.assignAssetVariantStorageOwner(allocation.variant, entity);
    actor.artwork = allocation.variant;
    const lane = allocation.variant.spawnLane;

    if (lane === undefined) {
      throw new Error('A shared artwork variant has a lane');
    }

    actor.y = this.entities.laneGroundRow(lane);
    actor.framePhase = FramePhase.Pending;
    actor.animationFrame = 0;

    return true;
  }

  /**
   * A speech bubble gives way to any shared artwork that needs its cells. Only the last such
   * slot is cleared, and it is cleared before anyone knows whether the request will succeed.
   */
  removeSpeechBubbleOverlapping(requested: AssetVariantDefinition): void {
    if (!requested.shared || !artworkRegionsOverlap(requested, ArtworkVariant.UpperBand)) {
      return;
    }

    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      const actor = this.entities.slot(entity);

      if (actor.role !== EntityKind.SpeechBubble) {
        continue;
      }

      this.releaseEntityAssetStorage(entity);
      actor.role = EntityRole.Unused;
      actor.artwork = undefined;
      break;
    }
  }

  selectAvailableAssetVariant(requested: AssetVariantDefinition): AssetAvailability {
    this.removeSpeechBubbleOverlapping(requested);
    const first = this.findEntityUsingAssetVariantOrGroup(requested);

    if (first.available) {
      return first;
    }

    const alternate = requested.twin;

    if (alternate === undefined) {
      return { available: false, variant: requested, retryLater: true };
    }

    return this.findEntityUsingAssetVariantOrGroup(alternate);
  }

  resetEntityPool(): void {
    this.actors.clear();

    for (const record of this.renderer.ownerCells) {
      record.savedOwner = undefined;
      record.owner = undefined;
    }

    for (let entity = ENTITY_CAPACITY - 1; entity >= 0; entity--) {
      const actor = this.entities.slot(entity);

      actor.motionPhase = MotionPhase.Inactive;
      actor.role = EntityRole.Unused;
      actor.artwork = undefined;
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
    actor.frameStarted = false;
    actor.selectedPose = undefined;
    actor.framePhase = FramePhase.Unused;
    const created = this.actors.create(entity);

    created.initializeBehavior(behavior);
  }

  initializeEntityFromDescriptor(
    entity: number,
    preset: number,
    behavior: SpawnBehavior = SpawnBehavior.Default,
  ): SpawnResult {
    const definition = this.spawns[preset];

    if (definition === undefined) {
      throw new RangeError(`Missing spawn preset ${String(preset)}`);
    }

    const role = definition.role;

    const actor = this.entities.slot(entity);

    actor.health = definition.health;

    if (actor.artwork !== undefined) {
      return { initialized: false, accepted: true, entity };
    }

    const allocation = this.selectAvailableAssetVariant(requiredAt(this.roles, role).artwork);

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

    this.entities.linkTo(actor, this.entities.slot(this.entities.playerEntitySlot));
    actor.artwork = variant;
    actor.previousArtwork = variant;

    if (variant === ArtworkVariant.Prop) {
      this.renderer.drawPropWithDoubledLines();
    }

    this.resetMotionAndFrames(actor, variant);
    this.initializeEntityActionState(entity, behavior);
    this.placeAtEntry(actor, definition, variant);

    return { initialized: true, accepted: true, entity };
  }

  /** A new actor starts still, undrawn and without a target; props and bubbles act at once. */
  private resetMotionAndFrames(actor: Entity, variant: AssetVariantDefinition): void {
    actor.animationFrame = 0;
    actor.horizontalDelta = 0;
    actor.boundaryState = 'unset';
    actor.boundaryMode = BoundaryMode.Offscreen;
    actor.framePhase = FramePhase.Resolved;
    actor.selectedPose = undefined;
    actor.motionPhase = MotionPhase.Inactive;
    actor.target = undefined;
    actor.actionLockTicks =
      variant === ArtworkVariant.Prop || variant === ArtworkVariant.UpperBand ? 1 : 0;
  }

  /** Puts the actor at its entry point, facing the way it walks in, on the row of its lane. */
  private placeAtEntry(
    actor: Entity,
    definition: ActorSpawn,
    variant: AssetVariantDefinition,
  ): void {
    const { x, facing } = definition.entry;
    const row = this.entities.spawnRow(variant.heightLane);

    actor.timeout =
      definition.timeoutSeconds === undefined ? null : timeoutSteps(definition.timeoutSeconds);
    actor.x = x;
    actor.facing = facing;
    actor.geometryFacing = facing;
    actor.direction = facing === Facing.Left ? ActorDirection.Left : ActorDirection.Right;
    actor.y = row;
    actor.groundRow = row;
  }
}
