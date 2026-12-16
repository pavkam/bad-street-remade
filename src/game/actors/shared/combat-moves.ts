import { GameParameters } from '../../parameters.js';
import { actorPoses } from '../sheets.js';
import type { Pose } from './pose-sheet.js';
import { EntityKind } from '../../entities/kinds.js';
import { ArtworkVariant } from '../../entities/artwork-rules.js';
import { SoundCueId } from '../../audio/sound-cues.js';
import { motionOptions, step } from './frames.js';

const player = actorPoses[EntityKind.Player].poses;
/** The fight cloud drawings are on the mafioso's sheet: another sheet's pose is simply shown. */
const fightCloud = (
  name: 'FightCloudLimbLeft' | 'FightCloudLimbBelow' | 'FightCloudLimbRight' | 'FightCloudLimbTop',
): Pose => actorPoses[EntityKind.Mafioso].poses[name];

/** Artwork variants the reactions swap to; `'previous'` swaps back to the variant before. */
export const AssetVariantId = {
  /** 24 pixels wide, four tile rows. */
  Narrow: ArtworkVariant.TallLeft,
  /** 48 pixels wide, two tile rows. */
  Wide: ArtworkVariant.UpperBand,
} as const;
const PREVIOUS_VARIANT = 'previous';

/** A fatty is too heavy to be lifted or taken into the fight cloud: it shakes the attacker off in this sequence. */
const FATTY_STRUGGLE = [
  step('recoil'),
  step('reel'),
  step('recoil', { hold: 2 }),
  step('reel', { hold: 2 }),
  step('recoil', { hold: 3 }),
] as const;

/** The player's fall to the ground: vertical steps (negative is up) of each update of the arc. */
const FALL_BACK_RISE = GameParameters.reactions.fall.backRise;
const FALL_SEATED_ARC = GameParameters.reactions.fall.seatedArc;

/** The knocked-back actor flies back, lands, slides while the attacker holds on, then gets up. */
const KNOCKBACK = {
  ...GameParameters.reactions.knockback,
  /** The player's pose whose anchor the pushed-away victim lines up with (the original reads the player's table). */
  awayPose: player.Crouch,
  knockedBack: step('reel', { hold: 2, ground: true }),
  landing: step('grounded', { hold: 3 }),
  slide: step('grounded', { hold: 3 }),
  getUp: step('grounded', { hold: 4 }),
} as const;

/**
 * Three-step shove along the ground after a blow. The scene-boundary response is marked between the
 * second and third step and the shifts happen before each pose (the original order).
 */
const SKID = {
  launch: {
    frame: step('reel', { hold: 2 }),
    shiftBefore: GameParameters.reactions.skid.launchShift,
  },
  glide: {
    frame: step('reel', { hold: 2 }),
    shiftBefore: GameParameters.reactions.skid.glideShift,
  },
  stop: { frame: step('reel', { hold: 2 }), shiftBefore: GameParameters.reactions.skid.stopShift },
  recover: step('stance', { ground: true }),
} as const;

