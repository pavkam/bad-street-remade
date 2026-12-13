import { actorPoses } from '../actor-poses.js';
import { EntityKind } from '../../game/entities/kinds.js';
import { SpawnPreset } from '../../game/entities/spawn_presets.js';
import { SpawnBehavior } from '../../game/actors/action.js';
import type { ActorAnimationDefinition } from './types.js';

const poses = actorPoses[EntityKind.BasketBaller].frames;

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  basketBallerPatrol: {
    frames: [
      { image: poses.DribbleAtHip, duration: 2, verticalStep: 0, motion: 'stop' },
      { image: poses.BallRaised, duration: 3, verticalStep: 0, motion: 'preserve' },
      { image: poses.RaisedKnee, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
    repeatCounts: [5],
    spawns: [
      {
        preset: SpawnPreset.Basketball,
        behavior: SpawnBehavior.Default,
        xOffset: 48,
        yOffset: -41,
        inheritFacing: true,
      },
    ],
    randomThresholds: [20],
  },
  basketBallerWalk: {
    frames: [
      { image: poses.DribbleAtHip, duration: 2, verticalStep: 'ground', motion: { speed: 3.0 } },
      { image: poses.DribbleRaised, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.DribbleMid, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.DribbleLow, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
