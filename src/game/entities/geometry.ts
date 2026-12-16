import type { Impact } from '../actors/action.js';
import { ActorSize, SIZE_MEASURES, type Standing } from './street-room.js';
import { Facing } from './motion-rules.js';
import { FLOOR_ROW, HIT_SEAM_X } from './playfield.js';
import { worldCoordinate, wrapPage } from '../entities/coordinates.js';

import type { InteractionDefinition } from '../actors/interactions.js';
import type { Pose, PoseGeometry } from '../actors/sheets.js';
import type { ActorRoster } from '../actors/registry.js';
import { type Entity, type EntityPool, heldStanding, Interruption } from './pool.js';

/*
 * Coordinate spaces used here.
 *
 * World units: an actor's `x`, its `projectedX`, its linked anchors, every reach, every pose's
 * anchor and hurt box and every artwork width. The world is 512 units wide and wraps.
 *
 * Interaction extents: `projectedX` is the actor's origin. Interaction tests add a margin, and
 * every sum wraps at the world's 512 units (see `horizontalExtent`).
 *
 * Rows and heights (see entities/coordinates.ts): `y` is a row, counted downward from the top of the
 * page. Pose `floor` and `ceiling` and an interaction's `height` are heights, counted upward from
 * an actor's ground row, in the same rows.
 */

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
  // The ring is cut at the seam (`HIT_SEAM_X`): an extent that straddles it never matches, so a blow
  // cannot land across it.
  let origin = worldCoordinate(projectedX - HIT_SEAM_X);

  if (mirrored) {
    origin = worldCoordinate(origin + anchor);
  }

  return mirrored
    ? { low: worldCoordinate(origin - far), high: worldCoordinate(origin - near) }
    : { low: worldCoordinate(origin + near), high: worldCoordinate(origin + far) };
}

/**
 * What an entity with no pose is measured by (it has none while its artwork changes). The original
 * had no such state: it read the bytes that follow its table of poses, as the pose at index FF, and
 * these are the values it observes there.
 */
export const UNINITIALIZED_POSE_GEOMETRY: PoseGeometry = {
  anchor: 384,
  // The box it is hit by: the original's index FF doubles to its table's pose 127, whose box this is.
  hurt: { near: 10, far: 34, floor: 24, ceiling: 80 },
  drawn: { bearing: 48, width: 0, bottomInset: 38, height: 25 },
};

/** Measures where each entity is, what it touches and what it overlaps. */
export class EntityGeometry {
  constructor(
    private readonly entities: EntityPool,
    private readonly actors: ActorRoster,
  ) {}

  /** An entity with no pose is measured by `UNINITIALIZED_POSE_GEOMETRY`. */
  private frameAnchor(pose: Pose | undefined): number {
    return this.frameDefinition(pose).anchor;
  }

  private frameDefinition(pose: Pose | undefined): PoseGeometry {
    return pose ?? UNINITIALIZED_POSE_GEOMETRY;
  }

  /** World units between a pose's two origins: facing right at its anchor, facing left at the far edge. */
  mirrorOffset(standing: Standing, pose: Pose | undefined): number {
    return SIZE_MEASURES[standing.size].width - this.frameAnchor(pose);
  }

  /** The same offset wrapped to the page, as the original stores it. */
  mirrorShift(standing: Standing, pose: Pose | undefined): number {
    // A negative offset is stored as a byte (-4 is 252), and the sums that follow rely on that: a mirrored
    // actor's anchors come out on the other side of its picture, as in the original.
    return wrapPage(this.mirrorOffset(standing, pose));
  }

  measureNearAnchor(actor: Entity, pose: Pose | undefined): number {
    if (actor.seen.facing === Facing.Right) {
      return 0;
    }

    return this.mirrorShift(heldStanding(actor), pose);
  }

  measureFarAnchor(actor: Entity, pose: Pose | undefined): number {
    const width =
      actor.seen.facing === Facing.Left
        ? SIZE_MEASURES[heldStanding(actor).size].width
        : this.frameAnchor(pose);

    // A byte: an entity with no pose has anchor 384, which reads as 128.
    return wrapPage(width);
  }

  /** Where `candidate` can be hit along x, in world units wrapped to the world. */
  hurtExtentOf(target: Entity): HorizontalExtent {
    const hurt = this.frameDefinition(target.seen.pose).hurt;

    return horizontalExtent(
      target.seen.projectedX,
      target.seen.facing !== Facing.Right,
      this.frameAnchor(target.seen.pose),
      hurt.near,
      hurt.far,
    );
  }

