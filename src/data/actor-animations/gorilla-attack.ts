import { InteractionId } from '../hits.js';
import { actorPoses } from '../actor-poses.js';
import { EntityKind } from '../../game/entities/kinds.js';
import { pose } from './frames.js';

const poses = actorPoses[EntityKind.GorillaAttack].frames;

/** Gorilla attack effects as named poses. */
export const GORILLA_ATTACK_MOVES = {
  spinBanana: {
    forwardSpin: pose(poses.Banana, 1, { speed: 15.0 }),
    backwardSpin: pose(poses.Banana, 1, { speed: 15.0 }),
    hit: { definition: InteractionId.GorillaBanana, anchor: null },
  },
} as const;
