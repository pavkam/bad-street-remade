import type { ActorAnimationDefinition } from './types.js';

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  throwBasketball: {
    frames: [{ image: 0, duration: 1, verticalStep: 0, motion: { speed: 21.0 } }],
    interactions: [{ definition: 22, anchor: null }],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
