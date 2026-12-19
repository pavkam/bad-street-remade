import assert from 'node:assert/strict';
import test from 'node:test';
import { loadRuntimeArtwork } from './adapters/artwork.mjs';
import { sharedSheets, unitPoses } from '../dist/units/families.js';

/** World units to one pixel of a picture drawn at its sheet's scale. */
const UNITS_PER_PIXEL = 2;

/**
 * The drawn extent is its picture's size: two units for each pixel across and down at the sheet's
 * scale, except for a pose with no picture (it draws nothing) and these six, whose verified height
 * is not their picture's.
 */
const VERIFIED_HEIGHT_EXCEPTIONS = new Map([
  ['ThrownBanana', 18],
  ['HeartWingsUp', 14],
  ['HeartWingsDown', 10],
  ['BombFuseLong', 22],
  ['BombFuseShort', 22],
  ['BombExplosion', 22],
]);

test('a pose draws its picture at two units a pixel across and down, with the verified exceptions', () => {
  const { sprites } = loadRuntimeArtwork();

  for (const [sheetName, sheet] of Object.entries({ ...unitPoses, ...sharedSheets })) {
    for (const [name, pose] of Object.entries(sheet.poses)) {
      const where = `${sheetName}.${name}`;

      if (pose.image === undefined) {
        assert.deepEqual([pose.drawn.width, pose.drawn.height], [0, 0], where);
        continue;
      }

      const bitmap = sprites.get(pose.image);

      assert.equal(pose.drawn.width, (bitmap.width / pose.artScale) * UNITS_PER_PIXEL, where);
      assert.equal(
        pose.drawn.height,
        VERIFIED_HEIGHT_EXCEPTIONS.get(name) ?? (bitmap.height / pose.artScale) * UNITS_PER_PIXEL,
        where,
      );
    }
  }
});
