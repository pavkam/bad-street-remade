import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { baselineOf, compared } from './replays/frame-record.mjs';
import { nameCases } from './replays/name-cases.mjs';
import { replayNameEntry } from './replays/name-entry.mjs';

// The baseline of each case (tools/baseline/write-baseline.mjs; first the original's recording) holds, per render, digests of
// the picture and of the name entry's cursor, byte offset and timeout, the table, and the random draws.
// The game plays the same keys with the same draws and must produce the same record.
const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/name-entry.json', import.meta.url), 'utf8'),
);

for (const spec of nameCases) {
  test(`name entry ${spec.id} keeps its baseline`, async () => {
    const original = fixture[spec.id];
    const played = await replayNameEntry(spec, original.random);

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
    assert.deepEqual(compared(played), baselineOf(original));
  });
}
