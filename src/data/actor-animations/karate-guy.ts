import { SpawnPreset } from '../../game/entities/spawn_presets.js';
import { SpawnBehavior } from '../../game/actors/action.js';
import type { ActorAnimationDefinition } from './types.js';

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  karateGuyNearAttack: {
    frames: [
      { image: 6, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: 6, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: 4, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: 4, duration: 4, verticalStep: 0, motion: 'preserve' },
      { image: 4, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: 6, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
    randomThresholds: [190],
  },
  karateGuyLinkedAttack: {
    frames: [
      { image: 6, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: 6, duration: 2, verticalStep: 0, motion: 'stop' },
      { image: 4, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: 6, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
  },
  karateGuyWalk: {
    frames: [
      { image: 0, duration: 2, verticalStep: 0, motion: { speed: 9.0 } },
      { image: 1, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: 0, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: 2, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
    interactions: [{ definition: 19, anchor: null }],
  },
  karateGuyFirstProjectile: {
    frames: [
      { image: 4, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 4, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 7, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
    spawns: [
      {
        preset: SpawnPreset.KarateHands,
        behavior: SpawnBehavior.Default,
        xOffset: 48,
        yOffset: -41,
        inheritFacing: true,
      },
    ],
  },
  karateGuySecondProjectile: {
    frames: [
      { image: 4, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 4, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 8, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
    spawns: [
      {
        preset: SpawnPreset.KarateHands,
        behavior: SpawnBehavior.SecondaryImpact,
        xOffset: 48,
        yOffset: -41,
        inheritFacing: true,
      },
    ],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
