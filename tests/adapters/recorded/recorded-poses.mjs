// An entity keeps poses now; the recordings hold the three numbers it once kept: the selector (a
// pose of its own sheet by number, any other as an absolute number) and the two global image
// numbers, 255 for none. This turns a pose into those numbers and back, given the kind whose sheet
// the entity wears (the pose it shows relative to that sheet's start is how the original numbered
// a pose of another sheet that a part reached by number: see actors/pose-ref.ts).
import { actorPoses } from '../../../dist/game/actors/sheets.js';
import { recordedPose } from './pose-stand-ins.mjs';
import { EntityKind } from '../../../dist/game/entities/kinds.js';
import { FAMILIES } from '../../../dist/game/actors/families.js';
import { rolesOf } from '../../../dist/game/actors/family-tables.js';
import {
  FIRST_ABSOLUTE_SELECTOR,
  firstPoseName,
  identityOfPose,
  numberOfPose,
  poseOfNumber,
  selectorOfPose,
  UNINITIALIZED_NUMBER,
} from './pose-numbers.mjs';

const ROLES = rolesOf(FAMILIES);

function firstNumberOfSheet(kind) {
  return numberOfPose({ kind, name: firstPoseName(kind) });
}

function poseObject({ kind, name }) {
  return recordedPose({ kind, name });
}

/** The global image number of a pose (255 for none). */
export function recordedFrame(pose) {
  return pose === undefined ? UNINITIALIZED_NUMBER : numberOfPose(identityOfPose(pose));
}

/** The pose a recorded global image number stands for. */
export function poseOfRecordedFrame(number) {
  const found = poseOfNumber(number);

  return found === undefined ? undefined : poseObject(found);
}

/** The selector of the pose an entity of `role` selected: relative to its sheet, or absolute for a fight cloud one. */
export function recordedSelectorOf(pose, role) {
  if (pose === undefined) {
    return UNINITIALIZED_NUMBER;
  }

  // A new entity has selected nothing: selector 0, whatever sheet it wears.
  if (pose === actorPoses[EntityKind.Player].poses[firstPoseName(EntityKind.Player)]) {
    return 0;
  }

  const identity = identityOfPose(pose);
  const fightCloud =
    identity.kind === EntityKind.Mafioso &&
    selectorOfPose(EntityKind.Player, identity) >= FIRST_ABSOLUTE_SELECTOR;

  return fightCloud
    ? selectorOfPose(EntityKind.Player, identity)
    : numberOfPose(identity) - firstNumberOfSheet(ROLES[role]?.sheet ?? identity.kind);
}

/** The pose a recorded selector of an entity of `role` selected. */
export function poseOfRecordedSelector(selector, role) {
  if (selector === UNINITIALIZED_NUMBER) {
    return undefined;
  }

  if (selector >= FIRST_ABSOLUTE_SELECTOR) {
    return poseObject(
      poseOfNumber(
        selector -
          (FIRST_ABSOLUTE_SELECTOR -
            numberOfPose({ kind: EntityKind.Mafioso, name: 'FightCloudLimbLeft' })),
      ),
    );
  }

  return poseObject(poseOfNumber(firstNumberOfSheet(ROLES[role].sheet) + selector));
}

/** Sets the entity's three recorded numbers as the poses they stand for. */
export function setRecordedFrames(entity, { selector, rendered, geometry }) {
  if (selector !== undefined) {
    entity.selectedPose = poseOfRecordedSelector(selector, entity.role);
  }

  if (rendered !== undefined) {
    entity.shownPose = poseOfRecordedFrame(rendered);
  }

  if (geometry !== undefined) {
    entity.seen.pose = poseOfRecordedFrame(geometry);
  }
}
