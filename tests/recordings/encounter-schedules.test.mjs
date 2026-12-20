import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { scheduleDigest, schedulePaths } from '../adapters/street-fixture.mjs';

// Every street's schedule from each restart point, with retry and skip attempts as well as spawns:
// either can advance a generator wrongly.
const before = JSON.parse(
  readFileSync(new URL('../fixtures/encounter-schedules.json', import.meta.url)),
);

for (const { level, entry, path } of schedulePaths()) {
  test(`Stage ${level} entry ${entry} keeps allocation order and suspension under ${path}`, () => {
    assert.deepEqual(scheduleDigest(level, entry, path), before[level][`${entry}-${path}`]);
  });
}
