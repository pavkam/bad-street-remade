import { ReactionSlot } from '../../../data/actor-poses.js';
import { step } from './frames.js';

/** Death removal shared by every combatant: lie on the ground for a while, then vanish. */
export const EFFECT_MOVES = {
  timedRemoval: {
    lieStill: step(ReactionSlot.grounded, { hold: 4 }),
    extraRests: 1,
  },
} as const;
