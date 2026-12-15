import { SpawnPreset } from '../../entities/spawn-presets.js';
import { SpawnBehavior } from '../action.js';
import { SoundCueId } from '../../../data/sound-cues.js';
import { AssetVariantId } from '../../../data/actor-animations/combat.js';
import { motionOptions, step } from '../../../data/actor-animations/frames.js';
import { grannySheet } from './poses.js';
import type { ActorFrame, ActorMotion } from '../actor.js';

const poses = grannySheet.frames;

/** The purse swings between drawn and raised; `duration` sets how fast. */
function purseSwing(duration: number): readonly ActorFrame[] {
  return [step(poses.PurseDrawn, { hold: duration }), step(poses.PurseRaised, { hold: duration })];
}

/** Purse swings that rise or sink one update at a time; `motions` gives each update's horizontal speed. */
function purseRun(verticalStep: number, motions: readonly ActorMotion[]): readonly ActorFrame[] {
  return motions.map((motion, index) =>
    step(index % 2 === 0 ? poses.PurseDrawn : poses.PurseRaised, {
      shift: verticalStep,
      ...motionOptions(motion),
    }),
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
    shakeSlowly: [
      step(poses.PurseDrawn, { hold: 4, stop: true }),
      step(poses.PurseRaised, { hold: 4 }),
    ],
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
        step(index % 2 === 0 ? poses.PurseDrawn : poses.PurseRaised, {
          shift: -5,
          ...motionOptions(motion),
        }),
      ),
    ],
    hover: [step(poses.PurseRaised), step(poses.PurseDrawn)],
    extraHovers: 10,
    /** The purse settles back down, slowing and stopping. */
    descent: [
      step(poses.PurseRaised, { shift: 5, speed: 3.0 }),
      step(poses.PurseDrawn, { shift: 5, speed: 1.5 }),
      step(poses.PurseRaised, { shift: 5, stop: true }),
      step(poses.PurseDrawn, { shift: 5 }),
      step(poses.PurseRaised, { shift: 5 }),
      step(poses.PurseDrawn, { shift: 5 }),
      step(poses.PurseRaised, { shift: 5 }),
    ],
    walkStep: step(poses.WalkWide, { hold: 4 }),
    shakeDown: [...purseSwing(2), ...purseSwing(3), ...purseSwing(4)],
  },
  grannyWalk: {
    stride: [step(poses.WalkWide, { hold: 2, speed: 3.0 }), step(poses.WalkUpright, { hold: 2 })],
  },
  grannyTurn: {
    windUp: step(poses.PurseDrawn, { stop: true }),
    raise: step(poses.PurseRaised, { hold: 2 }),
    turnCue: SoundCueId.GrannyTurn,
    turn: [step(poses.PurseDrawn, { hold: 2 }), step(poses.PurseRaised, { hold: 2 })],
    extraTurns: 1,
  },
  grannyProjectileAttack: {
    aim: step(poses.PurseDrawn),
    follow: step(poses.PurseDrawn),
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
