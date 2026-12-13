import { SpawnPreset } from '../../game/entities/spawn_presets.js';
import { SpawnBehavior } from '../../game/actors/action.js';
import type { ActorAnimationDefinition } from './types.js';

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  grannyPatrol: {
    repeatCounts: [4],
  },
  grannyRewardCheck: {
    frames: [
      { image: 9, duration: 4, verticalStep: 0, motion: 'stop' },
      { image: 7, duration: 4, verticalStep: 0, motion: 'preserve' },
      { image: 9, duration: 3, verticalStep: 0, motion: 'preserve' },
      { image: 7, duration: 3, verticalStep: 0, motion: 'preserve' },
      { image: 9, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: 7, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: 9, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 7, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 9, duration: 1, verticalStep: -5, motion: 'preserve' },
      { image: 7, duration: 1, verticalStep: -5, motion: 'preserve' },
      { image: 9, duration: 1, verticalStep: -5, motion: 'preserve' },
      { image: 7, duration: 1, verticalStep: -5, motion: 'preserve' },
      { image: 9, duration: 1, verticalStep: -5, motion: { speed: 1.5 } },
      { image: 7, duration: 1, verticalStep: -5, motion: { speed: 3.0 } },
      { image: 9, duration: 1, verticalStep: -5, motion: { speed: 6.0 } },
      { image: 7, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 9, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 7, duration: 1, verticalStep: 5, motion: { speed: 3.0 } },
      { image: 9, duration: 1, verticalStep: 5, motion: { speed: 1.5 } },
      { image: 7, duration: 1, verticalStep: 5, motion: 'stop' },
      { image: 9, duration: 1, verticalStep: 5, motion: 'preserve' },
      { image: 7, duration: 1, verticalStep: 5, motion: 'preserve' },
      { image: 9, duration: 1, verticalStep: 5, motion: 'preserve' },
      { image: 7, duration: 1, verticalStep: 5, motion: 'preserve' },
      { image: 0, duration: 4, verticalStep: 0, motion: 'preserve' },
      { image: 9, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: 7, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: 9, duration: 3, verticalStep: 0, motion: 'preserve' },
      { image: 7, duration: 3, verticalStep: 0, motion: 'preserve' },
      { image: 9, duration: 4, verticalStep: 0, motion: 'preserve' },
      { image: 7, duration: 4, verticalStep: 0, motion: 'preserve' },
    ],
    repeatCounts: [1, 10],
    spawns: [
      {
        preset: SpawnPreset.SpeechBubble,
        behavior: SpawnBehavior.Default,
        xOffset: 0,
        yOffset: 1,
        inheritFacing: false,
      },
      {
        preset: SpawnPreset.SpeechBubble,
        behavior: SpawnBehavior.ExclamationBubble,
        xOffset: 0,
        yOffset: 1,
        inheritFacing: false,
      },
    ],
    variants: [0, 'previous'],
    randomThresholds: [198],
  },
  grannyWalk: {
    frames: [
      { image: 0, duration: 2, verticalStep: 0, motion: { speed: 3.0 } },
      { image: 1, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
  },
  grannyTurn: {
    frames: [
      { image: 9, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: 7, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: 9, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: 7, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
    sounds: [6],
    repeatCounts: [1],
  },
  grannyProjectileAttack: {
    frames: [
      { image: 9, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: 9, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
    sounds: [18],
    spawns: [
      {
        preset: SpawnPreset.GrannyPurse,
        behavior: SpawnBehavior.Default,
        xOffset: 10,
        yOffset: -45,
        inheritFacing: true,
      },
    ],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
