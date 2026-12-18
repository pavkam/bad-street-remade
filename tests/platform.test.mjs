import assert from 'node:assert/strict';
import { test } from 'node:test';
import { image } from '../dist/rendering/index.js';
import { colorOf } from '../dist/rendering/color.js';

const COLORS = [0x000000, 0xffffff, 0xaa0000, 0x00aaaa];
const rgbOf = (packed) => [(packed >>> 16) & 255, (packed >>> 8) & 255, packed & 255];

test('RGBA bytes preserve line order, pixel order and the colors', () => {
  const video = new Uint32Array(320 * 200);

  // Line 0 shows the colors in order and line 1 backwards.
  video.set(COLORS.map(colorOf), 0);
  video.set(COLORS.map(colorOf).reverse(), 320);
  const frame = image({ width: 320, height: 200, pixels: video }).rgbaBytes();
  const rgb = (x, y) => [...frame.subarray((y * 320 + x) * 4, (y * 320 + x) * 4 + 3)];

  assert.deepEqual(
    [0, 1, 2, 3].map((x) => rgb(x, 0)),
    COLORS.map(rgbOf),
  );
  assert.deepEqual(
    [0, 1, 2, 3].map((x) => rgb(x, 1)),
    [...COLORS].reverse().map(rgbOf),
  );
  const monochrome = new Uint32Array(640 * 200).fill(colorOf(0x000000));

  monochrome[0] = colorOf(0xffffff);
  const mono = image({ width: 640, height: 200, pixels: monochrome }).rgbaBytes();

  assert.equal(mono.byteLength, monochrome.byteLength);
  assert.deepEqual([...mono.subarray(0, 8)], [255, 255, 255, 255, 0, 0, 0, 255]);
});
