export enum Facing {
  Right = 0,
  Left = 1,
}

/**
 * How an actor is kept inside the playfield (`boundaryMode`). EdgeBound keeps the actor
 * between the playfield edges; the modes below only track it off screen.
 */
export const BoundaryMode = {
  /** Not kept between the edges; an actor coming back from off screen stops where it re-enters. */
  None: 0,
  /** Not kept between the edges; an actor coming back from off screen re-enters turned round. */
  Offscreen: 1,
  /** Kept between the playfield edges; at an edge it turns around and raises the scene response. */
  EdgeBound: 2,
} as const;
export type BoundaryMode = (typeof BoundaryMode)[keyof typeof BoundaryMode];

/**
 * An actor's heading as a signed horizontal step: +1 steps right, -1 steps left. The original
 * kept it as a byte, 0 for right and 255 for left, and a fresh actor's 0 is a heading to the right.
 */
export const ActorDirection = { Right: 1, Left: -1 } as const;
export type ActorDirection = (typeof ActorDirection)[keyof typeof ActorDirection];

/** The heading an actor that faces `facing` walks in. */
export function headingOf(facing: Facing): ActorDirection {
  return facing === Facing.Right ? ActorDirection.Right : ActorDirection.Left;
}

/** The facing of an actor that walks in `heading`. */
export function facingOf(heading: ActorDirection): Facing {
  return heading === ActorDirection.Right ? Facing.Right : Facing.Left;
}

/** The facing the other way round. */
export function oppositeFacing(facing: Facing): Facing {
  return facing === Facing.Right ? Facing.Left : Facing.Right;
}

/**
 * Whether and for how long an actor moves by its own speed: undefined while it stands still,
 * `Continuous` until something stops it, else the number of further updates it moves after this one.
 * The original kept one byte, where 0 to 127 moved the actor (127 never counted down) and 128 and up
 * held it still. Every writer stores 0, 20 (a vertical step restarts at 20), 127, 255 or a count
 * one lower than one of those, so no value from 128 to 254 occurs (the trace is in
 * docs/removed-actor-routines.md).
 */
export const MotionUpdates = { Continuous: 'continuous' } as const;
export type MotionUpdates = number | typeof MotionUpdates.Continuous | undefined;

/**
 * Where an entity's drawn frame stands. `Pending`: its selector changed, so the frame is looked up
 * once at the next update; `Resolved`: that lookup is done and the frame is kept. An entity that has
 * presented no pose yet has no phase (undefined).
 */
export const FramePhase = { Pending: 0, Resolved: 1 } as const;
export type FramePhase = (typeof FramePhase)[keyof typeof FramePhase];
