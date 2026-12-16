import { InteractionId } from '../interactions.js';
import { step } from '../shared/frames.js';
import { attackSheet } from './poses.js';

const poses = attackSheet.poses;

/** Gorilla attack effects as named poses. */
export const moves = {
  spinBanana: {
    forwardSpin: step(poses.Banana, { speed: 15.0 }),
    backwardSpin: step(poses.Banana, { speed: 15.0 }),
    hit: { definition: InteractionId.Banana, contactAhead: null },
  },
} as const;
