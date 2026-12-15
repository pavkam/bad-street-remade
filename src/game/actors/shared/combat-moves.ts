import { absoluteSelector, actorPoses, ReactionSlot } from '../../../data/actor-poses.js';
import { EntityKind } from '../../entities/kinds.js';
import { ArtworkVariant } from '../../../data/artwork-rules.js';
import { SoundCueId } from '../../audio/sound-cues.js';
import { motionOptions, step } from './frames.js';

const slot = ReactionSlot;
const player = actorPoses[EntityKind.Player].frames;
const curled = (name: 'CurledForward' | 'CurledSide' | 'CurledBack' | 'CurledLow'): number =>
  absoluteSelector(EntityKind.Mafioso, name);

/** Artwork variants the reactions swap to; `'previous'` swaps back to the variant before. */
export const AssetVariantId = {
  /** 24 pixels wide, four tile rows. */
  Narrow: ArtworkVariant.TallLeft,
  /** 48 pixels wide, two tile rows. */
  Wide: ArtworkVariant.UpperBand,
} as const;
const PREVIOUS_VARIANT = 'previous';

/** A fatty is too heavy to be lifted or curled: it shakes the attacker off in this sequence. */
const FATTY_STRUGGLE = [
  step(slot.recoil),
  step(slot.reel),
  step(slot.recoil, { hold: 2 }),
  step(slot.reel, { hold: 2 }),
  step(slot.recoil, { hold: 3 }),
] as const;

/** The player's fall to the ground: vertical steps (negative is up) of each update of the arc. */
const FALL_BACK_RISE = [-16, -8, -5] as const;
const FALL_SEATED_ARC = [-3, -1, 0, 1, 3, 5, 8, 16] as const;

/** The knocked-back actor flies back, lands, slides while the attacker holds on, then gets up. */
const KNOCKBACK = {
  backShift: -2,
  awayShift: 6,
  knockedBack: step(slot.reel, { hold: 2, ground: true }),
  landing: step(slot.grounded, { hold: 3 }),
  slide: step(slot.grounded, { hold: 3 }),
  getUp: step(slot.grounded, { hold: 4 }),
} as const;

/**
 * Three-step shove along the ground after a blow. The scene-boundary response is marked between the
 * second and third step and the shifts happen before each pose (the original order).
 */
const SKID = {
  launch: { frame: step(slot.reel, { hold: 2 }), shiftBefore: 67 },
  glide: { frame: step(slot.reel, { hold: 2 }), shiftBefore: 25 },
  stop: { frame: step(slot.reel, { hold: 2 }), shiftBefore: 7 },
  recover: step(slot.stance, { ground: true }),
} as const;

