import { actorPoses } from '../actor-poses.js';
import { EntityKind } from '../../game/entities/kinds.js';
import type { ActorAnimationDefinition } from './types.js';

const poses = actorPoses[EntityKind.Bulldog].frames;

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  bulldogNearAttack: {
    frames: [{ image: poses.SitUpright, duration: 1, verticalStep: 'ground', motion: 'preserve' }],
    randomThresholds: [50],
  },
  bulldogStandingAttack: {
    frames: [
      { image: poses.CrouchTurn, duration: 2, verticalStep: 0, motion: 'stop' },
      { image: poses.SitWide, duration: 2, verticalStep: 0, motion: { speed: 1.5 } },
      { image: poses.SitUpright, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.FaceFront, duration: 2, verticalStep: 0, motion: 'stop' },
      { image: poses.SitWide, duration: 2, verticalStep: 0, motion: { speed: 1.5 } },
      { image: poses.SitUpright, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.CrouchTurn, duration: 2, verticalStep: 0, motion: 'stop' },
    ],
  },
  bulldogSoundAttack: {
    frames: [
      { image: poses.SitUpright, duration: 3, verticalStep: 0, motion: 'stop' },
      { image: poses.Bark, duration: 3, verticalStep: 0, motion: 'preserve' },
    ],
    sounds: [3],
    repeatCounts: [3],
  },
  bulldogLeapAttack: {
    frames: [
      { image: poses.Leap, duration: 1, verticalStep: -11, motion: { speed: 7.5 } },
      { image: poses.Leap, duration: 1, verticalStep: -9, motion: 'preserve' },
      { image: poses.Leap, duration: 1, verticalStep: -7, motion: 'preserve' },
      { image: poses.Leap, duration: 1, verticalStep: -5, motion: 'preserve' },
      { image: poses.Leap, duration: 1, verticalStep: -1, motion: 'preserve' },
      { image: poses.Leap, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.Leap, duration: 1, verticalStep: 1, motion: 'preserve' },
      { image: poses.Leap, duration: 1, verticalStep: 5, motion: 'preserve' },
      { image: poses.Leap, duration: 1, verticalStep: 7, motion: 'preserve' },
      { image: poses.SitWide, duration: 1, verticalStep: 11, motion: 'preserve' },
      { image: poses.SitWide, duration: 3, verticalStep: 9, motion: 'preserve' },
    ],
  },
  bulldogLinkedAttack: {
    frames: [{ image: poses.SitWide, duration: 1, verticalStep: 'ground', motion: 'preserve' }],
    interactions: [{ definition: 23, anchor: null }],
  },
  bulldogHop: {
    frames: [
      { image: poses.SitWide, duration: 2, verticalStep: 0, motion: { speed: 4.5 } },
      { image: poses.SitUpright, duration: 1, verticalStep: -2, motion: 'preserve' },
      { image: poses.SitUpright, duration: 1, verticalStep: -1, motion: 'preserve' },
      { image: poses.SitUpright, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.SitUpright, duration: 1, verticalStep: 1, motion: 'preserve' },
      { image: poses.SitUpright, duration: 1, verticalStep: 2, motion: 'preserve' },
      { image: poses.SitWide, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
