import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodePicture } from '../dist/canvas-presenter.js';
import palette from '../dist/game/rendering/compiled-palette.js';

test('the presenter shows each colour number as its palette colour, opaque', () => {
  const count = palette.colours.length;
  const pixels = Uint8Array.from({ length: count * 2 }, (_, index) => index % count);
  const frame = decodePicture({ width: count, height: 2, pixels });

  assert.deepEqual([frame.width, frame.height], [count, 2]);

  for (const [index, colour] of pixels.entries()) {
    const [red, green, blue, alpha] = frame.pixels.subarray(index * 4, index * 4 + 4);

    assert.equal(red * 65536 + green * 256 + blue, palette.colours[colour], `colour ${colour}`);
    assert.equal(alpha, 255);
  }
});
