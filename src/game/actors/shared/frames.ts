import type { ActorFrame, ActorMotion } from '../actor.js';
import type { PoseRef } from './pose-sheet.js';

/** How a step of a move holds, shifts and moves its pose. */
export interface StepOptions {
  /** Game updates the pose stays up (1 if omitted); see src/game/units.ts. */
  readonly hold?: number;
  /** Rows the actor is raised by (negative: lowered) while the pose shows. */
  readonly shift?: number;
  /** Drop the actor back to ground level. */
  readonly ground?: true;
  /** Set the actor's sideways speed, in world units per update. */
  readonly speed?: number;
  /** Halt the actor. Without `speed` or `stop` it keeps the speed it has. */
  readonly stop?: true;
}

/** One step of a move: show `pose`, holding, shifting and moving it as the options say. */
export function step(pose: PoseRef, options: StepOptions = {}): ActorFrame {
  const { hold = 1, shift = 0, ground, speed, stop } = options;
  const motion: ActorMotion =
    speed !== undefined ? { speed } : stop === undefined ? 'preserve' : 'stop';

  return { pose, duration: hold, verticalStep: ground === undefined ? shift : 'ground', motion };
}

/**
 * How many passes a counted stretch of a move runs for the `extra` of the move's data (see
 * `Actor.sharedCountLeft`): the original counts once more as the count is set, so a stretch with
 * `extra` of 0 runs twice.
 */
export function passesFor(extra: number): number {
  return extra + 2;
}

/** The `speed`/`stop` options that give a step the same motion as `motion`. */
export function motionOptions(motion: ActorMotion): Pick<StepOptions, 'speed' | 'stop'> {
  if (motion === 'stop') {
    return { stop: true };
  }

  return typeof motion === 'object' ? { speed: motion.speed } : {};
}
