import assert from 'node:assert/strict';
import test from 'node:test';
import {
  artUnits,
  beyondEntryLimit,
  crossedEdge,
  gridPosition,
  inExitBand,
  offscreenSide,
  PAGE_WIDTH,
  panoramaColumns,
  playerPosition,
  shorterWay,
  streetView,
  WORLD_WIDTH,
  worldCoordinate,
} from '../dist/geometry.js';

test('world coordinates wrap, also below zero, and the way between two places is the shorter one', () => {
  assert.deepEqual([PAGE_WIDTH, WORLD_WIDTH], [256, 512]);
  assert.deepEqual([worldCoordinate(-1), worldCoordinate(512), worldCoordinate(600)], [511, 0, 88]);
  assert.deepEqual([4, 255, 256, 500, -10, -500].map(shorterWay), [4, 255, -256, -12, -10, 12]);
});

test('entry, exit and offscreen tracking use distinct boundaries around the whole ring', () => {
  for (let x = 0; x < WORLD_WIDTH; x++) {
    assert.equal(offscreenSide(x), x < 256 ? undefined : x < 390 ? 'left' : 'right', String(x));
    assert.equal(beyondEntryLimit(x), x < 24 || x > 293, String(x));
    assert.equal(inExitBand(x), x > 338 && x < 442, String(x));
  }
});

test('the player clamps by the displayed anchor and opponents check the near edge first', () => {
  for (const anchor of [0, 24]) {
    assert.equal(playerPosition(worldCoordinate(23 - anchor), anchor), 24 - anchor);
    assert.equal(playerPosition(292 - anchor, anchor), 292 - anchor);
    assert.equal(playerPosition(364 - anchor, anchor), 292 - anchor);
    assert.equal(playerPosition(365 - anchor, anchor), 24 - anchor);
  }

  assert.equal(crossedEdge(23, 0, 48), 'left');
  assert.equal(crossedEdge(24, 0, 48), undefined);
  assert.equal(crossedEdge(287, 0, 48), undefined);
  assert.equal(crossedEdge(288, 0, 48), 'right');
  assert.equal(crossedEdge(432, 0, 48), 'left');
  assert.equal(crossedEdge(510, 26, 48), undefined);
});

test('doubling the artwork dimensions leaves the street and sprite measurements unchanged', () => {
  assert.equal(panoramaColumns({ width: 928, height: 200 }), 116);
  assert.equal(panoramaColumns({ width: 1856, height: 400 }), 116);
  assert.equal(artUnits(24, 1), 48);
  assert.equal(artUnits(48, 2), 48);
  assert.deepEqual(streetView(40, false), { left: 0, top: 0, width: 320, height: 200 });
  assert.deepEqual(streetView(41, true), { left: 8, top: -4, width: 320, height: 200 });
});

test('invalid coordinates, image dimensions and grid steps fail before arithmetic', () => {
  assert.throws(() => worldCoordinate('512'), TypeError);
  assert.throws(() => worldCoordinate(NaN), RangeError);
  assert.throws(() => offscreenSide(512), RangeError);
  assert.throws(() => gridPosition(10, 0), RangeError);
  assert.throws(() => artUnits(8, 0), RangeError);
  assert.throws(() => panoramaColumns({ width: 1, height: 0 }), RangeError);
  assert.throws(() => streetView(0, 1), TypeError);
});
