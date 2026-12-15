import { actorPoses } from '../../../data/actor-poses.js';
import { InteractionId } from '../../../data/hits.js';
import { EntityKind } from '../../entities/kinds.js';
import { SoundCueId } from '../../audio/sound-cues.js';
import { motionOptions, step } from './frames.js';
import type { ActorMotion } from '../actor.js';

/** The recovery draws the motorcyclist: riding upright, crouched over the bars, or hidden. */
const poses = actorPoses[EntityKind.Motorcyclist].frames;

/** Vertical step and sideways speed of each update of the ride-through (the rider bounces along). */
const BOUNCE: readonly (readonly [step: number, speed: ActorMotion])[] = [
  [-8, { speed: 15.0 }],
  [-6, { speed: 12.0 }],
  [3, 'preserve'],
  [-4, 'preserve'],
  [3, 'preserve'],
  [1, 'preserve'],
  [-2, 'preserve'],
  [3, 'preserve'],
  [-3, 'preserve'],
  [-2, 'preserve'],
  [1, 'preserve'],
  [5, 'preserve'],
  [9, 'preserve'],
];

/** Motorcyclist recovery routines (the wait for the player to move, then the ride-through). */
export const RECOVERY_MOVES = {
  beginFixedRecovery: {
    waiting: step(poses.Hidden, { stop: true }),
    appear: step(poses.RideForward),
    recoveryCue: SoundCueId.Recovery,
  },
  restartFacingRecovery: {
    waiting: step(poses.Hidden, { stop: true }),
    recoveryCue: SoundCueId.Recovery,
    waitingAgain: step(poses.Hidden, { stop: true }),
    appear: step(poses.RideForward),
  },
  fallingRecovery: {
    rideIn: step(poses.RideForward, { speed: 27.0 }),
    crouch: step(poses.RideCrouched, { speed: 27.0 }),
    /** The two drawings alternate; the first update of the bounce is crouched. */
    bounce: BOUNCE.map(([shift, motion], index) =>
      step(index % 2 === 0 ? poses.RideCrouched : poses.RideForward, {
        shift,
        ...motionOptions(motion),
      }),
    ),
    hit: { definition: InteractionId.RidingMotorcyclist, anchor: 40 },
  },
} as const;
