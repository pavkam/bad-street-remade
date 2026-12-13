import { BombImage } from '../sprite-frames.js';
import type { ActorAnimationDefinition } from './types.js';

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  bombFuse: {
    frames: [
      { image: BombImage.FuseFirst, duration: 1, verticalStep: 21, motion: 'preserve' },
      { image: BombImage.FuseFirst, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: BombImage.FuseSecond, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: BombImage.FuseFirst, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: BombImage.Explosion, duration: 1, verticalStep: 5, motion: 'preserve' },
      { image: BombImage.FuseFirst, duration: 1, verticalStep: -5, motion: 'preserve' },
      { image: BombImage.Explosion, duration: 2, verticalStep: 5, motion: 'preserve' },
    ],
    sounds: [21],
    repeatCounts: [25],
  },
  bonusBounce: {
    frames: [
      { image: 0, duration: 1, verticalStep: -16, motion: { speed: 9.0 } },
      { image: 1, duration: 1, verticalStep: -9, motion: 'preserve' },
      { image: 0, duration: 1, verticalStep: -4, motion: 'preserve' },
      { image: 1, duration: 1, verticalStep: -2, motion: 'preserve' },
      { image: 0, duration: 1, verticalStep: -1, motion: 'preserve' },
      { image: 1, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 0, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 1, duration: 1, verticalStep: 1, motion: 'preserve' },
      { image: 0, duration: 1, verticalStep: 2, motion: 'preserve' },
      { image: 1, duration: 1, verticalStep: 4, motion: 'preserve' },
      { image: 0, duration: 1, verticalStep: 9, motion: 'preserve' },
      { image: 1, duration: 1, verticalStep: 16, motion: 'preserve' },
    ],
    scoreAwards: [500],
  },
  collectableApproach: {
    frames: [
      { image: 0, duration: 2, verticalStep: 1, motion: 'preserve' },
      { image: 0, duration: 1, verticalStep: -2, motion: { speed: 1.5 } },
      { image: 1, duration: 1, verticalStep: -3, motion: 'preserve' },
    ],
    sounds: [4],
    repeatCounts: [5, 6],
    scoreAwards: [1000],
    interactions: [{ definition: 26, anchor: null }],
  },
  travelingImpact: {
    frames: [{ image: 0, duration: 1, verticalStep: 0, motion: { speed: 18.0 } }],
    sounds: [0],
    interactions: [{ definition: 18, anchor: null }],
  },
  finishTravelingImpact: {
    sounds: [0],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
