import { InteractionId } from '../../../data/hits.js';
import { step } from '../../../data/actor-animations/frames.js';
import { basketballSheet } from './poses.js';

const poses = basketballSheet.frames;

/** The thrown basketball as a named pose and hit. */
export const BASKETBALL_MOVES = {
  throwBasketball: {
    flight: step(poses.Ball, { speed: 21.0 }),
    hit: { definition: InteractionId.Basketball, anchor: null },
  },
} as const;
