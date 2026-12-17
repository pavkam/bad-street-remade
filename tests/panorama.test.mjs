import assert from 'node:assert/strict';
import test from 'node:test';
import { Panorama, panoramaOf } from '../dist/rendering/panorama.js';
import { BUNDLED_ARTWORK } from '../dist/rendering/artwork.js';
import { pixelAt } from './adapters/engine-views.mjs';
import { colourOf } from '../dist/rendering/drawing.js';
import { RECORDED_COLOURS, recordedNumbers } from './adapters/recorded/game-colours.mjs';

// The panorama answers pixelAt, copies a row of the display raster, and follows the scroll-past-the-art rule.
// Colours given by their recorded numbers, so the rows read as numbers.
const colours = (...numbers) =>
  Uint32Array.from(numbers, (number) => colourOf(RECORDED_COLOURS[number]));
const opening = colours(0, 3, 5, 7, 3, 5, 7, 0);

test('a row is copied from the picture, as colours', () => {
  const panorama = new Panorama(4, 2, opening);
  const target = colours(0, 0, 0, 0, 0, 0);

  panorama.copyRow(1, 0, 4, target, 1);
  assert.deepEqual([...recordedNumbers(target)], [0, 3, 5, 7, 0, 0]);

  panorama.copyRow(1, 2, 2, target, 0);
  assert.deepEqual([...recordedNumbers(target)].slice(0, 2), [7, 0]);
  assert.equal(pixelAt(panorama, 1, 1), 5);
});

test('a name the game has no picture of is an error', () => {
  assert.throws(() => panoramaOf(BUNDLED_ARTWORK.panoramas, 'no-such-street'), RangeError);
  assert.throws(
    () => panoramaOf(BUNDLED_ARTWORK.panoramas, 'brick-rowhouses-second-encounter'),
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
