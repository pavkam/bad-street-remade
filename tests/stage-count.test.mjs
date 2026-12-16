import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { drawsOf } from './replays/frame-record.mjs';
import { stageCountCases } from './replays/stage-count-cases.mjs';
import { replayStageCount } from './replays/stage-count.mjs';

// The original's recording of each case (node tools/record-frames.mjs <archive> stage-count) holds, from
// stage frame 5 on, digests of 32 renders and the screens that stay (the clear, the next card, the game
// over): first render, how many, picture and cells (lives, player, score, clock, stage digit). The game
// plays the same keys with the same draws and must produce the same record.
const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/stage-count.json', import.meta.url), 'utf8'),
);

for (const spec of stageCountCases) {
  for (const graphics of ['cga', 'ega']) {
    test(`stage count ${spec.id} (${graphics}) is the original's`, async () => {
      const original = fixture[`${spec.id}/${graphics}`];
      const played = await replayStageCount(spec, graphics, drawsOf(original.random));

      assert.deepEqual(played.holds, original.holds);
      assert.deepEqual(played.intervals, original.intervals);
      assert.equal(played.renders, original.renders);
    });
  }
}
