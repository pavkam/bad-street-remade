import { actorPoses } from '../actor-poses.js';
import { EntityKind } from '../../game/entities/kinds.js';
import { SpawnPreset } from '../../game/entities/spawn_presets.js';
import { SpawnBehavior } from '../../game/actors/action.js';
import { groundedPose, pose } from './frames.js';

const poses = actorPoses[EntityKind.BasketBaller].frames;

/** Basket baller moves as named, timed poses, in order of play. Decisions stay in the actor's methods. */
export const BASKET_BALLER_MOVES = {
  basketBallerPatrol: {
    /** A roll below this makes him dribble two more strides before the throw. */
    dribbleAgainThreshold: 20,
    windUp: pose(poses.DribbleAtHip, 2, 'stop'),
    raiseBall: pose(poses.BallRaised, 3),
    throwBall: pose(poses.RaisedKnee, 1),
    extraThrowUpdates: 5,
    ball: {
      preset: SpawnPreset.Basketball,
      behavior: SpawnBehavior.Default,
      xOffset: 48,
      yOffset: -41,
      inheritFacing: true,
    },
  },
  basketBallerWalk: {
    dribble: [
      groundedPose(poses.DribbleAtHip, 2, { speed: 3.0 }),
      pose(poses.DribbleRaised, 2),
      pose(poses.DribbleMid, 2),
      pose(poses.DribbleLow, 2),
    ],
  },
} as const;
