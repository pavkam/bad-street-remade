import { scenarios } from './adapters/recorded/names.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { ALL_DETAILED } from './adapters/yield-sequences.mjs';
import { traceBehavior, traceDigest } from './adapters/yield-trace.mjs';

// The detailed trace of every scenario: the whole record after every yield, and every call the unit makes.
const DETAILED = scenarios(
  JSON.parse(
    readFileSync(new URL('./fixtures/yield-sequences-detailed.json', import.meta.url), 'utf8'),
  ),
);

for (const [name, scenario] of Object.entries(ALL_DETAILED)) {
  test(`detailed yield sequence: ${name}`, () => {
    assert.equal(traceDigest(traceBehavior({ ...scenario, detailed: true })), DETAILED[name], name);
  });
}

test('detailed yield sequences: every scenario is pinned', () => {
  assert.deepEqual(Object.keys(DETAILED), Object.keys(ALL_DETAILED));
});
