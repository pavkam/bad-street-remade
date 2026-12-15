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
    const found = sheets.poses[kind]?.reactions[ref];

    if (found === undefined) {
      throw new RangeError(`Kind ${kind} has no ${ref} pose`);
    }

    return found;
  }

  if (sheets.sheetOfPose.get(ref) !== kind && !CURLED.has(ref)) {
    throw new RangeError(
      `Kind ${kind} cannot show ${ref.image ?? 'a pose'}: it is a pose of another sheet, so the move needs a reaction role`,
    );
  }

  return ref;
}
