import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rgbaBytes } from '../dist/rendering/index.js';
import { colourOf } from '../dist/rendering/colour.js';

test('the presenter shows each pixel as the colour it holds, opaque', () => {
  const colours = [0x000000, 0xffffff, 0x123456, 0xff5555, 0x0000aa, 0xabcdef];
  const pixels = Uint32Array.from({ length: colours.length * 2 }, (_, index) =>
    colourOf(colours[index % colours.length]),
  );
  const frame = rgbaBytes({ width: colours.length, height: 2, pixels });

  assert.equal(frame.byteLength, pixels.byteLength);

  for (const index of pixels.keys()) {
    const [red, green, blue, alpha] = frame.subarray(index * 4, index * 4 + 4);

    assert.equal(
      red * 65536 + green * 256 + blue,
      colours[index % colours.length],
      `pixel ${index}`,
    );
    assert.equal(alpha, 255);
  }
});

test('RGBA bytes expose only the picture inside a larger buffer and track later changes', () => {
  const storage = Uint32Array.of(0, colourOf(0x123456), 0);
  const bytes = rgbaBytes({ width: 1, height: 1, pixels: storage.subarray(1, 2) });

  assert.equal(bytes.buffer, storage.buffer);
  assert.deepEqual([...bytes], [18, 52, 86, 255]);
  storage[1] = colourOf(0xffffff);
  assert.deepEqual([...bytes], [255, 255, 255, 255]);
});

test('RGBA views reject malformed pictures before canvas presentation', () => {
  assert.throws(() => rgbaBytes({ width: 2, height: 1, pixels: new Uint32Array(1) }), RangeError);
  assert.throws(() => rgbaBytes({ width: 1, height: 1, pixels: [0] }), TypeError);
});
