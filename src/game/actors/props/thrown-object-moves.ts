import { InteractionId } from '../../../data/hits.js';
import { SoundCueId } from '../../../data/sound-cues.js';
import { motionOptions, step } from '../../../data/actor-animations/frames.js';
import { bombSheet } from './poses.js';

const bombPoses = bombSheet.frames;

/** A thrown object's own sheet has two drawings that its flight and bounce alternate between. */
const ThrownImage = { First: 0, Second: 1 } as const;

/** Rise and fall of a bounce, in vertical steps per update (negative is upward). */
const BOUNCE_ARC = [-16, -9, -4, -2, -1, 0, 0, 1, 2, 4, 9, 16];

/** Moves shared by every thrown object (bomb, flying heart, granny purse) as named poses. */
export const THROWN_OBJECT_MOVES = {
  bombFuse: {
    drop: step(bombPoses.FuseFirst, { shift: 21 }),
    /** The fuse sputters between two drawings while the bomb waits. */
    sputter: [step(bombPoses.FuseFirst, { stop: true }), step(bombPoses.FuseSecond)],
    extraSputters: 25,
    blastCue: SoundCueId.FuseImpact,
    blast: [
      step(bombPoses.FuseFirst),
      step(bombPoses.Explosion, { shift: 5 }),
      step(bombPoses.FuseFirst, { shift: -5 }),
      step(bombPoses.Explosion, { hold: 2, shift: 5 }),
    ],
  },
  bonusBounce: {
    scoreAward: 500,
    bounce: BOUNCE_ARC.map((shift, index) =>
      step(index % 2 === 0 ? ThrownImage.First : ThrownImage.Second, {
        shift,
        ...motionOptions(index === 0 ? { speed: 9.0 } : 'preserve'),
      }),
    ),
  },
  collectableApproach: {
    hover: step(ThrownImage.First, { hold: 2, shift: 1 }),
    extraHovers: 5,
    bobUp: step(ThrownImage.First, { shift: -2, speed: 1.5 }),
    bobDown: step(ThrownImage.Second, { shift: -3 }),
    extraBobs: 6,
    pickup: { definition: InteractionId.Pickup, anchor: null },
    scoreAward: 1000,
    pickupCue: SoundCueId.ExtraLife,
  },
  travelingImpact: {
    flight: step(ThrownImage.First, { speed: 18.0 }),
    hit: { definition: InteractionId.ThrownObjectHit, anchor: null },
    hitCue: SoundCueId.Silence,
  },
  finishTravelingImpact: {
    expireCue: SoundCueId.Silence,
  },
} as const;
