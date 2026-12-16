import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { drawsOf } from './replays/frame-record.mjs';
import { twoPlayerCases } from './replays/two-player-cases.mjs';
import { replayTwoPlayers } from './replays/two-players.mjs';

// The original's recording of each case (node tools/record-frames.mjs <archive> two-players) holds, from
// the first render of the game, digests of 32 renders and the screens that stay (cards, game over):
// first render, how many, picture and cells (lives of both players, player to move, both scores, both
// stage digits). The game plays the same keys with the same draws and must produce the same record.
const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/two-players.json', import.meta.url), 'utf8'),
);

for (const spec of twoPlayerCases) {
  for (const graphics of ['cga', 'ega']) {
    test(`two players ${spec.id} (${graphics}) is the original's`, async () => {
      const original = fixture[`${spec.id}/${graphics}`];
      const played = await replayTwoPlayers(spec, graphics, drawsOf(original.random));

      assert.deepEqual(played.holds, original.holds);
      assert.deepEqual(played.intervals, original.intervals);
      assert.equal(played.renders, original.renders);
    });
  }
}
