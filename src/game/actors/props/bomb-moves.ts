import { SoundCueId } from '../../audio/sound-cues.js';
import { motionOptions, step } from '../shared/frames.js';

/** A bomb's own sheet has two fuse drawings and the blast. */
const BombImage = { First: 'thrownFirst', Second: 'thrownSecond', Blast: 'fuseBlast' } as const;

/** Rise and fall of a bounce, in vertical steps per update (negative is upward). */
const BOUNCE_ARC = [16, 9, 4, 2, 1, 0, 0, -1, -2, -4, -9, -16];

/** The moves of a bomb: it fuses and explodes where it falls, or bounces away when the player grabs it. */
export const moves = {
  bombFuse: {
    drop: step(BombImage.First, { shift: -21 }),
    /** The fuse sputters between two drawings while the bomb waits. */
    sputter: [step(BombImage.First, { stop: true }), step(BombImage.Second)],
    sputters: 27,
    blastCue: SoundCueId.FuseImpact,
    blast: [
      step(BombImage.First),
      step(BombImage.Blast, { shift: -5 }),
      step(BombImage.First, { shift: 5 }),
      step(BombImage.Blast, { hold: 2, shift: -5 }),
    ],
  },
  bonusBounce: {
    scoreAward: 500,
    bounce: BOUNCE_ARC.map((shift, index) =>
      step(index % 2 === 0 ? BombImage.First : BombImage.Second, {
        shift,
        ...motionOptions(index === 0 ? { speed: 9.0 } : 'preserve'),
      }),
    ),
  },
} as const;