/** The reactions shared by every fighter that can be hit, in the order they were authored. */
export const COMBAT_MOVES = {
  /** Player only: a heavy blow throws the player along an arc; the fall is fatal without stamina. */
  heavyKnockdown: {
    healthCost: 5,
    fall: [
      step(player.FallingBack, { ground: true, speed: 4.5 }),
      ...FALL_BACK_RISE.map((shift) => step(player.FallingBack, { shift })),
      ...FALL_SEATED_ARC.map((shift, index) =>
        step(player.FallingSeated, {
          shift,
          ...motionOptions(index === FALL_SEATED_ARC.length - 1 ? 'stop' : 'preserve'),
        }),
      ),
    ],
    knockdownCue: SoundCueId.Knockdown,
    deathHold: step(player.Grounded, { hold: 2 }),
    deathHoldCycles: 20,
    lieDown: step(player.Grounded, { hold: 4 }),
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
    struck: step(slot.stance, { ground: true }),
    flinch: step(slot.reel, { hold: 2 }),
    skid: SKID,
  },
  upperHitReaction: {
    healthCost: 2,
    scoreAward: 150,
    alignShift: 6,
    struck: step(slot.reel, { ground: true }),
    skid: SKID,
  },
  /** The victim is lifted and slammed; a fatty is too heavy and breaks free instead. */
  heldLiftReaction: {
    healthCost: 2,
    scoreAward: 425,
    alignShift: 4,
    heldVariant: AssetVariantId.Narrow,
    restoreVariant: PREVIOUS_VARIANT,
    grabbed: step(slot.recoil, { ground: true }),
    lift: [
      { frame: step(slot.recoil, { hold: 2, shift: -12 }), shiftBefore: -16 },
      { frame: step(slot.recoil, { hold: 2, shift: -29 }), shiftBefore: -32 },
      { frame: step(slot.recoil, { hold: 2 }) },
      { frame: step(slot.recoil, { hold: 2, shift: 9 }), shiftBefore: 10 },
    ],
    /** A fatty shakes the lifter off instead of being slammed. */
    fattyStruggle: FATTY_STRUGGLE,
    slamShift: 21,
    slamDrop: step(slot.flinch, { shift: 31 }),
    slam: step(slot.head, { hold: 4 }),
    slamCycles: 10,
    released: step(slot.walkSecond, { ground: true }),
  },
  restoreLiftAsset: {
    restoreVariant: PREVIOUS_VARIANT,
    released: step(slot.walkSecond, { ground: true }),
  },
  finishLiftReaction: {
    released: step(slot.walkSecond, { ground: true }),
  },
  heldComboReaction: {
    healthCost: 1,
    scoreAward: 25,
    pullShift: 13,
    alignShift: 4,
    pushShift: -13,
    pulled: step(slot.recoil, { hold: 2, ground: true }),
    pushed: step(slot.reel, { hold: 2 }),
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
    crouch: step(slot.recoil, { ground: true }),
    liftOff: step(slot.recoil, { shift: -10 }),
    apex: step(slot.recoil, { hold: 3, shift: 10 }),
    tumble: [
      step(slot.recoil, { shift: -10 }),
      step(slot.recoil, { shift: -10, speed: 15.0 }),
      step(slot.recoil, { shift: -5 }),
      step(slot.reel, { shift: -1 }),
      step(slot.reel, { shift: 6 }),
      step(slot.reel, { shift: 10 }),
    ],
    landing: step(slot.stance, { ground: true, stop: true }),
  },
  restoreAssetAndRefresh: {
    restoreVariant: PREVIOUS_VARIANT,
    landing: step(slot.stance, { ground: true, stop: true }),
  },
  linkedHitReaction: {
    healthCost: 1,
    scoreAward: 225,
    alignShift: 4,
    knockbackShift: -33,
    struck: step(slot.recoil, { ground: true }),
    flinch: step(slot.recoil, { hold: 2, shift: -10 }),
    drop: step(slot.recoil, { hold: 3, shift: 10 }),
    reeling: step(slot.reel, { hold: 3 }),
    skid: SKID,
  },
  groundAndRefresh: {
    grounded: step(slot.stance, { ground: true }),
  },
  /** Player only: the player is spun round by a blow, then falls. */
  spinningHitReaction: {
    hitCue: SoundCueId.SpinningHit,
    alignShift: 4,
    struck: step(player.Ready, { ground: true }),
    opening: step(player.StrikeRaised),
    turns: [
      { front: step(player.Ready), back: [step(player.Ready), step(player.StrikeRaised)] },
      {
        front: step(player.Ready),
        back: [step(player.Ready, { hold: 2 }), step(player.StrikeRaised, { hold: 2 })],
      },
      {
        front: step(player.Ready, { hold: 2 }),
        back: [step(player.Ready, { hold: 3 }), step(player.StrikeRaised, { hold: 3 })],
      },
    ],
    falling: step(player.FallingBack, { ground: true }),
    fallen: step(player.FallingBack, { hold: 2 }),
    getUp: step(player.Ready),
  },
  /** Player only: a blow that knocks the player down without spinning. */
  impactReaction: {
    hitCue: SoundCueId.SpinningHit,
    alignShift: 19,
    struck: step(player.FallingBack, { ground: true }),
    fallen: step(player.FallingBack, { hold: 2 }),
    getUp: step(player.Ready),
  },
  /** Player only. */
  deathAnimation: {
    fall: [
      step(player.FallingBack, { hold: 2, ground: true }),
      step(player.FallingSeated, { hold: 2 }),
    ],
    knockdownCue: SoundCueId.Knockdown,
    lieDown: step(player.Grounded, { hold: 2 }),
    lieDownCycles: 20,
  },
  forwardHitReaction: {
    healthCost: 2,
    scoreAward: 350,
    alignShift: 6,
    struck: step(slot.reel, { ground: true }),
    steps: [
      { frame: step(slot.reel, { shift: -6 }), shiftBefore: 12 },
      { frame: step(slot.reel, { hold: 2, shift: 6 }), shiftBefore: 28 },
      { frame: step(slot.reel), shiftBefore: 20 },
      { frame: step(slot.reel), shiftBefore: 10 },
      { frame: step(slot.reel), shiftBefore: 5 },
    ],
  },
  staggerReaction: {
    healthCost: 2,
    scoreAward: 150,
    alignShift: 9,
    struck: step(slot.flinch, { ground: true }),
    steps: [
      { frame: step(slot.stance, { hold: 2 }), shiftBefore: 14 },
      { frame: step(slot.flinch, { hold: 3 }), shiftBefore: -14 },
      { frame: step(slot.stance, { hold: 3 }), shiftBefore: 14 },
      { frame: step(slot.stance, { hold: 3 }), shiftBefore: 5 },
    ],
  },
  stoppedHitReaction: {
    healthCost: 2,
    scoreAward: 150,
    alignShift: 6,
    struck: step(slot.reel, { ground: true, stop: true }),
    steps: [
      { frame: step(slot.reel, { hold: 2 }), shiftBefore: 20 },
      { frame: step(slot.reel, { hold: 3 }), shiftBefore: 14 },
      { frame: step(slot.reel, { hold: 3 }), shiftBefore: 5 },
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
    hit: step(slot.recoil, { hold: 3, ground: true }),
    sway: step(slot.stance, { hold: 4 }),
    lean: step(slot.recoil, { hold: 4 }),
    swayBackLean: step(slot.recoil, { hold: 3 }),
    swayBackUpright: step(slot.stance, { hold: 3 }),
    swayBackReturn: step(slot.recoil, { hold: 3 }),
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
    flinch: step(slot.recoil),
    crouch: step(slot.recoil, { ground: true }),
    rise: step(slot.recoil),
    launch: step(slot.stance, { hold: 2, shift: -31 }),
    landing: step(slot.walkSecond, { ground: true }),
    fattyStruggle: FATTY_STRUGGLE,
    curlUp: step(curled('CurledForward'), { shift: -8 }),
    curlSpin: [
      step(curled('CurledForward'), { hold: 2 }),
      step(curled('CurledSide'), { hold: 2 }),
      step(curled('CurledBack'), { hold: 2 }),
      step(curled('CurledLow'), { hold: 2 }),
    ],
    recover: step(slot.stance, { ground: true, stop: true }),
  },
  leaveTransformedHit: {
    spin: [
      step(curled('CurledForward'), { speed: 45.0 }),
      step(curled('CurledSide')),
      step(curled('CurledBack')),
      step(curled('CurledLow')),
    ],
  },
  restoreTransformedAsset: {
    restoreVariant: PREVIOUS_VARIANT,
    recover: step(slot.stance, { ground: true, stop: true }),
  },
} as const;
