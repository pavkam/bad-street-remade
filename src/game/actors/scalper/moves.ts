import { SpawnPreset } from '../../entities/spawn-presets.js';
import { SpawnBehavior } from '../action.js';
import { step } from '../../../data/actor-animations/frames.js';
import { scalperSheet } from './poses.js';

const poses = scalperSheet.frames;

/** Scalper moves as named, timed poses. Decisions stay in the actor's methods. */
export const SCALPER_MOVES = {
  scalperPatrol: {
    pause: step(poses.WalkUpright, { hold: 4, stop: true }),
    lookAround: step(poses.WalkUpright, { hold: 4 }),
    extraWalks: 1,
  },
  scalperPlayerEncounter: {
    extraRuns: 1,
    openCoat: step(poses.OpenCoat, { hold: 2, stop: true }),
    /** Shown when the bomb attempt failed and no heart is offered either. */
    emptyHanded: step(poses.OpenCoat, { hold: 4, stop: true }),
    /** Shown after a drop has been offered. */
    offered: step(poses.OpenCoat, { hold: 4, stop: true }),
    /** A roll at least this skips the bomb attempt; the bomb and the heart are never both offered. */
    skipBombThreshold: 150,
    bomb: {
      preset: SpawnPreset.Bomb,
      behavior: SpawnBehavior.Bomb,
      xOffset: 34,
      yOffset: 1,
      inheritFacing: true,
    },
    heart: {
      preset: SpawnPreset.FlyingHeart,
      behavior: SpawnBehavior.Collectable,
      xOffset: 34,
      yOffset: 11,
      inheritFacing: true,
    },
  },
  scalperWalk: {
    stride: [
      step(poses.WalkUpright, { hold: 2, speed: 3.0 }),
      step(poses.WalkWide, { hold: 2 }),
      step(poses.WalkForward, { hold: 2 }),
    ],
  },
  scalperRun: {
    stride: [
      step(poses.WalkUpright, { speed: 6.0 }),
      step(poses.WalkWide),
      step(poses.WalkForward),
    ],
  },
} as const;
