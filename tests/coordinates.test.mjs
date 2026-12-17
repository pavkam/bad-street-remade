import { Screen } from '../dist/rendering/screen.js';
import assert from 'node:assert/strict';
import test from 'node:test';
import { PAGE_WIDTH, WORLD_WIDTH, worldCoordinate, wrapPage } from '../dist/actors/world.js';
import { PREFILL_COLUMNS } from '../dist/rendering/camera.js';

// The one bridge from world to picture: spaces, wraps, and the sprite anchor.
test('page and world coordinates wrap, also below zero', () => {
  assert.deepEqual([PAGE_WIDTH, WORLD_WIDTH], [256, 512]);
  assert.deepEqual([wrapPage(-1), wrapPage(256), wrapPage(300)], [255, 0, 44]);
  assert.deepEqual([worldCoordinate(-1), worldCoordinate(512), worldCoordinate(600)], [511, 0, 88]);
});

test('the street is prefilled a picture wide', () => {
  assert.equal(Screen.toScreen(PREFILL_COLUMNS * Screen.STREET_COLUMN_UNITS), Screen.SIZE.width);
});
