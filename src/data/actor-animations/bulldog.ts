import type { ActorAnimationDefinition } from './types.js';

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  bulldogNearAttack: {
    frames: [{ image: 1, duration: 1, verticalStep: 'ground', motion: 'preserve' }],
    randomThresholds: [50],
  },
  bulldogStandingAttack: {
    frames: [
      { image: 7, duration: 2, verticalStep: 0, motion: 'stop' },
      { image: 0, duration: 2, verticalStep: 0, motion: { speed: 1.5 } },
      { image: 1, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: 8, duration: 2, verticalStep: 0, motion: 'stop' },
      { image: 0, duration: 2, verticalStep: 0, motion: { speed: 1.5 } },
      { image: 1, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: 7, duration: 2, verticalStep: 0, motion: 'stop' },
    ],
  },
  bulldogSoundAttack: {
    frames: [
      { image: 1, duration: 3, verticalStep: 0, motion: 'stop' },
      { image: 6, duration: 3, verticalStep: 0, motion: 'preserve' },
    ],
    sounds: [3],
    repeatCounts: [3],
  },
  bulldogLeapAttack: {
    frames: [
      { image: 4, duration: 1, verticalStep: -11, motion: { speed: 7.5 } },
      { image: 4, duration: 1, verticalStep: -9, motion: 'preserve' },
      { image: 4, duration: 1, verticalStep: -7, motion: 'preserve' },
      { image: 4, duration: 1, verticalStep: -5, motion: 'preserve' },
      { image: 4, duration: 1, verticalStep: -1, motion: 'preserve' },
      { image: 4, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 4, duration: 1, verticalStep: 1, motion: 'preserve' },
      { image: 4, duration: 1, verticalStep: 5, motion: 'preserve' },
      { image: 4, duration: 1, verticalStep: 7, motion: 'preserve' },
      { image: 0, duration: 1, verticalStep: 11, motion: 'preserve' },
      { image: 0, duration: 3, verticalStep: 9, motion: 'preserve' },
    ],
  },
  bulldogLinkedAttack: {
    frames: [{ image: 0, duration: 1, verticalStep: 'ground', motion: 'preserve' }],
    interactions: [{ definition: 23, anchor: null }],
  },
  bulldogHop: {
    frames: [
      { image: 0, duration: 2, verticalStep: 0, motion: { speed: 4.5 } },
      { image: 1, duration: 1, verticalStep: -2, motion: 'preserve' },
      { image: 1, duration: 1, verticalStep: -1, motion: 'preserve' },
      { image: 1, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 1, duration: 1, verticalStep: 1, motion: 'preserve' },
      { image: 1, duration: 1, verticalStep: 2, motion: 'preserve' },
      { image: 0, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
