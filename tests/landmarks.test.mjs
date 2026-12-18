import assert from 'node:assert/strict';
import test from 'node:test';
import * as geometry from '../dist/geometry.js';

const { WORLD_WIDTH, worldCoordinate } = geometry;

// The landmarks were 25 bare numbers in eight files. These are the recorded values; each relation
// the geometry computes is checked against the number it replaced.
test('every landmark has the value it had as a bare number', () => {
  const recorded = {
    STREET_LEFT_EDGE: 24,
    STREET_ROW: 227,
    FLOOR_ROW: 236,
    PLAYER_RIGHT_EDGE: 292,
    OPPONENT_RIGHT_EDGE: 336,
    PLAYER_WRAPPED_LEFT_FROM: 364,
    OPPONENT_WRAPPED_LEFT_FROM: 432,
    REENTRY_FROM_RIGHT_X: 346,
    REENTRY_FROM_LEFT_X: 434,
    OFFSCREEN_SPLIT_X: 390,
    ENTER_FROM_RIGHT_X: 380,
    ENTER_FROM_LEFT_X: 400,
    HIT_SEAM_X: 384,
    PLAYER_START_X: 460,
    EXIT_BAND_START_X: 338,
    EXIT_BAND_END_X: 442,
    SECOND_PAGE_ENTRY_LIMIT_UNITS: 37,
  };

  for (const [name, value] of Object.entries(recorded)) {
    assert.equal(geometry[name], value, name);
  }
});

test('the landmarks lie on the ring in the order the picture draws', () => {
  const order = [
    geometry.STREET_LEFT_EDGE,
    geometry.PLAYER_RIGHT_EDGE,
    geometry.OPPONENT_RIGHT_EDGE,
    geometry.REENTRY_FROM_RIGHT_X,
    geometry.PLAYER_WRAPPED_LEFT_FROM,
    geometry.OFFSCREEN_SPLIT_X,
    geometry.OPPONENT_WRAPPED_LEFT_FROM,
    geometry.REENTRY_FROM_LEFT_X,
    geometry.PLAYER_START_X,
  ];

  assert.deepEqual(
    order,
    [...order].sort((a, b) => a - b),
  );
  assert.ok(geometry.PLAYER_START_X < WORLD_WIDTH);
});

test('the entry points lie either side of the split, and the split is the re-entry midpoint', () => {
  assert.equal(geometry.OFFSCREEN_SPLIT_X, (346 + 434) / 2);
  assert.equal(geometry.OFFSCREEN_SPLIT_X - geometry.ENTER_FROM_RIGHT_X, 10);
  assert.equal(geometry.ENTER_FROM_LEFT_X - geometry.OFFSCREEN_SPLIT_X, 10);
});

test('left of is decided from the cut of the ring, not from zero', () => {
  const cut = geometry.OFFSCREEN_SPLIT_X;

  assert.equal(geometry.isLeftOf(100, 200), true);
  assert.equal(geometry.isLeftOf(200, 100), false);
  assert.equal(
    geometry.isLeftOf(400, 100),
    true,
    'just past the cut comes first, before the wrap to 0',
  );
  assert.equal(geometry.isLeftOf(100, 400), false);
  assert.equal(geometry.isLeftOf(150, 150), false);

  // The comparison it replaces, for every pair of places of the ring.
  for (let a = 0; a < WORLD_WIDTH; a += 7) {
    for (let b = 0; b < WORLD_WIDTH; b += 5) {
      assert.equal(
        geometry.isLeftOf(a, b),
        !(worldCoordinate(a - cut) >= worldCoordinate(b - cut)),
        `${a} ${b}`,
      );
    }
  }
});

test('an actor stands on the floor row, or on the street line less what its picture hangs above it', () => {
  assert.equal(geometry.standingRow(undefined), 236);
  assert.equal(geometry.standingRow(0), 227);
  assert.equal(geometry.standingRow(30), 197);
});
