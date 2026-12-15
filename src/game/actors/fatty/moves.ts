import { InteractionId } from '../../../data/hits.js';
import { step } from '../../../data/actor-animations/frames.js';
import { fattySheet } from './poses.js';

const poses = fattySheet.frames;

/** Fatty moves as named, timed poses, in order of play. Decisions stay in the actor's methods. */
export const FATTY_MOVES = {
  fattyStrike: {
    charge: step(poses.StrikeReady, { hold: 4, speed: 6.0 }),
    bump: step(poses.BellyStrike),
    extraBumps: 1,
    hit: { definition: InteractionId.FattyBelly, anchor: null },
  },
  fattyWalk: {
    stride: [
      step(poses.WalkWide, { hold: 2, ground: true, speed: 4.5 }),
      step(poses.WalkUpright, { hold: 2 }),
      step(poses.WalkForward, { hold: 2 }),
      step(poses.WalkBent, { hold: 2 }),
    ],
  },
} as const;
