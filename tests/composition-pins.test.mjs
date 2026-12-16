import assert from 'node:assert/strict';
import test from 'node:test';
import { pins } from './replays/composition-pins.mjs';
import { scenarios } from './replays/scenarios.mjs';

// A pinned frame is hashed while the gameplay replay of its tape runs. A pin that names a tape the
// registry lacks would never be checked.
test('every composition pin names a tape that the gameplay replays play', () => {
  // Eight pinned frames on four tapes (the pins of the CGA picture went with the CGA profile, #1151).
  assert.equal(pins.length, 8);
  assert.equal(new Set(pins.map(({ tape }) => tape)).size, 4);

  for (const pin of pins) {
    const where = `${pin.tape} frame ${String(pin.frame)}`;

    assert.ok(
      scenarios.some(({ id }) => id === pin.tape),
      `${where}: no registered tape`,
    );
    assert.match(pin.sha1, /^[0-9a-f]{40}$/, `${where}: not a sha1`);
  }
});
