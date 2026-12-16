import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { replaySoundFrames, soundTapes } from './replays/sound-tapes.mjs';

// The original's sound, frame by frame (tools/record-sound-frames.mjs): the cue selected, the cue the
// sequencer has started and the passes of the main loop, for every tape in both profiles. The game
// replays each tape with the original's random draws and must show the same. Here the ten openings
// (one per street) and the bomb; verify:candidate checks every tape in the replays it makes anyway.
const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/sound-frames.json', import.meta.url), 'utf8'),
);
const random = JSON.parse(readFileSync(new URL('./replays/random.json', import.meta.url), 'utf8'));
const tapes = await soundTapes();

for (const [id, input] of tapes) {
  if (!/^(opening-\d+|bomb)$/.test(id)) {
    continue;
  }

  for (const graphics of ['cga', 'ega']) {
    test(`sound of ${id} (${graphics}) is the original's`, async () => {
      let drawn = 0;
      const runs = await replaySoundFrames(input, graphics, () => random[id][drawn++][2]);

      assert.deepEqual(runs, fixture[`${id}/${graphics}`]);
    });
  }
}
