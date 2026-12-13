import { actorPoses } from '../actor-poses.js';
import { EntityKind } from '../../game/entities/kinds.js';
import { SpawnPreset } from '../../game/entities/spawn_presets.js';
import { SpawnBehavior } from '../../game/actors/action.js';
import type { ActorAnimationDefinition } from './types.js';

const poses = actorPoses[EntityKind.Mafioso].frames;

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  mafiosoNearAttack: {
    frames: [
      { image: poses.WalkWide, duration: 2, verticalStep: 0, motion: 'stop' },
      { image: poses.WalkWide, duration: 4, verticalStep: 0, motion: 'preserve' },
      { image: poses.WalkWide, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
    randomThresholds: [110],
  },
  mafiosoPatrol: {
    frames: [
      { image: poses.WalkWide, duration: 3, verticalStep: 0, motion: 'stop' },
      { image: poses.WalkWide, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
    repeatCounts: [7],
    randomThresholds: [50, 90, 160],
  },
  mafiosoMarginApproach: {
    frames: [{ image: poses.BladeOverhead, duration: 4, verticalStep: 0, motion: 'stop' }],
  },
  mafiosoMarginAttack: {
    frames: [
      { image: poses.BladeRaised, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: poses.WalkWide, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: poses.WalkWide, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.WalkWide, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
    repeatCounts: [2],
  },
  mafiosoFastAttack: {
    frames: [
      { image: poses.WalkWide, duration: 3, verticalStep: 0, motion: 'stop' },
      { image: poses.WalkWide, duration: 4, verticalStep: 0, motion: 'stop' },
      { image: poses.WalkWide, duration: 3, verticalStep: 0, motion: 'preserve' },
    ],
    repeatCounts: [1],
  },
  mafiosoSlowAttack: {
    frames: [
      { image: poses.WalkWide, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: poses.WalkWide, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.WalkWide, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
    repeatCounts: [3, 1],
    randomThresholds: [50],
  },
  mafiosoRepeatedAttack: {
    frames: [
      { image: poses.WalkWide, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: poses.WalkWide, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.WalkWide, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
    repeatCounts: [2],
  },
  briefInterruption: {
    frames: [
      { image: poses.KnifeLow, duration: 4, verticalStep: 0, motion: 'preserve' },
      { image: poses.KnifeLow, duration: 4, verticalStep: 0, motion: 'preserve' },
      { image: poses.WalkWide, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
    randomThresholds: [150],
  },
  mafiosoFirstStrike: {
    frames: [
      { image: poses.BladeOverhead, duration: 2, verticalStep: 0, motion: 'stop' },
      { image: poses.BladeRaised, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.BladeRaised, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.KnifeRetracted, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.StrikeRecover, duration: 2, verticalStep: 0, motion: 'preserve' },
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
      { image: poses.KnifeForward, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: poses.KnifeForward, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.KnifeRetracted, duration: 2, verticalStep: 0, motion: 'preserve' },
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
      { image: poses.KnifeForward, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: poses.KnifeForward, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.StrikeRecover, duration: 2, verticalStep: 0, motion: 'preserve' },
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
      { image: poses.BladeOverhead, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: poses.BladeRaised, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.KnifeRetracted, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.StrikeRecover, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.StrikeRecover, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.KnifeRetracted, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.BladeRaised, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.BladeOverhead, duration: 1, verticalStep: 0, motion: 'preserve' },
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
      { image: poses.WalkWide, duration: 2, verticalStep: 'ground', motion: { speed: 3.75 } },
      { image: poses.WalkUpright, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.WalkStep, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
  },
  mafiosoFastWalk: {
    frames: [
      { image: poses.WalkWide, duration: 2, verticalStep: 'ground', motion: { speed: 4.5 } },
      { image: poses.WalkUpright, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.WalkStep, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
