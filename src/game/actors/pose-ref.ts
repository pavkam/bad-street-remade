import { EntityKind } from '../entities/kinds.js';
import { type ActorSheets, SHIPPED_SHEETS } from './sheets.js';
import type { Pose, PoseRef } from './shared/pose-sheet.js';

/** One pose of a sheet, by kind and name. */
function pose(kind: EntityKind, name: string): Pose {
  const found = SHIPPED_SHEETS.poses[kind]?.poses[name];

  if (found === undefined) {
    throw new RangeError(`Kind ${kind} has no pose ${name}`);
  }

  return found;
}

/** The fight cloud poses (kept on the mafioso's sheet), which every sheet borrows. */
const FIGHT_CLOUD = new Set<Pose>([
  pose(EntityKind.Mafioso, 'FightCloudLimbLeft'),
  pose(EntityKind.Mafioso, 'FightCloudLimbBelow'),
  pose(EntityKind.Mafioso, 'FightCloudLimbRight'),
  pose(EntityKind.Mafioso, 'FightCloudLimbTop'),
]);

/**
 * The pose a step shows on an actor wearing the sheet of `kind`: a pose object is shown as it
 * is, a reaction role is the pose that sheet gives that part. A move table that several kinds play
 * must name parts, so a pose object of another sheet (except the fight cloud poses, borrowed
 * on purpose) is refused: it would show another kind's picture and hurt box.
 */
export function poseOf(ref: PoseRef, kind: EntityKind, sheets: ActorSheets): Pose {
  if (typeof ref === 'string') {
    const found = sheets.poses[kind]?.reactions[ref];

    if (found === undefined) {
      throw new RangeError(`Kind ${kind} has no ${ref} pose`);
    }

    return found;
  }

  if (sheets.sheetOfPose.get(ref) !== kind && !FIGHT_CLOUD.has(ref)) {
    throw new RangeError(
      `Kind ${kind} cannot show a pose of kind ${String(sheets.sheetOfPose.get(ref))}: the move needs a reaction role`,
    );
  }

  return ref;
}
