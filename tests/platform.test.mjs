import assert from 'node:assert/strict';
import { test } from 'node:test';
import { colourOf } from '../dist/rendering/colour.js';

const COLOURS = [0x000000, 0xffffff, 0xaa0000, 0x00aaaa];
const rgbOf = (packed) => [(packed >>> 16) & 255, (packed >>> 8) & 255, packed & 255];

test('picture decoding preserves line order, pixel order and the colours', async () => {
  const { decodePicture } = await import('../dist/rendering/browser-presenter.js');
  const video = new Uint32Array(320 * 200);

  // Line 0 shows the colours in order and line 1 backwards.
  video.set(COLOURS.map(colourOf), 0);
  video.set(COLOURS.map(colourOf).reverse(), 320);
  const frame = decodePicture({ width: 320, height: 200, pixels: video });
  const rgb = (x, y) => [...frame.pixels.subarray((y * 320 + x) * 4, (y * 320 + x) * 4 + 3)];

  assert.deepEqual(
    [0, 1, 2, 3].map((x) => rgb(x, 0)),
    COLOURS.map(rgbOf),
  );
  assert.deepEqual(
    [0, 1, 2, 3].map((x) => rgb(x, 1)),
    [...COLOURS].reverse().map(rgbOf),
  );
  const monochrome = new Uint32Array(640 * 200).fill(colourOf(0x000000));

  monochrome[0] = colourOf(0xffffff);
  const mono = decodePicture({ width: 640, height: 200, pixels: monochrome });

  assert.equal(mono.width, 640);
  assert.deepEqual([...mono.pixels.subarray(0, 8)], [255, 255, 255, 255, 0, 0, 0, 255]);
});
