import assert from 'node:assert/strict';
import test from 'node:test';
import { colourOf, drawSprite, HOLE } from '../dist/rendering/drawing.js';
import { Font } from '../dist/rendering/font.js';

// A few colours by a digit, so that a picture reads as a row of digits; 0 is a hole.
const DIGITS = [HOLE, 0xaa0000, 0x00aa00, 0x0000aa, 0, 0, 0, 0xffff55, 0, 0x00aaaa].map(
  (rgb, digit) => (digit === 0 ? HOLE : colourOf(rgb)),
);
const digitsOf = (pixels) => Array.from(pixels, (pixel) => DIGITS.indexOf(pixel));
const pixelsOf = (...digits) => Uint32Array.from(digits, (digit) => DIGITS[digit]);

// Two glyphs of 2 x 2: blank (the space), and a diagonal (the digit zero); a set pixel is not a hole.
const glyphs = [
  { width: 2, height: 2, pixels: pixelsOf(0, 0, 0, 0) },
  { width: 2, height: 2, pixels: pixelsOf(1, 0, 0, 1) },
];
const ink = { foreground: 0xffff55, background: 0x0000aa };
const font = new Font(glyphs);

test('text paints set pixels in the foreground and the rest of each cell in the background', () => {
  const picture = { width: 6, height: 4, pixels: new Uint32Array(24).fill(DIGITS[9]) };

  font.draw(picture, { column: 0, row: 1 }, '0 0', ink);

  assert.deepEqual(digitsOf(picture.pixels), [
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
  const picture = { width: 4, height: 2, pixels: new Uint32Array(8) };

  font.draw(picture, { column: 1, row: 0 }, '0', ink);
  assert.deepEqual(digitsOf(picture.pixels), [0, 0, 7, 3, 0, 0, 3, 7]);
  assert.throws(() => font.draw(picture, { column: 1, row: 0 }, '00', ink), RangeError);
  assert.throws(() => font.draw(picture, { column: 0, row: 0 }, '1', ink), RangeError);
});

// One sprite pixel is two picture pixels across; a hole is left out.
const sprite = { width: 2, height: 2, pixels: pixelsOf(1, 2, 0, 3) };
const drawn = (place, size = { width: 4, height: 4 }) => {
  const picture = { ...size, pixels: new Uint32Array(size.width * size.height) };

  drawSprite(picture, sprite, {
    left: 0,
    top: 0,
    mirrored: false,
    linesPerRow: 2,
    artScale: 1,
    ...place,
  });

  return Array.from({ length: size.height }, (_, line) =>
    digitsOf(picture.pixels.subarray(line * size.width, (line + 1) * size.width)).join(''),
  );
};

test('a sprite is drawn with its holes left out, on one or two lines a row, and mirrored', () => {
  assert.deepEqual(drawn({}), ['1122', '1122', '0033', '0033']);
  assert.deepEqual(drawn({ linesPerRow: 1 }), ['1122', '0033', '0000', '0000']);
  assert.deepEqual(drawn({ mirrored: true }), ['2211', '2211', '3300', '3300']);
});

test('the part of a sprite outside the picture is left out', () => {
  assert.deepEqual(drawn({ left: -1, top: -1 }), ['1220', '0330', '0330', '0000']);
  assert.deepEqual(drawn({ left: 3, top: 3 }), ['0000', '0000', '0000', '0001']);
});
