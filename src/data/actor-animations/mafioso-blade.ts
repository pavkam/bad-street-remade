import { MafiosoBladeImage } from '../sprite-frames.js';
import type { ActorAnimationDefinition } from './types.js';

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  doubleLinkedImpact: {
    frames: [
      { image: MafiosoBladeImage.Horizontal, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: MafiosoBladeImage.Horizontal, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: MafiosoBladeImage.Diagonal, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: MafiosoBladeImage.Diagonal, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
    interactions: [
      { definition: 14, anchor: null },
      { definition: 15, anchor: null },
    ],
  },
  upperLinkedImpact: {
    frames: [
      { image: MafiosoBladeImage.Horizontal, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: MafiosoBladeImage.Horizontal, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
    interactions: [{ definition: 14, anchor: null }],
  },
  lowerLinkedImpact: {
    frames: [
      { image: MafiosoBladeImage.Diagonal, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: MafiosoBladeImage.Diagonal, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
    interactions: [{ definition: 15, anchor: null }],
  },
  crossingLinkedImpact: {
    frames: [
      { image: MafiosoBladeImage.Horizontal, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: MafiosoBladeImage.Diagonal, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: MafiosoBladeImage.Diagonal, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: MafiosoBladeImage.Horizontal, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
    shifts: [-80],
    interactions: [
      { definition: 14, anchor: null },
      { definition: 15, anchor: null },
    ],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
