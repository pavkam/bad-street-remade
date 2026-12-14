import { SpeechBubbleImage } from '../sprite-frames.js';
import { displaced } from './frames.js';

/** Each bubble rises a little every update (negative steps are upward) and is shown for a fixed time. */
export const SPEECH_BUBBLE_MOVES = {
  showNiceDogBubble: {
    drift: displaced(SpeechBubbleImage.NiceDog, 2, -1),
  },
  showBruteBubble: {
    drift: displaced(SpeechBubbleImage.Brute, 1, -2, 'stop'),
  },
  showExclamationBubble: {
    pop: displaced(SpeechBubbleImage.Exclamation, 4, -2, 'stop'),
  },
} as const;
