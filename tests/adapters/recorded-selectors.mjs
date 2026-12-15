import { ASSET_VARIANTS } from '../../dist/game/entities/artwork-rules.js';
import { absoluteSelector } from '../../dist/game/actors/pose-selector.js';
import { formerImage } from './pose-pictures.mjs';

// A pin hashes the move tables as they were recorded: every step carried the selector number as
// `image`. Steps now carry a pose reference (`pose`): an own-sheet number, the part it plays in a
// shared reaction, or a pose borrowed from another sheet. This turns each back into the recorded
// number, from the slot numbers the shared reactions had before sheets declared their roles.
export const RECORDED_REACTION_SLOTS = {
  stance: 0,
  walkSecond: 1,
  walkThird: 2,
  walkFourth: 3,
  recoil: 4,
  grounded: 5,
  reel: 6,
  head: 8,
  flinch: 9,
};

function recordedSelector(pose) {
  if (typeof pose === 'number') {
    return pose;
  }

  if (typeof pose === 'string') {
    // A role the table does not name would otherwise record as undefined, which hashes as a value.
    if (!(pose in RECORDED_REACTION_SLOTS)) {
      throw new RangeError(`No recorded slot for the reaction role ${pose}`);
    }

    return RECORDED_REACTION_SLOTS[pose];
  }

  return absoluteSelector(pose.borrowed.sheet, pose.borrowed.pose);
}

/**
 * A pose sheet as it was recorded, before sheets declared their reaction roles and before poses
 * that look alike shared a picture: each pose names its own file.
 */
export function recordedSheet(sheet) {
  return {
    poses: Object.fromEntries(
      Object.entries(sheet.poses).map(([name, pose]) => [
        name,
        { ...pose, image: formerImage(sheet, name) },
      ]),
    ),
    frames: sheet.frames,
  };
}

/** The value with every step's `pose` replaced by the recorded `image` number, in place. */
export function recordedSelectors(value) {
  const variant = ASSET_VARIANTS.indexOf(value);

  if (variant >= 0) {
    return variant;
  }

  if (Array.isArray(value)) {
    return value.map(recordedSelectors);
  }

  if (value === null || typeof value !== 'object') {
    return value;
  }

  const entries = Object.entries(value).map(([key, inner]) =>
    key === 'pose' && 'duration' in value
      ? ['image', recordedSelector(inner)]
      : [key, recordedSelectors(inner)],
  );

  return Object.fromEntries(entries);
}
