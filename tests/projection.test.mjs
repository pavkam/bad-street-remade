import assert from 'node:assert/strict';
import test from 'node:test';
import {
  PAGE_WIDTH,
  SPRITE_ORIGIN,
  WORLD_WIDTH,
  worldCoordinate,
  wrapPage,
} from '../dist/game/world/projection.js';
import { columnToPicture, Screen } from '../dist/game/rendering/screen.js';
import { PREFILL_COLUMNS, STREET_COLUMN_UNITS } from '../dist/game/world/street-camera.js';

// The one bridge from world to picture: spaces, wraps, and the sprite anchor.
test('page and world coordinates wrap, also below zero', () => {
  assert.deepEqual([PAGE_WIDTH, WORLD_WIDTH], [256, 512]);
  assert.deepEqual([wrapPage(-1), wrapPage(256), wrapPage(300)], [255, 0, 44]);
  assert.deepEqual([worldCoordinate(-1), worldCoordinate(512), worldCoordinate(600)], [511, 0, 88]);
});

test('a sprite is anchored 24 picture pixels across and 50 lines down into its image', () => {
  assert.deepEqual({ ...SPRITE_ORIGIN }, { columns: 12, rows: 50 });
  assert.equal(columnToPicture(SPRITE_ORIGIN.columns), 24);
});

test('a street column is a tile of the picture and the street is prefilled a picture wide', () => {
  assert.deepEqual([STREET_COLUMN_UNITS, PREFILL_COLUMNS], [Screen.tileSize, Screen.tileColumns]);
});
