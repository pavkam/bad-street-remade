import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { baselineOf, compared, drawsOf } from './replays/frame-record.mjs';
import { twoPlayerCases } from './replays/two-player-cases.mjs';
import { replayTwoPlayers } from './replays/two-players.mjs';

// The baseline of each case (tools/baseline/write-baseline.mjs) holds, from
// the first render of the game, digests of 32 renders and the screens that stay (cards, game over):
// first render, how many, picture and cells (lives of both players, player to move, both scores, both
// stage digits). The game plays the same keys with the same draws and must produce the same record.
const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/two-players.json', import.meta.url), 'utf8'),
);

for (const spec of twoPlayerCases) {
  test(`two players ${spec.id} keeps its baseline`, async () => {
    const recorded = fixture[spec.id];
    const played = await replayTwoPlayers(spec, drawsOf(recorded.random));

    assert.deepEqual(compared(played), baselineOf(recorded));
  });
}
