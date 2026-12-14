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
