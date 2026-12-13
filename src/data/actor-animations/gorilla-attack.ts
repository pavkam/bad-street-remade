import { GorillaAttackImage } from '../sprite-frames.js';
import type { ActorAnimationDefinition } from './types.js';

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  spinBanana: {
    frames: [
      { image: GorillaAttackImage.Banana, duration: 1, verticalStep: 0, motion: { speed: 15.0 } },
      { image: GorillaAttackImage.Banana, duration: 1, verticalStep: 0, motion: { speed: 15.0 } },
    ],
    interactions: [{ definition: 17, anchor: null }],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
