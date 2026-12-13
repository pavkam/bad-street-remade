import { actorPoses } from '../actor-poses.js';
import { EntityKind } from '../../game/entities/kinds.js';
import { SpawnPreset } from '../../game/entities/spawn_presets.js';
import { SpawnBehavior } from '../../game/actors/action.js';
import type { ActorAnimationDefinition } from './types.js';

const poses = actorPoses[EntityKind.Granny].frames;

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  grannyPatrol: {
    repeatCounts: [4],
  },
  grannyRewardCheck: {
    frames: [
      { image: poses.PurseDrawn, duration: 4, verticalStep: 0, motion: 'stop' },
      { image: poses.PurseRaised, duration: 4, verticalStep: 0, motion: 'preserve' },
      { image: poses.PurseDrawn, duration: 3, verticalStep: 0, motion: 'preserve' },
      { image: poses.PurseRaised, duration: 3, verticalStep: 0, motion: 'preserve' },
      { image: poses.PurseDrawn, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.PurseRaised, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.PurseDrawn, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.PurseRaised, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.PurseDrawn, duration: 1, verticalStep: -5, motion: 'preserve' },
      { image: poses.PurseRaised, duration: 1, verticalStep: -5, motion: 'preserve' },
      { image: poses.PurseDrawn, duration: 1, verticalStep: -5, motion: 'preserve' },
      { image: poses.PurseRaised, duration: 1, verticalStep: -5, motion: 'preserve' },
      { image: poses.PurseDrawn, duration: 1, verticalStep: -5, motion: { speed: 1.5 } },
      { image: poses.PurseRaised, duration: 1, verticalStep: -5, motion: { speed: 3.0 } },
      { image: poses.PurseDrawn, duration: 1, verticalStep: -5, motion: { speed: 6.0 } },
      { image: poses.PurseRaised, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.PurseDrawn, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.PurseRaised, duration: 1, verticalStep: 5, motion: { speed: 3.0 } },
      { image: poses.PurseDrawn, duration: 1, verticalStep: 5, motion: { speed: 1.5 } },
      { image: poses.PurseRaised, duration: 1, verticalStep: 5, motion: 'stop' },
      { image: poses.PurseDrawn, duration: 1, verticalStep: 5, motion: 'preserve' },
      { image: poses.PurseRaised, duration: 1, verticalStep: 5, motion: 'preserve' },
      { image: poses.PurseDrawn, duration: 1, verticalStep: 5, motion: 'preserve' },
      { image: poses.PurseRaised, duration: 1, verticalStep: 5, motion: 'preserve' },
      { image: poses.WalkWide, duration: 4, verticalStep: 0, motion: 'preserve' },
      { image: poses.PurseDrawn, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.PurseRaised, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.PurseDrawn, duration: 3, verticalStep: 0, motion: 'preserve' },
      { image: poses.PurseRaised, duration: 3, verticalStep: 0, motion: 'preserve' },
      { image: poses.PurseDrawn, duration: 4, verticalStep: 0, motion: 'preserve' },
      { image: poses.PurseRaised, duration: 4, verticalStep: 0, motion: 'preserve' },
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
      { image: poses.WalkWide, duration: 2, verticalStep: 0, motion: { speed: 3.0 } },
      { image: poses.WalkUpright, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
  },
  grannyTurn: {
    frames: [
      { image: poses.PurseDrawn, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: poses.PurseRaised, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.PurseDrawn, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.PurseRaised, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
    sounds: [6],
    repeatCounts: [1],
  },
  grannyProjectileAttack: {
    frames: [
      { image: poses.PurseDrawn, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.PurseDrawn, duration: 1, verticalStep: 0, motion: 'preserve' },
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
