import { SpawnPreset } from '../../entities/spawn-presets.js';
import { SpawnBehavior } from '../action.js';
import { SoundCueId } from '../../audio/sound-cues.js';
import { ReactionSize } from '../shared/combat-moves.js';
import { motionOptions, step } from '../shared/frames.js';
import { sheet } from './poses.js';
import type { ActorFrame, ActorMotion } from '../actor.js';

const poses = sheet.poses;

/** How many updates the purse holds each pose of a swing: the fewer, the faster the shake. */
const SwingHold = { Quickest: 1, Quick: 2, Medium: 3, Slow: 4 } as const;

/** The height the purse gains (or loses) on each update as it rises and settles. */
const PURSE_RISE = 5;

/** The purse swings between drawn and raised; `hold` sets how fast. */
function purseSwing(hold: number): readonly ActorFrame[] {
  return [step(poses.PurseDrawn, { hold }), step(poses.PurseRaised, { hold })];
}

/** Purse swings that rise or sink one update at a time; `motions` gives each update's horizontal speed. */
function purseRun(rise: number, motions: readonly ActorMotion[]): readonly ActorFrame[] {
  return motions.map((motion, index) =>
    step(index % 2 === 0 ? poses.PurseDrawn : poses.PurseRaised, {
      shift: rise,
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
    quickenShake: [...purseSwing(SwingHold.Medium), ...purseSwing(SwingHold.Quick)],
    shakeFast: purseSwing(SwingHold.Quickest),
    fastShakes: 3,
    liftOffSize: ReactionSize.Narrow,
    restoreSize: 'previous',
    /** The purse rises, accelerating sideways as it goes. */
    lift: [
      ...purseRun(PURSE_RISE, ['preserve', 'preserve', 'preserve', 'preserve']),
      ...[{ speed: 1.5 }, { speed: 3.0 }, { speed: 6.0 }].map((motion, index) =>
        step(index % 2 === 0 ? poses.PurseDrawn : poses.PurseRaised, {
          shift: PURSE_RISE,
          ...motionOptions(motion),
        }),
      ),
    ],
    hover: [step(poses.PurseRaised), step(poses.PurseDrawn)],
    hovers: 12,
    /** The purse settles back down, slowing and stopping. */
    descent: [
      step(poses.PurseRaised, { shift: 0 - PURSE_RISE, speed: 3.0 }),
      step(poses.PurseDrawn, { shift: 0 - PURSE_RISE, speed: 1.5 }),
      step(poses.PurseRaised, { shift: 0 - PURSE_RISE, stop: true }),
      step(poses.PurseDrawn, { shift: 0 - PURSE_RISE }),
      step(poses.PurseRaised, { shift: 0 - PURSE_RISE }),
      step(poses.PurseDrawn, { shift: 0 - PURSE_RISE }),
      step(poses.PurseRaised, { shift: 0 - PURSE_RISE }),
    ],
    walkStep: step(poses.WalkWide, { hold: 4 }),
    shakeDown: [
      ...purseSwing(SwingHold.Quick),
      ...purseSwing(SwingHold.Medium),
      ...purseSwing(SwingHold.Slow),
    ],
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
/* eslint-disable @typescript-eslint/no-magic-numbers -- the original's table, one chance per step */
const PURSE_THROW_CHANCE_PERCENT = [
  0, 25, 40, 50, 70, 95, 99.5, 44.5, 0, 54, 0, 54, 51, 1, 62, 53.5, 46.5, 41.5, 28.5, 100, 100, 100,
  0, 54, 46.5,
] as const;
/* eslint-enable @typescript-eslint/no-magic-numbers */

export function purseThrowChancePercent(bonusStep: number): number {
  const percent = PURSE_THROW_CHANCE_PERCENT[bonusStep];

  if (percent === undefined) {
    throw new RangeError(`Missing data at index ${String(bonusStep)}`);
  }

  return percent;
}
