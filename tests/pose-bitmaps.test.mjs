import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { decodeIndexedPng } from '../tools/build/indexed-png.mjs';
import { sharedSheets, unitPoses } from '../dist/units/families.js';

// Only the base drawing supplies geometry. Extra drawings can have transparent margins for movement.
// The base PNG of every shipped sprite is cropped to its
// opaque pixels, so its opaque bounding box is the whole bitmap and tells nothing about where the
// body (hurt box), the origin (anchor, bearing) or the ground line (bottomInset) is. Measured over
// all poses: hurt.near/far/floor/ceiling, anchor and bearing match no function of the picture (see
// docs/authoring-enemies.md); those values are authored game data.
const TRANSPARENT = 255;
const SPRITES = new URL('../assets/graphics/sprites/', import.meta.url);

function opaqueBox(file) {
  const {
    width,
    height: rows,
    pixels,
  } = decodeIndexedPng(new Uint8Array(readFileSync(new URL(`${file}.png`, SPRITES))), file);
  const box = { left: width, right: -1, top: rows, bottom: -1 };

  for (let row = 0; row < rows; row++) {
    for (let x = 0; x < width; x++) {
      if (pixels[row * width + x] !== TRANSPARENT) {
        box.left = Math.min(box.left, x);
        box.right = Math.max(box.right, x);
        box.top = Math.min(box.top, row);
        box.bottom = Math.max(box.bottom, row);
      }
    }
  }

  return { box, width, rows };
}

test('every visible pose crops its base picture to the opaque pixels', () => {
  for (const [kind, sheet] of [...Object.entries(unitPoses), ...Object.entries(sharedSheets)]) {
    for (const [name, pose] of Object.entries(sheet.poses)) {
      if (pose.image === undefined) {
        continue;
      }

      const { box, width, rows } = opaqueBox(pose.image);

      if (box.right < 0) {
        continue;
      }

      assert.deepEqual(
        box,
        { left: 0, right: width - 1, top: 0, bottom: rows - 1 },
        `${kind} ${name}`,
      );
    }
  }
});
