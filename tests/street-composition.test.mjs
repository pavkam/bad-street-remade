import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { streetHashes } from './pins/street-composition/street-composition.mjs';

// The composed picture of every entry, recorded before checkpoints became patches over one
// shared opening panorama.
test('every street entry composes to the recorded picture', () => {
  const path = new URL('./fixtures/street-composition.json', import.meta.url);

  assert.deepEqual(streetHashes(), JSON.parse(readFileSync(path, 'utf8')));
});
