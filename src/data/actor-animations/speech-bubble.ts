import { SpeechBubbleImage } from '../sprite-frames.js';
import type { ActorAnimationDefinition } from './types.js';

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  showNiceDogBubble: {
    frames: [
      { image: SpeechBubbleImage.NiceDog, duration: 2, verticalStep: -1, motion: 'preserve' },
    ],
  },
  showBruteBubble: {
    frames: [{ image: SpeechBubbleImage.Brute, duration: 1, verticalStep: -2, motion: 'stop' }],
  },
  showExclamationBubble: {
    frames: [
      { image: SpeechBubbleImage.Exclamation, duration: 4, verticalStep: -2, motion: 'stop' },
    ],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
