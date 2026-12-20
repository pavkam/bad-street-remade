import { scenarios } from '../adapters/recorded/names.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { captureActorLifecycle } from '../pins/actor-lifecycle/actor-lifecycle-capture.mjs';

// The baseline (tools/baseline/write-baseline.mjs) of what happens and in which order: the unit methods,
// script ticks and cancels, and every unit's record as the game holds it after each update. A mismatch names the
// scenario and the block of updates (the capture's BLOCK) it first differs in.
const recorded = scenarios(
  JSON.parse(readFileSync(new URL('../fixtures/actor-lifecycle.json', import.meta.url), 'utf8')),
);
const actual = captureActorLifecycle();

for (const [name, expected] of Object.entries(recorded)) {
  test(`actor lifecycle: ${name}`, () => {
    const seen = actual[name];

    assert.ok(seen, 'the scenario is no longer captured');
    assert.deepEqual(seen.counts, expected.counts, 'how many times each step ran');

    const firstDifferent = expected.blocks.findIndex(
      (digest, block) => seen.blocks[block] !== digest,
    );

    assert.equal(
      firstDifferent,
      -1,
      `the updates first differ in block ${String(firstDifferent)} (updates ${String(firstDifferent * 40)} to ${String(firstDifferent * 40 + 39)})`,
    );
    assert.equal(seen.updates, expected.updates);
  });
}

test('actor lifecycle: every scenario is pinned', () => {
  assert.deepEqual(Object.keys(actual), Object.keys(recorded));
});
