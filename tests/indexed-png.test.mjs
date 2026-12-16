import assert from 'node:assert/strict';
import test from 'node:test';
import { decodeIndexedPng, encodeIndexedPng } from '../tools/build/indexed-png.mjs';

const palette = Array.from({ length: 256 }, (_, index) => index * 0x010101);

test('an indexed PNG gives back its pixels, palette and transparent index', () => {
  const pixels = Uint8Array.from([0, 1, 2, 255, 3, 4]);
  const file = encodeIndexedPng({ width: 3, height: 2, pixels, palette, transparent: 255 });
  const picture = decodeIndexedPng(new Uint8Array(file), 'picture.png');

  assert.deepEqual([picture.width, picture.height], [3, 2]);
  assert.deepEqual([...picture.pixels], [...pixels]);
  assert.deepEqual(picture.palette, palette);
  assert.equal(picture.transparent, 255);
});

test('a picture with nothing transparent says so', () => {
  const file = encodeIndexedPng({ width: 1, height: 1, pixels: Uint8Array.of(1), palette });

  assert.equal(decodeIndexedPng(new Uint8Array(file), 'picture.png').transparent, undefined);
});

test('a file that is not an indexed PNG stops with its name', () => {
  assert.throws(
    () => decodeIndexedPng(Uint8Array.of(1, 2, 3), 'wrong.png'),
    /wrong\.png: Not a PNG/,
  );
  assert.throws(
    () =>
      decodeIndexedPng(
        new Uint8Array(
          encodeIndexedPng({ width: 1, height: 1, pixels: Uint8Array.of(9), palette: [0, 1] }),
        ),
        'big.png',
      ),
    /big\.png: A pixel is index 9, the palette has 2 colours/,
  );
});
