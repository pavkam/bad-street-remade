import { absoluteSelector, actorPoses, ReactionSlot } from '../actor-poses.js';
import { EntityKind } from '../../game/entities/kinds.js';
import { SoundCueId } from '../sound-cues.js';
import { aloft, displaced, groundedPose, pose } from './frames.js';

const slot = ReactionSlot;
const player = actorPoses[EntityKind.Player].frames;
const curled = (name: 'CurledForward' | 'CurledSide' | 'CurledBack' | 'CurledLow'): number =>
  absoluteSelector(EntityKind.Mafioso, name);

/** Asset-variant numbers the reactions swap to; `'previous'` swaps back to the variant before. */
export const AssetVariantId = {
  /** 24-wide, four-row sprite storage. */
  Narrow: 0,
  /** 48-wide, two-row sprite storage. */
  Wide: 2,
} as const;
const PREVIOUS_VARIANT = 'previous';

/** The knocked-back actor flies back, lands, slides while the attacker holds on, then gets up. */
const KNOCKBACK = {
  backShift: -2,
  awayShift: 6,
  knockedBack: groundedPose(slot.reel, 2),
  landing: pose(slot.grounded, 3),
  slide: pose(slot.grounded, 3),
  getUp: pose(slot.grounded, 4),
} as const;

/**
 * Three-step shove along the ground after a blow. The scene-boundary response is marked between the
 * second and third step and the shifts happen before each pose (the original order).
 */
const SKID = {
  launch: { frame: pose(slot.reel, 2), shiftBefore: 67 },
  glide: { frame: pose(slot.reel, 2), shiftBefore: 25 },
  stop: { frame: pose(slot.reel, 2), shiftBefore: 7 },
  recover: groundedPose(slot.stance, 1),
} as const;

