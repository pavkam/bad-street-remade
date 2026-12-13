import type { ActorAnimationDefinition } from './types.js';

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  oneFramePause: {
    frames: [{ image: 0, duration: 1, verticalStep: 0, motion: 'preserve' }],
  },
  fourFrameWalk: {
    frames: [
      { image: 0, duration: 2, verticalStep: 0, motion: { speed: 6.0 } },
      { image: 1, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: 2, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: 3, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
