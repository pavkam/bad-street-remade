import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import test from 'node:test';
import * as sounds from '../dist/sounds/index.js';

// The sounds themselves are compared in Chromium (tests/browser-e2e/sound-fingerprints.spec.mjs).
// This catches, without a browser, a cue added or removed with no fingerprint to show for it.

test('every cue has a fingerprint and every fingerprint a cue', () => {
  const files = readdirSync(new URL('./sound-fingerprints/', import.meta.url))
    .map((file) => file.replace(/\.json$/, ''))
    .sort();

  assert.deepEqual(files, Object.keys(sounds).sort(), 'run npm run sounds:update');
});
