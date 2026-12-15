import { ActionMode, type Impact } from '../actors/action.js';
import { ArtworkVariant, type AssetVariantDefinition, NO_LANE } from './artwork-rules.js';
import { type PoseGeometry, UNINITIALIZED_POSE_GEOMETRY } from '../actors/sheets.js';
import { Facing, FramePhase } from './motion-rules.js';
import { isUnusedEntityRole } from './entity-slots.js';
import { wrapPixels, wrapRows } from './coordinates.js';
import { toWorldUnits, worldCoordinate } from '../world/projection.js';

import type { InteractionDefinition } from '../actors/interactions.js';
import type { Pose } from '../actors/sheets.js';
import type { ActorRoster } from '../actors/registry.js';
import { type EntityPool, FLOOR_ROW, heldArtwork, type SlotSearch } from './pool.js';

/*
 * Coordinate spaces used here.
 *
 * World units: an actor's `x`, its `projectedX`, its linked anchors and every reach. The world is 512
 * units wide and wraps. Distances along x that still come from pose geometry or from the artwork
 * width are in the artwork's pixels and are doubled to reach world units.
 *
 * Interaction extents: `projectedX` is the actor's origin. Interaction tests add a margin, and
 * every sum wraps at the world's 512 units (see `horizontalExtent`).
 *
 * Heights: `y` counts scene lines downward from the top of the playfield. Pose `floor` and
 * `ceiling` and an interaction's `height` count upward from an actor's ground line, in the same
 * lines.
 */

/**
 * Added to `projectedX` before interaction extents are compared. The original added it so that its
 * one-byte arithmetic never went below zero; the sum still wraps at the world's width, so the point
 * where an extent wraps lies at a projected x of 384 (the world's width less this margin), where
 * opponents enter, and not at 0.
 */
const INTERACTION_X_MARGIN = 128;
const MAX_JUMP_HEIGHT_STEP = 41;
/** Animation frames the height-driven frame advances for every two lines of height. */
const HEIGHT_FRAMES_PER_STEP = 3;
const PLAYER_FLOOR_ANIMATION_FRAME = 12;

interface HorizontalExtent {
  /** Lower bound of the extent, in world units wrapped to the world. */
  readonly low: number;
  /** Upper bound of the extent, in world units wrapped to the world. */
  readonly high: number;
}

/**
 * The span an extent covers along x. `near` and `far` are distances from the actor's origin in
 * the direction it faces. A mirrored actor first moves its origin by the pose anchor to the other
 * side of its picture, then measures the same distances to the left. Distances are signed world
 * units: a sum wraps at the world's width, so a distance and the same distance plus 512 give the
 * same extent. An extent that straddles the wrap point at projected x 384 has its low bound above
 * its high bound and never matches: the original behaves so, and enemies enter just there.
 */
function horizontalExtent(
  projectedX: number,
  mirrored: boolean,
  anchor: number,
  near: number,
  far: number,
): HorizontalExtent {
  let origin = worldCoordinate(projectedX + INTERACTION_X_MARGIN);

  if (mirrored) {
    origin = worldCoordinate(origin + anchor);
  }

  return mirrored
    ? { low: worldCoordinate(origin - far), high: worldCoordinate(origin - near) }
    : { low: worldCoordinate(origin + near), high: worldCoordinate(origin + far) };
}

/** Measures where each entity is, what it touches and what it overlaps. */
export class EntityGeometry {
  constructor(
    private readonly entities: EntityPool,
    private readonly actors: ActorRoster,
  ) {}

  /** No pose is the original's frame FF, a real overread used while an entity's asset changes. */
  frameAnchor(pose: Pose | undefined): number {
    return this.frameDefinition(pose).anchor;
  }

  frameDefinition(pose: Pose | undefined): PoseGeometry {
    return pose ?? UNINITIALIZED_POSE_GEOMETRY;
  }

  /** World units between a pose's two origins: facing right at its anchor, facing left at the far edge. */
  mirrorOffset(variant: AssetVariantDefinition, pose: Pose | undefined): number {
    return toWorldUnits(variant.width - this.frameAnchor(pose));
  }

  /** The same offset wrapped to a byte of world units, as the original stores it. */
  mirrorShift(variant: AssetVariantDefinition, pose: Pose | undefined): number {
    return wrapPixels(this.mirrorOffset(variant, pose));
  }

  measureNearAnchor(entity: number, pose: Pose | undefined): number {
    const actor = this.entities.slot(entity);

    if (actor.geometryFacing === Facing.Right) {
      return 0;
    }

    return this.mirrorShift(heldArtwork(actor), pose);
  }

