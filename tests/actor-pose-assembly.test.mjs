import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import test from 'node:test';
import {
  ABSOLUTE_SELECTOR_OFFSET,
  actorPoses,
  FIRST_ABSOLUTE_SELECTOR,
  ReactionSlot,
  spriteFiles,
  spritePoses,
  UNINITIALIZED_POSE_GEOMETRY,
} from '../dist/data/actor-poses.js';
import { formerImage } from './adapters/pose-pictures.mjs';

// The sheets are authored per cast family in src/data/poses/ and assembled in src/data/actor-poses.ts.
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
            { ...pose, image: formerImage(sheet, name) },
          ]),
        ),
        frames: sheet.frames,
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
    ReactionSlot,
    FIRST_ABSOLUTE_SELECTOR,
    UNINITIALIZED_POSE_GEOMETRY,
    keys: Object.keys(actorPoses),
  });

  assert.equal(createHash('sha256').update(assembled).digest('hex'), DIGEST_BEFORE_SPLIT);
});
