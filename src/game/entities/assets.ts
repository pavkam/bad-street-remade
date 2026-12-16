import { timeoutSteps } from './entry.js';
import type { ActorSpawn } from './entry.js';
import { SpawnBehavior } from '../actors/action.js';
import {
  artworkCells,
  artworkRegionsOverlap,
  ArtworkVariant,
  type AssetVariantDefinition,
  ownerRecordSlot,
  placeVariant,
} from './artwork-rules.js';
import { ActorDirection, BoundaryMode, headingOf } from './motion-rules.js';
import { ENTITY_CAPACITY, PLAYER_SLOT } from './entity-slots.js';

import { requiredAt, requiredNamed } from '../encoding.js';

import type { EntityRoleDefinition } from '../actors/family-tables.js';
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
   * the spawn is reported as not accepted and the level may retry it. It is set when the variant
   * has no twin to try.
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
    private readonly roles: Readonly<Record<EntityKind, EntityRoleDefinition>>,
    private readonly spawns: Readonly<Record<string, ActorSpawn>>,
    private readonly renderer: Pick<SceneRenderer, 'ownerCells' | 'drawPropWithDoubledLines'>,
  ) {}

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

    if (allocation.variant.hangsAbove === undefined) {
      throw new Error('A shared artwork variant hangs a set height above the street line');
    }

    actor.y = this.entities.groundRowOf(allocation.variant);
    actor.poseChanged = true;
    actor.onFloorLine = false;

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

    for (const entity of this.entities.inUse()) {
      if (entity.role !== EntityKind.SpeechBubble) {
        continue;
      }

      this.releaseEntityAssetStorage(entity.slot);
      this.entities.free(entity);
      break;
    }
  }

  /**
   * Where the requested artwork fits beside the artwork held now (`placeVariant`), after a speech
   * bubble has given way. A request denied a place is dropped when its variant has a twin (an
   * ordinary or tall enemy: the spawn that finds both halves taken is skipped) and waits when it has
   * none (the motorcyclist, a prop, a bubble). Measured on the 88 recorded plays: 36 spawns are
   * dropped (a mafioso, granny, fatty or basket baller arriving while a motorcyclist holds the field).
   */
  selectAvailableAssetVariant(requested: AssetVariantDefinition): AssetAvailability {
    this.removeSpeechBubbleOverlapping(requested);
    const { placed } = placeVariant(
      requested,
      Array.from({ length: ENTITY_CAPACITY }, (_, entity) => this.entities.slot(entity)),
    );

    if (placed !== undefined) {
      return { available: true, variant: placed, retryLater: false };
    }

    return {
      available: false,
      variant: requested.twin ?? requested,
      retryLater: requested.twin === undefined,
    };
  }

  resetEntityPool(): void {
    this.actors.clear();

    for (const record of this.renderer.ownerCells) {
      record.savedOwner = undefined;
      record.owner = undefined;
    }

    for (const entity of this.entities.allSlots()) {
      this.entities.free(entity);
      entity.motion.updatesLeft = undefined;
      entity.motion.fraction = 0;
      entity.x = 0;
    }
  }

  initializeEntityActionState(entity: number, behavior: SpawnBehavior): void {
    this.actors.release(entity);

    const actor = this.entities.slot(entity);

    actor.direction = ActorDirection.Right;
    actor.timeout.passed = false;
    actor.shownFrame.updatesLeft = 0;
    actor.shownFrame.justStarted = false;
    actor.selectedPose = undefined;
    actor.poseChanged = false;
    const created = this.actors.create(entity);

    // A new actor starts linked to the player.
    created.linkedTo(this.entities.player);
    created.initializeBehavior(behavior);
  }

  initializeEntityFromDescriptor(
    entity: number,
    preset: string,
    behavior: SpawnBehavior = SpawnBehavior.Default,
  ): SpawnResult {
    const definition = this.spawns[preset];

    if (definition === undefined) {
      throw new RangeError(`Missing spawn preset ${preset}`);
    }

    const role = definition.role;

    const actor = this.entities.slot(entity);

    actor.health = definition.health;

    if (actor.artwork !== undefined) {
      return { initialized: false, accepted: true, entity };
    }

    // The player only ever stands in the first slot (PLAYER_SLOT). Another actor may take that slot
    // while no player lives, so the reverse is not checked.
    if (role === EntityKind.Player && entity !== PLAYER_SLOT) {
      throw new RangeError(
        `The player spawns into the first slot (slot ${String(PLAYER_SLOT)}) only, not slot ${String(entity)}: ${preset}.`,
      );
    }

    const allocation = this.selectAvailableAssetVariant(requiredNamed(this.roles, role).artwork);

    if (!allocation.available) {
      return { initialized: false, accepted: !allocation.retryLater, entity };
    }

    const variant = allocation.variant;

    this.assignAssetVariantStorageOwner(variant, entity);
    actor.spawnPreset = preset;
    actor.role = role;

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
    actor.onFloorLine = false;
    actor.horizontalDelta = 0;
    actor.offscreenSide = undefined;
    actor.boundaryMode = BoundaryMode.Offscreen;
    actor.poseChanged = false;
    actor.selectedPose = undefined;
    actor.motion.updatesLeft = undefined;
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
    const row = this.entities.groundRowOf(variant);

    actor.timeout.stepsLeft =
      definition.timeoutSeconds === undefined ? undefined : timeoutSteps(definition.timeoutSeconds);
    actor.x = x;
    actor.facing = facing;
    actor.seen.facing = facing;
    actor.direction = headingOf(facing);
    actor.y = row;
    actor.seen.groundRow = row;
  }
}