/** The reactions shared by every fighter that can be hit, in the order they were authored. */
export const COMBAT_MOVES = {
  /** Player only: a heavy blow throws the player along an arc; the fall is fatal without stamina. */
  heavyKnockdown: {
    ...GameParameters.reactions.heavyKnockdown,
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
    deathHoldCycles: 22,
    lieDown: step(player.Grounded, { hold: 4 }),
    lieDownCycles: 12,
  },
  timeoutKnockback: {
    ...KNOCKBACK,
    hitCue: SoundCueId.Knockback,
    ...GameParameters.reactions.timeoutKnockback,
  },
  linkedKnockback: {
    ...KNOCKBACK,
    hitCue: SoundCueId.Knockback,
  },
  lowHitReaction: {
    hitCue: SoundCueId.LowHit,
    ...GameParameters.reactions.lowHit,
    struck: step('stance', { ground: true }),
    flinch: step('reel', { hold: 2 }),
    skid: SKID,
  },
  upperHitReaction: {
    ...GameParameters.reactions.upperHit,
    alignPose: player.Crouch,
    struck: step('reel', { ground: true }),
    skid: SKID,
  },
  /** The victim is lifted and slammed; a fatty is too heavy and breaks free instead. */
  heldLiftReaction: {
    ...GameParameters.reactions.heldLift,
    alignPose: player.Ready,
    heldVariant: AssetVariantId.Narrow,
    restoreVariant: PREVIOUS_VARIANT,
    grabbed: step('recoil', { ground: true }),
    lift: [
      { frame: step('recoil', { hold: 2, shift: -12 }), shiftBefore: -16 },
      { frame: step('recoil', { hold: 2, shift: -29 }), shiftBefore: -32 },
      { frame: step('recoil', { hold: 2 }) },
      { frame: step('recoil', { hold: 2, shift: 9 }), shiftBefore: 10 },
    ],
    /** A fatty shakes the lifter off instead of being slammed. */
    fattyStruggle: FATTY_STRUGGLE,
    slamShift: 21,
    slamDrop: step('flinch', { shift: 31 }),
    slam: step('head', { hold: 4 }),
    slamCycles: 12,
    released: step('walkSecond', { ground: true }),
  },
  restoreLiftAsset: {
    restoreVariant: PREVIOUS_VARIANT,
    released: step('walkSecond', { ground: true }),
  },
  finishLiftReaction: {
    released: step('walkSecond', { ground: true }),
  },
  heldComboReaction: {
    ...GameParameters.reactions.heldCombo,
    pullShift: 13,
    alignPose: player.Ready,
    pushShift: -13,
    pulled: step('recoil', { hold: 2, ground: true }),
    pushed: step('reel', { hold: 2 }),
    cycles: 4,
  },
  airborneHitReaction: {
    hitCue: SoundCueId.LowHit,
    ...GameParameters.reactions.airborneHit,
    alignPose: player.Ready,
    knockbackShift: -33,
    airborneVariant: AssetVariantId.Narrow,
    restoreVariant: PREVIOUS_VARIANT,
    crouch: step('recoil', { ground: true }),
    liftOff: step('recoil', { shift: -10 }),
    apex: step('recoil', { hold: 3, shift: 10 }),
    tumble: [
      step('recoil', { shift: -10 }),
      step('recoil', { shift: -10, speed: 15.0 }),
      step('recoil', { shift: -5 }),
      step('reel', { shift: -1 }),
      step('reel', { shift: 6 }),
      step('reel', { shift: 10 }),
    ],
    landing: step('stance', { ground: true, stop: true }),
  },
  restoreAssetAndRefresh: {
    restoreVariant: PREVIOUS_VARIANT,
    landing: step('stance', { ground: true, stop: true }),
  },
  linkedHitReaction: {
    ...GameParameters.reactions.linkedHit,
    alignPose: player.Ready,
    knockbackShift: -33,
    struck: step('recoil', { ground: true }),
    flinch: step('recoil', { hold: 2, shift: -10 }),
    drop: step('recoil', { hold: 3, shift: 10 }),
    reeling: step('reel', { hold: 3 }),
    skid: SKID,
  },
  groundAndRefresh: {
    grounded: step('stance', { ground: true }),
  },
  /** Player only: the player is spun round by a blow, then falls. */
  spinningHitReaction: {
    hitCue: SoundCueId.SpinningHit,
    alignPose: player.Ready,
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
    alignPose: player.FallingBack,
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
    lieDownCycles: 22,
  },
  forwardHitReaction: {
    ...GameParameters.reactions.forwardHit,
    alignPose: player.Crouch,
    struck: step('reel', { ground: true }),
    steps: [
      { frame: step('reel', { shift: -6 }), shiftBefore: 12 },
      { frame: step('reel', { hold: 2, shift: 6 }), shiftBefore: 28 },
      { frame: step('reel'), shiftBefore: 20 },
      { frame: step('reel'), shiftBefore: 10 },
      { frame: step('reel'), shiftBefore: 5 },
    ],
  },
  staggerReaction: {
    ...GameParameters.reactions.stagger,
    alignPose: player.StrikeExtended,
    struck: step('flinch', { ground: true }),
    steps: [
      { frame: step('stance', { hold: 2 }), shiftBefore: 14 },
      { frame: step('flinch', { hold: 3 }), shiftBefore: -14 },
      { frame: step('stance', { hold: 3 }), shiftBefore: 14 },
      { frame: step('stance', { hold: 3 }), shiftBefore: 5 },
    ],
  },
  stoppedHitReaction: {
    ...GameParameters.reactions.stoppedHit,
    alignPose: player.Crouch,
    struck: step('reel', { ground: true, stop: true }),
    steps: [
      { frame: step('reel', { hold: 2 }), shiftBefore: 20 },
      { frame: step('reel', { hold: 3 }), shiftBefore: 14 },
      { frame: step('reel', { hold: 3 }), shiftBefore: 5 },
    ],
  },
  smallHitReaction: {
    ...GameParameters.reactions.smallHit,
    skid: SKID,
  },
  heldStrikeReaction: {
    ...GameParameters.reactions.heldStrike,
    pullShift: -12,
    alignPose: player.Ready,
    swayShift: -28,
    lungeShift: 56,
    hit: step('recoil', { hold: 3, ground: true }),
    sway: step('stance', { hold: 4 }),
    lean: step('recoil', { hold: 4 }),
    swayBackLean: step('recoil', { hold: 3 }),
    swayBackUpright: step('stance', { hold: 3 }),
    swayBackReturn: step('recoil', { hold: 3 }),
  },
  finishHeldStrikeReaction: {
    ...GameParameters.reactions.finishHeldStrike,
    skid: SKID,
  },
  transformedHitReaction: {
    ...GameParameters.reactions.transformedHit,
    alignPose: player.Ready,
    riseShift: -25,
    launchShift: -40,
    fightCloudShift: 50,
    transformVariant: AssetVariantId.Narrow,
    restoreVariant: PREVIOUS_VARIANT,
    fightCloudVariant: AssetVariantId.Wide,
    flinch: step('recoil'),
    crouch: step('recoil', { ground: true }),
    rise: step('recoil'),
    launch: step('stance', { hold: 2, shift: -31 }),
    landing: step('walkSecond', { ground: true }),
    fattyStruggle: FATTY_STRUGGLE,
    enterFightCloud: step(fightCloud('FightCloudLimbLeft'), { shift: -8 }),
    spinInFightCloud: [
      step(fightCloud('FightCloudLimbLeft'), { hold: 2 }),
      step(fightCloud('FightCloudLimbBelow'), { hold: 2 }),
      step(fightCloud('FightCloudLimbRight'), { hold: 2 }),
      step(fightCloud('FightCloudLimbTop'), { hold: 2 }),
    ],
    recover: step('stance', { ground: true, stop: true }),
  },
  leaveTransformedHit: {
    spin: [
      step(fightCloud('FightCloudLimbLeft'), { speed: 45.0 }),
      step(fightCloud('FightCloudLimbBelow')),
      step(fightCloud('FightCloudLimbRight')),
      step(fightCloud('FightCloudLimbTop')),
    ],
  },
  restoreTransformedAsset: {
    restoreVariant: 'untransformed',
    recover: step('stance', { ground: true, stop: true }),
  },
} as const;
