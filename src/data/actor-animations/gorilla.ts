import { GorillaAttackImage } from '../sprite-frames.js';
import { SpawnPreset } from '../../game/entities/spawn_presets.js';
import { SpawnBehavior } from '../../game/actors/action.js';
import type { ActorAnimationDefinition } from './types.js';

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  gorillaNearAttack: {
    frames: [{ image: 0, duration: 2, verticalStep: 0, motion: 'preserve' }],
    repeatCounts: [1],
  },
  boundaryApproach: {
    frames: [{ image: 0, duration: 1, verticalStep: 0, motion: 'preserve' }],
    randomThresholds: [100],
  },
  boundaryTurn: {
    frames: [{ image: 0, duration: 1, verticalStep: 'ground', motion: 'stop' }],
  },
  gorillaProjectileAttack: {
    frames: [
      { image: 0, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: 0, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 6, duration: 3, verticalStep: 0, motion: 'preserve' },
      { image: 7, duration: 3, verticalStep: 0, motion: 'preserve' },
      { image: 0, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
    repeatCounts: [1],
    spawns: [
      {
        preset: SpawnPreset.GorillaAttack,
        behavior: SpawnBehavior.LinkedAttack,
        xOffset: 48,
        yOffset: -41,
        inheritFacing: true,
      },
    ],
  },
  swingGorillaArms: {
    frames: [
      { image: GorillaAttackImage.ArmFirst, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: GorillaAttackImage.ArmFirst, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: GorillaAttackImage.ArmSecond, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: GorillaAttackImage.ArmSecond, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
    interactions: [{ definition: 24, anchor: null }],
  },
  gorillaJumpAttack: {
    frames: [
      { image: 0, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: 4, duration: 1, verticalStep: 'ground', motion: 'preserve' },
      { image: 3, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 3, duration: 1, verticalStep: -19, motion: 'preserve' },
      { image: 3, duration: 1, verticalStep: -10, motion: 'preserve' },
      { image: 3, duration: 1, verticalStep: -6, motion: 'preserve' },
      { image: 3, duration: 1, verticalStep: -3, motion: 'preserve' },
      { image: 3, duration: 1, verticalStep: -2, motion: 'preserve' },
      { image: 3, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 8, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 8, duration: 1, verticalStep: 2, motion: 'preserve' },
      { image: 8, duration: 1, verticalStep: 3, motion: 'preserve' },
      { image: 8, duration: 1, verticalStep: 6, motion: 'preserve' },
      { image: 8, duration: 1, verticalStep: 10, motion: 'preserve' },
      { image: 8, duration: 1, verticalStep: 'ground', motion: 'preserve' },
      { image: 2, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 2, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 0, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
    sounds: [12],
    spawns: [
      {
        preset: SpawnPreset.GorillaAttack,
        behavior: SpawnBehavior.Default,
        xOffset: 24,
        yOffset: -49,
        inheritFacing: true,
      },
    ],
    variants: [0, 'previous'],
  },
  gorillaWalk: {
    frames: [
      { image: 1, duration: 3, verticalStep: -2, motion: { speed: 3.0 } },
      { image: 0, duration: 3, verticalStep: 'ground', motion: 'preserve' },
      { image: 2, duration: 3, verticalStep: 0, motion: 'preserve' },
    ],
  },
  gorillaLeap: {
    frames: [
      { image: 0, duration: 1, verticalStep: 0, motion: { speed: 7.5 } },
      { image: 4, duration: 1, verticalStep: 'ground', motion: 'preserve' },
      { image: 3, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 3, duration: 1, verticalStep: -19, motion: 'preserve' },
      { image: 3, duration: 1, verticalStep: -10, motion: 'preserve' },
      { image: 3, duration: 1, verticalStep: -6, motion: 'preserve' },
      { image: 3, duration: 1, verticalStep: -3, motion: 'preserve' },
      { image: 3, duration: 1, verticalStep: -2, motion: 'preserve' },
      { image: 3, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 8, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 8, duration: 1, verticalStep: 2, motion: 'preserve' },
      { image: 8, duration: 1, verticalStep: 3, motion: 'preserve' },
      { image: 8, duration: 1, verticalStep: 6, motion: 'preserve' },
      { image: 8, duration: 1, verticalStep: 10, motion: 'preserve' },
      { image: 8, duration: 1, verticalStep: 'ground', motion: 'preserve' },
      { image: 2, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 2, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
    sounds: [12],
    variants: [0, 'previous'],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
