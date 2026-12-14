import { actorPoses } from '../actor-poses.js';
import { InteractionId } from '../entities.js';
import { EntityKind } from '../../game/entities/kinds.js';
import { pose } from './frames.js';

const poses = actorPoses[EntityKind.KarateHands].frames;

/** The karate fighter's hand-blasts as named poses and hits. */
export const KARATE_HANDS_MOVES = {
  firstLinkedImpact: {
    reach: pose(poses.Diagonal, 1),
    extended: pose(poses.Diagonal, 1),
    hit: { definition: InteractionId.KarateDiagonalBlast, anchor: null },
  },
  secondLinkedImpact: {
    reach: pose(poses.Horizontal, 1),
    extended: pose(poses.Horizontal, 1),
    hit: { definition: InteractionId.KarateHorizontalBlast, anchor: null },
  },
} as const;
