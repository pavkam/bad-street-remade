import assert from 'node:assert/strict';
import test from 'node:test';
import { Panorama, panoramaOf } from '../dist/game/rendering/panorama.js';
import { BUNDLED_ARTWORK } from '../dist/resources.js';
import { pixelAt } from './adapters/engine-views.mjs';
import { colourOf } from '../dist/game/rendering/drawing.js';
import { RECORDED_COLOURS, recordedNumbers } from './adapters/recorded/game-colours.mjs';

// The panorama answers pixelAt (the opening, with a checkpoint patch over it), the display raster, and the scroll-past-the-art rule.
// Colours given by their recorded numbers, so the rows read as numbers.
const colours = (...numbers) =>
  Uint32Array.from(numbers, (number) => colourOf(RECORDED_COLOURS[number]));
const opening = colours(0, 3, 5, 7, 3, 5, 7, 0);
const patch = { x: 1, y: 1, width: 2, height: 1, pixels: colours(0, 0) };

test('a patch replaces its rectangle of the opening and nothing else', () => {
  const plain = new Panorama(4, 2, opening);
  const patched = new Panorama(4, 2, opening, patch);

  assert.deepEqual(
    [0, 1, 2, 3].map((x) => [pixelAt(plain, x, 1), pixelAt(patched, x, 1)]),
    [
      [3, 3],
      [5, 0],
      [7, 0],
      [0, 0],
    ],
  );
  assert.equal(pixelAt(patched, 1, 0), pixelAt(plain, 1, 0));
});

test('a row is copied from the opening with the patch over it, as colours', () => {
  const panorama = new Panorama(4, 2, opening, patch);
  const target = colours(0, 0, 0, 0, 0, 0);

  panorama.copyRow(1, 0, 4, target, 1);
  assert.deepEqual([...recordedNumbers(target)], [0, 3, 0, 0, 0, 0]);

  panorama.copyRow(1, 2, 2, target, 0);
  assert.deepEqual([...recordedNumbers(target)].slice(0, 2), [0, 0]);
  assert.deepEqual([...recordedNumbers(opening.subarray(4))], [3, 5, 7, 0]);
});

test('a name or a patch the picture does not have is an error', () => {
  assert.throws(() => panoramaOf(BUNDLED_ARTWORK.panoramas, 'no-such-street'), RangeError);
  assert.throws(
    () => panoramaOf(BUNDLED_ARTWORK.panoramas, 'grey-stoops', 'no-such-entry'),
    RangeError,
  );
  assert.throws(
    () => panoramaOf(BUNDLED_ARTWORK.panoramas, 'brick-rowhouses', 'second-encounter'),
    RangeError,
  );
});

test('reading outside the art is an error', () => {
  assert.throws(() => pixelAt(new Panorama(4, 2, opening), 4, 1), RangeError);
});

test('a column past the art reads the scenery 230 columns earlier', () => {
  const wide = new Panorama(240 * 8, 1, new Uint8Array(240 * 8));

  assert.equal(wide.sourceX(100), 100);
  assert.equal(wide.sourceX(240 * 8), 10 * 8);
});
