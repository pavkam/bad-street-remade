import { actorPoses } from '../actor-poses.js';
import { EntityKind } from '../../game/entities/kinds.js';
import type { ActorAnimationDefinition } from './types.js';

const poses = actorPoses[EntityKind.Motorcyclist].frames;

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  motorcyclistImpact: {
    frames: [
      { image: poses.ImpactRaised, duration: 1, verticalStep: 0, motion: { speed: 24.0 } },
      { image: poses.ImpactRaised, duration: 1, verticalStep: 0, motion: { speed: 21.0 } },
      { image: poses.ImpactRaised, duration: 1, verticalStep: 0, motion: { speed: 18.0 } },
      { image: poses.ImpactRaised, duration: 1, verticalStep: 0, motion: { speed: 15.0 } },
      { image: poses.ImpactRecoil, duration: 1, verticalStep: 0, motion: { speed: 12.0 } },
    ],
    sounds: [17],
  },
  finishMotorcyclistImpact: {
    frames: [{ image: poses.ImpactRecoil, duration: 4, verticalStep: 0, motion: 'stop' }],
    sounds: [21],
    healthCosts: [10],
    scoreAwards: [500],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
