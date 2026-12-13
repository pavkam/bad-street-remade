import { actorPoses } from '../actor-poses.js';
import { EntityKind } from '../../game/entities/kinds.js';
import { SpawnPreset } from '../../game/entities/spawn_presets.js';
import { SpawnBehavior } from '../../game/actors/action.js';
import { InteractionId } from '../entities.js';
import { SoundCueId } from '../sound-cues.js';
import type { ActorFrame } from '../../game/actors/actor.js';
import type { ActorAnimationDefinition } from './types.js';

const poses = actorPoses[EntityKind.Player].frames;

/** Horizontal shift of the rising strike's first two arc steps, then of the remaining steps. */
const LAUNCH_SHIFT = 6;
const CLIMB_SHIFT = 5;

/** One rising-strike arc step: the jump pose displaced vertically by `verticalStep`. */
function rising(verticalStep: number): ActorFrame {
  return { image: poses.Rising, duration: 1, verticalStep, motion: 'preserve' };
}

/** A pose held in place for `duration` updates. */
function pose(image: number, duration: number): ActorFrame {
  return { image, duration, verticalStep: 0, motion: 'preserve' };
}

/** The ready stance on the ground; every move that returns control to the player ends here. */
const READY_ON_GROUND: ActorFrame = {
  image: poses.Ready,
  duration: 1,
  verticalStep: 'ground',
  motion: 'stop',
};

