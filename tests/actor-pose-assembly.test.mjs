import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import { FIRST_ABSOLUTE_SELECTOR } from './adapters/recorded/pose-numbers.mjs';

// The offset the absolute selectors were laid out with (see adapters/pose-numbers.mjs).
const ABSOLUTE_SELECTOR_OFFSET = 44;

import { RECORDED_REACTION_SLOTS } from './adapters/recorded/recorded-selectors.mjs';
import {
  actorPoses,
  spritePoses,
  UNINITIALIZED_POSE_GEOMETRY,
} from '../dist/game/actors/sheets.js';
import {
  inRecordedUnits,
  RECORDED_UNINITIALIZED_HURT,
  recordedHurt,
} from './adapters/recorded/recorded-hurt.mjs';
import { formerImage } from './adapters/recorded/pose-pictures.mjs';

// The sheets are authored per cast family in src/game/actors/<family>/poses.ts and assembled in src/game/actors/sheets.ts.
// This digest was taken of the single 927-line table before the split: it covers every sheet's
// poses and pose numbers, their order, and the global image order the renderer is given.
const DIGEST_BEFORE_SPLIT = '88473ff3b5e145334d6eb536e69df90879ba0826fea9c7d5e97d58f00e63e4fd';

test('the per-family pose sheets assemble the table that was authored as one', () => {
  // Poses that look alike now share a picture file; the digest still names every pose's own file.
  const sheets = Object.fromEntries(
    Object.entries(actorPoses).map(([kind, sheet]) => [
      kind,
      {
        poses: Object.fromEntries(
          Object.entries(sheet.poses).map(([name, pose]) => [
            name,
            recordedHurt(sheet, name, { ...pose, image: formerImage(sheet, name) }),
          ]),
        ),
        frames: Object.fromEntries(Object.keys(sheet.poses).map((name, index) => [name, index])),
      },
    ]),
  );
  const poses = Object.values(sheets).flatMap((sheet) => Object.values(sheet.poses));

  assert.equal(poses.length, spritePoses.length);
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
    keys: Object.keys(actorPoses),
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), DIGEST_BEFORE_SPLIT);
});
