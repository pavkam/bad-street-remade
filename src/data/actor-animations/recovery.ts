import { actorPoses } from '../actor-poses.js';
import { InteractionId } from '../hits.js';
import { EntityKind } from '../../game/entities/kinds.js';
import { SoundCueId } from '../../game/audio/sound-cues.js';
import { aloft, displaced, pose } from './frames.js';
import type { ActorMotion } from '../../game/actors/actor.js';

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
    waiting: pose(poses.Hidden, 1, 'stop'),
    appear: pose(poses.RideForward, 1),
    recoveryCue: SoundCueId.Recovery,
  },
  restartFacingRecovery: {
    waiting: pose(poses.Hidden, 1, 'stop'),
    recoveryCue: SoundCueId.Recovery,
    waitingAgain: pose(poses.Hidden, 1, 'stop'),
    appear: pose(poses.RideForward, 1),
  },
  fallingRecovery: {
    rideIn: displaced(poses.RideForward, 1, 0, { speed: 27.0 }),
    crouch: displaced(poses.RideCrouched, 1, 0, { speed: 27.0 }),
    /** The two drawings alternate; the first update of the bounce is crouched. */
    bounce: BOUNCE.map(([step, motion], index) =>
      aloft(index % 2 === 0 ? poses.RideCrouched : poses.RideForward, step, motion),
    ),
    hit: { definition: InteractionId.RidingMotorcyclist, anchor: 40 },
  },
} as const;
