import { InteractionId } from '../interactions.js';
import { SoundCueId } from '../../audio/sound-cues.js';
import { step } from '../shared/frames.js';

/** A heart's own sheet has two drawings that its hover and bob alternate between. */
const HeartImage = { First: 'thrownFirst', Second: 'thrownSecond' } as const;

/** The moves of a heart: it hovers, bobs and waits for the player to touch it. */
export const moves = {
  collectableApproach: {
    hover: step(HeartImage.First, { hold: 2, shift: -1 }),
    hovers: 7,
    bobUp: step(HeartImage.First, { shift: 2, speed: 1.5 }),
    bobDown: step(HeartImage.Second, { shift: 3 }),
    bobs: 8,
    pickup: { definition: InteractionId.Pickup, contactAhead: null },
    scoreAward: 1000,
    pickupCue: SoundCueId.ExtraLife,
  },
} as const;
