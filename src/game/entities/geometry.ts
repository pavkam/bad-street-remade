import { ActionMode, type Impact } from '../actors/action.js';
import { ArtworkVariant, type AssetVariantDefinition, NO_LANE } from './artwork-rules.js';
import { type PoseGeometry, UNINITIALIZED_POSE_GEOMETRY } from '../actors/sheets.js';
import { Facing, FramePhase, FrameState } from './motion-rules.js';
import { isUnusedEntityRole } from './entity-slots.js';
import { LANE_BAND_HEIGHT } from './entity-rules.js';
import { requiredAt, toByte } from '../encoding.js';
import { SCENE_UNITS_PER_PIXEL, toWorldUnits, wrapPixels, wrapRows } from './coordinates.js';

import type { InteractionDefinition } from '../actors/interactions.js';
import type { Pose } from '../actors/sheets.js';
import type { ActorRoster } from '../actors/registry.js';
import type { EntityPool, SlotSearch } from './pool.js';

/*
 * Coordinate spaces used here.
 *
 * Scene units: an actor's `x` and its linked anchors. The world is 512 units wide and wraps, and
 * one screen pixel is two scene units. Distances along x that come from pose geometry or
 * from the artwork width are in pixels and are doubled to reach scene units.
 *
 * Interaction pixels: `projectedX` is the actor's origin in pixels. Interaction tests add a
 * margin so that the one-byte arithmetic of the original never goes below zero, and every sum
 * wraps at 256.
 *
 * Heights: `y` counts scene lines downward from the top of the playfield. Pose `floor` and
 * `ceiling` and an interaction's `height` count upward from an actor's ground line, in the same
 * lines.
 */

/** Added to `projectedX` before interaction extents are compared. */
const INTERACTION_X_MARGIN = 64;
const MAX_JUMP_HEIGHT_STEP = 41;
/** Animation frames the height-driven frame advances for every two lines of height. */
const HEIGHT_FRAMES_PER_STEP = 3;
/** Ground line of the lowest lane; the player's crouch-to-floor frame applies exactly here. */
const FLOOR_LINE = 236;
const PLAYER_FLOOR_ANIMATION_FRAME = 12;

/**
 * The original doubles a frame or descriptor number in one byte before using it as a table
 * index, so numbers from 128 up wrap onto the lower half of the table. Interaction extents
 * therefore use pose 0 for frame 128, pose 13 for frame 141 and pose 127 for the pending frame
 * 255. Drawing and mirroring still use the full frame number.
 */
function interactionIndex(number: number): number {
  return wrapPixels(toWorldUnits(number)) / SCENE_UNITS_PER_PIXEL;
}

interface HorizontalExtent {
  /** Lower pixel bound of the extent, wrapped to a byte. */
  readonly low: number;
  /** Upper pixel bound of the extent, wrapped to a byte. */
  readonly high: number;
}

/**
 * The span an extent covers along x. `near` and `far` are distances from the actor's origin in
 * the direction it faces. A mirrored actor first moves its origin by the pose anchor to the other
 * side of its picture, then measures the same distances to the left.
 */
function horizontalExtent(
  projectedX: number,
  mirrored: boolean,
  anchor: number,
  near: number,
  far: number,
): HorizontalExtent {
  let origin = wrapPixels(projectedX + INTERACTION_X_MARGIN);

  if (mirrored) {
    origin = wrapPixels(origin + anchor);
  }

  return mirrored
    ? { low: wrapPixels(origin - far), high: wrapPixels(origin - near) }
    : { low: wrapPixels(origin + near), high: wrapPixels(origin + far) };
}

/** Measures where each entity is, what it touches and what it overlaps. */
export class EntityGeometry {
  constructor(
    private readonly frames: readonly Pose[],
    private readonly variants: readonly AssetVariantDefinition[],
    private readonly interactions: readonly InteractionDefinition[],
    private readonly entities: EntityPool,
    private readonly actors: ActorRoster,
  ) {}

  /** Frame FF is a real original overread used while changing an entity's asset. */
  frameAnchor(frame: number): number {
    return this.frameDefinition(frame).anchor;
  }

  frameDefinition(frame: number): PoseGeometry {
    return frame === FrameState.Uninitialized
      ? UNINITIALIZED_POSE_GEOMETRY
      : requiredAt(this.frames, frame);
  }

  /** Pixels between a pose's two origins: facing right at its anchor, facing left at the far edge. */
  mirrorOffsetPixels(variant: number, frame: number): number {
    return requiredAt(this.variants, variant).width - this.frameAnchor(frame);
  }

  /** The same offset in scene units, wrapped to a byte as the original stores it. */
  mirrorShift(variant: number, frame: number): number {
    return wrapPixels(toWorldUnits(this.mirrorOffsetPixels(variant, frame)));
  }

  measureNearAnchor(entity: number, selector: number): number {
    const actor = this.entities.slot(entity);

    if (actor.geometryFacing === Facing.Right) {
      return 0;
    }

    return this.mirrorShift(actor.assetVariant, selector);
  }

