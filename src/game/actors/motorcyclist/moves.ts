import { SoundCueId } from '../../../data/sound-cues.js';
import { step } from '../../../data/actor-animations/frames.js';
import { motorcyclistSheet } from './poses.js';

const poses = motorcyclistSheet.frames;

/** Motorcyclist moves as named poses; he is flung away at a speed that falls every update. */
export const MOTORCYCLIST_MOVES = {
  motorcyclistImpact: {
    impactCue: SoundCueId.Knockback,
    flungFirst: step(poses.ImpactRaised, { speed: 24.0 }),
    flungSecond: step(poses.ImpactRaised, { speed: 21.0 }),
    flungThird: step(poses.ImpactRaised, { speed: 18.0 }),
    flungFourth: step(poses.ImpactRaised, { speed: 15.0 }),
    skidding: step(poses.ImpactRecoil, { speed: 12.0 }),
  },
  finishMotorcyclistImpact: {
    healthCost: 10,
    finishCue: SoundCueId.FuseImpact,
    crash: step(poses.ImpactRecoil, { hold: 4, stop: true }),
    scoreAward: 500,
  },
} as const;
