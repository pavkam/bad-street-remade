import type { ActorFrame } from '../../game/actors/actor.js';

/** One timed pose of a move, optionally preceded by a horizontal shift in the actor's facing. */
export interface MoveStep {
  readonly frame: ActorFrame;
  /** Nudge applied just before the pose is shown; positive is forward. Absent means no nudge. */
  readonly shiftBefore?: number;
}

/** One jump trajectory: poses airborne, then the pose that lands it. */
export interface JumpArc {
  readonly arc: readonly ActorFrame[];
  readonly landing: ActorFrame;
}

/** The trajectories a jump can take, by the momentum it built up before takeoff. */
export interface JumpArcs {
  readonly highTuck: JumpArc;
  readonly lowTuck: JumpArc;
  readonly highRaised: JumpArc;
  readonly lowRaised: JumpArc;
}
