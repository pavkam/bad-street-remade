import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { captureStreetRoom } from './pins/street-room/street-room-capture.mjs';

test('unit placement respects occupied space and the size of each arrival', () => {
  const expected = JSON.parse(readFileSync('tests/fixtures/street-room.json', 'utf8'));

  assert.deepEqual(captureStreetRoom(), expected);
});
