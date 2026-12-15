import { InteractionId } from '../../../data/hits.js';
import { SpawnPreset } from '../../entities/spawn-presets.js';
import { SpawnBehavior } from '../action.js';
import { SoundCueId } from '../../../data/sound-cues.js';
import { step } from '../../../data/actor-animations/frames.js';
import { gorillaAttackSheet, gorillaSheet } from './poses.js';
import { AssetVariantId } from '../../../data/actor-animations/combat.js';

const attackPoses = gorillaAttackSheet.frames;

const poses = gorillaSheet.frames;

/** The leap's flight is the same for the jump attack and the plain leap. */
const LEAP_FLIGHT = {
  crouch: step(poses.LeapExtended, { ground: true }),
  tuck: step(poses.LeapTucked),
  /** Rises fast, then slows to the top of the arc. */
  ascent: [-19, -10, -6, -3, -2, 0].map((shift) => step(poses.LeapTucked, { shift })),
  descent: [
    step(poses.Landing),
    step(poses.Landing, { shift: 2 }),
    step(poses.Landing, { shift: 3 }),
    step(poses.Landing, { shift: 6 }),
    step(poses.Landing, { shift: 10 }),
    step(poses.Landing, { ground: true }),
    step(poses.WalkTall),
  ],
  touchdown: step(poses.WalkTall),
  landingCue: SoundCueId.Landing,
  leapVariant: AssetVariantId.Narrow,
  restoreVariant: 'previous',
} as const;

/** Gorilla moves as named, timed poses, in order of play. Decisions stay in the actor's methods. */
export const GORILLA_MOVES = {
  gorillaNearAttack: {
    windUp: step(poses.KnuckleStand, { hold: 2 }),
    retreatWalks: 1,
  },
  boundaryApproach: {
    beforeProjectile: step(poses.KnuckleStand),
    /** A roll at least this makes him jump-attack again instead of advancing on the player. */
    jumpAgainThreshold: 100,
  },
  boundaryTurn: {
    turned: step(poses.KnuckleStand, { ground: true, stop: true }),
  },
  gorillaProjectileAttack: {
    windUp: step(poses.KnuckleStand, { stop: true }),
    throwSequence: [
      step(poses.KnuckleStand),
      step(poses.ArmDrawn, { hold: 3 }),
      step(poses.ArmExtended, { hold: 3 }),
    ],
    extraThrows: 1,
    recover: step(poses.KnuckleStand),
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
    windUp: step(poses.KnuckleStand, { stop: true }),
    /** A shockwave particle is thrown out as he comes down. */
    shockwave: {
      preset: SpawnPreset.GorillaAttack,
      behavior: SpawnBehavior.Default,
      xOffset: 24,
      yOffset: -49,
      inheritFacing: true,
    },
    recover: step(poses.KnuckleStand),
  },
  gorillaWalk: {
    stride: [
      step(poses.WalkBent, { hold: 3, shift: -2, speed: 3.0 }),
      step(poses.KnuckleStand, { hold: 3, ground: true }),
      step(poses.WalkTall, { hold: 3 }),
    ],
  },
  gorillaLeap: {
    ...LEAP_FLIGHT,
    windUp: step(poses.KnuckleStand, { speed: 7.5 }),
  },
  swingGorillaArms: {
    reachFirst: step(attackPoses.ArmFirst, { stop: true }),
    holdFirst: step(attackPoses.ArmFirst, { hold: 2 }),
    reachSecond: step(attackPoses.ArmSecond),
    holdSecond: step(attackPoses.ArmSecond, { hold: 2 }),
    hit: { definition: InteractionId.GorillaArms, anchor: null },
  },
} as const;
