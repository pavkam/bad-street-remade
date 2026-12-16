import { InteractionId } from '../interactions.js';
import { SoundCueId } from '../../audio/sound-cues.js';
import { motionOptions, step } from './frames.js';
import type { ActorMotion } from '../actor.js';

/** Vertical step and sideways speed of each update of the ride-through (the rider bounces along). */
/* eslint-disable @typescript-eslint/no-magic-numbers -- the original's heights and speeds, one pair per update */
const BOUNCE: readonly (readonly [step: number, speed: ActorMotion])[] = [
  [8, { speed: 15.0 }],
  [6, { speed: 12.0 }],
  [-3, 'preserve'],
  [4, 'preserve'],
  [-3, 'preserve'],
  [-1, 'preserve'],
  [2, 'preserve'],
  [-3, 'preserve'],
  [3, 'preserve'],
  [2, 'preserve'],
  [-1, 'preserve'],
  [-5, 'preserve'],
  [-9, 'preserve'],
];
/* eslint-enable @typescript-eslint/no-magic-numbers */

/** Motorcyclist recovery routines (the wait for the player to move, then the ride-through). */
export const RECOVERY_MOVES = {
  beginFixedRecovery: {
    waiting: step('recoveryHidden', { stop: true }),
    appear: step('recoveryRide'),
    recoveryCue: SoundCueId.Recovery,
  },
  restartFacingRecovery: {
    waiting: step('recoveryHidden', { stop: true }),
    recoveryCue: SoundCueId.Recovery,
    waitingAgain: step('recoveryHidden', { stop: true }),
    appear: step('recoveryRide'),
  },
  fallingRecovery: {
    rideIn: step('recoveryRide', { speed: 27.0 }),
    crouch: step('recoveryCrouched', { speed: 27.0 }),
    /** The two drawings alternate; the first update of the bounce is crouched. */
    bounce: BOUNCE.map(([shift, motion], index) =>
      step(index % 2 === 0 ? 'recoveryCrouched' : 'recoveryRide', {
        shift,
        ...motionOptions(motion),
      }),
    ),
    hit: { definition: InteractionId.RidingMotorcyclist, contactAhead: 40 },
  },
} as const;
