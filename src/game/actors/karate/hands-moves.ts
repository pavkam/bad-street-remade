import { InteractionId } from '../interactions.js';
import { step } from '../shared/frames.js';
import { handsSheet } from './poses.js';

const poses = handsSheet.frames;

/** The karate fighter's hand-blasts as named poses and hits. */
export const moves = {
  firstLinkedImpact: {
    reach: step(poses.Diagonal),
    extended: step(poses.Diagonal),
    hit: { definition: InteractionId.DiagonalBlast, anchor: null },
  },
  secondLinkedImpact: {
    reach: step(poses.Horizontal),
    extended: step(poses.Horizontal),
    hit: { definition: InteractionId.HorizontalBlast, anchor: null },
  },
} as const;
