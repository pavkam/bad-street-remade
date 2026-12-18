import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { baselineOf, compared, drawsOf } from './replays/frame-record.mjs';
import { gameOverCases } from './replays/table-cases.mjs';
import { replayGameOver } from './replays/game-over.mjs';

// The baseline of each case (tools/baseline/write-baseline.mjs) holds, from stage
// frame 5, digests of 32 renders, the screens that stay (the game over, the name entry) and the table at
// the end. The game plays the same keys, at the same renders, with the same draws.
const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/game-over.json', import.meta.url), 'utf8'),
);

for (const spec of gameOverCases) {
  test(`game over ${spec.id} keeps its baseline`, async () => {
    const recorded = fixture[spec.id];
    const played = await replayGameOver(spec, drawsOf(recorded.random));

    assert.deepEqual(compared(played), baselineOf(recorded));
    assert.equal(played.table, recorded.table);
  });
}
