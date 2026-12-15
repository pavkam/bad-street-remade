import { InteractionId } from '../../../data/hits.js';
import { SpawnPreset } from '../../entities/spawn-presets.js';
import { SpawnBehavior } from '../action.js';
import { SoundCueId } from '../../../data/sound-cues.js';
import { step } from '../../../data/actor-animations/frames.js';
import { mafiosoSheet } from './poses.js';
import type { LinkedSpawn } from '../game-actor.js';

const poses = mafiosoSheet.frames;

/** The knife blade a strike throws out ahead of the mafioso, in the direction he faces. */
function bladeThrow(behavior: SpawnBehavior): LinkedSpawn {
  return {
    preset: SpawnPreset.MafiosoBlade,
    behavior,
    xOffset: 48,
    yOffset: 1,
    inheritFacing: true,
  };
}

/** Mafioso moves as named, timed poses, in order of play. Decisions stay in the actor's methods. */
export const MAFIOSO_MOVES = {
  mafiosoWalk: {
    stride: [
      step(poses.WalkWide, { hold: 2, ground: true, speed: 3.75 }),
      step(poses.WalkUpright, { hold: 2 }),
      step(poses.WalkStep, { hold: 2 }),
    ],
  },
  mafiosoFastWalk: {
    stride: [
      step(poses.WalkWide, { hold: 2, ground: true, speed: 4.5 }),
      step(poses.WalkUpright, { hold: 2 }),
      step(poses.WalkStep, { hold: 2 }),
    ],
  },
  mafiosoNearAttack: {
    windUp: step(poses.WalkWide, { hold: 2, stop: true }),
    /** Rolls at least this (of 255) and he lets the player pass without attacking. */
    declineThreshold: 110,
    reach: step(poses.WalkWide, { hold: 4 }),
    recover: step(poses.WalkWide, { hold: 2 }),
  },
  mafiosoPatrol: {
    windUp: step(poses.WalkWide, { hold: 3, stop: true }),
    afterFirstStrike: step(poses.WalkWide, { hold: 2 }),
    /** Each lap is two walk strides; a roll below this turns him around. */
    keepHeadingThreshold: 50,
    /** A roll at least this makes a lap end in an attack instead of continuing to patrol. */
    attackThreshold: 90,
    /** A roll at least this skips the follow-up second strike. */
    skipSecondStrikeThreshold: 160,
    patrolLaps: 7,
  },
  mafiosoMarginApproach: {
    hold: step(poses.BladeOverhead, { hold: 4, stop: true }),
  },
  mafiosoMarginAttack: {
    raiseBlade: step(poses.BladeRaised, { stop: true }),
    closeIn: step(poses.WalkWide, { stop: true }),
    afterSecondStrike: step(poses.WalkWide),
    afterFirstStrike: step(poses.WalkWide),
    fourthStrikeRepeats: 2,
  },
  mafiosoFastAttack: {
    windUp: step(poses.WalkWide, { hold: 3, stop: true }),
    turnAround: step(poses.WalkWide, { hold: 4, stop: true }),
    recover: step(poses.WalkWide, { hold: 3 }),
    retreatWalks: 1,
  },
  mafiosoSlowAttack: {
    windUp: step(poses.WalkWide, { stop: true }),
    afterSecondStrike: step(poses.WalkWide),
    afterFirstStrike: step(poses.WalkWide, { hold: 2 }),
    /** A roll at least this skips the repeated fourth strikes. */
    skipRepeatsThreshold: 50,
    fourthStrikeRepeats: 3,
    retreatWalks: 1,
  },
  mafiosoRepeatedAttack: {
    windUp: step(poses.WalkWide, { stop: true }),
    afterSecondStrike: step(poses.WalkWide),
    afterFirstStrike: step(poses.WalkWide),
    fourthStrikeRepeats: 2,
  },
  briefInterruption: {
    /** A roll at least this skips the flinch. */
    skipFlinchThreshold: 150,
    flinch: [step(poses.KnifeLow, { hold: 4 }), step(poses.KnifeLow, { hold: 4 })],
    recover: step(poses.WalkWide),
  },
  /** Overhead swing; the blade is thrown once the swing is under way. */
  mafiosoFirstStrike: {
    strikeCue: SoundCueId.MafiosoOuterStrike,
    windUp: step(poses.BladeOverhead, { hold: 2, stop: true }),
    hit: { definition: InteractionId.MafiosoOuterStrike, anchor: null },
    swing: step(poses.BladeRaised),
    blade: bladeThrow(SpawnBehavior.Default),
    followThrough: [
      step(poses.BladeRaised),
      step(poses.KnifeRetracted, { hold: 2 }),
      step(poses.StrikeRecover, { hold: 2 }),
    ],
  },
  /** Straight knife thrust whose blade lands as an upper impact. */
  mafiosoSecondStrike: {
    strikeCue: SoundCueId.MafiosoMiddleStrike,
    thrust: step(poses.KnifeForward, { stop: true }),
    blade: bladeThrow(SpawnBehavior.UpperImpact),
    followThrough: [step(poses.KnifeForward), step(poses.KnifeRetracted, { hold: 2 })],
  },
  /** Straight knife thrust whose blade lands as a lower impact. */
  mafiosoThirdStrike: {
    strikeCue: SoundCueId.MafiosoMiddleStrike,
    thrust: step(poses.KnifeForward, { stop: true }),
    blade: bladeThrow(SpawnBehavior.LowerImpact),
    followThrough: [step(poses.KnifeForward), step(poses.StrikeRecover, { hold: 2 })],
  },
  /** Slash out, turn around and slash back; the blade lands as a crossing impact. */
  mafiosoFourthStrike: {
    strikeCue: SoundCueId.MafiosoOuterStrike,
    windUp: step(poses.BladeOverhead, { stop: true }),
    blade: bladeThrow(SpawnBehavior.CrossingImpact),
    hit: { definition: InteractionId.MafiosoOuterStrike, anchor: null },
    slashOut: [step(poses.BladeRaised), step(poses.KnifeRetracted), step(poses.StrikeRecover)],
    turnBack: [step(poses.StrikeRecover), step(poses.KnifeRetracted)],
    slashBack: [step(poses.BladeRaised), step(poses.BladeOverhead)],
  },
} as const;
