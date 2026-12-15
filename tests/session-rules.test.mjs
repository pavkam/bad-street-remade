import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { sessionRuleScenarios } from './pins/session-rules/session-rules-scenarios.mjs';

// Captured from the unmodified session code before score, clock and lifecycle values were
// given domain types. The expectations name outcomes, not storage, so they must not change
// with the representation; only tests/session-probe.mjs knows how values are stored.
const before = JSON.parse(
  readFileSync(new URL('./fixtures/session-rules.json', import.meta.url), 'utf8'),
);
const actual = await sessionRuleScenarios();

for (const name of Object.keys(before)) {
  test(`session rules: ${name} are unchanged`, () => {
    assert.deepEqual(actual[name], before[name]);
  });
}

test('session rules: every scenario is pinned', () => {
  assert.deepEqual(Object.keys(actual), Object.keys(before));
});
