import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { GameComponents } from '../dist/game/components.js';

// The starting values of the scene renderer, captured before they moved from a defaults table
// into the renderer's own field initialisers.
const initial = () => {
  const fields = { ...new GameComponents().renderer };

  // Owners and the per-profile scroll rows are not starting values.
  for (const name of ['game', 'rows', 'street']) {
    delete fields[name];
  }

  return JSON.parse(
    JSON.stringify(fields, (key, value) => (ArrayBuffer.isView(value) ? Array.from(value) : value)),
  );
};

test('a new renderer starts with the recorded values', () => {
  const path = new URL('./fixtures/renderer-initial-state.json', import.meta.url);

  assert.deepEqual(initial(), JSON.parse(readFileSync(path, 'utf8')));
});
