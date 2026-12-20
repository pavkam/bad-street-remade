import { scenarios } from '../adapters/recorded/names.mjs';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { PLAYS } from '../adapters/enemy-plays.mjs';

const PINS = scenarios(
  JSON.parse(readFileSync(new URL('../fixtures/enemy-plays.json', import.meta.url))),
);

test('every enemy play has a recording', () => {
  assert.deepEqual(Object.keys(PLAYS), Object.keys(PINS));
});

for (const [name, run] of Object.entries(PLAYS)) {
  test(`the play is as it was: ${name}`, () => {
    assert.equal(run(), PINS[name]);
  });
}
