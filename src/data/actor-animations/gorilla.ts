import { actorPoses } from '../actor-poses.js';
import { InteractionId } from '../entities.js';
import { EntityKind } from '../../game/entities/kinds.js';
import { GorillaAttackImage } from '../sprite-frames.js';
import { SpawnPreset } from '../../game/entities/spawn_presets.js';
import { SpawnBehavior } from '../../game/actors/action.js';
import { SoundCueId } from '../sound-cues.js';
import { aloft, displaced, groundedPose, pose } from './frames.js';
import { AssetVariantId } from './combat.js';

const poses = actorPoses[EntityKind.Gorilla].frames;

/** The leap's flight is the same for the jump attack and the plain leap. */
const LEAP_FLIGHT = {
  crouch: groundedPose(poses.LeapExtended, 1),
  tuck: pose(poses.LeapTucked, 1),
  /** Rises fast, then slows to the top of the arc. */
  ascent: [-19, -10, -6, -3, -2, 0].map((step) => aloft(poses.LeapTucked, step)),
  descent: [
    pose(poses.Landing, 1),
    aloft(poses.Landing, 2),
    aloft(poses.Landing, 3),
    aloft(poses.Landing, 6),
    aloft(poses.Landing, 10),
    groundedPose(poses.Landing, 1),
    pose(poses.WalkTall, 1),
  ],
  touchdown: pose(poses.WalkTall, 1),
  landingCue: SoundCueId.Landing,
  leapVariant: AssetVariantId.Narrow,
  restoreVariant: 'previous',
} as const;

/** Gorilla moves as named, timed poses, in order of play. Decisions stay in the actor's methods. */
export const GORILLA_MOVES = {
  gorillaNearAttack: {
    windUp: pose(poses.KnuckleStand, 2),
    retreatWalks: 1,
  },
  boundaryApproach: {
    beforeProjectile: pose(poses.KnuckleStand, 1),
    /** A roll at least this makes him jump-attack again instead of advancing on the player. */
    jumpAgainThreshold: 100,
  },
  boundaryTurn: {
    turned: groundedPose(poses.KnuckleStand, 1, 'stop'),
  },
  gorillaProjectileAttack: {
    windUp: pose(poses.KnuckleStand, 1, 'stop'),
    throwSequence: [
      pose(poses.KnuckleStand, 1),
      pose(poses.ArmDrawn, 3),
      pose(poses.ArmExtended, 3),
    ],
    extraThrows: 1,
    recover: pose(poses.KnuckleStand, 1),
    attack: {
      preset: SpawnPreset.GorillaAttack,
      behavior: SpawnBehavior.LinkedAttack,
      xOffset: 48,
      yOffset: -41,
      inheritFacing: true,
    },
  },
  gorillaJumpAttack: {
    ...LEAP_FLIGHT,
    windUp: pose(poses.KnuckleStand, 1, 'stop'),
    /** A shockwave particle is thrown out as he comes down. */
    shockwave: {
      preset: SpawnPreset.GorillaAttack,
      behavior: SpawnBehavior.Default,
      xOffset: 24,
      yOffset: -49,
      inheritFacing: true,
    },
    recover: pose(poses.KnuckleStand, 1),
  },
  gorillaWalk: {
    stride: [
      displaced(poses.WalkBent, 3, -2, { speed: 3.0 }),
      groundedPose(poses.KnuckleStand, 3),
      pose(poses.WalkTall, 3),
    ],
  },
  gorillaLeap: {
    ...LEAP_FLIGHT,
    windUp: pose(poses.KnuckleStand, 1, { speed: 7.5 }),
  },
  swingGorillaArms: {
    reachFirst: pose(GorillaAttackImage.ArmFirst, 1, 'stop'),
    holdFirst: pose(GorillaAttackImage.ArmFirst, 2),
    reachSecond: pose(GorillaAttackImage.ArmSecond, 1),
    holdSecond: pose(GorillaAttackImage.ArmSecond, 2),
    hit: { definition: InteractionId.GorillaArms, anchor: null },
  },
} as const;
