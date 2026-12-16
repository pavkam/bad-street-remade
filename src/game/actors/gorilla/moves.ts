import { InteractionId } from '../interactions.js';
import { SpawnPreset } from '../../entities/spawn-presets.js';
import { SpawnBehavior } from '../action.js';
import { SoundCueId } from '../../audio/sound-cues.js';
import { step } from '../shared/frames.js';
import { attackSheet, sheet } from './poses.js';
import { ReactionSize } from '../shared/combat-moves.js';

const attackPoses = attackSheet.poses;

const poses = sheet.poses;

/** The leap's flight is the same for the jump attack and the plain leap. */
const LEAP_FLIGHT = {
  crouch: step(poses.LeapExtended, { ground: true }),
  tuck: step(poses.LeapTucked),
  /** Rises fast, then slows to the top of the arc. */
  // eslint-disable-next-line @typescript-eslint/no-magic-numbers -- the original's heights, one per update
  ascent: [19, 10, 6, 3, 2, 0].map((shift) => step(poses.LeapTucked, { shift })),
  descent: [
    step(poses.Landing),
    step(poses.Landing, { shift: -2 }),
    step(poses.Landing, { shift: -3 }),
    step(poses.Landing, { shift: -6 }),
    step(poses.Landing, { shift: -10 }),
    step(poses.Landing, { ground: true }),
    step(poses.WalkTall),
  ],
  touchdown: step(poses.WalkTall),
  landingCue: SoundCueId.Landing,
  leapSize: ReactionSize.Narrow,
  restoreSize: 'previous',
} as const;

/** Gorilla moves as named, timed poses, in order of play. Decisions stay in the actor's methods. */
export const moves = {
  nearAttack: {
    windUp: step(poses.KnuckleStand, { hold: 2 }),
    retreatWalks: 3,
  },
  boundaryApproach: {
    beforeProjectile: step(poses.KnuckleStand),
  },
  boundaryTurn: {
    turned: step(poses.KnuckleStand, { ground: true, stop: true }),
  },
  projectileAttack: {
    windUp: step(poses.KnuckleStand, { stop: true }),
    throwSequence: [
      step(poses.KnuckleStand),
      step(poses.ArmDrawn, { hold: 3 }),
      step(poses.ArmExtended, { hold: 3 }),
    ],
    throws: 3,
    recover: step(poses.KnuckleStand),
    attack: {
      preset: SpawnPreset.GorillaAttack,
      behavior: SpawnBehavior.LinkedAttack,
      xOffset: 48,
      yOffset: 41,
      inheritFacing: true,
    },
  },
  jumpAttack: {
    ...LEAP_FLIGHT,
    windUp: step(poses.KnuckleStand, { stop: true }),
    /** A shockwave particle is thrown out as he comes down. */
    shockwave: {
      preset: SpawnPreset.GorillaAttack,
      behavior: SpawnBehavior.Default,
      xOffset: 24,
      yOffset: 49,
      inheritFacing: true,
    },
    recover: step(poses.KnuckleStand),
  },
  walk: {
    stride: [
      step(poses.WalkBent, { hold: 3, shift: 2, speed: 3.0 }),
      step(poses.KnuckleStand, { hold: 3, ground: true }),
      step(poses.WalkTall, { hold: 3 }),
    ],
  },
  leap: {
    ...LEAP_FLIGHT,
    windUp: step(poses.KnuckleStand, { speed: 7.5 }),
  },
  swingArms: {
    reachFirst: step(attackPoses.ArmLevel, { stop: true }),
    holdFirst: step(attackPoses.ArmLevel, { hold: 2 }),
    reachSecond: step(attackPoses.ArmRaised),
    holdSecond: step(attackPoses.ArmRaised, { hold: 2 }),
    hit: { definition: InteractionId.Arms, contactAhead: null },
  },
} as const;
