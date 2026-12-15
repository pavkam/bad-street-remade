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

  const recorded = JSON.parse(readFileSync(path, 'utf8'));

  // Storage since removed: the tile-rectangle's last column (never read) and the palette row's
  // second 160 entries (the CGA odd-line half, never addressed). Both were recorded as zeros.
  delete recorded.lastTileColumn;
  assert.ok(recorded.palettes.slice(160).every((entry) => entry === 0));
  recorded.palettes = recorded.palettes.slice(0, 160);

  // A view's repaint flag was a count of changed fields; it is now whether any changed.
  for (const view of recorded.entityViews) {
    view.dirty = view.dirty !== 0;
  }

  assert.deepEqual(initial(), recorded);
});
