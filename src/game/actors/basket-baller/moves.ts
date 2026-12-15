import { SpawnPreset } from '../../entities/spawn-presets.js';
import { SpawnBehavior } from '../action.js';
import { step } from '../../../data/actor-animations/frames.js';
import { basketBallerSheet } from './poses.js';

const poses = basketBallerSheet.frames;

/** Basket baller moves as named, timed poses, in order of play. Decisions stay in the actor's methods. */
export const BASKET_BALLER_MOVES = {
  basketBallerPatrol: {
    /** A roll below this makes him dribble two more strides before the throw. */
    dribbleAgainThreshold: 20,
    windUp: step(poses.DribbleAtHip, { hold: 2, stop: true }),
    raiseBall: step(poses.BallRaised, { hold: 3 }),
    throwBall: step(poses.RaisedKnee),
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
      step(poses.DribbleAtHip, { hold: 2, ground: true, speed: 3.0 }),
      step(poses.DribbleRaised, { hold: 2 }),
      step(poses.DribbleMid, { hold: 2 }),
      step(poses.DribbleLow, { hold: 2 }),
    ],
  },
} as const;
