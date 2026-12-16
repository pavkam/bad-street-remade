import assert from 'node:assert/strict';
import test from 'node:test';
import { drawSprite, writeText } from '../dist/game/rendering/drawing.js';

// Two glyphs of 2 x 2: blank (the space), and a diagonal (the digit zero).
const glyphs = [
  { width: 2, height: 2, pixels: Uint8Array.of(0, 0, 0, 0) },
  { width: 2, height: 2, pixels: Uint8Array.of(1, 0, 0, 1) },
];
const ink = { foreground: 7, background: 3 };

test('text paints set pixels in the foreground and the rest of each cell in the background', () => {
  const picture = { width: 6, height: 4, pixels: new Uint8Array(24).fill(9) };

  writeText(picture, glyphs, '0 0', { column: 0, row: 1 }, ink);

  assert.deepEqual(Array.from(picture.pixels), [
    ...Array(12).fill(9),
    7,
    3,
    3,
    3,
    7,
    3,
    3,
    7,
    3,
    3,
    3,
    7,
  ]);
});

test('a place is in glyph cells, and text that leaves the picture is an error', () => {
  const picture = { width: 4, height: 2, pixels: new Uint8Array(8) };

  writeText(picture, glyphs, '0', { column: 1, row: 0 }, ink);
  assert.deepEqual(Array.from(picture.pixels), [0, 0, 7, 3, 0, 0, 3, 7]);
  assert.throws(() => writeText(picture, glyphs, '00', { column: 1, row: 0 }, ink), RangeError);
  assert.throws(() => writeText(picture, glyphs, '1', { column: 0, row: 0 }, ink), RangeError);
});

// One sprite pixel is two picture pixels across. 255 is the transparent index.
const sprite = { width: 2, height: 2, pixels: Uint8Array.of(1, 2, 255, 3) };
const drawn = (place, size = { width: 4, height: 4 }) => {
  const picture = { ...size, pixels: new Uint8Array(size.width * size.height) };

  drawSprite(picture, sprite, { left: 0, top: 0, mirrored: false, linesPerRow: 2, ...place });

  return Array.from({ length: size.height }, (_, line) =>
    picture.pixels.subarray(line * size.width, (line + 1) * size.width).join(''),
  );
};

test('a sprite is drawn with its transparent pixels left out, on one or two lines a row, and mirrored', () => {
  assert.deepEqual(drawn({}), ['1122', '1122', '0033', '0033']);
  assert.deepEqual(drawn({ linesPerRow: 1 }), ['1122', '0033', '0000', '0000']);
  assert.deepEqual(drawn({ mirrored: true }), ['2211', '2211', '3300', '3300']);
});

test('the part of a sprite outside the picture is left out', () => {
  assert.deepEqual(drawn({ left: -1, top: -1 }), ['1220', '0330', '0330', '0000']);
  assert.deepEqual(drawn({ left: 3, top: 3 }), ['0000', '0000', '0000', '0001']);
});
