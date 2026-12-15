import { actorPoses } from '../actor-poses.js';
import { EntityKind } from '../../game/entities/kinds.js';
import { SpawnPreset } from '../../game/entities/spawn-presets.js';
import { SpawnBehavior } from '../../game/actors/action.js';
import { InteractionId } from '../hits.js';
import { SoundCueId } from '../../game/audio/sound-cues.js';
import { aloft, groundedPose, pose } from './frames.js';
import type { ActorFrame, ActorMotion } from '../../game/actors/actor.js';
import type { JumpArcs } from './types.js';

const poses = actorPoses[EntityKind.Player].frames;

/** Horizontal shift of the rising strike's first two arc steps, then of the remaining steps. */
const LAUNCH_SHIFT = 6;
const CLIMB_SHIFT = 5;

/** How far the guard ducks back from the strike line before standing ready again. */
const GUARD_SHIFT = 20;

const rising = (verticalStep: number): ActorFrame => aloft(poses.Rising, verticalStep);

/** Vertical displacement of each update of a jump; the first update may set the horizontal speed. */
function jumpArc(
  image: number,
  steps: readonly number[],
  launch: ActorMotion,
): readonly ActorFrame[] {
  return steps.map((step, index) => aloft(image, step, index === 0 ? launch : 'preserve'));
}

const LOW_TUCKED_ARC = [-1, -15, -8, -2, -1, 0, 1, 2, 8, 15, 1];
const HIGH_RAISED_ARC = [-24, -10, -6, -2, 0, 2, 6, 10, 24];
const LOW_RAISED_ARC = [-16, -4, -1, 0, 1, 4, 16];

/**
 * The three jump arcs chosen by jump momentum (a fourth, 13-step tucked arc hung on the carry of the original's momentum callback 0000:5609, which always returns carry clear after its CLC, so it was never played; see increaseJumpMomentum), each ending on a standing landing pose. A running
 * jump launches with horizontal speed; a standing jump keeps whatever speed it has.
 */
function jumpArcs(tuckedLaunch: ActorMotion, raisedLaunch: ActorMotion): JumpArcs {
  const landing = pose(poses.WalkUpright, 2);

  return {
    lowTuck: { arc: jumpArc(poses.JumpTucked, LOW_TUCKED_ARC, tuckedLaunch), landing },
    highRaised: { arc: jumpArc(poses.JumpRaised, HIGH_RAISED_ARC, raisedLaunch), landing },
    lowRaised: { arc: jumpArc(poses.JumpRaised, LOW_RAISED_ARC, raisedLaunch), landing },
  };
}

/** The ready stance on the ground; every move that returns control to the player ends here. */
const READY_ON_GROUND: ActorFrame = groundedPose(poses.Ready, 1, 'stop');

