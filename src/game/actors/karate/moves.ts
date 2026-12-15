import { InteractionId } from '../../../data/hits.js';
import { SpawnPreset } from '../../entities/spawn-presets.js';
import { SpawnBehavior } from '../action.js';
import { step } from '../../../data/actor-animations/frames.js';
import { karateGuySheet } from './poses.js';

const poses = karateGuySheet.frames;

/** Where the hand-blast spawns relative to the fighter, facing the way he faces. */
function handBlast(behavior: SpawnBehavior): {
  readonly preset: SpawnPreset;
  readonly behavior: SpawnBehavior;
  readonly xOffset: number;
  readonly yOffset: number;
  readonly inheritFacing: boolean;
} {
  return {
    preset: SpawnPreset.KarateHands,
    behavior,
    xOffset: 48,
    yOffset: -41,
    inheritFacing: true,
  };
}

/** Karate fighter moves as named, timed poses, in order of play. Decisions stay in the actor's methods. */
export const KARATE_GUY_MOVES = {
  karateGuyNearAttack: {
    /** A roll at least this keeps rolling at the player instead of firing hand-blasts. */
    rollInsteadThreshold: 190,
    stanceUp: step(poses.Followup, { hold: 2 }),
    steady: step(poses.Followup, { stop: true }),
    ready: step(poses.Standing, { hold: 2 }),
    pauseBetweenVolleys: step(poses.Standing, { hold: 4 }),
    settle: step(poses.Standing, { hold: 2 }),
    finish: step(poses.Followup, { hold: 2 }),
  },
  karateGuyLinkedAttack: {
    stanceUp: step(poses.Followup, { hold: 2 }),
    steady: step(poses.Followup, { hold: 2, stop: true }),
    ready: step(poses.Standing, { hold: 2 }),
    finish: step(poses.Followup, { hold: 2 }),
  },
  karateGuyWalk: {
    rollSide: step(poses.RollSide, { hold: 2, speed: 9.0 }),
    tuck: step(poses.RollTucked, { hold: 2 }),
    rollSideBack: step(poses.RollSide, { hold: 2 }),
    rollFront: step(poses.RollFront, { hold: 2 }),
    bump: { definition: InteractionId.KarateRoll, anchor: null },
  },
  karateGuyFirstProjectile: {
    aim: step(poses.Standing),
    release: step(poses.Standing),
    followThrough: step(poses.Block, { hold: 2 }),
    blast: handBlast(SpawnBehavior.Default),
  },
  karateGuySecondProjectile: {
    aim: step(poses.Standing),
    release: step(poses.Standing),
    followThrough: step(poses.Strike, { hold: 2 }),
    blast: handBlast(SpawnBehavior.SecondaryImpact),
  },
} as const;
