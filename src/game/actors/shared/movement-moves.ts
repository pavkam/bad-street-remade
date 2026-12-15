import { step } from './frames.js';

/** Walks and pauses every combatant sheet draws from its first poses (see ReactionRole). */
export const MOVEMENT_MOVES = {
  fourFrameWalk: {
    stride: [
      step('stance', { hold: 2, speed: 6.0 }),
      step('walkSecond', { hold: 2 }),
      step('walkThird', { hold: 2 }),
      step('walkFourth', { hold: 2 }),
    ],
  },
} as const;