/** Moves authored as named, timed poses, in order of play. Decisions stay in the actor's methods. */
export const PLAYER_MOVES = {
  /** Hop into the air along a fixed vertical arc, hitting low on every step, then land. */
  risingStrike: {
    windUp: pose(poses.Ready, 2, 'stop'),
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
    grab: pose(poses.ThrowReach, 1),
    hit: { definition: InteractionId.Knockback, anchor: 44 },
    whiff: [pose(poses.ThrowExtend, 3), pose(poses.ThrowReach, 3)],
    holdExtend: pose(poses.ThrowExtend, 3),
    holdReach: pose(poses.ThrowReach, 3),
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
    guard: pose(poses.SweepGuard, 2),
    crouch: pose(poses.GuardBent, 2),
    turn: pose(poses.SweepTurn, 2),
    kick: pose(poses.SideKick, 1),
    kickHold: pose(poses.SideKick, 3),
    recover: pose(poses.Ready, 1),
    settle: groundedPose(poses.Ready, 1, 'stop'),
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
  jumpKick: {
    takeoffCue: SoundCueId.Jump,
    launch: [
      aloft(poses.JumpRaised, -24, { speed: 3.0 }),
      aloft(poses.JumpRaised, -10),
      aloft(poses.JumpRaised, -6),
      aloft(poses.JumpRaised, -4),
    ],
    kick: [
      aloft(poses.FlyingKick, 9),
      aloft(poses.FlyingKick, 0),
      aloft(poses.FlyingKick, 0),
      aloft(poses.FlyingKick, 3),
    ],
    hit: { definition: InteractionId.Light, anchor: null },
    descent: [
      aloft(poses.JumpRaised, -8),
      aloft(poses.JumpRaised, 6),
      aloft(poses.JumpRaised, 10),
      aloft(poses.JumpRaised, 24),
    ],
    landing: pose(poses.WalkUpright, 2),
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
  idle: { stance: pose(poses.Ready, 1) },
  heldCrouch: { crouch: pose(poses.Crouch, 1, 'stop') },
  walkWhileHeld: {
    stand: pose(poses.Ready, 1),
    /** One walk cycle; the command is re-checked before each pose. */
    stride: [
      pose(poses.WalkWide, 3, { speed: 3.0 }),
      pose(poses.WalkUpright, 3),
      pose(poses.WalkFrontFoot, 3),
      pose(poses.WalkBent, 3),
    ],
  },
  /** Held strike that swings again for as long as the player keeps the command. */
  repeatedStrike: {
    strike: pose(poses.StrikeExtended, 1),
    hit: { definition: InteractionId.HeldStrike, anchor: 48 },
    missSettle: READY_ON_GROUND,
    swingShift: 18,
    swingBackShift: -18,
    firstSwing: {
      windUp: pose(poses.StrikeRecoil, 4),
      swing: pose(poses.StrikeRaised, 4),
      recover: pose(poses.StrikeRecoil, 4),
    },
    readyBetweenSwings: pose(poses.StrikeRecoil, 2),
    nextSwing: {
      windUp: pose(poses.StrikeRecoil, 1),
      swing: pose(poses.StrikeRaised, 3),
      recover: pose(poses.StrikeRecoil, 2),
    },
    beforeNextSwing: pose(poses.StrikeRecoil, 1),
    finish: [pose(poses.StrikeRecoil, 2), pose(poses.Ready, 2)],
  },
  /** Grab, lift overhead and throw; against a fatty the lift fails and the player collapses. */
  heldLinkedStrike: {
    lungeShift: 4,
    strike: pose(poses.StrikeExtended, 1, 'stop'),
    hit: { definition: InteractionId.Transform, anchor: 50 },
    grab: pose(poses.StrikeExtended, 2),
    recoilShift: -20,
    recoil: pose(poses.StrikeRecoil, 2),
    liftCue: SoundCueId.HeldStrike,
    liftShift: 10,
    fattyStrain: pose(poses.Grounded, 4),
    fattyHealthCost: 1,
    fattyHurtCue: SoundCueId.Knockback,
    fattyCollapse: [
      pose(poses.Grounded, 4),
      pose(poses.Grounded, 4),
      pose(poses.Grounded, 4),
      pose(poses.FallingSeated, 1),
    ],
    heave: [pose(poses.GrabOverhead, 3), pose(poses.LiftOverhead, 3)],
    hold: pose(poses.GrabOverhead, 2),
    holdLifted: pose(poses.LiftOverhead, 2),
    throwCue: SoundCueId.HeldStrikeFinale,
    throwShift: 20,
    throwPose: pose(poses.StrikeExtended, 2),
    recoverShift: -14,
    settle: READY_ON_GROUND,
  },
  /** The player is knocked down sliding to a stop; with no stamina left the fall is fatal. */
  slidingKnockdown: {
    slide: [
      groundedPose(poses.Grounded, 1, { speed: 12.0 }),
      pose(poses.Grounded, 1, { speed: 9.0 }),
      pose(poses.Grounded, 1, { speed: 6.0 }),
      pose(poses.Grounded, 1, { speed: 3.0 }),
      pose(poses.Grounded, 1, 'stop'),
    ],
    healthCost: 5,
    knockdownCue: SoundCueId.Knockdown,
    deathPose: pose(poses.Grounded, 2),
    deathHoldCycles: 20,
    getUp: [
      pose(poses.Grounded, 4),
      pose(poses.Grounded, 4),
      pose(poses.Grounded, 4),
      pose(poses.Grounded, 4),
      pose(poses.FallingSeated, 2),
    ],
  },
  /** Ducks back out of the strike line, then holds the ready pose until the command changes. */
  heldGuard: {
    duck: { frame: pose(poses.GuardBent, 2), shiftBefore: -GUARD_SHIFT },
    ready: { frame: pose(poses.Ready, 1), shiftBefore: GUARD_SHIFT },
  },
} as const;
