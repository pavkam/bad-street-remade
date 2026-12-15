import assert from 'node:assert/strict';
import test from 'node:test';
import {
  columnToPicture,
  PAGE_WIDTH,
  SPRITE_ORIGIN,
  WORLD_WIDTH,
  worldCoordinate,
  wrapPage,
} from '../dist/game/world/projection.js';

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
