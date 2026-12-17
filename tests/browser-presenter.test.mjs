import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodePicture } from '../dist/rendering/browser-presenter.js';
import { colourOf } from '../dist/rendering/colour.js';

test('the presenter shows each pixel as the colour it holds, opaque', () => {
  const colours = [0x000000, 0xffffff, 0x123456, 0xff5555, 0x0000aa, 0xabcdef];
  const pixels = Uint32Array.from({ length: colours.length * 2 }, (_, index) =>
    colourOf(colours[index % colours.length]),
  );
  const frame = decodePicture({ width: colours.length, height: 2, pixels });

  assert.deepEqual([frame.width, frame.height], [colours.length, 2]);

  for (const index of pixels.keys()) {
    const [red, green, blue, alpha] = frame.pixels.subarray(index * 4, index * 4 + 4);

    assert.equal(
      red * 65536 + green * 256 + blue,
      colours[index % colours.length],
      `pixel ${index}`,
    );
    assert.equal(alpha, 255);
  }
});
