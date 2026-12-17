import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { baselineOf, compared, drawsOf } from './replays/frame-record.mjs';
import { stageCountCases } from './replays/stage-count-cases.mjs';
import { replayStageCount } from './replays/stage-count.mjs';

// The baseline of each case (tools/baseline/write-baseline.mjs; first the original's recording) holds, from
// stage frame 5 on, digests of 32 renders and the screens that stay (the clear, the next card, the game
// over): first render, how many, picture and cells (lives, player, score, clock, stage digit). The game
// plays the same keys with the same draws and must produce the same record.
const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/stage-count.json', import.meta.url), 'utf8'),
);

for (const spec of stageCountCases) {
  test(`stage count ${spec.id} keeps its baseline`, async () => {
    const original = fixture[spec.id];
    const played = await replayStageCount(spec, drawsOf(original.random));

    assert.deepEqual(compared(played), baselineOf(original));
  });
}
