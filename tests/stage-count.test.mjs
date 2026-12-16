import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { drawsOf } from './replays/frame-record.mjs';
import { compared } from './replays/picture-mode.mjs';
import { stageCountCases } from './replays/stage-count-cases.mjs';
import { replayStageCount } from './replays/stage-count.mjs';
import { RECORDED_HALF } from './graphics.mjs';

// The original's recording of each case (node tools/reference/record-frames.mjs <archive> stage-count) holds, from
// stage frame 5 on, digests of 32 renders and the screens that stay (the clear, the next card, the game
// over): first render, how many, picture and cells (lives, player, score, clock, stage digit). The game
// plays the same keys with the same draws and must produce the same record.
const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/stage-count.json', import.meta.url), 'utf8'),
);

for (const spec of stageCountCases) {
  test(`stage count ${spec.id} is the original's`, async () => {
    const original = fixture[`${spec.id}/${RECORDED_HALF}`];
    const played = await replayStageCount(spec, drawsOf(original.random));

    assert.deepEqual(compared(played), compared(original));
  });
}
