import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { drawsOf } from './replays/frame-record.mjs';
import { gameOverCases } from './replays/table-cases.mjs';
import { replayGameOver } from './replays/game-over.mjs';

// The original's recording of each case (node tools/record-frames.mjs <archive> game-over) holds, from stage
// frame 5, digests of 32 renders, the screens that stay (the game over, the name entry) and the table at
// the end. The game plays the same keys, at the same renders, with the same draws.
const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/game-over.json', import.meta.url), 'utf8'),
);

for (const spec of gameOverCases) {
  for (const graphics of ['cga', 'ega']) {
    test(`game over ${spec.id} (${graphics}) is the original's`, async () => {
      const original = fixture[`${spec.id}/${graphics}`];
      const played = await replayGameOver(spec, graphics, drawsOf(original.random));

      assert.deepEqual(played.holds, original.holds);
      assert.deepEqual(played.intervals, original.intervals);
      assert.equal(played.renders, original.renders);
      assert.equal(played.table, original.table);
    });
  }
}
