import { InteractionId } from '../../../data/hits.js';
import { step } from '../../../data/actor-animations/frames.js';
import { gorillaAttackSheet } from './poses.js';

const poses = gorillaAttackSheet.frames;

/** Gorilla attack effects as named poses. */
export const GORILLA_ATTACK_MOVES = {
  spinBanana: {
    forwardSpin: step(poses.Banana, { speed: 15.0 }),
    backwardSpin: step(poses.Banana, { speed: 15.0 }),
    hit: { definition: InteractionId.GorillaBanana, anchor: null },
  },
} as const;
