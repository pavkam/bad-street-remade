import { InteractionId } from '../interactions.js';
import { SoundCueId } from '../../audio/sound-cues.js';
import { hop, step } from '../shared/frames.js';
import { sheet } from './poses.js';

const poses = sheet.poses;

/** Bulldog moves as named steps, in order of play. Decisions stay in the actor's methods. */
export const moves = {
  nearAttack: {
    crouch: step(poses.SitUpright, { ground: true }),
  },
  standingAttack: {
    turn: step(poses.CrouchTurn, { hold: 2, stop: true }),
    scoot: [step(poses.SitWide, { hold: 2, speed: 1.5 }), step(poses.SitUpright, { hold: 2 })],
    lookUp: step(poses.FaceFront, { hold: 2, stop: true }),
  },
  soundAttack: {
    barkCue: SoundCueId.BulldogAttack,
    sit: step(poses.SitUpright, { hold: 3, stop: true }),
    bark: step(poses.Bark, { hold: 3 }),
    barks: 5,
  },
  leapAttack: {
    takeoff: step(poses.Leap, { shift: 11, speed: 7.5 }),
    /** Rises, hangs at the top (0), then falls. */
    // eslint-disable-next-line @typescript-eslint/no-magic-numbers -- the original's heights, one per update
    flight: [9, 7, 5, 1, 0, -1, -5, -7].map((shift) => step(poses.Leap, { shift })),
    touchdown: step(poses.SitWide, { shift: -11 }),
    settle: step(poses.SitWide, { hold: 3, shift: -9 }),
  },
  linkedAttack: {
    bite: step(poses.SitWide, { ground: true }),
    hit: { definition: InteractionId.Bite, contactAhead: null },
  },
  hop: {
    pushOff: step(poses.SitWide, { hold: 2, speed: 4.5 }),
    arc: hop([2, 1]).map((shift) => step(poses.SitUpright, { shift })),
    land: step(poses.SitWide, { hold: 2 }),
  },
} as const;
