import { SpawnPreset } from '../../entities/spawn-presets.js';
import { SpawnBehavior } from '../action.js';
import { InteractionId } from '../../../data/hits.js';
import { SoundCueId } from '../../../data/sound-cues.js';
import { motionOptions, step } from '../../../data/actor-animations/frames.js';
import { playerSheet } from './poses.js';
import type { ActorFrame, ActorMotion } from '../actor.js';
import type { JumpArcs } from '../../../data/actor-animations/types.js';

const poses = playerSheet.frames;

/** Horizontal shift of the rising strike's first two arc steps, then of the remaining steps. */
const LAUNCH_SHIFT = 6;
const CLIMB_SHIFT = 5;

/** How far the guard ducks back from the strike line before standing ready again. */
const GUARD_SHIFT = 20;

const rising = (verticalStep: number): ActorFrame => step(poses.Rising, { shift: verticalStep });

/** Vertical displacement of each update of a jump; the first update may set the horizontal speed. */
function jumpArc(
  image: number,
  steps: readonly number[],
  launch: ActorMotion,
): readonly ActorFrame[] {
  return steps.map((shift, index) =>
    step(image, { shift, ...motionOptions(index === 0 ? launch : 'preserve') }),
  );
}

const LOW_TUCKED_ARC = [-1, -15, -8, -2, -1, 0, 1, 2, 8, 15, 1];
const HIGH_RAISED_ARC = [-24, -10, -6, -2, 0, 2, 6, 10, 24];
const LOW_RAISED_ARC = [-16, -4, -1, 0, 1, 4, 16];

/**
 * The three jump arcs chosen by jump momentum (a fourth, 13-step tucked arc hung on the carry of the original's momentum callback 0000:5609, which always returns carry clear after its CLC, so it was never played; see increaseJumpMomentum), each ending on a standing landing pose. A running
 * jump launches with horizontal speed; a standing jump keeps whatever speed it has.
 */
function jumpArcs(tuckedLaunch: ActorMotion, raisedLaunch: ActorMotion): JumpArcs {
  const landing = step(poses.WalkUpright, { hold: 2 });

  return {
    lowTuck: { arc: jumpArc(poses.JumpTucked, LOW_TUCKED_ARC, tuckedLaunch), landing },
    highRaised: { arc: jumpArc(poses.JumpRaised, HIGH_RAISED_ARC, raisedLaunch), landing },
    lowRaised: { arc: jumpArc(poses.JumpRaised, LOW_RAISED_ARC, raisedLaunch), landing },
  };
}

/** The ready stance on the ground; every move that returns control to the player ends here. */
const READY_ON_GROUND: ActorFrame = step(poses.Ready, { ground: true, stop: true });

