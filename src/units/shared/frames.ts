import type { ActorFrame, ActorMotion } from '../actor.js';
import type { PoseRef } from './pose-sheet.js';

/** A frame, optionally preceded by a horizontal shift in the actor's facing. */
export interface ShiftedFrame {
  readonly frame: ActorFrame;
  /** Nudge in world units applied just before the pose is shown; positive is forward. Absent means no nudge. */
  readonly shiftBefore?: number;
}

/** How a step of a move holds, shifts and moves its pose. */
interface StepOptions {
  /** Frames the pose stays up (1 if omitted). */
  readonly hold?: number;
  /** Height the actor gains for this step (a negative number is a drop), and it accumulates (see the guide's "Jumping"). */
  readonly shift?: number;
  /** Drop the actor back to ground level. */
  readonly ground?: true;
  /** Set the actor's sideways speed, in world units per frame. */
  readonly speed?: number;
  /** Halt the actor. Without `speed` or `stop` it keeps the speed it has. */
  readonly stop?: true;
}

/** One step of a move: show `pose`, holding, shifting and moving it as the options say. */
export function step(pose: PoseRef, options: StepOptions = {}): ActorFrame {
  const { hold = 1, shift = 0, ground, speed, stop } = options;
  const motion: ActorMotion =
    speed !== undefined ? { speed } : stop === undefined ? 'preserve' : 'stop';

  return { pose, hold, verticalStep: ground === undefined ? 0 - shift : 'ground', motion };
}

/** The `speed`/`stop` options that give a step the same motion as `motion`. */
export function motionOptions(motion: ActorMotion): Pick<StepOptions, 'speed' | 'stop'> {
  if (motion === 'stop') {
    return { stop: true };
  }

  return typeof motion === 'object' ? { speed: motion.speed } : {};
}

/**
 * A hop: the height gained on each update on the way up, `hang` updates (one if omitted) hanging at
 * the top, then the same heights lost in reverse. It ends where it began, so it is described by its
 * climb alone.
 */
export function hop(climb: readonly number[], hang = 1): readonly number[] {
  return [
    ...climb,
    ...Array<number>(hang).fill(0),
    ...[...climb].reverse().map((height) => 0 - height),
  ];
}
