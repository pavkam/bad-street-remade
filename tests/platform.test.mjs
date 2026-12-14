import assert from 'node:assert/strict';
import { test } from 'node:test';

test('CGA decoding preserves line order, pixel order and the original palette', async () => {
  const { decodeCgaFrame, decodeMonochromeFrame } =
    await import('../dist/game/rendering/display.js');
  const video = new Uint8Array(320 * 200);

  // Pixels are palette indices: line 0 counts up and line 1 counts down.
  video.set([0, 1, 2, 3], 0);
  video.set([3, 2, 1, 0], 320);
  const frame = decodeCgaFrame(video, 1, 0);
  const rgb = (x, y) => [...frame.pixels.subarray((y * 320 + x) * 4, (y * 320 + x) * 4 + 3)];

  assert.deepEqual(
    [0, 1, 2, 3].map((x) => rgb(x, 0)),
    [
      [0, 0, 0],
      [0, 170, 170],
      [170, 0, 170],
      [170, 170, 170],
    ],
  );
  assert.deepEqual(
    [0, 1, 2, 3].map((x) => rgb(x, 1)),
    [
      [170, 170, 170],
      [170, 0, 170],
      [0, 170, 170],
      [0, 0, 0],
    ],
  );
  const monochrome = new Uint8Array(640 * 200);

  monochrome[0] = 1;
  const mono = decodeMonochromeFrame(monochrome);

  assert.equal(mono.width, 640);
  assert.deepEqual([...mono.pixels.subarray(0, 8)], [255, 255, 255, 255, 0, 0, 0, 255]);
});
