import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { drawsOf } from './replays/frame-record.mjs';
import { compared, PROFILES } from './replays/picture-mode.mjs';
import { stageCardCases } from './replays/stage-card-cases.mjs';
import { replayStageCards } from './replays/stage-cards.mjs';

// The original's recording of each case (node tools/record-frames.mjs <archive> stage-cards) holds,
// from the first render of the game on, digests of 32 renders (pictures and cells) and the screens that
// stay (the cards, the game over): their first render, how many renders, picture and cells. The game
// plays the same keys with the same draws and must produce the same record.
const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/stage-cards.json', import.meta.url), 'utf8'),
);

for (const spec of stageCardCases) {
  for (const graphics of PROFILES) {
    test(`stage cards ${spec.id} (${graphics}) are the original's`, async () => {
      const original = fixture[`${spec.id}/${graphics}`];
      const played = await replayStageCards(spec, graphics, drawsOf(original.random));

      assert.deepEqual(compared(played), compared(original));
    });
  }
}
