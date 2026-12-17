import { worldCoordinate, wrapPage } from '../units/world.js';
import { HIT_SEAM_X } from '../streets/landmarks.js';
import { Interruption, type Slot } from '../units/state.js';
import { type Slots } from '../streets/playfield/slots.js';
import type { Combatant } from './index.js';
import { geometryOf } from '../units/geometry.js';
import { Facing } from '../units/facing.js';
import type { InteractionDefinition } from './hits.js';
import type { Impact } from './impact.js';

/*
 * Coordinate spaces used here.
 *
 * World units: an actor's `x`, its `projectedX`, its linked anchors, every reach, every pose's
 * anchor and hurt box and every artwork width. The world is 512 units wide and wraps.
 *
 * Interaction extents: `projectedX` is the actor's origin. Interaction tests add a margin, and
 * every sum wraps at the world's 512 units (see `horizontalExtent`).
 *
 * Rows and heights (see world.ts): `y` is a row, counted downward from the top of the
 * page. Pose `floor` and `ceiling` and an interaction's `height` are heights, counted upward from
 * an actor's ground row, in the same rows.
 */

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

/** Whom a hit reaches: how far each one goes, where each unit can be hit, and which of them takes the blow. */
export class Reach {
  constructor(
    private readonly slots: Slots,
    /** The unit that stands in a slot. */
    private readonly unitIn: (slot: Slot) => Pick<Combatant, 'reactsToImpact'>,
  ) {}

  /** Where a unit can be hit along x, in world units wrapped to the world. */
  hurtExtentOf(target: Slot): HorizontalExtent {
    const hurt = geometryOf(target.seen.pose).hurt;

    return horizontalExtent(
      target.seen.projectedX,
      target.seen.facing !== Facing.Right,
      geometryOf(target.seen.pose).anchor,
      hurt.near,
      hurt.far,
    );
  }

  /**
   * Does the interaction's horizontal reach touch the candidate's hurt span? The edge that
   * faces the actor is the one tested: the far edge when the candidate is left of the actor.
   */
  reachesAcross(slot: Slot, target: Slot, reach: InteractionDefinition): boolean {
    const reachExtent = horizontalExtent(
      slot.seen.projectedX,
      slot.seen.facing !== Facing.Right,
      geometryOf(slot.seen.pose).anchor,
      reach.near,
      reach.far,
    );
    const hurtExtent = this.hurtExtentOf(target);
    // Plain, as the original's reach test, and not from the split as the facing is
    // (`isLeftOf`; see `setPlayerAttackerHeading`).
    const edge = target.seen.projectedX < slot.seen.projectedX ? hurtExtent.high : hurtExtent.low;

    return edge >= reachExtent.low && edge < reachExtent.high;
  }

  /** Height bounds include the original extra lower-edge subtraction. */
  reachesInHeight(attacker: Slot, target: Slot, reach: InteractionDefinition): boolean {
    const hurt = geometryOf(target.seen.pose).hurt;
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

  candidateAcceptsInteractionAction(candidate: Slot, interactionAction: Impact): boolean {
    if (candidate.actionMode >= Interruption.ByNothing) {
      return false;
    }

    return this.unitIn(candidate).reactsToImpact(interactionAction);
  }

  /** The actor the interaction reaches: the player for an enemy; for the player, the first enemy that accepts its action,
   * from the highest slot down (the pool's order, which the recordings pin). */
  findStruck(slot: Slot, interaction: InteractionDefinition): Slot | undefined {
    const { player } = this.slots;

    if (slot !== player) {
      if (player.actionMode >= Interruption.ByNothing) {
        return undefined;
      }

      return this.reachesAcross(slot, player, interaction) &&
        this.reachesInHeight(slot, player, interaction)
        ? player
        : undefined;
    }

    for (const candidate of this.slots.inUse()) {
      if (
        candidate === player ||
        !this.candidateAcceptsInteractionAction(candidate, interaction.action)
      ) {
        continue;
      }

      if (
        this.reachesAcross(slot, candidate, interaction) &&
        this.reachesInHeight(slot, candidate, interaction)
      ) {
        return candidate;
      }
    }

    return undefined;
  }
}
