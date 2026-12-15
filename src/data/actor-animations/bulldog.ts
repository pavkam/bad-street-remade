import { actorPoses } from '../actor-poses.js';
import { InteractionId } from '../hits.js';
import { EntityKind } from '../../game/entities/kinds.js';
import { SoundCueId } from '../../game/audio/sound-cues.js';
import { aloft, displaced, groundedPose, pose } from './frames.js';

const poses = actorPoses[EntityKind.Bulldog].frames;

/** Bulldog moves as named, timed poses, in order of play. Decisions stay in the actor's methods. */
export const BULLDOG_MOVES = {
  bulldogNearAttack: {
    crouch: groundedPose(poses.SitUpright, 1),
    /** A roll at least this skips the barking and the two standing turns after the leap. */
    skipBarkThreshold: 50,
  },
  bulldogStandingAttack: {
    turn: pose(poses.CrouchTurn, 2, 'stop'),
    scoot: [pose(poses.SitWide, 2, { speed: 1.5 }), pose(poses.SitUpright, 2)],
    lookUp: pose(poses.FaceFront, 2, 'stop'),
  },
  bulldogSoundAttack: {
    barkCue: SoundCueId.BulldogAttack,
    sit: pose(poses.SitUpright, 3, 'stop'),
    bark: pose(poses.Bark, 3),
    extraBarks: 3,
  },
  bulldogLeapAttack: {
    takeoff: displaced(poses.Leap, 1, -11, { speed: 7.5 }),
    /** Rises, hangs at the top (0), then falls. */
    flight: [-9, -7, -5, -1, 0, 1, 5, 7].map((step) => aloft(poses.Leap, step)),
    touchdown: aloft(poses.SitWide, 11),
    settle: displaced(poses.SitWide, 3, 9),
  },
  bulldogLinkedAttack: {
    bite: groundedPose(poses.SitWide, 1),
    hit: { definition: InteractionId.BulldogBite, anchor: null },
  },
  bulldogHop: {
    pushOff: displaced(poses.SitWide, 2, 0, { speed: 4.5 }),
    arc: [-2, -1, 0, 1, 2].map((step) => aloft(poses.SitUpright, step)),
    land: pose(poses.SitWide, 2),
  },
} as const;
