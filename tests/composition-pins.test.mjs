import assert from 'node:assert/strict';
import test from 'node:test';
import { pins } from './replays/composition-pins.mjs';
import { PICTURE_PROFILES } from './replays/gameplay-suite.mjs';
import { scenarios } from './replays/scenarios.mjs';

// A pinned frame is hashed while the gameplay replay of its tape and profile runs. A pin that names
// a tape the registry lacks, or a profile the gameplay suite does not play, would never be checked.
test('every composition pin names a tape and a profile that the gameplay replays play', () => {
  // Sixteen pinned frames on eight tapes and profiles: four tapes, both profiles.
  assert.equal(pins.length, 16);
  assert.equal(new Set(pins.map(({ tape, graphics }) => `${tape}/${graphics}`)).size, 8);

  for (const pin of pins) {
    const where = `${pin.tape} ${pin.graphics} frame ${String(pin.frame)}`;

    assert.ok(
      scenarios.some(({ id }) => id === pin.tape),
      `${where}: no registered tape`,
    );
    assert.ok(PICTURE_PROFILES.includes(pin.graphics), `${where}: profile is never replayed`);
    assert.match(pin.sha1, /^[0-9a-f]{40}$/, `${where}: not a sha1`);
  }
});
