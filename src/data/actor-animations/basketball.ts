import { actorPoses } from '../actor-poses.js';
import { InteractionId } from '../entities.js';
import { EntityKind } from '../../game/entities/kinds.js';
import { pose } from './frames.js';

const poses = actorPoses[EntityKind.Basketball].frames;

/** The thrown basketball as a named pose and hit. */
export const BASKETBALL_MOVES = {
  throwBasketball: {
    flight: pose(poses.Ball, 1, { speed: 21.0 }),
    hit: { definition: InteractionId.Basketball, anchor: null },
  },
} as const;
