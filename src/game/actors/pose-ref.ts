import { EntityKind } from '../entities/kinds.js';
import { actorPoses, type ActorSheets } from './sheets.js';
import type { Pose, PoseRef, PoseSheet, ReactionRole } from './shared/pose-sheet.js';

/** One pose of a sheet, by kind and name. */
function pose(kind: EntityKind, name: string): Pose {
  const found = (actorPoses as Record<EntityKind, PoseSheet<string>>)[kind]?.poses[name as never];

  if (found === undefined) {
    throw new RangeError(`Kind ${kind} has no pose ${name}`);
  }

  return found;
}

/**
 * Parts the original plays by the player's (or the motorcyclist's) own pose numbers on whatever
 * sheet the actor wears, so each shows the pose that number reached, often on another sheet. A
 * fighter hit by the player's guard ducks and holds; the purse and the invisible projectile bounce
 * between two drawings but own one; the speech bubble recovers as the motorcyclist does. These are
 * verified original behaviour (the lifecycle and yield pins record them), stated once here by the
 * names of the poses they reached.
 */
const SHOWN_BY_NUMBER: Readonly<
  Partial<Record<EntityKind, Readonly<Partial<Record<ReactionRole, Pose>>>>>
> = {
  [EntityKind.Mafioso]: {
    guardDuck: pose(EntityKind.BasketBaller, 'Grounded'),
    guardReady: pose(EntityKind.Mafioso, 'KneeRaised'),
  },
  [EntityKind.BasketBaller]: {
    guardDuck: pose(EntityKind.Granny, 'Blank'),
    guardReady: pose(EntityKind.BasketBaller, 'Upright'),
  },
  [EntityKind.Granny]: {
    guardDuck: pose(EntityKind.Bulldog, 'CrouchWide'),
    guardReady: pose(EntityKind.Granny, 'LeanForward'),
  },
  [EntityKind.Gorilla]: {
    guardDuck: pose(EntityKind.KarateGuy, 'Blank'),
    guardReady: pose(EntityKind.Gorilla, 'LeapExtended'),
  },
  [EntityKind.Bulldog]: {
    guardDuck: pose(EntityKind.GrannyPurse, 'Purse'),
    guardReady: pose(EntityKind.Bulldog, 'Leap'),
  },
  [EntityKind.KarateGuy]: {
    guardDuck: pose(EntityKind.Fatty, 'BellyStrike'),
    guardReady: pose(EntityKind.KarateGuy, 'Standing'),
  },
  [EntityKind.Fatty]: {
    guardDuck: pose(EntityKind.InvisibleScalper, 'BlankH'),
    guardReady: pose(EntityKind.Fatty, 'StrikeReady'),
  },
  [EntityKind.FlyingHeart]: { fuseBlast: pose(EntityKind.InvisibleProjectile, 'Blank') },
  [EntityKind.GrannyPurse]: {
    thrownSecond: pose(EntityKind.KarateHands, 'Diagonal'),
    fuseBlast: pose(EntityKind.KarateHands, 'Horizontal'),
  },
  [EntityKind.InvisibleProjectile]: {
    thrownSecond: pose(EntityKind.Scalper, 'WalkUpright'),
    fuseBlast: pose(EntityKind.Scalper, 'WalkWide'),
  },
  [EntityKind.SpeechBubble]: {
    recoveryHidden: pose(EntityKind.Motorcyclist, 'RideCrouched'),
    recoveryRide: pose(EntityKind.SpeechBubble, 'Exclamation'),
    recoveryCrouched: pose(EntityKind.SpeechBubble, 'NiceDog'),
  },
  [EntityKind.Motorcyclist]: {
    recoveryHidden: pose(EntityKind.Motorcyclist, 'Hidden'),
    recoveryRide: pose(EntityKind.Motorcyclist, 'RideForward'),
    recoveryCrouched: pose(EntityKind.Motorcyclist, 'RideCrouched'),
  },
};

/** The curled poses of the mafioso, which every sheet borrows. */
const CURLED = new Set<Pose>([
  pose(EntityKind.Mafioso, 'CurledForward'),
  pose(EntityKind.Mafioso, 'CurledSide'),
  pose(EntityKind.Mafioso, 'CurledBack'),
  pose(EntityKind.Mafioso, 'CurledLow'),
]);

/**
 * The pose a step shows on an actor wearing the sheet of `kind`: a pose object is shown as it
 * is, a reaction role is the pose that sheet gives that part. A move table that several kinds play
 * must name parts, so a pose object of another sheet (except the mafioso's curled poses, borrowed
 * on purpose) is refused: it would show another kind's picture and hurt box.
 */
export function poseOf(ref: PoseRef, kind: EntityKind, sheets: ActorSheets): Pose {
  if (typeof ref === 'string') {
    const found = SHOWN_BY_NUMBER[kind]?.[ref] ?? sheets.poses[kind]?.reactions[ref];

    if (found === undefined) {
      throw new RangeError(`Kind ${kind} has no ${ref} pose`);
    }

    return found;
  }

  if (sheets.sheetOfPose.get(ref) !== kind && !CURLED.has(ref)) {
    throw new RangeError(
      `Kind ${kind} cannot show ${ref.image}: it is a pose of another sheet, so the move needs a reaction role`,
    );
  }

  return ref;
}
