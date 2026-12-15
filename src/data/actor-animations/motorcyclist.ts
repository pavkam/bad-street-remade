import { actorPoses } from '../actor-poses.js';
import { EntityKind } from '../../game/entities/kinds.js';
import { SoundCueId } from '../../game/audio/sound-cues.js';
import { pose } from './frames.js';

const poses = actorPoses[EntityKind.Motorcyclist].frames;

/** Motorcyclist moves as named poses; he is flung away at a speed that falls every update. */
export const MOTORCYCLIST_MOVES = {
  motorcyclistImpact: {
    impactCue: SoundCueId.Knockback,
    flungFirst: pose(poses.ImpactRaised, 1, { speed: 24.0 }),
    flungSecond: pose(poses.ImpactRaised, 1, { speed: 21.0 }),
    flungThird: pose(poses.ImpactRaised, 1, { speed: 18.0 }),
    flungFourth: pose(poses.ImpactRaised, 1, { speed: 15.0 }),
    skidding: pose(poses.ImpactRecoil, 1, { speed: 12.0 }),
  },
  finishMotorcyclistImpact: {
    healthCost: 10,
    finishCue: SoundCueId.FuseImpact,
    crash: pose(poses.ImpactRecoil, 4, 'stop'),
    scoreAward: 500,
  },
} as const;
