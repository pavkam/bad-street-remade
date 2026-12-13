import { SpawnPreset } from '../../game/entities/spawn_presets.js';
import { SpawnBehavior } from '../../game/actors/action.js';
import type { ActorAnimationDefinition } from './types.js';

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  mafiosoNearAttack: {
    frames: [
      { image: 0, duration: 2, verticalStep: 0, motion: 'stop' },
      { image: 0, duration: 4, verticalStep: 0, motion: 'preserve' },
      { image: 0, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
    randomThresholds: [110],
  },
  mafiosoPatrol: {
    frames: [
      { image: 0, duration: 3, verticalStep: 0, motion: 'stop' },
      { image: 0, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
    repeatCounts: [7],
    randomThresholds: [50, 90, 160],
  },
  mafiosoMarginApproach: {
    frames: [{ image: 11, duration: 4, verticalStep: 0, motion: 'stop' }],
  },
  mafiosoMarginAttack: {
    frames: [
      { image: 7, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: 0, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: 0, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 0, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
    repeatCounts: [2],
  },
  mafiosoFastAttack: {
    frames: [
      { image: 0, duration: 3, verticalStep: 0, motion: 'stop' },
      { image: 0, duration: 4, verticalStep: 0, motion: 'stop' },
      { image: 0, duration: 3, verticalStep: 0, motion: 'preserve' },
    ],
    repeatCounts: [1],
  },
  mafiosoSlowAttack: {
    frames: [
      { image: 0, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: 0, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 0, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
    repeatCounts: [3, 1],
    randomThresholds: [50],
  },
  mafiosoRepeatedAttack: {
    frames: [
      { image: 0, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: 0, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 0, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
    repeatCounts: [2],
  },
  briefInterruption: {
    frames: [
      { image: 9, duration: 4, verticalStep: 0, motion: 'preserve' },
      { image: 9, duration: 4, verticalStep: 0, motion: 'preserve' },
      { image: 0, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
    randomThresholds: [150],
  },
  mafiosoFirstStrike: {
    frames: [
      { image: 11, duration: 2, verticalStep: 0, motion: 'stop' },
      { image: 7, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 7, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 10, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: 12, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
    sounds: [16],
    spawns: [
      {
        preset: SpawnPreset.MafiosoBlade,
        behavior: SpawnBehavior.Default,
        xOffset: 48,
        yOffset: 1,
        inheritFacing: true,
      },
    ],
    interactions: [{ definition: 16, anchor: null }],
  },
  mafiosoSecondStrike: {
    frames: [
      { image: 3, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: 3, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 10, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
    sounds: [10],
    spawns: [
      {
        preset: SpawnPreset.MafiosoBlade,
        behavior: SpawnBehavior.UpperImpact,
        xOffset: 48,
        yOffset: 1,
        inheritFacing: true,
      },
    ],
  },
  mafiosoThirdStrike: {
    frames: [
      { image: 3, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: 3, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 12, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
    sounds: [10],
    spawns: [
      {
        preset: SpawnPreset.MafiosoBlade,
        behavior: SpawnBehavior.LowerImpact,
        xOffset: 48,
        yOffset: 1,
        inheritFacing: true,
      },
    ],
  },
  mafiosoFourthStrike: {
    frames: [
      { image: 11, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: 7, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 10, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 12, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 12, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 10, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 7, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 11, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
    sounds: [16],
    spawns: [
      {
        preset: SpawnPreset.MafiosoBlade,
        behavior: SpawnBehavior.CrossingImpact,
        xOffset: 48,
        yOffset: 1,
        inheritFacing: true,
      },
    ],
    interactions: [{ definition: 16, anchor: null }],
  },
  mafiosoWalk: {
    frames: [
      { image: 0, duration: 2, verticalStep: 'ground', motion: { speed: 3.75 } },
      { image: 1, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: 2, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
  },
  mafiosoFastWalk: {
    frames: [
      { image: 0, duration: 2, verticalStep: 'ground', motion: { speed: 4.5 } },
      { image: 1, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: 2, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