  measureFarAnchor(entity: number, selector: number): number {
    const actor = this.entities.slot(entity);
    const width = actor.geometryFacing
      ? requiredAt(this.variants, actor.assetVariant).width
      : this.frameAnchor(selector);

    return wrapPixels(toWorldUnits(width));
  }

  /**
   * Does the interaction's horizontal reach touch the candidate's hurt span? The edge that
   * faces the actor is the one tested: the far edge when the candidate is left of the actor.
   */
  overlapsEntityInteractionHorizontally(
    entity: number,
    candidate: number,
    descriptor: number,
  ): boolean {
    const actor = this.entities.slot(entity);
    const target = this.entities.slot(candidate);
    const reach = requiredAt(this.interactions, interactionIndex(descriptor));
    const reachExtent = horizontalExtent(
      actor.projectedX,
      actor.geometryFacing !== Facing.Right,
      this.frameAnchor(actor.geometryFrame),
      reach.near,
      reach.far,
    );
    const hurt = this.frameDefinition(interactionIndex(target.geometryFrame)).hurt;
    const hurtExtent = horizontalExtent(
      target.projectedX,
      target.geometryFacing !== Facing.Right,
      this.frameAnchor(target.geometryFrame),
      hurt.near,
      hurt.far,
    );

    this.entities.interactionNear = hurtExtent.low;
    this.entities.interactionFar = hurtExtent.high;
    const edge = target.projectedX < actor.projectedX ? hurtExtent.high : hurtExtent.low;

    return edge >= reachExtent.low && edge < reachExtent.high;
  }

  /** Height bounds include the original extra lower-edge subtraction. */
  overlapsEntityInteractionVertically(
    entity: number,
    candidate: number,
    descriptor: number,
  ): boolean {
    const target = this.entities.slot(candidate);
    const hurt = this.frameDefinition(interactionIndex(target.geometryFrame)).hurt;
    const floorDistance = wrapRows(toWorldUnits(hurt.floor));
    const ceilingDistance = wrapRows(toWorldUnits(hurt.ceiling));
    const ground = target.groundRow;
    const lowEdge = wrapRows(ground - floorDistance);
    const highEdge = wrapRows(ground - ceilingDistance - (ground >= floorDistance ? 1 : 0));
    const reachHeight = wrapRows(
      wrapRows(toWorldUnits(requiredAt(this.interactions, descriptor).height)) +
        this.entities.slot(entity).groundRow,
    );

    return reachHeight >= highEdge && reachHeight <= lowEdge;
  }

  candidateAcceptsInteractionAction(candidate: number, interactionAction: Impact): boolean {
    if (this.entities.slot(candidate).actionMode >= ActionMode.Locked) {
      return false;
    }

    return this.actors.create(candidate).impactResponse(interactionAction).behavior.acceptsRequest;
  }

  findEntityForDescriptor(
    entity: number,
    descriptor: number,
    interactionAction: Impact,
  ): SlotSearch {
    const player = this.entities.playerEntitySlot;

    if (entity !== player) {
      if (this.entities.slot(player).actionMode >= ActionMode.Locked) {
        return { found: false };
      }

      return this.overlapsEntityInteractionHorizontally(entity, player, descriptor) &&
        this.overlapsEntityInteractionVertically(entity, player, descriptor)
        ? { found: true, slot: player }
        : { found: false };
    }

    for (let candidate = 4; candidate >= 0; candidate--) {
      if (
        isUnusedEntityRole(this.entities.slot(candidate).role) ||
        candidate === player ||
        !this.candidateAcceptsInteractionAction(candidate, interactionAction)
      ) {
        continue;
      }

      if (
        this.overlapsEntityInteractionHorizontally(entity, candidate, descriptor) &&
        this.overlapsEntityInteractionVertically(entity, candidate, descriptor)
      ) {
        return { found: true, slot: candidate };
      }
    }

    return { found: false };
  }

  /** Discrete body/frame offset follows the lane's original 42-unit interval. */
  updateEntityFrameFromHeight(entity: number): void {
    const actor = this.entities.slot(entity);

    const variant = actor.assetVariant;
    const lane = requiredAt(this.variants, variant).heightLane;

    if (lane !== NO_LANE) {
      actor.framePhase = FramePhase.Pending;
      const baseline = wrapRows(requiredAt(this.entities.laneBaselines, lane) + LANE_BAND_HEIGHT);
      const y = actor.y;

      if (baseline >= y) {
        const halfDistance = Math.min(baseline - y, MAX_JUMP_HEIGHT_STEP) >>> 1;

        actor.animationFrame = toByte(halfDistance * HEIGHT_FRAMES_PER_STEP);

        return;
      }
    }

    // Variants without a lane use their own number in its place.
    actor.animationFrame = toByte(
      (lane === NO_LANE ? variant : lane) === ArtworkVariant.Player && actor.y === FLOOR_LINE
        ? PLAYER_FLOOR_ANIMATION_FRAME
        : 0,
    );
  }
}
