import { InteractionId } from '../entities.js';
import { GorillaAttackImage } from '../sprite-frames.js';
import { pose } from './frames.js';

/** Gorilla attack effects as named poses. */
export const GORILLA_ATTACK_MOVES = {
  spinBanana: {
    forwardSpin: pose(GorillaAttackImage.Banana, 1, { speed: 15.0 }),
    backwardSpin: pose(GorillaAttackImage.Banana, 1, { speed: 15.0 }),
    hit: { definition: InteractionId.GorillaBanana, anchor: null },
  },
} as const;
