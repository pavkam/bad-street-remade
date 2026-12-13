import { actorPoses } from '../actor-poses.js';
import { InteractionId } from '../entities.js';
import { EntityKind } from '../../game/entities/kinds.js';
import { groundedPose, pose } from './frames.js';

const poses = actorPoses[EntityKind.Fatty].frames;

/** Fatty moves as named, timed poses, in order of play. Decisions stay in the actor's methods. */
export const FATTY_MOVES = {
  fattyStrike: {
    charge: pose(poses.StrikeReady, 4, { speed: 6.0 }),
    bump: pose(poses.BellyStrike, 1),
    extraBumps: 1,
    hit: { definition: InteractionId.FattyBelly, anchor: null },
  },
  fattyWalk: {
    stride: [
      groundedPose(poses.WalkWide, 2, { speed: 4.5 }),
      pose(poses.WalkUpright, 2),
      pose(poses.WalkForward, 2),
      pose(poses.WalkBent, 2),
    ],
  },
} as const;
