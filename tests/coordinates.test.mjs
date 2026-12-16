import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PAGE_WIDTH,
  STREET_COLUMN_UNITS,
  WORLD_WIDTH,
  worldCoordinate,
  wrapPage,
} from '../dist/game/playfield/coordinates.js';
import { PICTURE_SIZE, unitsToPicture } from '../dist/game/rendering/drawing.js';
import { PREFILL_COLUMNS } from '../dist/game/streets/street-camera.js';

// The one bridge from world to picture: spaces, wraps, and the sprite anchor.
test('page and world coordinates wrap, also below zero', () => {
  assert.deepEqual([PAGE_WIDTH, WORLD_WIDTH], [256, 512]);
  assert.deepEqual([wrapPage(-1), wrapPage(256), wrapPage(300)], [255, 0, 44]);
  assert.deepEqual([worldCoordinate(-1), worldCoordinate(512), worldCoordinate(600)], [511, 0, 88]);
});

test('the street is prefilled a picture wide', () => {
  assert.equal(unitsToPicture(PREFILL_COLUMNS * STREET_COLUMN_UNITS), PICTURE_SIZE.width);
});
