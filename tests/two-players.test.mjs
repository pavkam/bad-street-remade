import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { drawsOf } from './replays/frame-record.mjs';
import { compared } from './replays/picture-mode.mjs';
import { twoPlayerCases } from './replays/two-player-cases.mjs';
import { replayTwoPlayers } from './replays/two-players.mjs';
import { RECORDED_HALF } from './graphics.mjs';

// The original's recording of each case (node tools/reference/record-frames.mjs <archive> two-players) holds, from
// the first render of the game, digests of 32 renders and the screens that stay (cards, game over):
// first render, how many, picture and cells (lives of both players, player to move, both scores, both
// stage digits). The game plays the same keys with the same draws and must produce the same record.
const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/two-players.json', import.meta.url), 'utf8'),
);

for (const spec of twoPlayerCases) {
  test(`two players ${spec.id} is the original's`, async () => {
    const original = fixture[`${spec.id}/${RECORDED_HALF}`];
    const played = await replayTwoPlayers(spec, drawsOf(original.random));

    assert.deepEqual(compared(played), compared(original));
  });
}
