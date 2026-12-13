import type { ActorAnimationDefinition } from './types.js';

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  firstLinkedImpact: {
    frames: [
      { image: 0, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 0, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
    interactions: [{ definition: 20, anchor: null }],
  },
  secondLinkedImpact: {
    frames: [
      { image: 1, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 1, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
    interactions: [{ definition: 21, anchor: null }],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
