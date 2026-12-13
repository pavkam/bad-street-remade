import { actorPoses } from '../actor-poses.js';
import { InteractionId } from '../entities.js';
import { EntityKind } from '../../game/entities/kinds.js';
import { SpawnPreset } from '../../game/entities/spawn_presets.js';
import { SpawnBehavior } from '../../game/actors/action.js';
import { pose } from './frames.js';

const poses = actorPoses[EntityKind.KarateGuy].frames;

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
    stanceUp: pose(poses.Followup, 2),
    steady: pose(poses.Followup, 1, 'stop'),
    ready: pose(poses.Standing, 2),
    pauseBetweenVolleys: pose(poses.Standing, 4),
    settle: pose(poses.Standing, 2),
    finish: pose(poses.Followup, 2),
  },
  karateGuyLinkedAttack: {
    stanceUp: pose(poses.Followup, 2),
    steady: pose(poses.Followup, 2, 'stop'),
    ready: pose(poses.Standing, 2),
    finish: pose(poses.Followup, 2),
  },
  karateGuyWalk: {
    rollSide: pose(poses.RollSide, 2, { speed: 9.0 }),
    tuck: pose(poses.RollTucked, 2),
    rollSideBack: pose(poses.RollSide, 2),
    rollFront: pose(poses.RollFront, 2),
    bump: { definition: InteractionId.KarateRoll, anchor: null },
  },
  karateGuyFirstProjectile: {
    aim: pose(poses.Standing, 1),
    release: pose(poses.Standing, 1),
    followThrough: pose(poses.Block, 2),
    blast: handBlast(SpawnBehavior.Default),
  },
  karateGuySecondProjectile: {
    aim: pose(poses.Standing, 1),
    release: pose(poses.Standing, 1),
    followThrough: pose(poses.Strike, 2),
    blast: handBlast(SpawnBehavior.SecondaryImpact),
  },
} as const;
