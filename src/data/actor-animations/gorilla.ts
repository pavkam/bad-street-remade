import { actorPoses } from '../actor-poses.js';
import { EntityKind } from '../../game/entities/kinds.js';
import { GorillaAttackImage } from '../sprite-frames.js';
import { SpawnPreset } from '../../game/entities/spawn_presets.js';
import { SpawnBehavior } from '../../game/actors/action.js';
import type { ActorAnimationDefinition } from './types.js';

const poses = actorPoses[EntityKind.Gorilla].frames;

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  gorillaNearAttack: {
    frames: [{ image: poses.KnuckleStand, duration: 2, verticalStep: 0, motion: 'preserve' }],
    repeatCounts: [1],
  },
  boundaryApproach: {
    frames: [{ image: poses.KnuckleStand, duration: 1, verticalStep: 0, motion: 'preserve' }],
    randomThresholds: [100],
  },
  boundaryTurn: {
    frames: [{ image: poses.KnuckleStand, duration: 1, verticalStep: 'ground', motion: 'stop' }],
  },
  gorillaProjectileAttack: {
    frames: [
      { image: poses.KnuckleStand, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: poses.KnuckleStand, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.ArmDrawn, duration: 3, verticalStep: 0, motion: 'preserve' },
      { image: poses.ArmExtended, duration: 3, verticalStep: 0, motion: 'preserve' },
      { image: poses.KnuckleStand, duration: 1, verticalStep: 0, motion: 'preserve' },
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
      { image: poses.KnuckleStand, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: poses.LeapExtended, duration: 1, verticalStep: 'ground', motion: 'preserve' },
      { image: poses.LeapTucked, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.LeapTucked, duration: 1, verticalStep: -19, motion: 'preserve' },
      { image: poses.LeapTucked, duration: 1, verticalStep: -10, motion: 'preserve' },
      { image: poses.LeapTucked, duration: 1, verticalStep: -6, motion: 'preserve' },
      { image: poses.LeapTucked, duration: 1, verticalStep: -3, motion: 'preserve' },
      { image: poses.LeapTucked, duration: 1, verticalStep: -2, motion: 'preserve' },
      { image: poses.LeapTucked, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.Landing, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.Landing, duration: 1, verticalStep: 2, motion: 'preserve' },
      { image: poses.Landing, duration: 1, verticalStep: 3, motion: 'preserve' },
      { image: poses.Landing, duration: 1, verticalStep: 6, motion: 'preserve' },
      { image: poses.Landing, duration: 1, verticalStep: 10, motion: 'preserve' },
      { image: poses.Landing, duration: 1, verticalStep: 'ground', motion: 'preserve' },
      { image: poses.WalkTall, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.WalkTall, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.KnuckleStand, duration: 1, verticalStep: 0, motion: 'preserve' },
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
      { image: poses.WalkBent, duration: 3, verticalStep: -2, motion: { speed: 3.0 } },
      { image: poses.KnuckleStand, duration: 3, verticalStep: 'ground', motion: 'preserve' },
      { image: poses.WalkTall, duration: 3, verticalStep: 0, motion: 'preserve' },
    ],
  },
  gorillaLeap: {
    frames: [
      { image: poses.KnuckleStand, duration: 1, verticalStep: 0, motion: { speed: 7.5 } },
      { image: poses.LeapExtended, duration: 1, verticalStep: 'ground', motion: 'preserve' },
      { image: poses.LeapTucked, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.LeapTucked, duration: 1, verticalStep: -19, motion: 'preserve' },
      { image: poses.LeapTucked, duration: 1, verticalStep: -10, motion: 'preserve' },
      { image: poses.LeapTucked, duration: 1, verticalStep: -6, motion: 'preserve' },
      { image: poses.LeapTucked, duration: 1, verticalStep: -3, motion: 'preserve' },
      { image: poses.LeapTucked, duration: 1, verticalStep: -2, motion: 'preserve' },
      { image: poses.LeapTucked, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.Landing, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.Landing, duration: 1, verticalStep: 2, motion: 'preserve' },
      { image: poses.Landing, duration: 1, verticalStep: 3, motion: 'preserve' },
      { image: poses.Landing, duration: 1, verticalStep: 6, motion: 'preserve' },
      { image: poses.Landing, duration: 1, verticalStep: 10, motion: 'preserve' },
      { image: poses.Landing, duration: 1, verticalStep: 'ground', motion: 'preserve' },
      { image: poses.WalkTall, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.WalkTall, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
    sounds: [12],
    variants: [0, 'previous'],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
