import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { baselineOf, compared, drawsOf } from './replays/frame-record.mjs';
import { stageCardCases } from './replays/stage-card-cases.mjs';
import { replayStageCards } from './replays/stage-cards.mjs';

// The baseline of each case (tools/baseline/write-baseline.mjs; first the original's recording) holds,
// from the first render of the game on, digests of 32 renders (pictures and cells) and the screens that
// stay (the cards, the game over): their first render, how many renders, picture and cells. The game
// plays the same keys with the same draws and must produce the same record.
const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/stage-cards.json', import.meta.url), 'utf8'),
);

for (const spec of stageCardCases) {
  test(`stage cards ${spec.id} keep their baseline`, async () => {
    const original = fixture[spec.id];
    const played = await replayStageCards(spec, drawsOf(original.random));

    assert.deepEqual(compared(played), baselineOf(original));
  });
}
