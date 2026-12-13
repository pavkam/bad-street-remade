import { actorPoses } from '../actor-poses.js';
import { EntityKind } from '../../game/entities/kinds.js';
import type { ActorAnimationDefinition } from './types.js';

const poses = actorPoses[EntityKind.KarateHands].frames;

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  firstLinkedImpact: {
    frames: [
      { image: poses.Diagonal, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.Diagonal, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
    interactions: [{ definition: 20, anchor: null }],
  },
  secondLinkedImpact: {
    frames: [
      { image: poses.Horizontal, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.Horizontal, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
    interactions: [{ definition: 21, anchor: null }],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
