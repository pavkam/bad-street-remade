import assert from 'node:assert/strict';
import test from 'node:test';
import * as playfield from '../dist/game/world/playfield.js';
import { isLeftOf, WORLD_WIDTH, worldCoordinate } from '../dist/game/world/projection.js';

// The landmarks were 25 bare numbers in eight files. These are the recorded values; each relation
// the playfield computes is checked against the number it replaced.
test('every landmark has the value it had as a bare number', () => {
  assert.deepEqual(
    { ...playfield },
    {
      STREET_LEFT_EDGE: 24,
      PLAYER_RIGHT_EDGE: 292,
      OPPONENT_RIGHT_EDGE: 336,
      PLAYER_WRAPPED_LEFT_FROM: 364,
      OPPONENT_WRAPPED_LEFT_FROM: 432,
      REENTRY_FROM_RIGHT_X: 346,
      REENTRY_FROM_LEFT_X: 434,
      OFFSCREEN_SPLIT_X: 390,
      ENTER_FROM_RIGHT_X: 380,
      ENTER_FROM_LEFT_X: 400,
      PLAYER_START_X: 460,
      EXIT_BAND_START_X: 338,
      EXIT_BAND_END_X: 442,
      FIRST_PAGE_ENTRY_LIMIT_X: 24,
      SECOND_PAGE_ENTRY_LIMIT_UNITS: 37,
      CENTER_BAND_START_X: 80,
      CENTER_BAND_END_X: 242,
      CENTER_SIDE_X: 158,
      CARRIER_RIGHT_ENTRY_X: 479,
      WALK_FOLLOW_STARTS_AT_X: 190,
      WALK_FOLLOW_STOPS_BELOW_X: 188,
      RUN_FOLLOW_STARTS_AT_X: 205,
      RUN_FOLLOW_STOPS_BELOW_X: 203,
      SECOND_PAGE_STARTS_AT_X: 256,
    },
  );
});

test('the landmarks lie on the ring in the order the picture draws', () => {
  const order = [
    playfield.STREET_LEFT_EDGE,
    playfield.PLAYER_RIGHT_EDGE,
    playfield.OPPONENT_RIGHT_EDGE,
    playfield.REENTRY_FROM_RIGHT_X,
    playfield.PLAYER_WRAPPED_LEFT_FROM,
    playfield.OFFSCREEN_SPLIT_X,
    playfield.OPPONENT_WRAPPED_LEFT_FROM,
    playfield.REENTRY_FROM_LEFT_X,
    playfield.PLAYER_START_X,
  ];

  assert.deepEqual(
    order,
    [...order].sort((a, b) => a - b),
  );
  assert.ok(playfield.PLAYER_START_X < WORLD_WIDTH);
});

test('the entry points lie either side of the split, and the split is the re-entry midpoint', () => {
  assert.equal(playfield.OFFSCREEN_SPLIT_X, (346 + 434) / 2);
  assert.equal(playfield.OFFSCREEN_SPLIT_X - playfield.ENTER_FROM_RIGHT_X, 10);
  assert.equal(playfield.ENTER_FROM_LEFT_X - playfield.OFFSCREEN_SPLIT_X, 10);
  assert.equal(playfield.FIRST_PAGE_ENTRY_LIMIT_X, playfield.STREET_LEFT_EDGE);
});

test('left of is decided from the cut of the ring, not from zero', () => {
  const cut = playfield.OFFSCREEN_SPLIT_X;

  assert.equal(isLeftOf(100, 200, cut), true);
  assert.equal(isLeftOf(200, 100, cut), false);
  assert.equal(
    isLeftOf(400, 100, cut),
    true,
    'just past the cut comes first, before the wrap to 0',
  );
  assert.equal(isLeftOf(100, 400, cut), false);
  assert.equal(isLeftOf(150, 150, cut), false);

  // The comparison it replaces, for every pair of places of the ring.
  for (let a = 0; a < WORLD_WIDTH; a += 7) {
    for (let b = 0; b < WORLD_WIDTH; b += 5) {
      assert.equal(
        isLeftOf(a, b, cut),
        !(worldCoordinate(a - cut) >= worldCoordinate(b - cut)),
        `${a} ${b}`,
      );
    }
  }
});
