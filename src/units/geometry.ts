import { isSize, SIZE_MEASURES, type Standing, UnitSize } from './unit-size.js';
import { Facing } from './facing.js';
import {
  FLOOR_ROW,
  gridPosition,
  RULE_GRID_UNITS,
  STREET_LEFT_EDGE,
  STREET_ROW,
  StreetColumnUnits,
  UNITS_PER_ART_PIXEL,
  worldCoordinate,
  wrapPage,
} from '../geometry.js';
import type { Pose, PoseGeometry } from './shared/pose-sheet.js';
import { hasActed, heldStanding, heldWidth, type UnitState } from './state.js';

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

/** World units between a pose's two origins: facing right at its anchor, facing left at the far edge. */
function mirrorOffset(standing: Standing, pose: Pose | undefined): number {
  return SIZE_MEASURES[standing.size].width - geometryOf(pose).anchor;
}

/** The same offset wrapped to the page. */
function mirrorShift(standing: Standing, pose: Pose | undefined): number {
  // A negative offset is stored as a byte (-4 is 252), and the sums that follow rely on that: a mirrored
  // unit's anchors come out on the other side of its picture.
  return wrapPage(mirrorOffset(standing, pose));
}

/**
 * Where the unit's origin lies for the rules (`Seen.projectedX`): its x cut down to the rule grid, plus
 * the mirror offset while it is seen facing left.
 */
export function project(state: UnitState): number {
  const x = gridPosition(state.x, RULE_GRID_UNITS);
  const offset =
    state.seen.facing === Facing.Left ? mirrorOffset(heldStanding(state), state.seen.pose) : 0;

  // Every picture is placed on the ring: one that starts left of the world's start appears at its far end.
  return worldCoordinate(x + offset);
}

/** Offset to the near street boundary of the displayed pose. */
export function measureNearAnchor(state: UnitState, pose: Pose | undefined): number {
  if (state.seen.facing === Facing.Right) {
    return 0;
  }

  return mirrorShift(heldStanding(state), pose);
}

/** Offset to the far street boundary of the displayed pose. */
export function measureFarAnchor(state: UnitState, pose: Pose | undefined): number {
  const width =
    state.seen.facing === Facing.Left
      ? SIZE_MEASURES[heldStanding(state).size].width
      : geometryOf(pose).anchor;

  // A byte: a unit with no pose has anchor 384, which reads as 128.
  return wrapPage(width);
}

/**
 * Whether the player stands on the floor row. Every unit that stands on the street row (which
 * hangs 0 above it) still has its picture marked as changed.
 */
export function updateFloorStanding(state: UnitState): void {
  const { size } = heldStanding(state);

  if (SIZE_MEASURES[size].hangsAbove !== undefined) {
    state.poseChanged = true;
  }

  // Only the player's variant stands on the floor row.
  state.onFloorRow = size === UnitSize.Player && state.y === FLOOR_ROW;
}

/** Capture the last displayed pose before movement. Turning shifts the origin across the wrap. */
export function snapshotPose(state: UnitState): void {
  const { facing, seen, y } = state;

  seen.height = y;
  seen.groundRow = state.onFloorRow ? y - (FLOOR_ROW - STREET_ROW) : y;
  seen.pose = state.shownPose;

  if (facing !== seen.facing) {
    seen.facing = facing;
    const correction = mirrorShift(heldStanding(state), seen.pose);

    state.x = worldCoordinate(state.x + (facing === Facing.Left ? -correction : correction));
  }
}

/** The player is measured from the displayed facing until the next snapshot. */
export function playerAnchor(state: UnitState): number {
  return state.seen.facing === Facing.Right ? 0 : STREET_LEFT_EDGE;
}

const PLAYER_POSE_ORIGIN_CORRECTION = 8;

/** The player's standing pose shifts the origin when the pose first appears. */
export function playerPoseOffset(state: UnitState): number {
  return state.onFloorRow ? PLAYER_POSE_ORIGIN_CORRECTION : 0;
}

/** A prop is visible only after its first action and away from the zero column and anchor row. */
const PROP_ANCHOR_ABOVE_ROW = 42;

/** Project the sprite onto the artwork grid. A prop may be hidden or drawn at half height. */
export function spritePlacement(
  state: UnitState,
  pose: Pose,
  offset: number,
): { left: number; top: number; verticalScale: number; mirrored: boolean } | undefined {
  const prop = isSize(state.standing, UnitSize.Prop);
  const x = gridPosition(state.x, StreetColumnUnits);
  let y = gridPosition(state.y, UNITS_PER_ART_PIXEL);

  if (prop) {
    const anchor = gridPosition(
      wrapPage(state.seen.height - PROP_ANCHOR_ABOVE_ROW),
      UNITS_PER_ART_PIXEL,
    );

    if (!hasActed(state) || x === 0 || anchor === 0) {
      return undefined;
    }

    y = wrapPage(anchor + PROP_ANCHOR_ABOVE_ROW);
  }

  const { drawn, artScale } = pose;
  const mirrored = state.facing !== Facing.Right;
  // Mirroring uses the standing width, which may exceed the picture's width.
  const right = worldCoordinate(
    x + (mirrored ? heldWidth(state) - drawn.bearing : drawn.bearing + drawn.width),
  );

  return {
    left: right - drawn.width,
    top: wrapPage(y - drawn.bottomInset - offset - drawn.height),
    verticalScale: prop && !state.doubledLines ? artScale * 2 : artScale,
    mirrored,
  };
}
