import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { compared, PROFILES } from './replays/picture-mode.mjs';
import { nameCases } from './replays/name-cases.mjs';
import { replayNameEntry } from './replays/name-entry.mjs';

// The original's recording of each case (tools/record-name-entries.mjs) holds, per render, digests of
// the picture and of the name entry's cursor, byte offset and timeout, the table, and the random draws.
// The game plays the same keys with the same draws and must produce the same record.
const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/name-entry.json', import.meta.url), 'utf8'),
);

for (const spec of nameCases) {
  for (const graphics of PROFILES) {
    test(`name entry ${spec.id} (${graphics}) is the original's`, async () => {
      const original = fixture[`${spec.id}/${graphics}`];
      const played = await replayNameEntry(spec, graphics, original.random);

      assert.deepEqual(
        {
          renders: played.renders,
          polls: played.polls,
          table: played.table,
          nameBytes: played.nameBytes,
        },
        {
          renders: original.renders,
          polls: original.polls,
          table: original.table,
          nameBytes: original.nameBytes,
        },
      );
      assert.deepEqual(compared(played), compared(original));
    });
  }
}
