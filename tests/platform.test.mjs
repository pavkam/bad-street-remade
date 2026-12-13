import assert from 'node:assert/strict';
import { test } from 'node:test';

test('CGA decoding preserves banks, pixel order and the original palette', async () => {
  const { decodeCgaFrame } = await import('../dist/game/rendering/display.js');
  const video = new Uint8Array(16384);

  video[0] = 0x1b;
  video[0x2000] = 0xe4;
  const frame = decodeCgaFrame(video, 4, 1, 0);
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
  video[0] = 0x80;
  const mono = decodeCgaFrame(video, 6, 1, 0);

  assert.equal(mono.width, 640);
  assert.deepEqual([...mono.pixels.subarray(0, 8)], [255, 255, 255, 255, 0, 0, 0, 255]);
});
