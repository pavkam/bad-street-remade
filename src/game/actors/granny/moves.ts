import { SpawnPreset } from '../../entities/spawn-presets.js';
import { SpawnBehavior } from '../action.js';
import { SoundCueId } from '../../audio/sound-cues.js';
import { AssetVariantId } from '../shared/combat-moves.js';
import { motionOptions, step } from '../shared/frames.js';
import { sheet } from './poses.js';
import type { ActorFrame, ActorMotion } from '../actor.js';

const poses = sheet.poses;

/** The purse swings between drawn and raised; `hold` sets how fast. */
function purseSwing(hold: number): readonly ActorFrame[] {
  return [step(poses.PurseDrawn, { hold }), step(poses.PurseRaised, { hold })];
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
    yOffset: -1,
    inheritFacing: false,
  };
}

/** Granny moves as named, timed poses, in order of play. Decisions stay in the actor's methods. */
export const moves = {
  /**
   * Shakes her purse in front of the player. Each lap first checks whether the player has earned a
   * bonus; if so a bubble appears, otherwise she may show off the purse with a long routine.
   */
  rewardCheck: {
    earnedBonusBubble: speechBubble(SpawnBehavior.Default),
    shakeSlowly: [
      step(poses.PurseDrawn, { hold: 4, stop: true }),
      step(poses.PurseRaised, { hold: 4 }),
    ],
    exclamationBubble: speechBubble(SpawnBehavior.ExclamationBubble),
    quickenShake: [...purseSwing(3), ...purseSwing(2)],
    shakeFast: purseSwing(1),
    fastShakes: 3,
    liftOffVariant: AssetVariantId.Narrow,
    restoreVariant: 'previous',
    /** The purse rises, accelerating sideways as it goes. */
    lift: [
      ...purseRun(5, ['preserve', 'preserve', 'preserve', 'preserve']),
      ...[{ speed: 1.5 }, { speed: 3.0 }, { speed: 6.0 }].map((motion, index) =>
        step(index % 2 === 0 ? poses.PurseDrawn : poses.PurseRaised, {
          shift: 5,
          ...motionOptions(motion),
        }),
      ),
    ],
    hover: [step(poses.PurseRaised), step(poses.PurseDrawn)],
    hovers: 12,
    /** The purse settles back down, slowing and stopping. */
    descent: [
      step(poses.PurseRaised, { shift: -5, speed: 3.0 }),
      step(poses.PurseDrawn, { shift: -5, speed: 1.5 }),
      step(poses.PurseRaised, { shift: -5, stop: true }),
      step(poses.PurseDrawn, { shift: -5 }),
      step(poses.PurseRaised, { shift: -5 }),
      step(poses.PurseDrawn, { shift: -5 }),
      step(poses.PurseRaised, { shift: -5 }),
    ],
    walkStep: step(poses.WalkWide, { hold: 4 }),
    shakeDown: [...purseSwing(2), ...purseSwing(3), ...purseSwing(4)],
  },
  walk: {
    stride: [step(poses.WalkWide, { hold: 2, speed: 3.0 }), step(poses.WalkUpright, { hold: 2 })],
  },
  turn: {
    windUp: step(poses.PurseDrawn, { stop: true }),
    raise: step(poses.PurseRaised, { hold: 2 }),
    turnCue: SoundCueId.GrannyTurn,
    turn: [step(poses.PurseDrawn, { hold: 2 }), step(poses.PurseRaised, { hold: 2 })],
    turns: 3,
  },
  projectileAttack: {
    aim: step(poses.PurseDrawn),
    follow: step(poses.PurseDrawn),
    throwCue: SoundCueId.GrannyProjectile,
    purse: {
      preset: SpawnPreset.GrannyPurse,
      behavior: SpawnBehavior.Default,
      xOffset: 10,
      yOffset: 45,
      inheritFacing: true,
    },
  },
} as const;

/**
 * The chance, in percent, that a granny leaves the patrol, turns and throws her purse each time
 * she looks, by the player's bonus counter divided by four (the counter grows as the player hits
 * grannies). The chance is not monotonic: step 0 is never, step 6 is nearly always, and steps 19 to
 * 21 are always. Chances come in half percents because the draw has 200 values (see
 * `Actor.chance`). Provenance: the original's table of thresholds, each one 200 minus twice the
 * chance here (those of 200 and more, which can never be reached, are 0 here).
 */
const PURSE_THROW_CHANCE_PERCENT = [
  0, 25, 40, 50, 70, 95, 99.5, 44.5, 0, 54, 0, 54, 51, 1, 62, 53.5, 46.5, 41.5, 28.5, 100, 100, 100,
  0, 54, 46.5,
] as const;

export function purseThrowChancePercent(bonusStep: number): number {
  const percent = PURSE_THROW_CHANCE_PERCENT[bonusStep];

  if (percent === undefined) {
    throw new RangeError(`Missing data at index ${String(bonusStep)}`);
  }

  return percent;
}
