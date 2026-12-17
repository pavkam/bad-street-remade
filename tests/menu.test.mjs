import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { baselineOf, compared, drawsOf } from './replays/frame-record.mjs';
import { menuCases } from './replays/menu-cases.mjs';
import { replayMenu } from './replays/menu.mjs';

// The baseline of each case (tools/baseline/write-baseline.mjs; first the original's recording) holds, from the first
// render of the game, digests of 32 renders and the screens that stay (the menu, the demo's table, the
// cards): first render, how many, picture and cells (players, lives, player to move). The game gets the
// same keys after the same renders, with the same draws.
const fixture = JSON.parse(readFileSync(new URL('./fixtures/menu.json', import.meta.url), 'utf8'));

for (const spec of menuCases) {
  test(`menu ${spec.id} keeps its baseline`, async () => {
    const original = fixture[spec.id];
    const played = await replayMenu(spec, drawsOf(original.random));

    assert.deepEqual(compared(played), baselineOf(original));
  });
}
