import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { scheduleDigest } from './adapters/street-fixture.mjs';

// Every street's schedule from each restart point, with retry and skip attempts as well as spawns:
// either can advance a generator wrongly.
const before = JSON.parse(
  readFileSync(new URL('./fixtures/encounter-schedules.json', import.meta.url)),
);

for (const [level, entries] of [
  [1, 2],
  [2, 2],
  [3, 3],
  [4, 3],
  [5, 3],
  [6, 2],
  [7, 2],
  [8, 3],
  [9, 3],
  [10, 3],
]) {
  for (let entry = 0; entry < entries; entry++) {
    for (const path of ['ordinary', 'backpressure', 'allocation-results']) {
      test(`Stage ${level} entry ${entry} keeps allocation order and suspension under ${path}`, () => {
        assert.deepEqual(scheduleDigest(level, entry, path), before[level][`${entry}-${path}`]);
      });
    }
  }
}
