import { InteractionId } from '../interactions.js';
import { step } from '../shared/frames.js';
import { sheet } from './poses.js';

const poses = sheet.poses;

/** Fatty moves as named, timed poses, in order of play. Decisions stay in the actor's methods. */
export const moves = {
  strike: {
    charge: step(poses.StrikeReady, { hold: 4, speed: 6.0 }),
    bump: step(poses.BellyStrike),
    bumps: 3,
    hit: { definition: InteractionId.Belly, contactAhead: null },
  },
  walk: {
    stride: [
      step(poses.WalkWide, { hold: 2, ground: true, speed: 4.5 }),
      step(poses.WalkUpright, { hold: 2 }),
      step(poses.WalkForward, { hold: 2 }),
      step(poses.WalkBent, { hold: 2 }),
    ],
  },
} as const;
