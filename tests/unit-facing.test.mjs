import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { captureActorFacing } from './pins/actor-facing/actor-facing-capture.mjs';

// The baseline of every way a unit's facing is chosen (tools/baseline/write-baseline.mjs): the facing,
// heading and pose change of all eight modes over every attacker heading, own heading and facing,
// partner facing and position across the page wrap. First taken from the facing code before it was
// reshaped (1796537).
const recorded = JSON.parse(
  readFileSync(new URL('./fixtures/actor-facing.json', import.meta.url), 'utf8'),
);
const actual = captureActorFacing();

for (const [mode, expected] of Object.entries(recorded)) {
  test(`actor facing: ${mode}`, () => {
    assert.deepEqual(actual[mode], expected);
  });
}

test('actor facing: every mode is pinned', () => {
  assert.deepEqual(Object.keys(actual), Object.keys(recorded));
});
