import { recordedNames } from './kind-numbers.mjs';
import { EntityKind } from '../../../dist/game/entities/kinds.js';
import { recordedVariants } from './recorded-variants.mjs';
import {
  FIRST_ABSOLUTE_SELECTOR,
  identityOfPose,
  localNumber,
  selectorOfPose,
} from './pose-numbers.mjs';
import { recordedHurt } from './recorded-hurt.mjs';
import { recordedPoseEntries } from './pose-stand-ins.mjs';
import { RECORDED_POSE_ORDER, recordedPoseName } from './pose-order.mjs';
import { actorPoses } from '../../../dist/game/actors/sheets.js';
import { formerImage, recordedFileName } from './pose-pictures.mjs';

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

// The two drawings thrown objects alternate between were poses 0 and 1 of their own sheets.
export const RECORDED_THROWN_SLOTS = { thrownFirst: 0, thrownSecond: 1, fuseBlast: 2, openCoat: 3 };

// The recovery played the motorcyclist's own pose numbers on whichever sheet recovered.
export const RECORDED_RECOVERY_SLOTS = {
  recoveryHidden: localNumber(EntityKind.Motorcyclist, 'Hidden'),
  recoveryRide: localNumber(EntityKind.Motorcyclist, 'RideForward'),
  recoveryCrouched: localNumber(EntityKind.Motorcyclist, 'RideCrouched'),
};

// The guard played the player's pose numbers 22 and 4 on every enemy's sheet.
export const RECORDED_GUARD_SLOTS = { guardDuck: 22, guardReady: 4 };

function recordedSelector(pose, ownerKind) {
  if (typeof pose === 'string') {
    const slots = {
      ...RECORDED_REACTION_SLOTS,
      ...RECORDED_THROWN_SLOTS,
      ...RECORDED_GUARD_SLOTS,
      ...RECORDED_RECOVERY_SLOTS,
    };

    // A role the tables do not name would otherwise record as undefined, which hashes as a value.
    if (!(pose in slots)) {
      throw new RangeError(`No recorded slot for the reaction role ${pose}`);
    }

    return slots[pose];
  }

  const identity = identityOfPose(pose);
  const owners = Array.isArray(ownerKind) ? ownerKind : [ownerKind];
  // A pose of any owner's sheet was recorded by its number in the sheet.
  const shownBy = owners.find((kind) => kind === identity.kind);

  // A drawing of another sheet was recorded by its absolute selector, the same for any owner; a
  // pose that has none and belongs to no owner was never shown, and guessing would hide that.
  if (shownBy === undefined && selectorOfPose(owners[0], identity) < FIRST_ABSOLUTE_SELECTOR) {
    throw new RangeError(
      `Pose ${identity.name} of sheet ${String(identity.kind)} is shown by none of ${owners.join(', ')}`,
    );
  }

  return selectorOfPose(shownBy ?? owners[0], identity);
}

/** Each pose of a shipped sheet with its number in the sheet, as recorded. */
export function framesOf(sheet) {
  const kind = Object.keys(actorPoses).find((key) => actorPoses[key] === sheet);

  return Object.fromEntries(
    RECORDED_POSE_ORDER[kind].map((name, index) => [recordedPoseName(kind, name), index]),
  );
}

/**
 * A pose sheet as it was recorded, before sheets declared their reaction roles and before poses
 * that look alike shared a picture: each pose names its own file.
 */
export function recordedSheet(sheet) {
  return {
    poses: Object.fromEntries(
      recordedPoseEntries(sheet.folder, sheet).map(([name, pose]) => [
        recordedPoseName(sheet.folder, name),
        recordedHurt(sheet, name, { ...pose, image: recordedFileName(formerImage(sheet, name)) }),
      ]),
    ),
    frames: framesOf(sheet),
  };
}

/**
 * The pass counts of a move as they were recorded: the number of passes less the two the original
 * adds, under the names that said "extra" (new name -> recorded name).
 */
const RECORDED_COUNTS = {
  throwUpdates: 'extraThrowUpdates',
  barks: 'extraBarks',
  fastShakes: 'extraFastShakes',
  hovers: 'extraHovers',
  turns: 'extraTurns',
  walks: 'extraWalks',
  runs: 'extraRuns',
  fourthStrikes: 'fourthStrikeRepeats',
  bumps: 'extraBumps',
  sputters: 'extraSputters',
  bobs: 'extraBobs',
  throws: 'extraThrows',
  rests: 'extraRests',
  deathHoldCycles: 'deathHoldCycles',
  lieDownCycles: 'lieDownCycles',
  patrolLaps: 'patrolLaps',
  retreatWalks: 'retreatWalks',
  slamCycles: 'slamCycles',
  cycles: 'cycles',
};

function recordedCount(key, value) {
  return typeof value === 'number' && key in RECORDED_COUNTS
    ? [RECORDED_COUNTS[key], value - 2]
    : null;
}

const RECORDED_SIZE_KEYS = {
  heldSize: 'heldVariant',
  restoreSize: 'restoreVariant',
  airborneSize: 'airborneVariant',
  leapSize: 'leapVariant',
  liftOffSize: 'liftOffVariant',
  transformSize: 'transformVariant',
  fightCloudSize: 'fightCloudVariant',
};

/**
 * The value with every step's `pose` replaced by the recorded `image` number: the pose's number in
 * its sheet when an actor of `ownerKind` (or any of them, if a list) shows it, else its absolute
 * selector.
 */
function recordedPoseSelectors(value, ownerKind) {
  const variant = recordedVariants(value);

  if (typeof variant === 'number') {
    return variant;
  }

  if (Array.isArray(value)) {
    return value.map((item) => recordedPoseSelectors(item, ownerKind));
  }

  if (value === null || typeof value !== 'object') {
    return value;
  }

  const entries = Object.entries(value)
    // The pose the pushed victim lines up with is new; the pose that aligns a held one was a number.
    .filter(([key]) => key !== 'awayPose')
    // The pins recorded a frame's hold as `duration`.
    .map(
      ([key, inner]) =>
        recordedCount(key, inner) ?? [
          key === 'hold' && typeof inner === 'number' ? 'duration' : key,
          inner,
        ],
    )
    // The way back to the artwork before a transformation was recorded as the previous one.
    // The moves named the artwork a reaction takes a variant; they name a size now.
    .map(([key, inner]) => [RECORDED_SIZE_KEYS[key] ?? key, inner])
    .map(([key, inner]) =>
      key === 'restoreVariant' && inner === 'untransformed' ? [key, 'previous'] : [key, inner],
    )
    .map(([key, inner]) =>
      key === 'alignPose'
        ? ['alignShift', localNumber(EntityKind.Player, identityOfPose(inner).name)]
        : key === 'pose' && 'hold' in value
          ? ['image', recordedSelector(inner, ownerKind)]
          : [key, recordedPoseSelectors(inner, ownerKind)],
    );

  return Object.fromEntries(entries);
}

/**
 * The value as the pins recorded it: poses and variants as their numbers, and the names a hit and a
 * spawn preset now have as the numbers the recordings gave them (`recordedNames`).
 */
export function recordedSelectors(value, ownerKind) {
  return recordedNames(recordedPoseSelectors(value, ownerKind));
}
