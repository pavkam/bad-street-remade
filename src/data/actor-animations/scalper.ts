import { actorPoses } from '../actor-poses.js';
import { EntityKind } from '../../game/entities/kinds.js';
import { SpawnPreset } from '../../game/entities/spawn_presets.js';
import { SpawnBehavior } from '../../game/actors/action.js';
import type { ActorAnimationDefinition } from './types.js';

const poses = actorPoses[EntityKind.Scalper].frames;

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  scalperPatrol: {
    frames: [
      { image: poses.WalkUpright, duration: 4, verticalStep: 0, motion: 'stop' },
      { image: poses.WalkUpright, duration: 4, verticalStep: 0, motion: 'preserve' },
    ],
    repeatCounts: [1],
  },
  scalperPlayerEncounter: {
    frames: [
      { image: poses.OpenCoat, duration: 2, verticalStep: 0, motion: 'stop' },
      { image: poses.OpenCoat, duration: 4, verticalStep: 0, motion: 'stop' },
      { image: poses.OpenCoat, duration: 4, verticalStep: 0, motion: 'stop' },
    ],
    repeatCounts: [1],
    spawns: [
      {
        preset: SpawnPreset.Bomb,
        behavior: SpawnBehavior.Bomb,
        xOffset: 34,
        yOffset: 1,
        inheritFacing: true,
      },
      {
        preset: SpawnPreset.FlyingHeart,
        behavior: SpawnBehavior.Collectable,
        xOffset: 34,
        yOffset: 11,
        inheritFacing: true,
      },
    ],
    randomThresholds: [150],
  },
  scalperWalk: {
    frames: [
      { image: poses.WalkUpright, duration: 2, verticalStep: 0, motion: { speed: 3.0 } },
      { image: poses.WalkWide, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.WalkForward, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
  },
  scalperRun: {
    frames: [
      { image: poses.WalkUpright, duration: 1, verticalStep: 0, motion: { speed: 6.0 } },
      { image: poses.WalkWide, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.WalkForward, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
