import { ActionMode, type Impact } from '../actors/action.js';
import { ArtworkVariant, type AssetVariantDefinition } from './artwork-rules.js';
import { type PoseGeometry, UNINITIALIZED_POSE_GEOMETRY } from '../actors/sheets.js';
import { Facing } from './motion-rules.js';
import { worldCoordinate, wrapPage } from '../world/projection.js';

import type { InteractionDefinition } from '../actors/interactions.js';
import type { Pose } from '../actors/sheets.js';
import type { ActorRoster } from '../actors/registry.js';
import { type EntityPool, FLOOR_ROW, heldArtwork, type SlotSearch } from './pool.js';

/*
 * Coordinate spaces used here.
 *
 * World units: an actor's `x`, its `projectedX`, its linked anchors, every reach, every pose's
 * anchor and hurt box and every artwork width. The world is 512 units wide and wraps.
 *
 * Interaction extents: `projectedX` is the actor's origin. Interaction tests add a margin, and
 * every sum wraps at the world's 512 units (see `horizontalExtent`).
 *
 * Heights: `y` counts scene lines downward from the top of the playfield. Pose `floor` and
 * `ceiling` and an interaction's `height` count upward from an actor's ground line, in the same
 * lines.
 */

/**
 * Where interaction extents are cut when they are compared: positions are measured from this x, so
 * an extent that crosses it has its low bound above its high bound and never matches. It lies in the
 * stretch where opponents enter, between the entry from the right and the entry from the left, so
 * an opponent that has just entered can neither hit nor be hit until it has cleared it (the
 * original behaves so; its one-byte arithmetic put the cut here by adding a margin, and the
 * recordings pin it).
 */
const HIT_SEAM_X = 384;
/**
 * What the game keeps of the original's height frame: the player's, which is this value while the
 * player stands on the floor line and 0 anywhere else. Nothing reads another actor's.
 */
const PLAYER_FLOOR_ANIMATION_FRAME = 12;

export interface HorizontalExtent {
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
 * same extent. An extent that straddles the seam (`HIT_SEAM_X`) has its low bound above its
 * high bound and never matches.
 */
function horizontalExtent(
  projectedX: number,
  mirrored: boolean,
  anchor: number,
  near: number,
  far: number,
): HorizontalExtent {
  let origin = worldCoordinate(projectedX - HIT_SEAM_X);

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
    return variant.width - this.frameAnchor(pose);
  }

  /** The same offset wrapped to a byte of world units, as the original stores it. */
  mirrorShift(variant: AssetVariantDefinition, pose: Pose | undefined): number {
    return wrapPage(this.mirrorOffset(variant, pose));
  }

  measureNearAnchor(entity: number, pose: Pose | undefined): number {
    const actor = this.entities.slot(entity);

    if (actor.committedFacing === Facing.Right) {
      return 0;
    }

    return this.mirrorShift(heldArtwork(actor), pose);
  }

  measureFarAnchor(entity: number, pose: Pose | undefined): number {
    const actor = this.entities.slot(entity);
    const width =
      actor.committedFacing === Facing.Left ? heldArtwork(actor).width : this.frameAnchor(pose);

    return wrapPage(width);
  }

  /** Where `candidate` can be hit along x, in world units wrapped to the world. */
  hurtExtentOf(candidate: number): HorizontalExtent {
    const target = this.entities.slot(candidate);
    const hurt = this.frameDefinition(target.committedPose).hurt;

    return horizontalExtent(
      target.projectedX,
      target.committedFacing !== Facing.Right,
      this.frameAnchor(target.committedPose),
      hurt.near,
      hurt.far,
    );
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
      actor.committedFacing !== Facing.Right,
      this.frameAnchor(actor.committedPose),
      reach.near,
      reach.far,
    );
    const hurtExtent = this.hurtExtentOf(candidate);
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
    const hurt = this.frameDefinition(target.committedPose).hurt;
    const floorDistance = wrapPage(hurt.floor);
    const ceilingDistance = wrapPage(hurt.ceiling);
    const ground = target.groundRow;
    const lowEdge = wrapPage(ground - floorDistance);
    const highEdge = wrapPage(ground - ceilingDistance - (ground >= floorDistance ? 1 : 0));
    const attackerGround = this.entities.slot(entity).groundRow;
    const reachTop = wrapPage(reach.height + attackerGround);
    const reachBottom = wrapPage(reach.heightBottom + attackerGround);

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

  /** The actor the interaction reaches: the player for an enemy; for the player, the first enemy that accepts its action,
   * from the highest slot down (the pool's order, which the recordings pin). */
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

    for (const { slot: candidate } of this.entities.inUse()) {
      if (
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

  /**
   * The player's height frame: whether the player stands on the floor line. The original also kept a
   * height-driven frame for every other actor (three frames for each two rows it hung above its
   * ground row, at most 60), but only the player's is read (see docs/removed-actor-routines.md), so
   * the others' are computed on the test side. Every actor with shared artwork (one that stands on
   * the street line too, which hangs 0 above it) still has its picture marked as changed, as the
   * original's update marked it.
   */
  updateEntityFrameFromHeight(entity: number): void {
    const actor = this.entities.slot(entity);
    const variant = heldArtwork(actor);

    if (variant.hangsAbove !== undefined) {
      actor.poseChanged = true;
    }

    // Only the player's variant stands on the floor row in the floor frame. (The original compared
    // the lane, or for a variant without one the variant's own number, with the player's number;
    // no lane equals it.)
    actor.animationFrame =
      variant === ArtworkVariant.Player && actor.y === FLOOR_ROW ? PLAYER_FLOOR_ANIMATION_FRAME : 0;
  }
}
