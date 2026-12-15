import { actorPoses } from '../actor-poses.js';
import { EntityKind } from '../../game/entities/kinds.js';
import { SpawnPreset } from '../../game/entities/spawn-presets.js';
import { SpawnBehavior } from '../../game/actors/action.js';
import { SoundCueId } from '../../game/audio/sound-cues.js';
import { AssetVariantId } from './combat.js';
import { aloft, displaced, pose } from './frames.js';
import type { ActorFrame, ActorMotion } from '../../game/actors/actor.js';

const poses = actorPoses[EntityKind.Granny].frames;

/** The purse swings between drawn and raised; `duration` sets how fast. */
function purseSwing(duration: number): readonly ActorFrame[] {
  return [pose(poses.PurseDrawn, duration), pose(poses.PurseRaised, duration)];
}

/** Purse swings that rise or sink one update at a time; `motions` gives each update's horizontal speed. */
function purseRun(verticalStep: number, motions: readonly ActorMotion[]): readonly ActorFrame[] {
  return motions.map((motion, index) =>
    displaced(index % 2 === 0 ? poses.PurseDrawn : poses.PurseRaised, 1, verticalStep, motion),
  );
}

function speechBubble(behavior: SpawnBehavior): {
  readonly preset: SpawnPreset;
  readonly behavior: SpawnBehavior;
  readonly xOffset: number;
  readonly yOffset: number;
  readonly inheritFacing: boolean;
} {
  return {
    preset: SpawnPreset.SpeechBubble,
    behavior,
    xOffset: 0,
    yOffset: 1,
    inheritFacing: false,
  };
}

/** Granny moves as named, timed poses, in order of play. Decisions stay in the actor's methods. */
export const GRANNY_MOVES = {
  grannyPatrol: {
    patrolLaps: 4,
  },
  /**
   * Shakes her purse in front of the player. Each lap first checks whether the player has earned a
   * bonus; if so a bubble appears, otherwise she may show off the purse with a long routine.
   */
  grannyRewardCheck: {
    earnedBonusBubble: speechBubble(SpawnBehavior.Default),
    /** Two successive rolls at least this decline the show; otherwise it plays. */
    showOffThreshold: 198,
    shakeSlowly: [pose(poses.PurseDrawn, 4, 'stop'), pose(poses.PurseRaised, 4)],
    exclamationBubble: speechBubble(SpawnBehavior.ExclamationBubble),
    quickenShake: [...purseSwing(3), ...purseSwing(2)],
    shakeFast: purseSwing(1),
    extraFastShakes: 1,
    liftOffVariant: AssetVariantId.Narrow,
    restoreVariant: 'previous',
    /** The purse rises, accelerating sideways as it goes. */
    lift: [
      ...purseRun(-5, ['preserve', 'preserve', 'preserve', 'preserve']),
      ...[{ speed: 1.5 }, { speed: 3.0 }, { speed: 6.0 }].map((motion, index) =>
        aloft(index % 2 === 0 ? poses.PurseDrawn : poses.PurseRaised, -5, motion),
      ),
    ],
    hover: [pose(poses.PurseRaised, 1), pose(poses.PurseDrawn, 1)],
    extraHovers: 10,
    /** The purse settles back down, slowing and stopping. */
    descent: [
      aloft(poses.PurseRaised, 5, { speed: 3.0 }),
      aloft(poses.PurseDrawn, 5, { speed: 1.5 }),
      aloft(poses.PurseRaised, 5, 'stop'),
      aloft(poses.PurseDrawn, 5),
      aloft(poses.PurseRaised, 5),
      aloft(poses.PurseDrawn, 5),
      aloft(poses.PurseRaised, 5),
    ],
    walkStep: pose(poses.WalkWide, 4),
    shakeDown: [...purseSwing(2), ...purseSwing(3), ...purseSwing(4)],
  },
  grannyWalk: {
    stride: [pose(poses.WalkWide, 2, { speed: 3.0 }), pose(poses.WalkUpright, 2)],
  },
  grannyTurn: {
    windUp: pose(poses.PurseDrawn, 1, 'stop'),
    raise: pose(poses.PurseRaised, 2),
    turnCue: SoundCueId.GrannyTurn,
    turn: [pose(poses.PurseDrawn, 2), pose(poses.PurseRaised, 2)],
    extraTurns: 1,
  },
  grannyProjectileAttack: {
    aim: pose(poses.PurseDrawn, 1),
    follow: pose(poses.PurseDrawn, 1),
    throwCue: SoundCueId.GrannyProjectile,
    purse: {
      preset: SpawnPreset.GrannyPurse,
      behavior: SpawnBehavior.Default,
      xOffset: 10,
      yOffset: -45,
      inheritFacing: true,
    },
  },
} as const;

/**
 * The roll the granny needs before she leaves the patrol, turns and throws her purse, by the
 * player's bonus counter divided by four (the counter grows as the player hits grannies). The
 * values are the original table's and are not monotonic; entries 19 to 21 are 0, so she always throws.
 */
const PURSE_THROW_THRESHOLDS = [
  201, 150, 120, 100, 60, 10, 1, 111, 246, 92, 238, 92, 98, 198, 76, 93, 107, 117, 143, 0, 0, 0,
  245, 92, 107,
] as const;

export function purseThrowThreshold(bonusStep: number): number {
  const threshold = PURSE_THROW_THRESHOLDS[bonusStep];

  if (threshold === undefined) {
    throw new RangeError(`Missing data at index ${String(bonusStep)}`);
  }

  return threshold;
}
