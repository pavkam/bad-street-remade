import { actorPoses } from '../actor-poses.js';
import { InteractionId } from '../hits.js';
import { EntityKind } from '../../game/entities/kinds.js';
import { SpawnPreset } from '../../game/entities/spawn-presets.js';
import { SpawnBehavior } from '../../game/actors/action.js';
import { SoundCueId } from '../../game/audio/sound-cues.js';
import { groundedPose, pose } from './frames.js';
import type { LinkedSpawn } from '../../game/actors/game-actor.js';

const poses = actorPoses[EntityKind.Mafioso].frames;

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
      groundedPose(poses.WalkWide, 2, { speed: 3.75 }),
      pose(poses.WalkUpright, 2),
      pose(poses.WalkStep, 2),
    ],
  },
  mafiosoFastWalk: {
    stride: [
      groundedPose(poses.WalkWide, 2, { speed: 4.5 }),
      pose(poses.WalkUpright, 2),
      pose(poses.WalkStep, 2),
    ],
  },
  mafiosoNearAttack: {
    windUp: pose(poses.WalkWide, 2, 'stop'),
    /** Rolls at least this (of 255) and he lets the player pass without attacking. */
    declineThreshold: 110,
    reach: pose(poses.WalkWide, 4),
    recover: pose(poses.WalkWide, 2),
  },
  mafiosoPatrol: {
    windUp: pose(poses.WalkWide, 3, 'stop'),
    afterFirstStrike: pose(poses.WalkWide, 2),
    /** Each lap is two walk strides; a roll below this turns him around. */
    keepHeadingThreshold: 50,
    /** A roll at least this makes a lap end in an attack instead of continuing to patrol. */
    attackThreshold: 90,
    /** A roll at least this skips the follow-up second strike. */
    skipSecondStrikeThreshold: 160,
    patrolLaps: 7,
  },
  mafiosoMarginApproach: {
    hold: pose(poses.BladeOverhead, 4, 'stop'),
  },
  mafiosoMarginAttack: {
    raiseBlade: pose(poses.BladeRaised, 1, 'stop'),
    closeIn: pose(poses.WalkWide, 1, 'stop'),
    afterSecondStrike: pose(poses.WalkWide, 1),
    afterFirstStrike: pose(poses.WalkWide, 1),
    fourthStrikeRepeats: 2,
  },
  mafiosoFastAttack: {
    windUp: pose(poses.WalkWide, 3, 'stop'),
    turnAround: pose(poses.WalkWide, 4, 'stop'),
    recover: pose(poses.WalkWide, 3),
    retreatWalks: 1,
  },
  mafiosoSlowAttack: {
    windUp: pose(poses.WalkWide, 1, 'stop'),
    afterSecondStrike: pose(poses.WalkWide, 1),
    afterFirstStrike: pose(poses.WalkWide, 2),
    /** A roll at least this skips the repeated fourth strikes. */
    skipRepeatsThreshold: 50,
    fourthStrikeRepeats: 3,
    retreatWalks: 1,
  },
  mafiosoRepeatedAttack: {
    windUp: pose(poses.WalkWide, 1, 'stop'),
    afterSecondStrike: pose(poses.WalkWide, 1),
    afterFirstStrike: pose(poses.WalkWide, 1),
    fourthStrikeRepeats: 2,
  },
  briefInterruption: {
    /** A roll at least this skips the flinch. */
    skipFlinchThreshold: 150,
    flinch: [pose(poses.KnifeLow, 4), pose(poses.KnifeLow, 4)],
    recover: pose(poses.WalkWide, 1),
  },
  /** Overhead swing; the blade is thrown once the swing is under way. */
  mafiosoFirstStrike: {
    strikeCue: SoundCueId.MafiosoOuterStrike,
    windUp: pose(poses.BladeOverhead, 2, 'stop'),
    hit: { definition: InteractionId.MafiosoOuterStrike, anchor: null },
    swing: pose(poses.BladeRaised, 1),
    blade: bladeThrow(SpawnBehavior.Default),
    followThrough: [
      pose(poses.BladeRaised, 1),
      pose(poses.KnifeRetracted, 2),
      pose(poses.StrikeRecover, 2),
    ],
  },
  /** Straight knife thrust whose blade lands as an upper impact. */
  mafiosoSecondStrike: {
    strikeCue: SoundCueId.MafiosoMiddleStrike,
    thrust: pose(poses.KnifeForward, 1, 'stop'),
    blade: bladeThrow(SpawnBehavior.UpperImpact),
    followThrough: [pose(poses.KnifeForward, 1), pose(poses.KnifeRetracted, 2)],
  },
  /** Straight knife thrust whose blade lands as a lower impact. */
  mafiosoThirdStrike: {
    strikeCue: SoundCueId.MafiosoMiddleStrike,
    thrust: pose(poses.KnifeForward, 1, 'stop'),
    blade: bladeThrow(SpawnBehavior.LowerImpact),
    followThrough: [pose(poses.KnifeForward, 1), pose(poses.StrikeRecover, 2)],
  },
  /** Slash out, turn around and slash back; the blade lands as a crossing impact. */
  mafiosoFourthStrike: {
    strikeCue: SoundCueId.MafiosoOuterStrike,
    windUp: pose(poses.BladeOverhead, 1, 'stop'),
    blade: bladeThrow(SpawnBehavior.CrossingImpact),
    hit: { definition: InteractionId.MafiosoOuterStrike, anchor: null },
    slashOut: [
      pose(poses.BladeRaised, 1),
      pose(poses.KnifeRetracted, 1),
      pose(poses.StrikeRecover, 1),
    ],
    turnBack: [pose(poses.StrikeRecover, 1), pose(poses.KnifeRetracted, 1)],
    slashBack: [pose(poses.BladeRaised, 1), pose(poses.BladeOverhead, 1)],
  },
} as const;
