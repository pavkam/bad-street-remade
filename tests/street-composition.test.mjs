import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { RECORDED_HALF } from './graphics.mjs';
import { streetHashes } from './pins/street-composition/street-composition.mjs';

// The composed picture of every entry, recorded before checkpoints became patches over one
// shared opening panorama.
test('every street entry composes to the recorded picture', () => {
  const path = new URL('./fixtures/street-composition.json', import.meta.url);

  const recorded = JSON.parse(readFileSync(path, 'utf8'));
  const pinned = Object.fromEntries(
    Object.entries(recorded).filter(([key]) => key.split('/')[1] === RECORDED_HALF),
  );

  assert.deepEqual(streetHashes(), pinned);
});
