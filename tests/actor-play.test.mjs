import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { RECORDED_HALF } from './graphics.mjs';
import { captureActorPlay } from './pins/actor-play/actor-play-capture.mjs';

test('two-player alternation and held attacks against the facing play out frame for frame', async () => {
  const pinned = JSON.parse(readFileSync('tests/fixtures/actor-play.json', 'utf8'));

  assert.deepEqual(await captureActorPlay(), { [RECORDED_HALF]: pinned[RECORDED_HALF] });
});
