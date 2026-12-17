// What the pose tables of the game say, by name (in the game's own units), and what the recordings
// number of them. Serves pose-tables.json (the poses) and pose-numbering.json (the numbers).
import { actorPoses, sharedSheets } from '../../../dist/game/actors/families.js';
import { UNINITIALIZED_POSE_GEOMETRY } from '../../../dist/game/playfield/geometry.js';
import {
  inRecordedUnits,
  RECORDED_UNINITIALIZED_HURT,
  recordedHurt,
} from '../../adapters/recorded/recorded-hurt.mjs';
import { formerImage, recordedFileName } from '../../adapters/recorded/pose-pictures.mjs';
import { kindNumber } from '../../adapters/recorded/kind-numbers.mjs';
import {
  FIRST_ABSOLUTE_SELECTOR,
  localNumber,
  POSE_COUNT,
  poseOfNumber,
  UNINITIALIZED_NUMBER,
} from '../../adapters/recorded/pose-numbers.mjs';
import { RECORDED_POSE_ORDER, recordedPoseName } from '../../adapters/recorded/pose-order.mjs';
import { recordedPose } from '../../adapters/recorded/pose-stand-ins.mjs';
import { RECORDED_REACTION_SLOTS } from '../../adapters/recorded/recorded-selectors.mjs';

/** The poses of every recorded sheet, the shared sheets and the geometry of a pose not yet drawn, as the game holds them. */
export function capturePoseTables() {
  const sheets = {};

  for (const kind of Object.keys(RECORDED_POSE_ORDER)) {
    sheets[kind] = JSON.parse(JSON.stringify(actorPoses[kind]));
  }

  return {
    sheets,
    shared: JSON.parse(JSON.stringify(sharedSheets)),
    uninitialized: UNINITIALIZED_POSE_GEOMETRY,
  };
}

/**
 * The numbers the recordings hold for the poses: for each global image number its kind number, its
 * recorded name, its number in its sheet, the picture file the recordings gave it and where the game
 * holds the pose (a pose of its sheet, a drawing of the fight cloud, or none: the five blanks of the
 * invisible scalper the game no longer has, whose geometry is stated here). A hurt box the recordings
 * held that is not the one the game hits by is stated too.
 */
export function capturePoseNumbering() {
  const rows = Array.from({ length: POSE_COUNT }, (_, number) => {
    const { kind, name } = poseOfNumber(number);
    const sheet = actorPoses[kind];
    const pose = recordedPose({ kind, name });
    const recorded = recordedHurt(sheet, name, pose);
    const row = {
      number,
      kind: kindNumber(kind),
      sheet: kind,
      pose: name,
      name: recordedPoseName(kind, name),
      local: localNumber(kind, name),
      image: recordedFileName(formerImage(sheet, name)),
    };

    if (sheet.poses[name] === pose) {
      row.game = 'sheet';
    } else {
      const cloud = Object.entries(sharedSheets.fightCloud.poses).find(([, own]) => own === pose);

      row.game = cloud ? `fightCloud/${cloud[0]}` : 'none';
    }

    if (row.game === 'none') {
      row.recordedGeometry = {
        anchor: recorded.anchor,
        hurt: recorded.hurt,
        drawn: recorded.drawn,
      };
    } else if (JSON.stringify(recorded.hurt) !== JSON.stringify(inRecordedUnits(pose).hurt)) {
      row.recordedHurt = recorded.hurt;
    }

    return row;
  });

  return {
    rows,
    uninitializedNumber: UNINITIALIZED_NUMBER,
    firstAbsoluteSelector: FIRST_ABSOLUTE_SELECTOR,
    reactionSlots: RECORDED_REACTION_SLOTS,
    uninitializedHurt: RECORDED_UNINITIALIZED_HURT,
    kinds: Object.keys(RECORDED_POSE_ORDER).map((kind) => [kind, kindNumber(kind)]),
  };
}
