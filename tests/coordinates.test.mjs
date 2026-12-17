import assert from 'node:assert/strict';
import test from 'node:test';
import { PAGE_WIDTH, WORLD_WIDTH, worldCoordinate, wrapPage } from '../dist/units/world.js';

// The world's two measures wrap.
test('page and world coordinates wrap, also below zero', () => {
  assert.deepEqual([PAGE_WIDTH, WORLD_WIDTH], [256, 512]);
  assert.deepEqual([wrapPage(-1), wrapPage(256), wrapPage(300)], [255, 0, 44]);
  assert.deepEqual([worldCoordinate(-1), worldCoordinate(512), worldCoordinate(600)], [511, 0, 88]);
});
