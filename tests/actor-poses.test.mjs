import assert from 'node:assert/strict';
import { recordedPoseEntries } from './adapters/recorded/pose-stand-ins.mjs';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { UNINITIALIZED_POSE_GEOMETRY } from '../dist/game/entities/geometry.js';
import { inPoseOrder, loadRuntimeArtwork } from './adapters/artwork.mjs';
import {
  firstPoseName,
  localNumber,
  numberOfPose,
  RECORDED_SHEETS,
  RECORDED_SPRITE_FILES,
  RECORDED_SPRITE_POSES,
} from './adapters/recorded/pose-numbers.mjs';
import { recordedPoseName } from './adapters/recorded/pose-order.mjs';
import { formerImage, recordedFileName } from './adapters/recorded/pose-pictures.mjs';
import {
  inRecordedUnits,
  RECORDED_UNINITIALIZED_HURT,
  recordedHurt,
} from './adapters/recorded/recorded-hurt.mjs';

const pinFile = new URL('./fixtures/actor-poses.json', import.meta.url);

/** Test adapter: every pose of every sheet in global image order. */
export function flatPoses() {
  const flat = [];

  for (const [kind, kindName, sheet] of RECORDED_SHEETS) {
    for (const [name, pose] of recordedPoseEntries(kindName, sheet)) {
      const { image, anchor, hurt, drawn } = recordedHurt(sheet, name, pose);

      flat.push({
        kind,
        name: recordedPoseName(kindName, name),
        local: localNumber(kindName, name),
        image: recordedFileName(formerImage(sheet, name)),
        picture: image,
        anchor,
        hurt,
        drawn,
      });
    }
  }

  return flat;
}

function snapshot() {
  return {
    uninitialized: {
      ...inRecordedUnits(UNINITIALIZED_POSE_GEOMETRY),
      hurt: RECORDED_UNINITIALIZED_HURT,
    },
    poses: flatPoses().map((pose, global) => ({
      global,
      kind: pose.kind,
      name: pose.name,
      local: pose.local,
      image: pose.image,
      anchor: pose.anchor,
      hurt: pose.hurt,
      drawn: pose.drawn,
    })),
  };
}

test('the pose tables are exactly the pinned ones', () => {
  if (process.env.PIN_ACTOR_POSES) {
    throw new Error('pinning is done by tools, not by this test');
  }

  assert.deepEqual(snapshot(), JSON.parse(readFileSync(pinFile, 'utf8')));
});

test('every pose is one record whose image, number and geometry agree across the tables', () => {
  const flat = flatPoses();

  assert.deepEqual(
    RECORDED_SPRITE_FILES,
    flat.map((pose) => pose.picture),
  );
  assert.deepEqual(
    RECORDED_SPRITE_POSES.map((pose) => {
      const { anchor, drawn } = inRecordedUnits(pose);

      return { anchor, drawn };
    }),
    flat.map(({ anchor, drawn }) => ({ anchor, drawn })),
  );

  for (const [kind, kindName] of RECORDED_SHEETS) {
    assert.equal(
      numberOfPose({ kind: kindName, name: firstPoseName(kindName) }),
      flat.findIndex((pose) => pose.kind === kind),
    );
  }
});

/**
 * The drawn extent is its picture's size in the original's units: the width is the bitmap's width
 * in pixels and the height is twice its rows, except for the blank placeholders (a 1 x 1 bitmap
 * that draws nothing) and these six whose verified height is not twice their bitmap's.
 */
const VERIFIED_HEIGHT_EXCEPTIONS = new Map([
  ['Banana', 18],
  ['Winged', 14],
  ['Heart', 10],
  ['FuseFirst', 22],
  ['FuseSecond', 22],
  ['Explosion', 22],
]);

test('a pose draws its bitmap at the bitmap width and twice its rows, with the verified exceptions', () => {
  const sprites = inPoseOrder(loadRuntimeArtwork().sprites);

  for (const [global, pose] of flatPoses().entries()) {
    const bitmap = sprites[global];
    const where = `${pose.kind}.${pose.name}`;

    if (bitmap.width === 1 && bitmap.height === 1 && pose.drawn.width === 0) {
      assert.equal(pose.drawn.height, 0, where);
      continue;
    }

    assert.equal(pose.drawn.width, bitmap.width, where);
    assert.equal(
      pose.drawn.height,
      VERIFIED_HEIGHT_EXCEPTIONS.get(pose.name) ?? bitmap.height * 2,
      where,
    );
  }
});
