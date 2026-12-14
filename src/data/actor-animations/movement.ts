import { ReactionSlot } from '../actor-poses.js';
import { pose } from './frames.js';

/** Walks and pauses every combatant sheet draws from its first poses (see ReactionSlot). */
export const MOVEMENT_MOVES = {
  oneFramePause: {
    pause: pose(ReactionSlot.stance, 1),
  },
  fourFrameWalk: {
    stride: [
      pose(ReactionSlot.stance, 2, { speed: 6.0 }),
      pose(ReactionSlot.walkSecond, 2),
      pose(ReactionSlot.walkThird, 2),
      pose(ReactionSlot.walkFourth, 2),
    ],
  },
} as const;
