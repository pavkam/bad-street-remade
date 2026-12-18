export enum Facing {
  Right = 0,
  Left = 1,
}

/**
 * How a unit is kept inside the playfield (`boundaryMode`). KeptInside keeps the unit
 * between the playfield edges; the others only track it off screen.
 */
export const BoundaryMode = {
  /** Not kept between the edges; a unit coming back from off screen stops where it re-enters. */
  Free: 0,
  /** Not kept between the edges; a unit coming back from off screen re-enters turned round. */
  Returning: 1,
  /** Kept between the playfield edges; at an edge it turns around and raises the scene response. */
  KeptInside: 2,
} as const;
export type BoundaryMode = (typeof BoundaryMode)[keyof typeof BoundaryMode];

/**
 * A unit's heading as a signed horizontal step: +1 steps right, -1 steps left. A fresh
 * unit heads right.
 */
export const UnitDirection = { Right: 1, Left: -1 } as const;
export type UnitDirection = (typeof UnitDirection)[keyof typeof UnitDirection];

/** The heading a unit that faces `facing` walks in. */
export function headingOf(facing: Facing): UnitDirection {
  return facing === Facing.Right ? UnitDirection.Right : UnitDirection.Left;
}

/** The facing of a unit that walks in `heading`. */
export function facingOf(heading: UnitDirection): Facing {
  return heading === UnitDirection.Right ? Facing.Right : Facing.Left;
}

/** The facing the other way round. */
export function oppositeFacing(facing: Facing): Facing {
  return facing === Facing.Right ? Facing.Left : Facing.Right;
}

/**
 * Whether and for how long a unit moves by its own speed: undefined while it stands still,
 * `Continuous` until something stops it, else the number of further frames it moves after this one.
 * A vertical step restarts the count at 20.
 */
export const MotionFrames = { Continuous: 'continuous' } as const;
export type MotionFrames = number | typeof MotionFrames.Continuous | undefined;
