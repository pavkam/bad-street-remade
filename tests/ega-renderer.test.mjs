import assert from 'node:assert/strict';
import { test } from 'node:test';
import { decodePicture } from '../dist/canvas-presenter.js';

test('The game picture uses the original 16-color RGBI palette at 320 × 200', () => {
  const pixels = new Uint8Array(64000);

  for (let color = 0; color < 16; color++) {
    pixels[color] = color;
  }

  const frame = decodePicture({ width: 320, height: 200, pixels });

  assert.deepEqual([frame.width, frame.height], [320, 200]);
  // Original palette positions 1/2/9 are white, red and brown on the 200-line RGBI interface.
  assert.deepEqual(Array.from(frame.pixels.subarray(4, 8)), [255, 255, 255, 255]);
  assert.deepEqual(Array.from(frame.pixels.subarray(8, 12)), [170, 0, 0, 255]);
  assert.deepEqual(Array.from(frame.pixels.subarray(36, 40)), [170, 85, 0, 255]);
});
