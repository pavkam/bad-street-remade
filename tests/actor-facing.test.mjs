import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { captureActorFacing } from './pins/actor-facing/actor-facing-capture.mjs';

// Recorded from the facing code before it was reshaped (1796537 plus the deletion of two unused
// methods, ec9654c): the facing, heading, frame phase and interaction distance of all eight modes over
// every attacker heading, own heading and facing, linked facing and position across the page wrap.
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
