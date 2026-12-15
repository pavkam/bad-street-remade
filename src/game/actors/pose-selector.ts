import { EntityKind } from '../entities/kinds.js';
import { actorPoses, firstSpriteImage } from './sheets.js';
import type { PoseRef } from './shared/pose-sheet.js';

/**
 * The number an entity keeps for the pose it shows (`frameSelector`). A selector below
 * `FIRST_ABSOLUTE_SELECTOR` is a pose of the entity's own sheet, by its number in the sheet; one
 * from there up names a drawing of any sheet. Recorded games and fixtures hold these numbers, so
 * they stay as they are.
 */
export const FIRST_ABSOLUTE_SELECTOR = 90;

/** The global sprite image number of a kind's pose. */
function spriteImageNumber(kind: number, pose: string): number {
  const local = (actorPoses[kind as keyof typeof actorPoses].frames as Record<string, number>)[
    pose
  ];

  if (local === undefined) {
    throw new RangeError(`Kind ${String(kind)} has no pose ${pose}`);
  }

  return firstSpriteImage(kind) + local;
}

/**
 * An absolute selector is the drawing's global image number plus this offset. The absolute range
 * starts at the first mafioso curl (`CurledForward`, the first drawing any actor borrows from
 * another sheet), so that drawing's selector is `FIRST_ABSOLUTE_SELECTOR`; this is 44 with the
 * sheets as they are.
 */
export const ABSOLUTE_SELECTOR_OFFSET =
  FIRST_ABSOLUTE_SELECTOR - spriteImageNumber(EntityKind.Mafioso, 'CurledForward');

/** The selector that shows `pose` of any sheet on any actor (for poses outside the actor's own sheet). */
export function absoluteSelector(kind: number, pose: string): number {
  return spriteImageNumber(kind, pose) + ABSOLUTE_SELECTOR_OFFSET;
}

/** The selector for a pose reference, as shown by an actor of `kind`. */
export function poseSelector(ref: PoseRef, kind: number): number {
  if (typeof ref === 'number') {
    return ref;
  }

  if (typeof ref === 'string') {
    const frame = actorPoses[kind as keyof typeof actorPoses].reactionFrames[ref];

    if (frame === undefined) {
      throw new RangeError(`Kind ${String(kind)} has no ${ref} pose`);
    }

    return frame;
  }

  return absoluteSelector(ref.borrowed.sheet, ref.borrowed.pose);
}

/** The global sprite image a selector shows, for an entity whose sheet starts at `firstFrame`. */
export function selectedImage(selector: number, firstFrame: number): number {
  return selector < FIRST_ABSOLUTE_SELECTOR
    ? firstFrame + selector
    : selector - ABSOLUTE_SELECTOR_OFFSET;
}
