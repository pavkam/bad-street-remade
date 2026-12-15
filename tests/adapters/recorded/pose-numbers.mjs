// The pose numbers the recordings hold, and the poses they stand for. An entity once kept three
// numbers for the pose it shows: a selector (a pose of its own sheet by its number in the sheet,
// or from FIRST_ABSOLUTE_SELECTOR up a drawing of any sheet) and two global image numbers (the
// position of a pose when every sheet is laid end to end, kinds ascending). 255 was "no image
// yet". These helpers are the only place that order and those offsets live in the tests; a pose is
// named by its sheet's entity kind and its name, `{ kind, name }`.
import { EntityKind } from '../../../dist/game/entities/kinds.js';
import { actorPoses } from '../../../dist/game/actors/sheets.js';
import { kindNumber } from './kind-numbers.mjs';
import { RECORDED_POSE_ORDER } from './pose-order.mjs';
import { recordedIdentity, recordedSpritePose, removedIdentity } from './pose-stand-ins.mjs';

export const UNINITIALIZED_NUMBER = 255;
export const FIRST_ABSOLUTE_SELECTOR = 90;

const IN_ORDER = Object.entries(RECORDED_POSE_ORDER).flatMap(([kind, names]) =>
  names.map((name) => ({ kind, name })),
);
const NUMBERS = new Map(
  IN_ORDER.map(({ kind, name }, number) => [`${String(kind)}/${name}`, number]),
);

/** The same offset the absolute selectors were laid out with: the first borrowed drawing is 90. */
const ABSOLUTE_OFFSET =
  FIRST_ABSOLUTE_SELECTOR - numberOfPose({ kind: EntityKind.Mafioso, name: 'FightCloudLimbLeft' });

/** The shipped sheets with the numbers the recordings hold for their kinds, in the recorded order. */
export const RECORDED_SHEETS = Object.keys(RECORDED_POSE_ORDER).map((kind) => [
  kindNumber(kind),
  kind,
  actorPoses[kind],
]);

/** Every pose object in the global recorded order, the order the original numbered them in. */
export const RECORDED_SPRITE_POSES = IN_ORDER.map(recordedSpritePose);

/** Every pose's picture file in the global recorded order. */
export const RECORDED_SPRITE_FILES = RECORDED_SPRITE_POSES.map((pose) => pose.image);

/** How many poses there are in the global order. */
export const POSE_COUNT = IN_ORDER.length;

/** A pose's number in its own sheet: its position in the sheet. */
export function localNumber(kind, name) {
  return RECORDED_POSE_ORDER[kind].indexOf(name);
}

/** The first pose of a sheet in the recorded order. */
export function firstPoseName(kind) {
  return RECORDED_POSE_ORDER[kind][0];
}

/** The `{ kind, name }` of a pose object, found on the sheets by identity. */
export function identityOfPose(pose) {
  for (const [kind, sheet] of Object.entries(actorPoses)) {
    const name = Object.keys(sheet.poses).find((key) => sheet.poses[key] === pose);

    if (name !== undefined) {
      return recordedIdentity({ kind, name });
    }
  }

  const removed = removedIdentity(pose);

  if (removed !== undefined) {
    return removed;
  }

  throw new RangeError(`The pose ${pose.image} is not on any sheet`);
}

/** The global image number of a pose. */
export function numberOfPose({ kind, name }) {
  const number = NUMBERS.get(`${String(kind)}/${name}`);

  if (number === undefined) {
    throw new RangeError(`No pose ${String(kind)}/${name}`);
  }

  return number;
}

/** The pose a global image number stands for; undefined for 255 (no image yet). */
export function poseOfNumber(number) {
  if (number === UNINITIALIZED_NUMBER) {
    return undefined;
  }

  const pose = IN_ORDER[number];

  if (pose === undefined) {
    throw new RangeError(`No pose numbered ${String(number)}`);
  }

  return pose;
}

/** The selector an entity of `kind` keeps for a pose: its number in its own sheet, or an absolute one. */
export function selectorOfPose(kind, pose) {
  if (pose.kind === kind) {
    return localNumber(kind, pose.name);
  }

  return numberOfPose(pose) + ABSOLUTE_OFFSET;
}

/** The pose an entity of `kind` shows for a selector. */
export function poseOfSelector(kind, selector) {
  if (selector >= FIRST_ABSOLUTE_SELECTOR) {
    return poseOfNumber(selector - ABSOLUTE_OFFSET);
  }

  const name = RECORDED_POSE_ORDER[kind][selector];

  if (name === undefined) {
    throw new RangeError(`Kind ${String(kind)} has no pose ${String(selector)}`);
  }

  return { kind, name };
}
