import { EntityKind } from '../entities/kinds.js';
import { actorPoses, poseNumbers } from './sheets.js';
import type { Pose, PoseRef } from './shared/pose-sheet.js';

/**
 * The number an entity keeps for the pose it shows (`frameSelector`). A selector below
 * `FIRST_ABSOLUTE_SELECTOR` is a pose of the entity's own sheet, by its number in the sheet; one
 * from there up names a drawing of any sheet. Recorded games and fixtures hold these numbers, so
 * they stay as they are.
 */
export const FIRST_ABSOLUTE_SELECTOR = 90;

/** The global sprite image number of a kind's pose. */
function spriteImageNumber(kind: number, pose: string): number {
  const found = (actorPoses[kind as keyof typeof actorPoses].poses as Record<string, Pose>)[pose];

  if (found === undefined) {
    throw new RangeError(`Kind ${String(kind)} has no pose ${pose}`);
  }

  return numbersOf(found).global;
}

function numbersOf(pose: Pose): {
  readonly kind: number;
  readonly local: number;
  readonly global: number;
} {
  const numbers = poseNumbers.get(pose);

  if (numbers === undefined) {
    throw new RangeError('The pose is not on any sheet');
  }

  return numbers;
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

/**
 * The player's own pose numbers for the guard, which the original plays on every enemy's sheet
 * (see ReactionRole): kept as numbers until the pose each lands on is declared per sheet.
 */
const GUARD_SELECTORS = { guardDuck: 22, guardReady: 4 } as const;

/** The selector for a pose reference, as shown by an actor of `kind`. */
export function poseSelector(ref: PoseRef, kind: number): number {
  if (ref === 'guardDuck' || ref === 'guardReady') {
    return GUARD_SELECTORS[ref];
  }

  if (typeof ref === 'string') {
    const frame = actorPoses[kind as keyof typeof actorPoses].reactionFrames[ref];

    if (frame === undefined) {
      throw new RangeError(`Kind ${String(kind)} has no ${ref} pose`);
    }

    return frame;
  }

  const numbers = numbersOf(ref);

  const absolute = numbers.global + ABSOLUTE_SELECTOR_OFFSET;

  if (numbers.kind !== kind && absolute < FIRST_ABSOLUTE_SELECTOR) {
    // Below the first borrowable drawing the number would read as a pose of the actor's own sheet.
    throw new RangeError(
      `Kind ${String(kind)} cannot show ${ref.image}: a pose of another sheet needs a reaction role`,
    );
  }

  // The mafioso's curled poses are borrowed from every sheet, the mafioso's own included.
  const curled = numbers.kind === EntityKind.Mafioso && absolute >= FIRST_ABSOLUTE_SELECTOR;

  return numbers.kind === kind && !curled ? numbers.local : absolute;
}

/** The global sprite image a selector shows, for an entity whose sheet starts at `firstFrame`. */
export function selectedImage(selector: number, firstFrame: number): number {
  return selector < FIRST_ABSOLUTE_SELECTOR
    ? firstFrame + selector
    : selector - ABSOLUTE_SELECTOR_OFFSET;
}