/** Moves authored as named, timed poses, in order of play. Decisions stay in the actor's methods. */
export const PLAYER_MOVES = {
  /** Hop into the air along a fixed vertical arc, hitting low on every step, then land. */
  risingStrike: {
    windUp: step(poses.Ready, { hold: 2, stop: true }),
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
    grab: step(poses.ThrowReach),
    hit: { definition: InteractionId.Knockback, anchor: 44 },
    whiff: [step(poses.ThrowExtend, { hold: 3 }), step(poses.ThrowReach, { hold: 3 })],
    holdExtend: step(poses.ThrowExtend, { hold: 3 }),
    holdReach: step(poses.ThrowReach, { hold: 3 }),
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
    guard: step(poses.SweepGuard, { hold: 2 }),
    crouch: step(poses.GuardBent, { hold: 2 }),
    turn: step(poses.SweepTurn, { hold: 2 }),
    kick: step(poses.SideKick),
    kickHold: step(poses.SideKick, { hold: 3 }),
    recover: step(poses.Ready),
    settle: step(poses.Ready, { ground: true, stop: true }),
    crouchShift: -42,
    returnShift: 42,
    hit: { definition: InteractionId.Upper, anchor: 44 },
    hitCue: SoundCueId.Knockback,
  },
  /** Hit with a straight strike; against a fatty it knocks them flat, otherwise it lifts the target. */
  raisedStrike: {
    strike: step(poses.StrikeExtended),
    hit: { definition: InteractionId.Lift, anchor: 50 },
    follow: [
      { frame: step(poses.StrikeExtended, { hold: 2 }) },
      { frame: step(poses.StrikeRecoil, { hold: 2 }), shiftBefore: 4 },
      { frame: step(poses.LiftOverhead, { hold: 4 }), shiftBefore: 8 },
      { frame: step(poses.JumpRaised, { hold: 2 }), shiftBefore: 2 },
    ],
    /** A fatty is too heavy to lift: the player strains, takes damage and collapses. */
    fattyStrain: step(poses.Grounded, { hold: 4 }),
    fattyHealthCost: 1,
    fattyHurtCue: SoundCueId.Knockback,
    fattyCollapse: [
      step(poses.Grounded, { hold: 4 }),
      step(poses.Grounded, { hold: 4 }),
      step(poses.Grounded, { hold: 4 }),
      step(poses.FallingSeated),
    ],
    dropShift: 6,
    drop: step(poses.Squat),
    settle: READY_ON_GROUND,
  },
  liftStrike: {
    lungeShift: 4,
    strike: step(poses.StrikeExtended),
    hit: { definition: InteractionId.Combination, anchor: 31 },
    pullBackShift: -4,
    missSettle: READY_ON_GROUND,
    hitCue: SoundCueId.LiftStrike,
    drive: step(poses.StrikeExtended, { hold: 2 }),
    kneeDrive: step(poses.KneeDrive, { hold: 2 }),
    finish: step(poses.Ready),
  },
  turningStrike: {
    lungeShift: 4,
    strike: step(poses.StrikeExtended, { hold: 2 }),
    hit: { definition: InteractionId.Airborne, anchor: 52 },
    missShift: -4,
    follow: [
      { frame: step(poses.StrikeExtended, { hold: 3 }) },
      { frame: step(poses.StrikeRecoil, { hold: 3 }), shiftBefore: -20 },
      { frame: step(poses.KneeRaised, { hold: 3 }), shiftBefore: 14 },
      { frame: step(poses.Ready, { hold: 3 }), shiftBefore: 12 },
    ],
    settle: READY_ON_GROUND,
  },
  forwardStrike: {
    lungeShift: 4,
    strike: step(poses.StrikeExtended, { hold: 2 }),
    hit: { definition: InteractionId.Linked, anchor: 52 },
    pullBackShift: -4,
    extension: step(poses.StrikeExtended, { hold: 4 }),
    recoilShift: -20,
    recoil: step(poses.StrikeRecoil, { hold: 3 }),
    hitCue: SoundCueId.ForwardStrike,
    bendShift: 20,
    bend: step(poses.BentForward, { hold: 3 }),
    returnPose: step(poses.StrikeRecoil, { hold: 3 }),
    settle: READY_ON_GROUND,
  },
  extendedStrike: {
    reachShift: -10,
    reach: step(poses.OverheadReach, { hold: 2 }),
    punchShift: 10,
    punch: step(poses.AirPunch, { hold: 2 }),
    hit: { definition: InteractionId.Forward, anchor: 44 },
    hitCue: SoundCueId.LowHit,
    followThrough: step(poses.AirPunch, { hold: 2 }),
    settle: READY_ON_GROUND,
  },
  shortPunch: {
    strikeCue: SoundCueId.Punch,
    strike: step(poses.ShortPunch),
    hit: { definition: InteractionId.Knockdown, anchor: 44 },
    followThrough: step(poses.ShortPunch, { hold: 3 }),
    settle: READY_ON_GROUND,
  },
  /** Recovered interior entry; retained for original-program correspondence. */
  alternatePunch: {
    strikeCue: SoundCueId.Punch,
    strike: step(poses.AlternatePunch),
    hit: { definition: InteractionId.Knockdown, anchor: 44 },
    followThrough: step(poses.AlternatePunch, { hold: 3 }),
    settle: READY_ON_GROUND,
  },
  /** Recovered interior entry; retained for original-program correspondence. */
  shortStrike: {
    lungeShift: 4,
    lunge: step(poses.StrikeExtended, { hold: 2 }),
    recoilShift: -20,
    recoil: step(poses.StrikeRecoil, { hold: 2 }),
    recoverShift: 16,
    recover: step(poses.Ready),
  },
  combinationStrike: {
    strikeCue: SoundCueId.Punch,
    strike: step(poses.ShortPunch),
    hit: { definition: InteractionId.Stagger, anchor: 44 },
    followThrough: [
      step(poses.ShortPunch, { hold: 2 }),
      step(poses.Ready, { hold: 2 }),
      step(poses.AlternatePunch, { hold: 3 }),
      step(poses.Ready),
    ],
    settle: READY_ON_GROUND,
  },
  jumpKick: {
    takeoffCue: SoundCueId.Jump,
    launch: [
      step(poses.JumpRaised, { shift: -24, speed: 3.0 }),
      step(poses.JumpRaised, { shift: -10 }),
      step(poses.JumpRaised, { shift: -6 }),
      step(poses.JumpRaised, { shift: -4 }),
    ],
    kick: [
      step(poses.FlyingKick, { shift: 9 }),
      step(poses.FlyingKick),
      step(poses.FlyingKick),
      step(poses.FlyingKick, { shift: 3 }),
    ],
    hit: { definition: InteractionId.Light, anchor: null },
    descent: [
      step(poses.JumpRaised, { shift: -8 }),
      step(poses.JumpRaised, { shift: 6 }),
      step(poses.JumpRaised, { shift: 10 }),
      step(poses.JumpRaised, { shift: 24 }),
    ],
    landing: step(poses.WalkUpright, { hold: 2 }),
    settle: READY_ON_GROUND,
  },
  runningJump: {
    takeoffCue: SoundCueId.Jump,
    landingCue: SoundCueId.Landing,
    jumps: jumpArcs({ speed: 6.0 }, { speed: 3.0 }),
  },
  standingJump: {
    takeoffCue: SoundCueId.Jump,
    landingCue: SoundCueId.Landing,
    jumps: jumpArcs('preserve', 'preserve'),
  },
  idle: { stance: step(poses.Ready) },
  heldCrouch: { crouch: step(poses.Crouch, { stop: true }) },
  walkWhileHeld: {
    stand: step(poses.Ready),
    /** One walk cycle; the command is re-checked before each pose. */
    stride: [
      step(poses.WalkWide, { hold: 3, speed: 3.0 }),
      step(poses.WalkUpright, { hold: 3 }),
      step(poses.WalkFrontFoot, { hold: 3 }),
      step(poses.WalkBent, { hold: 3 }),
    ],
  },
  /** Held strike that swings again for as long as the player keeps the command. */
  repeatedStrike: {
    strike: step(poses.StrikeExtended),
    hit: { definition: InteractionId.HeldStrike, anchor: 48 },
    missSettle: READY_ON_GROUND,
    swingShift: 18,
    swingBackShift: -18,
    firstSwing: {
      windUp: step(poses.StrikeRecoil, { hold: 4 }),
      swing: step(poses.StrikeRaised, { hold: 4 }),
      recover: step(poses.StrikeRecoil, { hold: 4 }),
    },
    readyBetweenSwings: step(poses.StrikeRecoil, { hold: 2 }),
    nextSwing: {
      windUp: step(poses.StrikeRecoil),
      swing: step(poses.StrikeRaised, { hold: 3 }),
      recover: step(poses.StrikeRecoil, { hold: 2 }),
    },
    beforeNextSwing: step(poses.StrikeRecoil),
    finish: [step(poses.StrikeRecoil, { hold: 2 }), step(poses.Ready, { hold: 2 })],
  },
  /** Grab, lift overhead and throw; against a fatty the lift fails and the player collapses. */
  heldLinkedStrike: {
    lungeShift: 4,
    strike: step(poses.StrikeExtended, { stop: true }),
    hit: { definition: InteractionId.Transform, anchor: 50 },
    grab: step(poses.StrikeExtended, { hold: 2 }),
    recoilShift: -20,
    recoil: step(poses.StrikeRecoil, { hold: 2 }),
    liftCue: SoundCueId.HeldStrike,
    liftShift: 10,
    fattyStrain: step(poses.Grounded, { hold: 4 }),
    fattyHealthCost: 1,
    fattyHurtCue: SoundCueId.Knockback,
    fattyCollapse: [
      step(poses.Grounded, { hold: 4 }),
      step(poses.Grounded, { hold: 4 }),
      step(poses.Grounded, { hold: 4 }),
      step(poses.FallingSeated),
    ],
    heave: [step(poses.GrabOverhead, { hold: 3 }), step(poses.LiftOverhead, { hold: 3 })],
    hold: step(poses.GrabOverhead, { hold: 2 }),
    holdLifted: step(poses.LiftOverhead, { hold: 2 }),
    throwCue: SoundCueId.HeldStrikeFinale,
    throwShift: 20,
    throwPose: step(poses.StrikeExtended, { hold: 2 }),
    recoverShift: -14,
    settle: READY_ON_GROUND,
  },
  /** The player is knocked down sliding to a stop; with no stamina left the fall is fatal. */
  slidingKnockdown: {
    slide: [
      step(poses.Grounded, { ground: true, speed: 12.0 }),
      step(poses.Grounded, { speed: 9.0 }),
      step(poses.Grounded, { speed: 6.0 }),
      step(poses.Grounded, { speed: 3.0 }),
      step(poses.Grounded, { stop: true }),
    ],
    healthCost: 5,
    knockdownCue: SoundCueId.Knockdown,
    deathPose: step(poses.Grounded, { hold: 2 }),
    deathHoldCycles: 20,
    getUp: [
      step(poses.Grounded, { hold: 4 }),
      step(poses.Grounded, { hold: 4 }),
      step(poses.Grounded, { hold: 4 }),
      step(poses.Grounded, { hold: 4 }),
      step(poses.FallingSeated, { hold: 2 }),
    ],
  },
  /** Ducks back out of the strike line, then holds the ready pose until the command changes. */
  heldGuard: {
    duck: { frame: step(poses.GuardBent, { hold: 2 }), shiftBefore: -GUARD_SHIFT },
    ready: { frame: step(poses.Ready), shiftBefore: GUARD_SHIFT },
  },
} as const;
