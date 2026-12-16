import assert from 'node:assert/strict';
import { recordedPoseEntries } from './adapters/recorded/pose-stand-ins.mjs';
import { createHash } from 'node:crypto';
import test from 'node:test';
import {
  FIRST_ABSOLUTE_SELECTOR,
  RECORDED_SHEETS,
  RECORDED_SPRITE_POSES,
} from './adapters/recorded/pose-numbers.mjs';

// The offset the absolute selectors were laid out with (see adapters/pose-numbers.mjs).
const ABSOLUTE_SELECTOR_OFFSET = 44;

import { framesOf, RECORDED_REACTION_SLOTS } from './adapters/recorded/recorded-selectors.mjs';
import { UNINITIALIZED_POSE_GEOMETRY } from '../dist/game/entities/geometry.js';
import {
  inRecordedUnits,
  RECORDED_UNINITIALIZED_HURT,
  recordedHurt,
} from './adapters/recorded/recorded-hurt.mjs';
import { formerImage, recordedFileName } from './adapters/recorded/pose-pictures.mjs';
import { recordedPoseName } from './adapters/recorded/pose-order.mjs';

// The sheets are authored per cast family in src/game/actors/<family>/poses.ts and assembled in src/game/actors/sheets.ts.
// This digest was taken of the single 927-line table before the split: it covers every sheet's
// poses and pose numbers, their order, and the global image order the renderer is given.
const DIGEST_BEFORE_SPLIT = '88473ff3b5e145334d6eb536e69df90879ba0826fea9c7d5e97d58f00e63e4fd';

test('the per-family pose sheets assemble the table that was authored as one', () => {
  // Poses that look alike now share a picture file; the digest still names every pose's own file.
  const sheets = Object.fromEntries(
    RECORDED_SHEETS.map(([kind, kindName, sheet]) => [
      kind,
      {
        poses: Object.fromEntries(
          recordedPoseEntries(kindName, sheet).map(([name, pose]) => [
            recordedPoseName(sheet.folder, name),
            recordedHurt(sheet, name, {
              ...pose,
              image: recordedFileName(formerImage(sheet, name)),
            }),
          ]),
        ),
        frames: framesOf(sheet),
      },
    ]),
  );
  const poses = Object.values(sheets).flatMap((sheet) => Object.values(sheet.poses));

  assert.equal(poses.length, RECORDED_SPRITE_POSES.length);
  const assembled = JSON.stringify({
    actorPoses: sheets,
    spritePoses: poses,
    spriteFiles: poses.map((pose) => pose.image),
    ABSOLUTE_SELECTOR_OFFSET,
    ReactionSlot: RECORDED_REACTION_SLOTS,
    FIRST_ABSOLUTE_SELECTOR,
    UNINITIALIZED_POSE_GEOMETRY: {
      ...inRecordedUnits(UNINITIALIZED_POSE_GEOMETRY),
      hurt: RECORDED_UNINITIALIZED_HURT,
    },
    keys: RECORDED_SHEETS.map(([kind]) => String(kind)),
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), DIGEST_BEFORE_SPLIT);
});
