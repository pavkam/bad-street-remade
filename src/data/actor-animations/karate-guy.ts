import { actorPoses } from '../actor-poses.js';
import { EntityKind } from '../../game/entities/kinds.js';
import { SpawnPreset } from '../../game/entities/spawn_presets.js';
import { SpawnBehavior } from '../../game/actors/action.js';
import type { ActorAnimationDefinition } from './types.js';

const poses = actorPoses[EntityKind.KarateGuy].frames;

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  karateGuyNearAttack: {
    frames: [
      { image: poses.Followup, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.Followup, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: poses.Standing, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.Standing, duration: 4, verticalStep: 0, motion: 'preserve' },
      { image: poses.Standing, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.Followup, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
    randomThresholds: [190],
  },
  karateGuyLinkedAttack: {
    frames: [
      { image: poses.Followup, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.Followup, duration: 2, verticalStep: 0, motion: 'stop' },
      { image: poses.Standing, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.Followup, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
  },
  karateGuyWalk: {
    frames: [
      { image: poses.RollSide, duration: 2, verticalStep: 0, motion: { speed: 9.0 } },
      { image: poses.RollTucked, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.RollSide, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.RollFront, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
    interactions: [{ definition: 19, anchor: null }],
  },
  karateGuyFirstProjectile: {
    frames: [
      { image: poses.Standing, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.Standing, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.Block, duration: 2, verticalStep: 0, motion: 'preserve' },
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
      { image: poses.Standing, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.Standing, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.Strike, duration: 2, verticalStep: 0, motion: 'preserve' },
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
