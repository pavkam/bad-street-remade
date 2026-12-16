import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { drawsOf } from './replays/frame-record.mjs';
import { compared } from './replays/picture-mode.mjs';
import { gameOverCases } from './replays/table-cases.mjs';
import { replayGameOver } from './replays/game-over.mjs';
import { RECORDED_HALF } from './graphics.mjs';

// The original's recording of each case (node tools/reference/record-frames.mjs <archive> game-over) holds, from stage
// frame 5, digests of 32 renders, the screens that stay (the game over, the name entry) and the table at
// the end. The game plays the same keys, at the same renders, with the same draws.
const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/game-over.json', import.meta.url), 'utf8'),
);

for (const spec of gameOverCases) {
  test(`game over ${spec.id} is the original's`, async () => {
    const original = fixture[`${spec.id}/${RECORDED_HALF}`];
    const played = await replayGameOver(spec, drawsOf(original.random));

    assert.deepEqual(compared(played), compared(original));
    assert.equal(played.table, original.table);
  });
}