  measureFarAnchor(entity: number, pose: Pose | undefined): number {
    const actor = this.entities.slot(entity);
    const width = actor.geometryFacing ? heldArtwork(actor).width : this.frameAnchor(pose);

    return wrapPixels(toWorldUnits(width));
  }

  /**
   * Does the interaction's horizontal reach touch the candidate's hurt span? The edge that
   * faces the actor is the one tested: the far edge when the candidate is left of the actor.
   */
  overlapsEntityInteractionHorizontally(
    entity: number,
    candidate: number,
    reach: InteractionDefinition,
  ): boolean {
    const actor = this.entities.slot(entity);
    const target = this.entities.slot(candidate);
    const reachExtent = horizontalExtent(
      actor.projectedX,
      actor.geometryFacing !== Facing.Right,
      toWorldUnits(this.frameAnchor(actor.geometryPose)),
      reach.near,
      reach.far,
    );
    const hurt = this.frameDefinition(target.geometryPose).hurt;
    const hurtExtent = horizontalExtent(
      target.projectedX,
      target.geometryFacing !== Facing.Right,
      toWorldUnits(this.frameAnchor(target.geometryPose)),
      toWorldUnits(hurt.near),
      toWorldUnits(hurt.far),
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
    reach: InteractionDefinition,
  ): boolean {
    const target = this.entities.slot(candidate);
    const hurt = this.frameDefinition(target.geometryPose).hurt;
    const floorDistance = wrapRows(toWorldUnits(hurt.floor));
    const ceilingDistance = wrapRows(toWorldUnits(hurt.ceiling));
    const ground = target.groundRow;
    const lowEdge = wrapRows(ground - floorDistance);
    const highEdge = wrapRows(ground - ceilingDistance - (ground >= floorDistance ? 1 : 0));
    const attackerGround = this.entities.slot(entity).groundRow;
    const reachTop = wrapRows(reach.height + attackerGround);
    const reachBottom = wrapRows(reach.heightBottom + attackerGround);

    // A strike at one height has its top and bottom meet, which is the original's single test.
    if (reachTop <= reachBottom) {
      return reachBottom >= highEdge && reachTop <= lowEdge;
    }

    // The range crosses the wrap of the 256 rows: it covers both ends of the row space.
    return reachTop <= lowEdge || reachBottom >= highEdge;
  }

  candidateAcceptsInteractionAction(candidate: number, interactionAction: Impact): boolean {
    if (this.entities.slot(candidate).actionMode >= ActionMode.Locked) {
      return false;
    }

    return this.actors.create(candidate).impactResponse(interactionAction).behavior.acceptsRequest;
  }

  /** The actor the interaction reaches: the player for an enemy; for the player, the first enemy that accepts its action. */
  findEntityForInteraction(entity: number, interaction: InteractionDefinition): SlotSearch {
    const player = this.entities.playerEntitySlot;

    if (entity !== player) {
      if (this.entities.slot(player).actionMode >= ActionMode.Locked) {
        return { found: false };
      }

      return this.overlapsEntityInteractionHorizontally(entity, player, interaction) &&
        this.overlapsEntityInteractionVertically(entity, player, interaction)
        ? { found: true, slot: player }
        : { found: false };
    }

    for (let candidate = 4; candidate >= 0; candidate--) {
      if (
        isUnusedEntityRole(this.entities.slot(candidate).role) ||
        candidate === player ||
        !this.candidateAcceptsInteractionAction(candidate, interaction.action)
      ) {
        continue;
      }

      if (
        this.overlapsEntityInteractionHorizontally(entity, candidate, interaction) &&
        this.overlapsEntityInteractionVertically(entity, candidate, interaction)
      ) {
        return { found: true, slot: candidate };
      }
    }

    return { found: false };
  }

  /** Discrete body/frame offset follows the lane's original 42-unit interval. */
  updateEntityFrameFromHeight(entity: number): void {
    const actor = this.entities.slot(entity);

    const variant = heldArtwork(actor);
    const lane = variant.heightLane;

    if (lane !== NO_LANE) {
      actor.framePhase = FramePhase.Pending;
      const baseline = this.entities.laneGroundRow(lane);
      const y = actor.y;

      if (baseline >= y) {
        const halfDistance = Math.min(baseline - y, MAX_JUMP_HEIGHT_STEP) >>> 1;

        actor.animationFrame = halfDistance * HEIGHT_FRAMES_PER_STEP;

        return;
      }
    }

    // Only the player's variant stands on the floor row in the floor frame. (The original compared
    // the lane, or for a variant without one the variant's own number, with the player's number;
    // no lane equals it.)
    actor.animationFrame =
      variant === ArtworkVariant.Player && actor.y === FLOOR_ROW ? PLAYER_FLOOR_ANIMATION_FRAME : 0;
  }
}
