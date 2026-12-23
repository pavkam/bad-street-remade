import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { sessionStartScenarios } from './pins/session-starts/session-starts-scenarios.mjs';

const baseline = JSON.parse(
  readFileSync(new URL('./fixtures/session-starts.json', import.meta.url), 'utf8'),
);
const actual = JSON.parse(JSON.stringify(await sessionStartScenarios()));

for (const name of Object.keys(baseline)) {
  test(`session start: ${name} match the expected values`, () => {
    assert.deepEqual(actual[name], baseline[name]);
  });
}

test('session start: every scenario is in the fixture', () => {
  assert.deepEqual(Object.keys(actual), Object.keys(baseline));
});
