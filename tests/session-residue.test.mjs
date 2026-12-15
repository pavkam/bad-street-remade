import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { sessionResidueScenarios } from './pins/session-residue/session-residue-scenarios.mjs';

// Captured from the unmodified session and controller code before the stage number, the
// opponent panel and the byte idioms were retyped. Expectations name outcomes, not storage;
// tests/session-probe.mjs is the only place that reads how they are held.
const before = JSON.parse(
  readFileSync(new URL('./fixtures/session-residue.json', import.meta.url), 'utf8'),
);
const actual = await sessionResidueScenarios();

for (const name of Object.keys(before)) {
  test(`session residue: ${name} are unchanged`, () => {
    assert.deepEqual(actual[name], before[name]);
  });
}

test('session residue: every scenario is pinned', () => {
  assert.deepEqual(Object.keys(actual), Object.keys(before));
});
