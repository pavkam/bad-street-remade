import { ReactionSlot } from '../actor-poses.js';
import { pose } from './frames.js';

/** Death removal shared by every combatant: lie on the ground for a while, then vanish. */
export const EFFECT_MOVES = {
  timedRemoval: {
    lieStill: pose(ReactionSlot.grounded, 4),
    extraRests: 1,
  },
} as const;
