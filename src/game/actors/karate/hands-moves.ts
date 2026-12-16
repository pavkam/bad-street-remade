import { InteractionId } from '../interactions.js';
import { step } from '../shared/frames.js';
import { handsSheet } from './poses.js';

const poses = handsSheet.poses;

/** The karate fighter's hand-blasts as named poses and hits. */
export const moves = {
  firstLinkedImpact: {
    reach: step(poses.Diagonal),
    extended: step(poses.Diagonal),
    hit: { definition: InteractionId.DiagonalBlast, contactAhead: null },
  },
  secondLinkedImpact: {
    reach: step(poses.Horizontal),
    extended: step(poses.Horizontal),
    hit: { definition: InteractionId.HorizontalBlast, contactAhead: null },
  },
} as const;
