import assert from 'node:assert/strict';
import { test } from 'node:test';
import palette from '../dist/game/rendering/compiled-palette.js';

const rgbOf = (packed) => [(packed >>> 16) & 255, (packed >>> 8) & 255, packed & 255];

test('picture decoding preserves line order, pixel order and the game palette', async () => {
  const { decodePicture } = await import('../dist/canvas-presenter.js');
  const video = new Uint8Array(320 * 200);

  // Pixels are palette indices: line 0 counts up and line 1 counts down.
  video.set([0, 1, 2, 3], 0);
  video.set([3, 2, 1, 0], 320);
  const frame = decodePicture({ width: 320, height: 200, pixels: video });
  const rgb = (x, y) => [...frame.pixels.subarray((y * 320 + x) * 4, (y * 320 + x) * 4 + 3)];

  assert.deepEqual(
    [0, 1, 2, 3].map((x) => rgb(x, 0)),
    [0, 1, 2, 3].map((index) => rgbOf(palette.colours[index])),
  );
  assert.deepEqual(
    [0, 1, 2, 3].map((x) => rgb(x, 1)),
    [3, 2, 1, 0].map((index) => rgbOf(palette.colours[index])),
  );
  const monochrome = new Uint8Array(640 * 200);

  monochrome[0] = 1;
  const mono = decodePicture({ width: 640, height: 200, pixels: monochrome });

  assert.equal(mono.width, 640);
  assert.deepEqual([...mono.pixels.subarray(0, 8)], [255, 255, 255, 255, 0, 0, 0, 255]);
});
