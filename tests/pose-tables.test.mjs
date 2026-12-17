import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { capturePoseTables } from './pins/pose-tables/pose-tables-capture.mjs';

// The baseline (tools/baseline/write-baseline.mjs) of the poses of the game, by name and in the game's own
// units: the picture each shows, where it stands, the box it is hit by and the extent it draws.
const pinned = JSON.parse(
  readFileSync(new URL('./fixtures/pose-tables.json', import.meta.url), 'utf8'),
);
const actual = capturePoseTables();

for (const [kind, sheet] of Object.entries(pinned.sheets)) {
  test(`the poses of the ${kind} sheet keep their baseline`, () => {
    assert.deepEqual(actual.sheets[kind], sheet);
  });
}

test('every sheet is in the baseline', () => {
  assert.deepEqual(Object.keys(actual.sheets), Object.keys(pinned.sheets));
});

test('the drawings shared between families keep their baseline', () => {
  assert.deepEqual(actual.shared, pinned.shared);
});

test('the geometry of a pose not yet drawn keeps its baseline', () => {
  assert.deepEqual(actual.uninitialized, pinned.uninitialized);
});
