import type { ActorAnimationDefinition } from './types.js';

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  beginFixedRecovery: {
    frames: [
      { image: 4, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: 0, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
    sounds: [22],
  },
  restartFacingRecovery: {
    frames: [
      { image: 4, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: 4, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: 0, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
    sounds: [22],
  },
  fallingRecovery: {
    frames: [
      { image: 0, duration: 1, verticalStep: 0, motion: { speed: 27.0 } },
      { image: 1, duration: 1, verticalStep: 0, motion: { speed: 27.0 } },
      { image: 1, duration: 1, verticalStep: -8, motion: { speed: 15.0 } },
      { image: 0, duration: 1, verticalStep: -6, motion: { speed: 12.0 } },
      { image: 1, duration: 1, verticalStep: 3, motion: 'preserve' },
      { image: 0, duration: 1, verticalStep: -4, motion: 'preserve' },
      { image: 1, duration: 1, verticalStep: 3, motion: 'preserve' },
      { image: 0, duration: 1, verticalStep: 1, motion: 'preserve' },
      { image: 1, duration: 1, verticalStep: -2, motion: 'preserve' },
      { image: 0, duration: 1, verticalStep: 3, motion: 'preserve' },
      { image: 1, duration: 1, verticalStep: -3, motion: 'preserve' },
      { image: 0, duration: 1, verticalStep: -2, motion: 'preserve' },
      { image: 1, duration: 1, verticalStep: 1, motion: 'preserve' },
      { image: 0, duration: 1, verticalStep: 5, motion: 'preserve' },
      { image: 1, duration: 1, verticalStep: 9, motion: 'preserve' },
    ],
    interactions: [{ definition: 28, anchor: 40 }],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
