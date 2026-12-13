import type { ActorAnimationDefinition } from './types.js';

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  motorcyclistImpact: {
    frames: [
      { image: 2, duration: 1, verticalStep: 0, motion: { speed: 24.0 } },
      { image: 2, duration: 1, verticalStep: 0, motion: { speed: 21.0 } },
      { image: 2, duration: 1, verticalStep: 0, motion: { speed: 18.0 } },
      { image: 2, duration: 1, verticalStep: 0, motion: { speed: 15.0 } },
      { image: 3, duration: 1, verticalStep: 0, motion: { speed: 12.0 } },
    ],
    sounds: [17],
  },
  finishMotorcyclistImpact: {
    frames: [{ image: 3, duration: 4, verticalStep: 0, motion: 'stop' }],
    sounds: [21],
    healthCosts: [10],
    scoreAwards: [500],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
