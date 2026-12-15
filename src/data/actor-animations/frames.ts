import type { ActorFrame, ActorMotion } from '../../game/actors/actor.js';

/** A pose held in place for `duration` updates; `motion` defaults to keeping the current speed. */
export function pose(
  image: number,
  duration: number,
  motion: ActorMotion = 'preserve',
): ActorFrame {
  return { image, duration, verticalStep: 0, motion };
}

/** A pose that also drops the actor back to ground level (the usual first or last pose of a move). */
export function groundedPose(
  image: number,
  duration: number,
  motion: ActorMotion = 'preserve',
): ActorFrame {
  return { image, duration, verticalStep: 'ground', motion };
}

/** One update of a pose displaced vertically by `verticalStep` while airborne. */
export function aloft(
  image: number,
  verticalStep: number,
  motion: ActorMotion = 'preserve',
): ActorFrame {
  return { image, duration: 1, verticalStep, motion };
}

/** A pose held for `duration` updates while displaced vertically by `verticalStep`. */
export function displaced(
  image: number,
  duration: number,
  verticalStep: number,
  motion: ActorMotion = 'preserve',
): ActorFrame {
  return { image, duration, verticalStep, motion };
}

/** How a step of a move holds, shifts and moves its pose. */
export interface StepOptions {
  /** Updates the pose stays up (1 if omitted). */
  readonly hold?: number;
  /** Rows the actor is raised by (negative: lowered) while the pose shows. */
  readonly shift?: number;
  /** Drop the actor back to ground level. */
  readonly ground?: true;
  /** Set the actor's sideways speed. */
  readonly speed?: number;
  /** Halt the actor. Without `speed` or `stop` it keeps the speed it has. */
  readonly stop?: true;
}

/** One step of a move: show `image`, holding, shifting and moving it as the options say. */
export function step(image: number, options: StepOptions = {}): ActorFrame {
  const { hold = 1, shift = 0, ground, speed, stop } = options;
  const motion: ActorMotion =
    speed !== undefined ? { speed } : stop === undefined ? 'preserve' : 'stop';

  return { image, duration: hold, verticalStep: ground === undefined ? shift : 'ground', motion };
}

/** The `speed`/`stop` options that give a step the same motion as `motion`. */
export function motionOptions(motion: ActorMotion): Pick<StepOptions, 'speed' | 'stop'> {
  if (motion === 'stop') {
    return { stop: true };
  }

  return typeof motion === 'object' ? { speed: motion.speed } : {};
}
