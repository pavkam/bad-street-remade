import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { captureGameNumbering } from './pins/game-numbering/game-numbering-capture.mjs';

// What the game is assembled from, as the recordings number it: the numbers of the kinds, the presets and
// the hits, the interaction table, and one digest of the artwork variants, the spawn presets and the roles
// (the recorded entity records, which are read through adapters until they are restated). Recorded on
// 3664307f, where one digest of all of it and of every pose held: that digest is rebuilt exactly from this
// fixture, the poses of pose-tables.json and the three records the digest names.
const pinned = JSON.parse(
  readFileSync(new URL('./fixtures/game-numbering.json', import.meta.url), 'utf8'),
);
const actual = JSON.parse(JSON.stringify(captureGameNumbering()));

for (const name of Object.keys(pinned)) {
  test(`the ${name} of of the game's numbering are unchanged`, () => {
    assert.deepEqual(actual[name], pinned[name]);
  });
}

test('every part of the numbering is pinned', () => {
  assert.deepEqual(Object.keys(actual), Object.keys(pinned));
});
