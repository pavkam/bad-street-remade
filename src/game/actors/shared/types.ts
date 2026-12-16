import type { ActorFrame } from '../actor.js';

/** A frame, optionally preceded by a horizontal shift in the actor's facing. */
export interface ShiftedFrame {
  readonly frame: ActorFrame;
  /** Nudge in world units applied just before the pose is shown; positive is forward. Absent means no nudge. */
  readonly shiftBefore?: number;
}
