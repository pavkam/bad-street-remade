import { InteractionId } from '../interactions.js';
import { SpawnPreset } from '../../entities/spawn-presets.js';
import { SpawnBehavior } from '../action.js';
import { SoundCueId } from '../../audio/sound-cues.js';
import { step } from '../shared/frames.js';
import { sheet } from './poses.js';
import type { LaunchedSpawn } from '../actor.js';

const poses = sheet.poses;

/** The knife blade a strike throws out ahead of the mafioso, in the direction he faces. */
function bladeThrow(behavior: SpawnBehavior): LaunchedSpawn {
  return {
    preset: SpawnPreset.MafiosoBlade,
    behavior,
    xOffset: 48,
    yOffset: -1,
    inheritFacing: true,
  };
}

/** Mafioso moves as named, timed poses, in order of play. Decisions stay in the actor's methods. */
export const moves = {
  walk: {
    // Every walking family shares this stride, so it names the parts the poses play, not poses.
    stride: [
      step('stance', { hold: 2, ground: true, speed: 3.75 }),
      step('walkSecond', { hold: 2 }),
      step('walkThird', { hold: 2 }),
    ],
  },
  fastWalk: {
    stride: [
      step(poses.WalkWide, { hold: 2, ground: true, speed: 4.5 }),
      step(poses.WalkUpright, { hold: 2 }),
      step(poses.WalkStep, { hold: 2 }),
    ],
  },
  nearAttack: {
    windUp: step(poses.WalkWide, { hold: 2, stop: true }),
    reach: step(poses.WalkWide, { hold: 4 }),
    recover: step(poses.WalkWide, { hold: 2 }),
  },
  patrol: {
    windUp: step(poses.WalkWide, { hold: 3, stop: true }),
    afterOverheadSwing: step(poses.WalkWide, { hold: 2 }),
  },
  enterBladeUp: {
    hold: step(poses.BladeOverhead, { hold: 4, stop: true }),
  },
  marginAttack: {
    raiseBlade: step(poses.BladeRaised, { stop: true }),
    closeIn: step(poses.WalkWide, { stop: true }),
    afterUpperThrust: step(poses.WalkWide),
    afterOverheadSwing: step(poses.WalkWide),
    crossSlashes: 4,
  },
  fastAttack: {
    windUp: step(poses.WalkWide, { hold: 3, stop: true }),
    turnAround: step(poses.WalkWide, { hold: 4, stop: true }),
    recover: step(poses.WalkWide, { hold: 3 }),
    retreatWalks: 3,
  },
  slowAttack: {
    windUp: step(poses.WalkWide, { stop: true }),
    afterUpperThrust: step(poses.WalkWide),
    afterOverheadSwing: step(poses.WalkWide, { hold: 2 }),
    crossSlashes: 5,
    retreatWalks: 3,
  },
  repeatedAttack: {
    windUp: step(poses.WalkWide, { stop: true }),
    afterUpperThrust: step(poses.WalkWide),
    afterOverheadSwing: step(poses.WalkWide),
    crossSlashes: 4,
  },
  briefInterruption: {
    flinch: [step(poses.KnifeLow, { hold: 4 }), step(poses.KnifeLow, { hold: 4 })],
    recover: step(poses.WalkWide),
  },
  /** Overhead swing; the blade is thrown once the swing is under way. */
  overheadSwing: {
    strikeCue: SoundCueId.MafiosoOuterStrike,
    windUp: step(poses.BladeOverhead, { hold: 2, stop: true }),
    hit: { definition: InteractionId.OuterStrike, contactAhead: null },
    swing: step(poses.BladeRaised),
    blade: bladeThrow(SpawnBehavior.Default),
    followThrough: [
      step(poses.BladeRaised),
      step(poses.KnifeRetracted, { hold: 2 }),
      step(poses.StrikeRecover, { hold: 2 }),
    ],
  },
  /** Straight knife thrust whose blade lands as an upper impact. */
  upperThrust: {
    strikeCue: SoundCueId.MafiosoMiddleStrike,
    thrust: step(poses.KnifeForward, { stop: true }),
    blade: bladeThrow(SpawnBehavior.UpperImpact),
    followThrough: [step(poses.KnifeForward), step(poses.KnifeRetracted, { hold: 2 })],
  },
  /** Straight knife thrust whose blade lands as a lower impact. */
  lowerThrust: {
    strikeCue: SoundCueId.MafiosoMiddleStrike,
    thrust: step(poses.KnifeForward, { stop: true }),
    blade: bladeThrow(SpawnBehavior.LowerImpact),
    followThrough: [step(poses.KnifeForward), step(poses.StrikeRecover, { hold: 2 })],
  },
  /** Slash out, turn around and slash back; the blade lands as a crossing impact. */
  crossSlash: {
    strikeCue: SoundCueId.MafiosoOuterStrike,
    windUp: step(poses.BladeOverhead, { stop: true }),
    blade: bladeThrow(SpawnBehavior.CrossingImpact),
    hit: { definition: InteractionId.OuterStrike, contactAhead: null },
    slashOut: [step(poses.BladeRaised), step(poses.KnifeRetracted), step(poses.StrikeRecover)],
    turnBack: [step(poses.StrikeRecover), step(poses.KnifeRetracted)],
    slashBack: [step(poses.BladeRaised), step(poses.BladeOverhead)],
  },
} as const;
