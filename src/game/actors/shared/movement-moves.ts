import { ReactionSlot } from '../../../data/actor-poses.js';
import { step } from './frames.js';

/** Walks and pauses every combatant sheet draws from its first poses (see ReactionSlot). */
export const MOVEMENT_MOVES = {
  fourFrameWalk: {
    stride: [
      step(ReactionSlot.stance, { hold: 2, speed: 6.0 }),
      step(ReactionSlot.walkSecond, { hold: 2 }),
      step(ReactionSlot.walkThird, { hold: 2 }),
      step(ReactionSlot.walkFourth, { hold: 2 }),
    ],
  },
} as const;
