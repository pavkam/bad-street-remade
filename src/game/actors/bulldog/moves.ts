import { InteractionId } from '../../../data/hits.js';
import { SoundCueId } from '../../../data/sound-cues.js';
import { step } from '../../../data/actor-animations/frames.js';
import { bulldogSheet } from './poses.js';

const poses = bulldogSheet.frames;

/** Bulldog moves as named steps, in order of play. Decisions stay in the actor's methods. */
export const BULLDOG_MOVES = {
  bulldogNearAttack: {
    crouch: step(poses.SitUpright, { ground: true }),
    /** A roll at least this skips the barking and the two standing turns after the leap. */
    skipBarkThreshold: 50,
  },
  bulldogStandingAttack: {
    turn: step(poses.CrouchTurn, { hold: 2, stop: true }),
    scoot: [step(poses.SitWide, { hold: 2, speed: 1.5 }), step(poses.SitUpright, { hold: 2 })],
    lookUp: step(poses.FaceFront, { hold: 2, stop: true }),
  },
  bulldogSoundAttack: {
    barkCue: SoundCueId.BulldogAttack,
    sit: step(poses.SitUpright, { hold: 3, stop: true }),
    bark: step(poses.Bark, { hold: 3 }),
    extraBarks: 3,
  },
  bulldogLeapAttack: {
    takeoff: step(poses.Leap, { shift: -11, speed: 7.5 }),
    /** Rises, hangs at the top (0), then falls. */
    flight: [-9, -7, -5, -1, 0, 1, 5, 7].map((shift) => step(poses.Leap, { shift })),
    touchdown: step(poses.SitWide, { shift: 11 }),
    settle: step(poses.SitWide, { hold: 3, shift: 9 }),
  },
  bulldogLinkedAttack: {
    bite: step(poses.SitWide, { ground: true }),
    hit: { definition: InteractionId.BulldogBite, anchor: null },
  },
  bulldogHop: {
    pushOff: step(poses.SitWide, { hold: 2, speed: 4.5 }),
    arc: [-2, -1, 0, 1, 2].map((shift) => step(poses.SitUpright, { shift })),
    land: step(poses.SitWide, { hold: 2 }),
  },
} as const;
