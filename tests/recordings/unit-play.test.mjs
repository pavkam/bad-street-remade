import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { captureActorPlay } from '../pins/actor-play/actor-play-capture.mjs';

// The baseline (tools/baseline/write-baseline.mjs) of the units in whole games, frame for frame.
test('two-player alternation and held attacks against the facing keep their baseline', async () => {
  const pinned = JSON.parse(readFileSync('tests/fixtures/actor-play.json', 'utf8'));

  assert.deepEqual(await captureActorPlay(), pinned);
});
