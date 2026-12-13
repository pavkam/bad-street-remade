import { InteractionId } from '../entities.js';
import { BombImage } from '../sprite-frames.js';
import { SoundCueId } from '../sound-cues.js';
import { aloft, displaced, pose } from './frames.js';

/** A thrown object's own sheet has two drawings that its flight and bounce alternate between. */
const ThrownImage = { First: 0, Second: 1 } as const;

/** Rise and fall of a bounce, in vertical steps per update (negative is upward). */
const BOUNCE_ARC = [-16, -9, -4, -2, -1, 0, 0, 1, 2, 4, 9, 16];

/** Moves shared by every thrown object (bomb, flying heart, granny purse) as named poses. */
export const THROWN_OBJECT_MOVES = {
  bombFuse: {
    drop: displaced(BombImage.FuseFirst, 1, 21),
    /** The fuse sputters between two drawings while the bomb waits. */
    sputter: [pose(BombImage.FuseFirst, 1, 'stop'), pose(BombImage.FuseSecond, 1)],
    extraSputters: 25,
    blastCue: SoundCueId.FuseImpact,
    blast: [
      pose(BombImage.FuseFirst, 1),
      displaced(BombImage.Explosion, 1, 5),
      displaced(BombImage.FuseFirst, 1, -5),
      displaced(BombImage.Explosion, 2, 5),
    ],
  },
  bonusBounce: {
    scoreAward: 500,
    bounce: BOUNCE_ARC.map((step, index) =>
      aloft(
        index % 2 === 0 ? ThrownImage.First : ThrownImage.Second,
        step,
        index === 0 ? { speed: 9.0 } : 'preserve',
      ),
    ),
  },
  collectableApproach: {
    hover: displaced(ThrownImage.First, 2, 1),
    extraHovers: 5,
    bobUp: displaced(ThrownImage.First, 1, -2, { speed: 1.5 }),
    bobDown: aloft(ThrownImage.Second, -3),
    extraBobs: 6,
    pickup: { definition: InteractionId.Pickup, anchor: null },
    scoreAward: 1000,
    pickupCue: SoundCueId.ExtraLife,
  },
  travelingImpact: {
    flight: pose(ThrownImage.First, 1, { speed: 18.0 }),
    hit: { definition: InteractionId.ThrownObjectHit, anchor: null },
    hitCue: SoundCueId.Silence,
  },
  finishTravelingImpact: {
    expireCue: SoundCueId.Silence,
  },
} as const;