/** Moves authored as named, timed poses, in order of play. Decisions stay in the actor's methods. */
export const PLAYER_MOVES = {
  /** Hop into the air along a fixed vertical arc, hitting low on every step, then land. */
  risingStrike: {
    windUp: { image: poses.Ready, duration: 2, verticalStep: 0, motion: 'stop' },
    arc: [
      { frame: rising(-16), shiftBefore: LAUNCH_SHIFT },
      { frame: rising(-2), shiftBefore: LAUNCH_SHIFT },
      { frame: rising(-1), shiftBefore: CLIMB_SHIFT },
      { frame: rising(0), shiftBefore: CLIMB_SHIFT },
      { frame: rising(1), shiftBefore: CLIMB_SHIFT },
      { frame: rising(2), shiftBefore: CLIMB_SHIFT },
      { frame: rising(16), shiftBefore: CLIMB_SHIFT },
    ],
    landing: READY_ON_GROUND,
    hit: { definition: InteractionId.Low, anchor: 34 },
  },
  /** Reach out and grab; a miss whiffs, a catch holds and may draw the dog's compliment. */
  forwardThrow: {
    grab: { image: poses.ThrowReach, duration: 1, verticalStep: 0, motion: 'preserve' },
    hit: { definition: InteractionId.Knockback, anchor: 44 },
    whiff: [
      { image: poses.ThrowExtend, duration: 3, verticalStep: 0, motion: 'preserve' },
      { image: poses.ThrowReach, duration: 3, verticalStep: 0, motion: 'preserve' },
    ],
    holdExtend: { image: poses.ThrowExtend, duration: 3, verticalStep: 0, motion: 'preserve' },
    holdReach: { image: poses.ThrowReach, duration: 3, verticalStep: 0, motion: 'preserve' },
    dogBubble: {
      preset: SpawnPreset.SpeechBubble,
      behavior: SpawnBehavior.NiceDogBubble,
      xOffset: 24,
      yOffset: 1,
      inheritFacing: false,
    },
  },
  /** Crouch back, slide forward into a low kick, then recover. */
  sweep: {
    guard: { image: poses.SweepGuard, duration: 2, verticalStep: 0, motion: 'preserve' },
    crouch: { image: poses.GuardBent, duration: 2, verticalStep: 0, motion: 'preserve' },
    turn: { image: poses.SweepTurn, duration: 2, verticalStep: 0, motion: 'preserve' },
    kick: { image: poses.SideKick, duration: 1, verticalStep: 0, motion: 'preserve' },
    kickHold: { image: poses.SideKick, duration: 3, verticalStep: 0, motion: 'preserve' },
    recover: { image: poses.Ready, duration: 1, verticalStep: 0, motion: 'preserve' },
    settle: { image: poses.Ready, duration: 1, verticalStep: 'ground', motion: 'stop' },
    crouchShift: -42,
    returnShift: 42,
    hit: { definition: InteractionId.Upper, anchor: 44 },
    hitCue: SoundCueId.Knockback,
  },
  /** Hit with a straight strike; against a fatty it knocks them flat, otherwise it lifts the target. */
  raisedStrike: {
    strike: pose(poses.StrikeExtended, 1),
    hit: { definition: InteractionId.Lift, anchor: 50 },
    follow: [
      { frame: pose(poses.StrikeExtended, 2) },
      { frame: pose(poses.StrikeRecoil, 2), shiftBefore: 4 },
      { frame: pose(poses.LiftOverhead, 4), shiftBefore: 8 },
      { frame: pose(poses.JumpRaised, 2), shiftBefore: 2 },
    ],
    /** A fatty is too heavy to lift: the player strains, takes damage and collapses. */
    fattyStrain: pose(poses.Grounded, 4),
    fattyHealthCost: 1,
    fattyHurtCue: SoundCueId.Knockback,
    fattyCollapse: [
      pose(poses.Grounded, 4),
      pose(poses.Grounded, 4),
      pose(poses.Grounded, 4),
      pose(poses.FallingSeated, 1),
    ],
    dropShift: 6,
    drop: pose(poses.Squat, 1),
    settle: READY_ON_GROUND,
  },
  liftStrike: {
    lungeShift: 4,
    strike: pose(poses.StrikeExtended, 1),
    hit: { definition: InteractionId.Combination, anchor: 31 },
    pullBackShift: -4,
    missSettle: READY_ON_GROUND,
    hitCue: SoundCueId.LiftStrike,
    drive: pose(poses.StrikeExtended, 2),
    kneeDrive: pose(poses.KneeDrive, 2),
    finish: pose(poses.Ready, 1),
  },
  turningStrike: {
    lungeShift: 4,
    strike: pose(poses.StrikeExtended, 2),
    hit: { definition: InteractionId.Airborne, anchor: 52 },
    missShift: -4,
    follow: [
      { frame: pose(poses.StrikeExtended, 3) },
      { frame: pose(poses.StrikeRecoil, 3), shiftBefore: -20 },
      { frame: pose(poses.KneeRaised, 3), shiftBefore: 14 },
      { frame: pose(poses.Ready, 3), shiftBefore: 12 },
    ],
    settle: READY_ON_GROUND,
  },
  forwardStrike: {
    lungeShift: 4,
    strike: pose(poses.StrikeExtended, 2),
    hit: { definition: InteractionId.Linked, anchor: 52 },
    pullBackShift: -4,
    extension: pose(poses.StrikeExtended, 4),
    recoilShift: -20,
    recoil: pose(poses.StrikeRecoil, 3),
    hitCue: SoundCueId.ForwardStrike,
    bendShift: 20,
    bend: pose(poses.BentForward, 3),
    returnPose: pose(poses.StrikeRecoil, 3),
    settle: READY_ON_GROUND,
  },
  extendedStrike: {
    reachShift: -10,
    reach: pose(poses.OverheadReach, 2),
    punchShift: 10,
    punch: pose(poses.AirPunch, 2),
    hit: { definition: InteractionId.Forward, anchor: 44 },
    hitCue: SoundCueId.LowHit,
    followThrough: pose(poses.AirPunch, 2),
    settle: READY_ON_GROUND,
  },
  shortPunch: {
    strikeCue: SoundCueId.Punch,
    strike: pose(poses.ShortPunch, 1),
    hit: { definition: InteractionId.Knockdown, anchor: 44 },
    followThrough: pose(poses.ShortPunch, 3),
    settle: READY_ON_GROUND,
  },
  /** Recovered interior entry; retained for original-program correspondence. */
  alternatePunch: {
    strikeCue: SoundCueId.Punch,
    strike: pose(poses.AlternatePunch, 1),
    hit: { definition: InteractionId.Knockdown, anchor: 44 },
    followThrough: pose(poses.AlternatePunch, 3),
    settle: READY_ON_GROUND,
  },
  /** Recovered interior entry; retained for original-program correspondence. */
  shortStrike: {
    lungeShift: 4,
    lunge: pose(poses.StrikeExtended, 2),
    recoilShift: -20,
    recoil: pose(poses.StrikeRecoil, 2),
    recoverShift: 16,
    recover: pose(poses.Ready, 1),
  },
  combinationStrike: {
    strikeCue: SoundCueId.Punch,
    strike: pose(poses.ShortPunch, 1),
    hit: { definition: InteractionId.Stagger, anchor: 44 },
    followThrough: [
      pose(poses.ShortPunch, 2),
      pose(poses.Ready, 2),
      pose(poses.AlternatePunch, 3),
      pose(poses.Ready, 1),
    ],
    settle: READY_ON_GROUND,
  },
} as const;

