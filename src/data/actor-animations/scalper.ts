import { actorPoses } from '../actor-poses.js';
import { EntityKind } from '../../game/entities/kinds.js';
import { SpawnPreset } from '../../game/entities/spawn_presets.js';
import { SpawnBehavior } from '../../game/actors/action.js';
import { pose } from './frames.js';

const poses = actorPoses[EntityKind.Scalper].frames;

/** Scalper moves as named, timed poses. Decisions stay in the actor's methods. */
export const SCALPER_MOVES = {
  scalperPatrol: {
    pause: pose(poses.WalkUpright, 4, 'stop'),
    lookAround: pose(poses.WalkUpright, 4),
    extraWalks: 1,
  },
  scalperPlayerEncounter: {
    extraRuns: 1,
    openCoat: pose(poses.OpenCoat, 2, 'stop'),
    /** Shown when the bomb attempt failed and no heart is offered either. */
    emptyHanded: pose(poses.OpenCoat, 4, 'stop'),
    /** Shown after a drop has been offered. */
    offered: pose(poses.OpenCoat, 4, 'stop'),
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
      pose(poses.WalkUpright, 2, { speed: 3.0 }),
      pose(poses.WalkWide, 2),
      pose(poses.WalkForward, 2),
    ],
  },
  scalperRun: {
    stride: [
      pose(poses.WalkUpright, 1, { speed: 6.0 }),
      pose(poses.WalkWide, 1),
      pose(poses.WalkForward, 1),
    ],
  },
} as const;
