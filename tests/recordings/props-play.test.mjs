import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { captureProps } from '../pins/props-play/props-play-capture.mjs';

// The baseline (tools/baseline/write-baseline.mjs) of the bomb, the heart and the purse as the game plays
// them, update by update (positions, picture, mode, the player's position and health, score, sound): the
// shorty's real launch, the player's real forward throw, the granny's real throw.
const recorded = JSON.parse(
  readFileSync(new URL('../fixtures/props-play.json', import.meta.url), 'utf8'),
);
const actual = captureProps();

for (const [name, expected] of Object.entries(recorded)) {
  test(`props play: ${name}`, () => {
    const seen = actual[name];

    assert.ok(seen, 'the scenario is no longer captured');

    const first = expected.findIndex((row, update) => seen[update] !== row);

    assert.equal(first, -1, `the play first differs at update ${String(first)}`);
    assert.equal(seen.length, expected.length);
  });
}

test('props play: every scenario is pinned', () => {
  assert.deepEqual(Object.keys(actual), Object.keys(recorded));
});
