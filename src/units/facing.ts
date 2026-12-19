import { isLeftOf, PARTNER_BEARING_UNITS, worldCoordinate } from '../geometry.js';
import { partnerOf, type UnitState } from './state.js';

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

/**
 * The ways a unit turns. A unit has a facing (the side its picture looks to) and a heading (the way
 * it walks); each way says which of the two it sets, and from what.
 */
export type Turn =
  /** Faces along its heading. */
  | 'forward'
  /** Faces against its heading. */
  | 'backward'
  /** Faces its partner, and heads that way. */
  | 'partner'
  /** Faces the point a fixed distance ahead of its partner (its bearing), and heads that way. */
  | 'partner-bearing'
  /** Takes the heading of whoever struck it. */
  | 'attacker-direction'
  /** Takes the heading of whoever struck it, and faces the attacker. */
  | 'attacker'
  /** Faces against its heading, and heads that way. */
  | 'reverse'
  /** Faces left, and heads left. */
  | 'left';

/** Turns the unit in `state`; its picture is redrawn whether or not the side changed. */
export function turn(state: UnitState, toward: Turn): void {
  switch (toward) {
    case 'attacker-direction':
    case 'attacker':
      state.direction = state.blow.direction;

      if (toward === 'attacker') {
        state.facing = oppositeFacing(facingOf(state.blow.direction));
      }

      break;
    case 'forward':
    case 'backward': {
      const forward = facingOf(state.direction);

      state.facing = toward === 'backward' ? oppositeFacing(forward) : forward;
      break;
    }

    case 'left':
    case 'reverse':
      state.facing =
        toward === 'left' || state.direction === UnitDirection.Right ? Facing.Left : Facing.Right;
      state.direction = headingOf(state.facing);
      break;
    case 'partner':
    case 'partner-bearing': {
      // It faces left unless it is left of that place on the ring (`isLeftOf`).
      const partner = partnerOf(state);
      // A bearing past the world's end aims at the other end of the ring.
      const targetX =
        toward === 'partner-bearing'
          ? worldCoordinate(
              partner.seen.projectedX +
                (partner.facing === Facing.Right ? PARTNER_BEARING_UNITS : -PARTNER_BEARING_UNITS),
            )
          : partner.seen.projectedX;

      state.facing = isLeftOf(state.seen.projectedX, targetX) ? Facing.Right : Facing.Left;
      state.direction = headingOf(state.facing);
      break;
    }
  }

  state.poseChanged = true;
}