/** Poses, timing and rule values for native actor routines. No control-flow records. */
export const ANIMATION_CONTENT = {
  heldGuard: {
    frames: [
      { image: poses.GuardBent, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.Ready, duration: 1, verticalStep: 0, motion: 'preserve' },
    ],
    shifts: [-20, 20],
  },
  jumpKick: {
    frames: [
      { image: poses.JumpRaised, duration: 1, verticalStep: -24, motion: { speed: 3.0 } },
      { image: poses.JumpRaised, duration: 1, verticalStep: -10, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: -6, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: -4, motion: 'preserve' },
      { image: poses.FlyingKick, duration: 1, verticalStep: 9, motion: 'preserve' },
      { image: poses.FlyingKick, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.FlyingKick, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.FlyingKick, duration: 1, verticalStep: 3, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: -8, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: 6, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: 10, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: 24, motion: 'preserve' },
      { image: poses.WalkUpright, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.Ready, duration: 1, verticalStep: 'ground', motion: 'stop' },
    ],
    sounds: [11],
    interactions: [{ definition: 5, anchor: null }],
  },
  runningJump: {
    frames: [
      { image: poses.JumpTucked, duration: 1, verticalStep: -16, motion: { speed: 6.0 } },
      { image: poses.JumpTucked, duration: 1, verticalStep: -11, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: -8, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: -5, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: -2, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: -1, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: 1, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: 2, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: 5, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: 8, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: 11, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: 16, motion: 'preserve' },
      { image: poses.WalkUpright, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: -1, motion: { speed: 6.0 } },
      { image: poses.JumpTucked, duration: 1, verticalStep: -15, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: -8, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: -2, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: -1, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: 1, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: 2, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: 8, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: 15, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: 1, motion: 'preserve' },
      { image: poses.WalkUpright, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: -24, motion: { speed: 3.0 } },
      { image: poses.JumpRaised, duration: 1, verticalStep: -10, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: -6, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: -2, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: 2, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: 6, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: 10, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: 24, motion: 'preserve' },
      { image: poses.WalkUpright, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: -16, motion: { speed: 3.0 } },
      { image: poses.JumpRaised, duration: 1, verticalStep: -4, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: -1, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: 1, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: 4, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: 16, motion: 'preserve' },
      { image: poses.WalkUpright, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
    sounds: [11, 12],
  },
  standingJump: {
    frames: [
      { image: poses.JumpTucked, duration: 1, verticalStep: -16, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: -11, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: -8, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: -5, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: -2, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: -1, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: 1, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: 2, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: 5, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: 8, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: 11, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: 16, motion: 'preserve' },
      { image: poses.WalkUpright, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: -1, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: -15, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: -8, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: -2, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: -1, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: 1, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: 2, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: 8, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: 15, motion: 'preserve' },
      { image: poses.JumpTucked, duration: 1, verticalStep: 1, motion: 'preserve' },
      { image: poses.WalkUpright, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: -24, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: -10, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: -6, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: -2, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: 2, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: 6, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: 10, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: 24, motion: 'preserve' },
      { image: poses.WalkUpright, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: -16, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: -4, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: -1, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: 1, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: 4, motion: 'preserve' },
      { image: poses.JumpRaised, duration: 1, verticalStep: 16, motion: 'preserve' },
      { image: poses.WalkUpright, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
    sounds: [11, 12],
  },
  idle: {
    frames: [{ image: poses.Ready, duration: 1, verticalStep: 0, motion: 'preserve' }],
  },
  heldCrouch: {
    frames: [{ image: poses.Crouch, duration: 1, verticalStep: 0, motion: 'stop' }],
  },
  walkWhileHeld: {
    frames: [
      { image: poses.Ready, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.WalkWide, duration: 3, verticalStep: 0, motion: { speed: 3.0 } },
      { image: poses.WalkUpright, duration: 3, verticalStep: 0, motion: 'preserve' },
      { image: poses.WalkFrontFoot, duration: 3, verticalStep: 0, motion: 'preserve' },
      { image: poses.WalkBent, duration: 3, verticalStep: 0, motion: 'preserve' },
    ],
  },
  repeatedStrike: {
    frames: [
      { image: poses.StrikeExtended, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.Ready, duration: 1, verticalStep: 'ground', motion: 'stop' },
      { image: poses.StrikeRecoil, duration: 4, verticalStep: 0, motion: 'preserve' },
      { image: poses.StrikeRaised, duration: 4, verticalStep: 0, motion: 'preserve' },
      { image: poses.StrikeRecoil, duration: 4, verticalStep: 0, motion: 'preserve' },
      { image: poses.StrikeRecoil, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.StrikeRecoil, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.StrikeRaised, duration: 3, verticalStep: 0, motion: 'preserve' },
      { image: poses.StrikeRecoil, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.StrikeRecoil, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.StrikeRecoil, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.Ready, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
    shifts: [18, -18],
    interactions: [{ definition: 10, anchor: 48 }],
  },
  heldLinkedStrike: {
    frames: [
      { image: poses.StrikeExtended, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: poses.StrikeExtended, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.StrikeRecoil, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.Grounded, duration: 4, verticalStep: 0, motion: 'preserve' },
      { image: poses.Grounded, duration: 4, verticalStep: 0, motion: 'preserve' },
      { image: poses.Grounded, duration: 4, verticalStep: 0, motion: 'preserve' },
      { image: poses.Grounded, duration: 4, verticalStep: 0, motion: 'preserve' },
      { image: poses.FallingSeated, duration: 1, verticalStep: 0, motion: 'preserve' },
      { image: poses.GrabOverhead, duration: 3, verticalStep: 0, motion: 'preserve' },
      { image: poses.LiftOverhead, duration: 3, verticalStep: 0, motion: 'preserve' },
      { image: poses.GrabOverhead, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.LiftOverhead, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.StrikeExtended, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.Ready, duration: 1, verticalStep: 'ground', motion: 'stop' },
    ],
    sounds: [20, 17, 2],
    healthCosts: [1],
    shifts: [4, -20, 10, 20, -14],
    interactions: [{ definition: 13, anchor: 50 }],
  },
  slidingKnockdown: {
    frames: [
      { image: poses.Grounded, duration: 1, verticalStep: 'ground', motion: { speed: 12.0 } },
      { image: poses.Grounded, duration: 1, verticalStep: 0, motion: { speed: 9.0 } },
      { image: poses.Grounded, duration: 1, verticalStep: 0, motion: { speed: 6.0 } },
      { image: poses.Grounded, duration: 1, verticalStep: 0, motion: { speed: 3.0 } },
      { image: poses.Grounded, duration: 1, verticalStep: 0, motion: 'stop' },
      { image: poses.Grounded, duration: 2, verticalStep: 0, motion: 'preserve' },
      { image: poses.Grounded, duration: 4, verticalStep: 0, motion: 'preserve' },
      { image: poses.Grounded, duration: 4, verticalStep: 0, motion: 'preserve' },
      { image: poses.Grounded, duration: 4, verticalStep: 0, motion: 'preserve' },
      { image: poses.Grounded, duration: 4, verticalStep: 0, motion: 'preserve' },
      { image: poses.FallingSeated, duration: 2, verticalStep: 0, motion: 'preserve' },
    ],
    sounds: [23],
    repeatCounts: [20],
    healthCosts: [5],
  },
} as const satisfies Readonly<Record<string, ActorAnimationDefinition>>;
