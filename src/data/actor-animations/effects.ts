import type { ActorAnimationDefinition } from './types.js';

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  timedRemoval: {
    frames: [{ image: 5, duration: 4, verticalStep: 0, motion: 'preserve' }],
    repeatCounts: [1],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
