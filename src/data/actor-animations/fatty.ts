import { actorPoses } from '../actor-poses.js';
import { EntityKind } from '../../game/entities/kinds.js';
import type { ActorAnimationDefinition } from './types.js';

const poses = actorPoses[EntityKind.Fatty].frames;

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  fattyStrike: {
    frames: [
      { image: poses.StrikeReady, duration: 4, verticalStep: 0, motion: { speed: 6.0 } },
      { image: poses.BellyStrike, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
    repeatCounts: [1],
    interactions: [{ definition: 27, anchor: null }],
  },
  fattyWalk: {
    frames: [
      { image: poses.WalkWide, duration: 2, verticalStep: 'ground', motion: { speed: 4.5 } },
      { image: poses.WalkUpright, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.WalkForward, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.WalkBent, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
