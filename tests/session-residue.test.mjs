import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { sessionResidueScenarios } from './pins/session-residue/session-residue-scenarios.mjs';

const baseline = JSON.parse(
  readFileSync(new URL('./fixtures/session-residue.json', import.meta.url), 'utf8'),
);
const actual = JSON.parse(JSON.stringify(await sessionResidueScenarios()));

for (const name of Object.keys(baseline)) {
  test(`session residue: ${name} match the expected values`, () => {
    assert.deepEqual(actual[name], baseline[name]);
  });
}

test('session residue: every scenario is in the fixture', () => {
  assert.deepEqual(Object.keys(actual), Object.keys(baseline));
});
