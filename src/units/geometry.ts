import { SIZE_MEASURES, type Standing, UnitSize } from './unit-size.js';
import { Facing } from './facing.js';
import { FLOOR_ROW } from '../streets/landmarks.js';
import { RULE_GRID_UNITS, worldCoordinate, wrapPage } from './world.js';

import type { Pose, PoseGeometry } from './shared/pose-sheet.js';
import { heldStanding, type Slot } from './state.js';

/**
 * What a unit with no pose is measured by (it has none while its artwork changes). These are
 * fixed values for that case.
 */
export const UNINITIALIZED_POSE_GEOMETRY: PoseGeometry = {
  anchor: 384,
  // The box it is hit by.
  hurt: { near: 10, far: 34, floor: 24, ceiling: 80 },
  drawn: { bearing: 48, width: 0, bottomInset: 38, height: 25 },
};

/** What a unit is measured by; one with no pose, by `UNINITIALIZED_POSE_GEOMETRY`. */
export function geometryOf(pose: Pose | undefined): PoseGeometry {
  return pose ?? UNINITIALIZED_POSE_GEOMETRY;
}

/** Measures where each unit stands: its anchors and the side it faces. What a hit reaches is in reach.ts. */
export class Geometry {
  /** World units between a pose's two origins: facing right at its anchor, facing left at the far edge. */
  mirrorOffset(standing: Standing, pose: Pose | undefined): number {
    return SIZE_MEASURES[standing.size].width - geometryOf(pose).anchor;
  }

  /** The same offset wrapped to the page. */
  mirrorShift(standing: Standing, pose: Pose | undefined): number {
    // A negative offset is stored as a byte (-4 is 252), and the sums that follow rely on that: a mirrored
    // unit's anchors come out on the other side of its picture.
    return wrapPage(this.mirrorOffset(standing, pose));
  }

  /**
   * Where the unit's origin lies for the rules (`Seen.projectedX`): its x cut down to the rule grid, plus
   * the mirror offset while it is seen facing left.
   */
  project(slot: Slot): number {
    const x = RULE_GRID_UNITS * Math.floor(slot.x / RULE_GRID_UNITS);
    const offset =
      slot.seen.facing === Facing.Left
        ? this.mirrorOffset(heldStanding(slot), slot.seen.pose)
        : 0;

    // Every picture is placed on the ring: one that starts left of the world's start appears at its far end.
    return worldCoordinate(x + offset);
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

    // A byte: a unit with no pose has anchor 384, which reads as 128.
    return wrapPage(width);
  }

  /**
   * Whether the player stands on the floor row. Every unit that stands on the street row (which
   * hangs 0 above it) still has its picture marked as changed.
   */
  updateFloorStanding(slot: Slot): void {
    const { size } = heldStanding(slot);

    if (SIZE_MEASURES[size].hangsAbove !== undefined) {
      slot.poseChanged = true;
    }

    // Only the player's variant stands on the floor row.
    slot.onFloorRow = size === UnitSize.Player && slot.y === FLOOR_ROW;
  }
}
