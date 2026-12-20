import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { captureActorFacing } from './pins/actor-facing/actor-facing-capture.mjs';

// Exercise all eight modes across headings, partner positions and the world wrap (1796537).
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