  /**
   * Does the interaction's horizontal reach touch the candidate's hurt span? The edge that
   * faces the actor is the one tested: the far edge when the candidate is left of the actor.
   */
  overlapsEntityInteractionHorizontally(
    actor: Entity,
    target: Entity,
    reach: InteractionDefinition,
  ): boolean {
    const reachExtent = horizontalExtent(
      actor.seen.projectedX,
      actor.seen.facing !== Facing.Right,
      this.frameAnchor(actor.seen.pose),
      reach.near,
      reach.far,
    );
    const hurtExtent = this.hurtExtentOf(target);
    // Plain, as the original's reach test (routine 351d) and not from the split as the facing is
    // (`isLeftOf`; see `setPlayerAttackerHeading`).
    const edge = target.seen.projectedX < actor.seen.projectedX ? hurtExtent.high : hurtExtent.low;

    return edge >= reachExtent.low && edge < reachExtent.high;
  }

  /** Height bounds include the original extra lower-edge subtraction. */
  overlapsEntityInteractionVertically(
    attacker: Entity,
    target: Entity,
    reach: InteractionDefinition,
  ): boolean {
    const hurt = this.frameDefinition(target.seen.pose).hurt;
    // A pose sheet states floor and ceiling in 0 to 255 (checked where the sheet is built).
    const floorDistance = hurt.floor;
    const ceilingDistance = hurt.ceiling;
    const ground = target.seen.groundRow;
    const lowEdge = wrapPage(ground - floorDistance);
    const highEdge = wrapPage(ground - ceilingDistance - (ground >= floorDistance ? 1 : 0));
    const attackerGround = attacker.seen.groundRow;
    // An attacker high on the page (ground row under 86) has its reach top wrap to the page's bottom;
    // the crossing branch below then tests both ends of the row space.
    const reachTop = wrapPage(reach.height + attackerGround);
    const reachBottom = wrapPage(reach.heightBottom + attackerGround);

    // A strike at one height has its top and bottom meet, which is the original's single test.
    if (reachTop <= reachBottom) {
      return reachBottom >= highEdge && reachTop <= lowEdge;
    }

    // The range crosses the wrap of the 256 rows: it covers both ends of the row space.
    return reachTop <= lowEdge || reachBottom >= highEdge;
  }

  candidateAcceptsInteractionAction(candidate: Entity, interactionAction: Impact): boolean {
    if (candidate.actionMode >= Interruption.ByNothing) {
      return false;
    }

    return this.actors.of(candidate).reactsToImpact(interactionAction);
  }

  /** The actor the interaction reaches: the player for an enemy; for the player, the first enemy that accepts its action,
   * from the highest slot down (the pool's order, which the recordings pin). */
  findEntityForInteraction(actor: Entity, interaction: InteractionDefinition): Entity | undefined {
    const { player } = this.entities;

    if (actor !== player) {
      if (player.actionMode >= Interruption.ByNothing) {
        return undefined;
      }

      return this.overlapsEntityInteractionHorizontally(actor, player, interaction) &&
        this.overlapsEntityInteractionVertically(actor, player, interaction)
        ? player
        : undefined;
    }

    for (const candidate of this.entities.inUse()) {
      if (
        candidate === player ||
        !this.candidateAcceptsInteractionAction(candidate, interaction.action)
      ) {
        continue;
      }

      if (
        this.overlapsEntityInteractionHorizontally(actor, candidate, interaction) &&
        this.overlapsEntityInteractionVertically(actor, candidate, interaction)
      ) {
        return candidate;
      }
    }

    return undefined;
  }

  /**
   * Whether the player stands on the floor row. The original kept this as the player's height frame
   * (12 on the floor row, else 0), and also kept a
   * height-driven frame for every other actor (three frames for each two rows it hung above its
   * ground row, at most 60), but only the player's is read (see docs/evidence/removed-actor-routines.md), so
   * the others' are computed on the test side. Every actor that stands on the street row (which
   * hangs 0 above it) still has its picture marked as changed, as the original's update marked it.
   */
  updateFloorStanding(actor: Entity): void {
    const { size } = heldStanding(actor);

    if (SIZE_MEASURES[size].hangsAbove !== undefined) {
      actor.poseChanged = true;
    }

    // Only the player's variant stands on the floor row. (The original compared the lane, or for a
    // variant without one the variant's own number, with the player's number; no lane equals it.)
    actor.onFloorRow = size === ActorSize.Player && actor.y === FLOOR_ROW;
  }
}
