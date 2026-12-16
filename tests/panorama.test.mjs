import assert from 'node:assert/strict';
import test from 'node:test';
import { Panorama } from '../dist/game/rendering/scene/panorama.js';
import { pixelAt } from './adapters/engine-views.mjs';

// The panorama answers pixelAt (the opening, with a checkpoint patch over it), the display raster, and the scroll-past-the-art rule.
const opening = Uint8Array.from([0, 3, 5, 7, 3, 5, 7, 0]);
const patch = { x: 1, y: 1, width: 2, height: 1, pixels: Uint8Array.from([0, 0]) };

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

test('the raster maps picture-file colours to the game palette and applies the patch', () => {
  const raster = new Panorama(4, 2, opening, patch).raster();

  // File colours 3, 5 and 7 are cyan, magenta and light grey: the game's indices 3, 4 and 12.
  assert.deepEqual([...raster], [0, 3, 4, 12, 3, 0, 0, 0]);
  assert.equal(new Panorama(4, 2, opening, patch).raster().length, 8);
});

test('reading outside the art is an error, and a stray ink cannot be drawn', () => {
  assert.throws(() => pixelAt(new Panorama(4, 2, opening), 4, 1), RangeError);
  assert.throws(() => new Panorama(2, 1, Uint8Array.from([0, 16])).raster(), /not in the palette/);
});

test('a column past the art reads the scenery 230 columns earlier', () => {
  const wide = new Panorama(240 * 8, 1, new Uint8Array(240 * 8));

  assert.equal(wide.sourceX(100), 100);
  assert.equal(wide.sourceX(240 * 8), 10 * 8);
});
