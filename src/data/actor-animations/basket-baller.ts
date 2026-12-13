import { SpawnPreset } from '../../game/entities/spawn_presets.js';
import { SpawnBehavior } from '../../game/actors/action.js';
import type { ActorAnimationDefinition } from './types.js';

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  basketBallerPatrol: {
    frames: [
      { image: 0, duration: 2, verticalStep: 0, motion: 'stop' },
      { image: 7, duration: 3, verticalStep: 0, motion: 'preserve' },
      { image: 9, duration: 1, verticalStep: 0, motion: 'preserve' },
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
      { image: 0, duration: 2, verticalStep: 'ground', motion: { speed: 3.0 } },
      { image: 1, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: 2, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: 3, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
