import assert from 'node:assert/strict';
import { test } from 'node:test';
import { DisplayAspectRatio } from '../dist/geometry.js';
import { browserRenderer } from '../dist/rendering/browser-renderer.js';
import { canvasFont } from '../dist/rendering/canvas-font.js';
import { image } from '../dist/rendering/index.js';
import { colorOf } from '../dist/rendering/color.js';

test('the renderer shows each pixel as the color it holds, opaque', () => {
  const colors = [0x000000, 0xffffff, 0x123456, 0xff5555, 0x0000aa, 0xabcdef];
  const pixels = Uint32Array.from({ length: colors.length * 2 }, (_, index) =>
    colorOf(colors[index % colors.length]),
  );
  const frame = image({ width: colors.length, height: 2, pixels }).rgbaBytes();

  assert.equal(frame.byteLength, pixels.byteLength);

  for (const index of pixels.keys()) {
    const [red, green, blue, alpha] = frame.subarray(index * 4, index * 4 + 4);

    assert.equal(red * 65536 + green * 256 + blue, colors[index % colors.length], `pixel ${index}`);
    assert.equal(alpha, 255);
  }
});

test('RGBA bytes expose only the picture inside a larger buffer and track later changes', () => {
  const storage = Uint32Array.of(0, colorOf(0x123456), 0);
  const bytes = image({ width: 1, height: 1, pixels: storage.subarray(1, 2) }).rgbaBytes();

  assert.equal(bytes.buffer, storage.buffer);
  assert.deepEqual([...bytes], [18, 52, 86, 255]);
  storage[1] = colorOf(0xffffff);
  assert.deepEqual([...bytes], [255, 255, 255, 255]);
});

test('RGBA views reject malformed pictures before canvas presentation', () => {
  assert.throws(
    () => image({ width: 2, height: 1, pixels: new Uint32Array(1) }).rgbaBytes(),
    RangeError,
  );
  assert.throws(() => image({ width: 1, height: 1, pixels: [0] }), TypeError);
  assert.throws(
    () => image({ width: 1, height: 1, pixels: Uint32Array.of(0), name: 7 }),
    /image.name/,
  );
});

test('RGB colors are whole 24-bit values and picture dimensions are whole positive numbers', () => {
  assert.throws(() => colorOf('255'), TypeError);

  for (const invalid of [-1, 0x1000000, 0.5, Infinity, NaN]) {
    assert.throws(() => colorOf(invalid), RangeError);
  }

  assert.throws(
    () => image({ width: '2', height: 1, pixels: new Uint32Array(2) }).rgbaBytes(),
    TypeError,
  );
});

test('the renderer checks its canvas, signal and drawing context before it starts', () => {
  const { signal } = new AbortController();
  const canvas = { getContext: () => null };

  assert.throws(() => browserRenderer({}, DisplayAspectRatio, signal), /getContext/);
  assert.throws(() => browserRenderer(canvas, DisplayAspectRatio, {}), /abort signal/);
  assert.throws(() => browserRenderer(canvas, { width: 4, height: 0 }, signal), RangeError);
  assert.throws(() => browserRenderer(canvas, DisplayAspectRatio, signal), /Canvas2D unavailable/);
  assert.throws(
    () => browserRenderer({ getContext: () => ({}) }, DisplayAspectRatio, signal),
    /putImageData/,
  );
});

test('a canvas font rejects invalid lines and checks the canvas result before caching it', () => {
  assert.throws(() => canvasFont({}), TypeError);
  const canvas = { width: 1, height: 1 };
  const context = {
    canvas,
    fillText() {},
    getImageData: () => ({ data: new Uint8ClampedArray(0) }),
  };
  const font = canvasFont(context);

  assert.throws(() => font.print(42), TypeError);
  assert.throws(() => font.print(''), RangeError);
  assert.equal(canvas.width, 1);
  assert.throws(() => font.print('A'), /RGBA/);
  context.getImageData = () => ({ data: new Uint8ClampedArray(canvas.width * canvas.height * 4) });
  const line = font.print('A');

  assert.equal(line.pixels.length, 64);
  assert.equal(line.rgbaBytes().buffer, line.pixels.buffer);
  assert.equal(font.print('A'), line);
});
