import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { captureGameNumbering } from './pins/game-numbering/game-numbering-capture.mjs';

// The baseline (tools/baseline/write-baseline.mjs) of what the game is assembled from: its kinds, spawns,
// roles and hits, by name.
const pinned = JSON.parse(
  readFileSync(new URL('./fixtures/game-numbering.json', import.meta.url), 'utf8'),
);
const actual = JSON.parse(JSON.stringify(captureGameNumbering()));

for (const name of Object.keys(pinned)) {
  test(`the game's ${name} keep their baseline`, () => {
    assert.deepEqual(actual[name], pinned[name]);
  });
}

test('every part of the assembly is in the baseline', () => {
  assert.deepEqual(Object.keys(actual), Object.keys(pinned));
});
