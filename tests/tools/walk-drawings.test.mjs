import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { decodeIndexedPng } from '../../tools/build/indexed-png.mjs';

/**
 * A walk shows each drawing for a moment. A hand, a fist or a line that only one of them has flashes
 * on the body with every stride.
 */
function drawings(unit, prefix) {
  const folder = `assets/graphics/sprites/${unit}`;

  return readdirSync(folder)
    .filter((file) => file.startsWith(prefix))
    .map((file) => ({ file, ...decodeIndexedPng(readFileSync(`${folder}/${file}`), file) }));
}

/** The farthest column of the body on a row: they are all drawn facing right. */
function frontOf({ pixels, width, transparent }, row) {
  return pixels.subarray(row * width, (row + 1) * width).findLastIndex((p) => p !== transparent);
}

// The rows of the chest and the belly, clear of the chin above and the thighs below.
for (const [unit, from, to] of [
  ['granny', 32, 40],
  ['bruiser', 28, 50],
]) {
  test(`nothing sticks out of the front of the ${unit} in one drawing of the walk`, () => {
    for (const drawing of drawings(unit, 'walk-')) {
      for (let row = from + 1; row <= to; row++) {
        const jump = Math.abs(frontOf(drawing, row) - frontOf(drawing, row - 1));

        assert.ok(jump <= 2, `${drawing.file}: the outline jumps ${jump} pixels at row ${row}`);
      }
    }
  });
}

/** The columns and rows of the Dribbler's near shin, and how bright its skin and its ink are. */
const SHIN = { left: 10, right: 22, top: 84, bottom: 99 };
const INK = 150;
const SKIN = 200;

test('no line of ink runs down the shin of the Dribbler while he dribbles', () => {
  for (const { file, pixels, width, palette, transparent } of drawings('dribbler', 'dribble-')) {
    const brightness = (x, row) => {
      const pixel = pixels[row * width + x];
      const color = palette[pixel];

      return pixel === transparent ? -1 : (color >> 16) + ((color >> 8) & 255) + (color & 255);
    };

    const isInk = (x, row) => brightness(x, row) >= 0 && brightness(x, row) < INK;
    // Skin on both sides: the ink of an outline has the street on one of them.
    const isMarked = (row) => {
      for (let x = SHIN.left; x <= SHIN.right; x++) {
        const end = isInk(x + 1, row) ? x + 2 : x + 1;

        if (isInk(x, row) && brightness(x - 1, row) >= SKIN && brightness(end, row) >= SKIN) {
          return true;
        }
      }

      return false;
    };

    let run = 0;

    for (let row = SHIN.top; row <= SHIN.bottom; row++) {
      run = isMarked(row) ? run + 1 : 0;
      assert.ok(run <= 3, `${file}: ink runs down the shin to row ${row}`);
    }
  }
});
