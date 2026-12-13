import type { ActorAnimationDefinition } from './types.js';

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  fattyStrike: {
    frames: [
      { image: 4, duration: 4, verticalStep: 0, motion: { speed: 6.0 } },
      { image: 6, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
    repeatCounts: [1],
    interactions: [{ definition: 27, anchor: null }],
  },
  fattyWalk: {
    frames: [
      { image: 0, duration: 2, verticalStep: 'ground', motion: { speed: 4.5 } },
      { image: 1, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: 2, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: 3, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