/** The reactions shared by every fighter that can be hit, in the order they were authored. */
export const COMBAT_MOVES = {
  /** Player only: a heavy blow throws the player along an arc; the fall is fatal without stamina. */
  heavyKnockdown: {
    healthCost: 5,
    fall: [
      groundedPose(player.FallingBack, 1, { speed: 4.5 }),
      aloft(player.FallingBack, -16),
      aloft(player.FallingBack, -8),
      aloft(player.FallingBack, -5),
      aloft(player.FallingSeated, -3),
      aloft(player.FallingSeated, -1),
      aloft(player.FallingSeated, 0),
      aloft(player.FallingSeated, 1),
      aloft(player.FallingSeated, 3),
      aloft(player.FallingSeated, 5),
      aloft(player.FallingSeated, 8),
      aloft(player.FallingSeated, 16, 'stop'),
    ],
    knockdownCue: SoundCueId.Knockdown,
    deathHold: pose(player.Grounded, 2),
    deathHoldCycles: 20,
    lieDown: pose(player.Grounded, 4),
    lieDownCycles: 10,
  },
  timeoutKnockback: {
    ...KNOCKBACK,
    hitCue: SoundCueId.Knockback,
    healthCost: 3,
    scoreAward: 50,
  },
  linkedKnockback: {
    ...KNOCKBACK,
    hitCue: SoundCueId.Knockback,
  },
  lowHitReaction: {
    hitCue: SoundCueId.LowHit,
    healthCost: 2,
    scoreAward: 175,
    struck: groundedPose(slot.stance, 1),
    flinch: pose(slot.reel, 2),
    skid: SKID,
  },
  upperHitReaction: {
    healthCost: 2,
    scoreAward: 150,
    alignShift: 6,
    struck: groundedPose(slot.reel, 1),
    skid: SKID,
  },
  /** The victim is lifted and slammed; a fatty is too heavy and breaks free instead. */
  heldLiftReaction: {
    healthCost: 2,
    scoreAward: 425,
    alignShift: 4,
    heldVariant: AssetVariantId.Narrow,
    restoreVariant: PREVIOUS_VARIANT,
    grabbed: groundedPose(slot.recoil, 1),
    lift: [
      { frame: displaced(slot.recoil, 2, -12), shiftBefore: -16 },
      { frame: displaced(slot.recoil, 2, -29), shiftBefore: -32 },
      { frame: displaced(slot.recoil, 2, 0) },
      { frame: displaced(slot.recoil, 2, 9), shiftBefore: 10 },
    ],
    /** A fatty shakes the lifter off instead of being slammed. */
    fattyStruggle: [
      pose(slot.recoil, 1),
      pose(slot.reel, 1),
      pose(slot.recoil, 2),
      pose(slot.reel, 2),
      pose(slot.recoil, 3),
    ],
    slamShift: 21,
    slamDrop: displaced(slot.flinch, 1, 31),
    slam: pose(slot.head, 4),
    slamCycles: 10,
    released: groundedPose(slot.walkSecond, 1),
  },
  restoreLiftAsset: {
    restoreVariant: PREVIOUS_VARIANT,
    released: groundedPose(slot.walkSecond, 1),
  },
  finishLiftReaction: {
    released: groundedPose(slot.walkSecond, 1),
  },
  heldComboReaction: {
    healthCost: 1,
    scoreAward: 25,
    pullShift: 13,
    alignShift: 4,
    pushShift: -13,
    pulled: groundedPose(slot.recoil, 2),
    pushed: pose(slot.reel, 2),
    cycles: 2,
  },
  airborneHitReaction: {
    hitCue: SoundCueId.LowHit,
    healthCost: 2,
    scoreAward: 220,
    alignShift: 4,
    knockbackShift: -33,
    airborneVariant: AssetVariantId.Narrow,
    restoreVariant: PREVIOUS_VARIANT,
    crouch: groundedPose(slot.recoil, 1),
    liftOff: displaced(slot.recoil, 1, -10),
    apex: displaced(slot.recoil, 3, 10),
    tumble: [
      displaced(slot.recoil, 1, -10),
      displaced(slot.recoil, 1, -10, { speed: 15.0 }),
      displaced(slot.recoil, 1, -5),
      displaced(slot.reel, 1, -1),
      displaced(slot.reel, 1, 6),
      displaced(slot.reel, 1, 10),
    ],
    landing: groundedPose(slot.stance, 1, 'stop'),
  },
  restoreAssetAndRefresh: {
    restoreVariant: PREVIOUS_VARIANT,
    landing: groundedPose(slot.stance, 1, 'stop'),
  },
  linkedHitReaction: {
    healthCost: 1,
    scoreAward: 225,
    alignShift: 4,
    knockbackShift: -33,
    struck: groundedPose(slot.recoil, 1),
    flinch: displaced(slot.recoil, 2, -10),
    drop: displaced(slot.recoil, 3, 10),
    reeling: pose(slot.reel, 3),
    skid: SKID,
  },
  groundAndRefresh: {
    grounded: groundedPose(slot.stance, 1),
  },
  /** Recovered interior entry; retained for original-program correspondence. */
  steppedHitReaction: {
    struck: groundedPose(slot.stance, 1),
    steps: [
      { frame: pose(slot.head, 1), shiftBefore: 4 },
      { frame: pose(slot.reel, 1), shiftBefore: 20 },
      { frame: pose(slot.reel, 1), shiftBefore: 10 },
      { frame: pose(slot.reel, 1), shiftBefore: 5 },
    ],
  },
  threeFrameWalk: {
    stride: [
      pose(slot.stance, 2, { speed: 3.0 }),
      pose(slot.walkSecond, 2),
      pose(slot.walkThird, 2),
    ],
  },
  finishThreeFrameWalk: {
    finish: pose(slot.walkThird, 2),
  },
  /** Player only: the player is spun round by a blow, then falls. */
  spinningHitReaction: {
    hitCue: SoundCueId.SpinningHit,
    alignShift: 4,
    struck: groundedPose(player.Ready, 1),
    opening: pose(player.StrikeRaised, 1),
    turns: [
      { front: pose(player.Ready, 1), back: [pose(player.Ready, 1), pose(player.StrikeRaised, 1)] },
      { front: pose(player.Ready, 1), back: [pose(player.Ready, 2), pose(player.StrikeRaised, 2)] },
      { front: pose(player.Ready, 2), back: [pose(player.Ready, 3), pose(player.StrikeRaised, 3)] },
    ],
    falling: groundedPose(player.FallingBack, 1),
    fallen: pose(player.FallingBack, 2),
    getUp: pose(player.Ready, 1),
  },
  /** Player only: a blow that knocks the player down without spinning. */
  impactReaction: {
    hitCue: SoundCueId.SpinningHit,
    alignShift: 19,
    struck: groundedPose(player.FallingBack, 1),
    fallen: pose(player.FallingBack, 2),
    getUp: pose(player.Ready, 1),
  },
  /** Player only. */
  deathAnimation: {
    fall: [groundedPose(player.FallingBack, 2), pose(player.FallingSeated, 2)],
    knockdownCue: SoundCueId.Knockdown,
    lieDown: pose(player.Grounded, 2),
    lieDownCycles: 20,
  },
  forwardHitReaction: {
    healthCost: 2,
    scoreAward: 350,
    alignShift: 6,
    struck: groundedPose(slot.reel, 1),
    steps: [
      { frame: displaced(slot.reel, 1, -6), shiftBefore: 12 },
      { frame: displaced(slot.reel, 2, 6), shiftBefore: 28 },
      { frame: pose(slot.reel, 1), shiftBefore: 20 },
      { frame: pose(slot.reel, 1), shiftBefore: 10 },
      { frame: pose(slot.reel, 1), shiftBefore: 5 },
    ],
  },
  staggerReaction: {
    healthCost: 2,
    scoreAward: 150,
    alignShift: 9,
    struck: groundedPose(slot.flinch, 1),
    steps: [
      { frame: pose(slot.stance, 2), shiftBefore: 14 },
      { frame: pose(slot.flinch, 3), shiftBefore: -14 },
      { frame: pose(slot.stance, 3), shiftBefore: 14 },
      { frame: pose(slot.stance, 3), shiftBefore: 5 },
    ],
  },
  stoppedHitReaction: {
    healthCost: 2,
    scoreAward: 150,
    alignShift: 6,
    struck: groundedPose(slot.reel, 1, 'stop'),
    steps: [
      { frame: pose(slot.reel, 2), shiftBefore: 20 },
      { frame: pose(slot.reel, 3), shiftBefore: 14 },
      { frame: pose(slot.reel, 3), shiftBefore: 5 },
    ],
  },
  smallHitReaction: {
    healthCost: 1,
    scoreAward: 25,
    skid: SKID,
  },
  heldStrikeReaction: {
    healthCost: 1,
    scoreAward: 25,
    pullShift: -12,
    alignShift: 4,
    swayShift: -28,
    lungeShift: 56,
    hit: groundedPose(slot.recoil, 3),
    sway: pose(slot.stance, 4),
    lean: pose(slot.recoil, 4),
    swayBack: [pose(slot.recoil, 3), pose(slot.stance, 3), pose(slot.recoil, 3)],
  },
  finishHeldStrikeReaction: {
    healthCost: 3,
    scoreAward: 550,
    skid: SKID,
  },
  transformedHitReaction: {
    healthCost: 1,
    scoreAward: 20,
    alignShift: 4,
    riseShift: -25,
    launchShift: -40,
    curlShift: 50,
    transformVariant: AssetVariantId.Narrow,
    restoreVariant: PREVIOUS_VARIANT,
    curledVariant: AssetVariantId.Wide,
    flinch: pose(slot.recoil, 1),
    crouch: groundedPose(slot.recoil, 1),
    rise: pose(slot.recoil, 1),
    launch: displaced(slot.stance, 2, -31),
    landing: groundedPose(slot.walkSecond, 1),
    fattyStruggle: [
      pose(slot.recoil, 1),
      pose(slot.reel, 1),
      pose(slot.recoil, 2),
      pose(slot.reel, 2),
      pose(slot.recoil, 3),
    ],
    curlUp: displaced(curled('CurledForward'), 1, -8),
    curlSpin: [
      pose(curled('CurledForward'), 2),
      pose(curled('CurledSide'), 2),
      pose(curled('CurledBack'), 2),
      pose(curled('CurledLow'), 2),
    ],
    recover: groundedPose(slot.stance, 1, 'stop'),
  },
  leaveTransformedHit: {
    spin: [
      pose(curled('CurledForward'), 1, { speed: 45.0 }),
      pose(curled('CurledSide'), 1),
      pose(curled('CurledBack'), 1),
      pose(curled('CurledLow'), 1),
    ],
  },
  restoreTransformedAsset: {
    restoreVariant: PREVIOUS_VARIANT,
    recover: groundedPose(slot.stance, 1, 'stop'),
  },
} as const;
