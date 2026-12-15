import { InteractionId } from '../interactions.js';
import { step } from '../shared/frames.js';
import { ballSheet } from './poses.js';

const poses = ballSheet.frames;

/** The thrown basketball as a named pose and hit. */
export const moves = {
  throwBasketball: {
    flight: step(poses.Ball, { speed: 21.0 }),
    hit: { definition: InteractionId.Basketball, anchor: null },
  },
} as const;
