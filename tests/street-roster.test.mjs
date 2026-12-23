import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { captureStreetRoster } from './pins/street-roster/street-roster-capture.mjs';

test('who may still come in, the timeouts and the counts hold over random streets', () => {
  assert.deepEqual(
    captureStreetRoster(),
    JSON.parse(readFileSync('tests/fixtures/street-roster.json', 'utf8')),
  );
});
