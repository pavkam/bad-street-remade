import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { drawsOf } from './replays/frame-record.mjs';
import { menuCases } from './replays/menu-cases.mjs';
import { replayMenu } from './replays/menu.mjs';

// The original's recording of each case (node tools/record-frames.mjs <archive> menu) holds, from the first
// render of the game, digests of 32 renders and the screens that stay (the menu, the demo's table, the
// cards): first render, how many, picture and cells (players, lives, player to move). The game gets the
// same keys after the same renders, with the same draws.
const fixture = JSON.parse(readFileSync(new URL('./fixtures/menu.json', import.meta.url), 'utf8'));

for (const spec of menuCases) {
  for (const graphics of ['cga', 'ega']) {
    test(`menu ${spec.id} (${graphics}) is the original's`, async () => {
      const original = fixture[`${spec.id}/${graphics}`];
      const played = await replayMenu(spec, graphics, drawsOf(original.random));

      assert.deepEqual(played.holds, original.holds);
      assert.deepEqual(played.intervals, original.intervals);
      assert.equal(played.renders, original.renders);
    });
  }
}
