import { ActorSize, SIZE_MEASURES, type Standing } from './actor-size.js';
import { Facing } from './facing.js';
import { FLOOR_ROW } from '../streets/landmarks.js';
import { wrapPage } from './world.js';

import type { Pose, PoseGeometry } from './shared/pose-sheet.js';
import { heldStanding, type Slot } from './state.js';

/**
 * What an actor with no pose is measured by (it has none while its artwork changes). The original
 * had no such state: it read the bytes that follow its table of poses, as the pose at index FF, and
 * these are the values it observes there.
 */
export const UNINITIALIZED_POSE_GEOMETRY: PoseGeometry = {
  anchor: 384,
  // The box it is hit by: the original's index FF doubles to its table's pose 127, whose box this is.
  hurt: { near: 10, far: 34, floor: 24, ceiling: 80 },
  drawn: { bearing: 48, width: 0, bottomInset: 38, height: 25 },
};

/** What an actor is measured by; one with no pose, by `UNINITIALIZED_POSE_GEOMETRY`. */
export function geometryOf(pose: Pose | undefined): PoseGeometry {
  return pose ?? UNINITIALIZED_POSE_GEOMETRY;
}

/** Measures where each actor stands: its anchors and the side it faces. What a hit reaches is in combat/reach.ts. */
export class Geometry {
  /** World units between a pose's two origins: facing right at its anchor, facing left at the far edge. */
  mirrorOffset(standing: Standing, pose: Pose | undefined): number {
    return SIZE_MEASURES[standing.size].width - geometryOf(pose).anchor;
  }

  /** The same offset wrapped to the page, as the original stores it. */
  mirrorShift(standing: Standing, pose: Pose | undefined): number {
    // A negative offset is stored as a byte (-4 is 252), and the sums that follow rely on that: a mirrored
    // actor's anchors come out on the other side of its picture, as in the original.
    return wrapPage(this.mirrorOffset(standing, pose));
  }

  measureNearAnchor(slot: Slot, pose: Pose | undefined): number {
    if (slot.seen.facing === Facing.Right) {
      return 0;
    }

    return this.mirrorShift(heldStanding(slot), pose);
  }

  measureFarAnchor(slot: Slot, pose: Pose | undefined): number {
    const width =
      slot.seen.facing === Facing.Left
        ? SIZE_MEASURES[heldStanding(slot).size].width
        : geometryOf(pose).anchor;

    // A byte: an actor with no pose has anchor 384, which reads as 128.
    return wrapPage(width);
  }

  /**
   * Whether the player stands on the floor row. The original kept this as the player's height frame
   * (12 on the floor row, else 0), and also kept a
   * height-driven frame for every other actor (three frames for each two rows it hung above its
   * ground row, at most 60), but only the player's is read (see docs/evidence/removed-actor-routines.md), so
   * the others' are computed on the test side. Every actor that stands on the street row (which
   * hangs 0 above it) still has its picture marked as changed, as the original's update marked it.
   */
  updateFloorStanding(slot: Slot): void {
    const { size } = heldStanding(slot);

    if (SIZE_MEASURES[size].hangsAbove !== undefined) {
      slot.poseChanged = true;
    }

    // Only the player's variant stands on the floor row. (The original compared the lane, or for a
    // variant without one the variant's own number, with the player's number; no lane equals it.)
    slot.onFloorRow = size === ActorSize.Player && slot.y === FLOOR_ROW;
  }
}
