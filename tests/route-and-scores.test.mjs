import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { captureRouteAndScores } from './pins/route-and-scores/route-and-scores-capture.mjs';

test('street progression and initials agree with the rule tables', async () => {
  assert.deepEqual(
    await captureRouteAndScores(),
    JSON.parse(readFileSync('tests/fixtures/route-and-scores.json', 'utf8')),
  );
});
