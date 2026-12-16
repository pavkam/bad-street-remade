import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { drawsOf } from './replays/frame-record.mjs';
import { compared } from './replays/picture-mode.mjs';
import { menuCases } from './replays/menu-cases.mjs';
import { replayMenu } from './replays/menu.mjs';
import { RECORDED_HALF } from './graphics.mjs';

// The original's recording of each case (node tools/reference/record-frames.mjs <archive> menu) holds, from the first
// render of the game, digests of 32 renders and the screens that stay (the menu, the demo's table, the
// cards): first render, how many, picture and cells (players, lives, player to move). The game gets the
// same keys after the same renders, with the same draws.
const fixture = JSON.parse(readFileSync(new URL('./fixtures/menu.json', import.meta.url), 'utf8'));

for (const spec of menuCases) {
  test(`menu ${spec.id} is the original's`, async () => {
    const original = fixture[`${spec.id}/${RECORDED_HALF}`];
    const played = await replayMenu(spec, drawsOf(original.random));

    assert.deepEqual(compared(played), compared(original));
  });
}
