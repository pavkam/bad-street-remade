import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { sessionRuleScenarios } from './pins/session-rules/session-rules-scenarios.mjs';

const before = JSON.parse(
  readFileSync(new URL('./fixtures/session-rules.json', import.meta.url), 'utf8'),
);
const actual = JSON.parse(JSON.stringify(await sessionRuleScenarios()));

for (const name of Object.keys(before)) {
  test(`session rules: ${name} match the expected values`, () => {
    assert.deepEqual(actual[name], before[name]);
  });
}

test('session rules: every scenario is in the fixture', () => {
  assert.deepEqual(Object.keys(actual), Object.keys(before));
});
