export enum Facing {
  Right = 0,
  Left = 1,
}

/**
 * How an actor is kept inside the playfield (`boundaryMode`). Modes from EdgeBound up keep the
 * actor between the playfield edges; modes below only track it off screen.
 */
export const BoundaryMode = {
  /** Not kept between the edges; an actor coming back from off screen stops where it re-enters. */
  None: 0,
  /** Not kept between the edges; an actor coming back from off screen re-enters turned round. */
  Offscreen: 1,
  /** Kept between the playfield edges; at an edge it turns around and raises the scene response. */
  EdgeBound: 2,
  /** Kept between the playfield edges; at an edge it stops instead of turning. */
  StopAtEdge: 3,
} as const;
export type BoundaryMode = (typeof BoundaryMode)[keyof typeof BoundaryMode];

/**
 * An actor's heading as a signed horizontal step: +1 steps right, -1 steps left. The original
 * kept it as a byte, 0 for right and 255 for left, and a fresh actor's 0 is a heading to the right.
 */
export const ActorDirection = { Right: 1, Left: -1 } as const;
export type ActorDirection = (typeof ActorDirection)[keyof typeof ActorDirection];

export const MotionPhase = { Continuous: 127, Inactive: 255 } as const;

/** Phases from 0 to 127 move the actor (counting down, 127 never does); 128 and up hold it still. */
const FIRST_IDLE_MOTION_PHASE = 128;

export function isMotionRunning(phase: number): boolean {
  return phase < FIRST_IDLE_MOTION_PHASE;
}

export const FrameState = { Uninitialized: 255 } as const;

/**
 * Where an entity's drawn frame stands. `Pending`: its selector changed, so the frame is looked up
 * once at the next update; `Resolved`: that lookup is done and the frame is kept; `Unused`: the
 * slot holds no actor.
 */
export const FramePhase = { Pending: 0, Resolved: 1, Unused: 255 } as const;
