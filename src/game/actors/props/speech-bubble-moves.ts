import { step } from '../../../data/actor-animations/frames.js';
import { speechBubbleSheet } from './poses.js';

const poses = speechBubbleSheet.frames;

/** Each bubble rises a little every update (negative steps are upward) and is shown for a fixed time. */
export const SPEECH_BUBBLE_MOVES = {
  showNiceDogBubble: {
    drift: step(poses.NiceDog, { hold: 2, shift: -1 }),
  },
  showBruteBubble: {
    drift: step(poses.Brute, { shift: -2, stop: true }),
  },
  showExclamationBubble: {
    pop: step(poses.Exclamation, { hold: 4, shift: -2, stop: true }),
  },
} as const;
