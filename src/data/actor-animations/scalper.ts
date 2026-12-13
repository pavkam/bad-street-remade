import { SpawnPreset } from '../../game/entities/spawn_presets.js';
import { SpawnBehavior } from '../../game/actors/action.js';
import type { ActorAnimationDefinition } from './types.js';

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  scalperPatrol: {
    frames: [
      { image: 0, duration: 4, verticalStep: 0, motion: 'stop' },
      { image: 0, duration: 4, verticalStep: 0, motion: 'preserve' },
    ],
    repeatCounts: [1],
  },
  scalperPlayerEncounter: {
    frames: [
      { image: 3, duration: 2, verticalStep: 0, motion: 'stop' },
      { image: 3, duration: 4, verticalStep: 0, motion: 'stop' },
      { image: 3, duration: 4, verticalStep: 0, motion: 'stop' },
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
      { image: 0, duration: 2, verticalStep: 0, motion: { speed: 3.0 } },
      { image: 1, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: 2, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
  },
  scalperRun: {
    frames: [
      { image: 0, duration: 1, verticalStep: 0, motion: { speed: 6.0 } },
      { image: 1, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 2, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
