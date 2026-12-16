import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { compared } from './replays/picture-mode.mjs';
import { playCarryover } from './replays/session-carryover.mjs';
import { RECORDED_HALF } from './graphics.mjs';

// A two-player game ended on player two's turn, the demo, and a new game: what the session carries from
// one to the next shows in no presented picture or panel cell. The record in
// fixtures/session-carryover.json was made by this game before the session kept its menu, demo and
// player state apart (#1038); it must not change with the restructuring. The menu offers two players
// again after the demo (the trace's third entries), as it did before it.
const fixture = JSON.parse(
  readFileSync(new URL('./fixtures/session-carryover.json', import.meta.url), 'utf8'),
);

test(`a game ended by player two, the demo and a new game present as before`, async () => {
  const played = await playCarryover();

  assert.deepEqual(played.trace, fixture[RECORDED_HALF].trace);
  assert.deepEqual(compared(played), compared(fixture[RECORDED_HALF]));
});
