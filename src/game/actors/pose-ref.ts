import type { EntityKind } from '../entities/kinds.js';
import { type ActorSheets, sharedPoses } from './sheets.js';
import type { Pose, PoseRef } from './shared/pose-sheet.js';

/**
 * The pose a step shows on an actor wearing the sheet of `kind`: a pose object is shown as it
 * is, a reaction role is the pose that sheet gives that part. A move table that several kinds play
 * must name parts, so a pose object of another sheet (except a pose of a shared sheet) is refused: it would show another kind's picture and hurt box.
 */
export function poseOf(ref: PoseRef, kind: EntityKind, sheets: ActorSheets): Pose {
  if (typeof ref === 'string') {
    const found = sheets.poses[kind]?.reactions[ref];

    if (found === undefined) {
      throw new RangeError(`Kind ${kind} has no ${ref} pose`);
    }

    return found;
  }

  if (sheets.sheetOfPose.get(ref) !== kind && !sharedPoses.has(ref)) {
    throw new RangeError(
      `Kind ${kind} cannot show a pose of kind ${String(sheets.sheetOfPose.get(ref))}: the move needs a reaction role`,
    );
  }

  return ref;
}
