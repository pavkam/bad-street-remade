import { InteractionId } from '../../../data/hits.js';
import { step } from '../../../data/actor-animations/frames.js';
import { karateHandsSheet } from './poses.js';

const poses = karateHandsSheet.frames;

/** The karate fighter's hand-blasts as named poses and hits. */
export const KARATE_HANDS_MOVES = {
  firstLinkedImpact: {
    reach: step(poses.Diagonal),
    extended: step(poses.Diagonal),
    hit: { definition: InteractionId.KarateDiagonalBlast, anchor: null },
  },
  secondLinkedImpact: {
    reach: step(poses.Horizontal),
    extended: step(poses.Horizontal),
    hit: { definition: InteractionId.KarateHorizontalBlast, anchor: null },
  },
} as const;
