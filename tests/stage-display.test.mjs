import assert from 'node:assert/strict';
import test from 'node:test';
import { startOnStreet } from './adapters/session-probe.mjs';
import { game as createGame } from '../dist/game/game.js';

// After the seventh street the route diverges from the displayed stage number.
test('the displayed stage number counts streets while the street index follows progression', () => {
  const game = createGame({ randomInteger: () => 0 });
  const walked = [[1, 1]];

  startOnStreet(game.session, 1);

  for (let step = 1; step < 10; step++) {
    assert.equal(game.stagePlay.enterNextStreet(), true);
    const { streetIndex } = game.session.active;

    walked.push([streetIndex + 1, game.session.active.stageNumber]);
  }

  assert.deepEqual(walked, [
    [1, 1],
    [2, 2],
    [3, 3],
    [4, 4],
    [5, 5],
    [6, 6],
    [7, 7],
    // Street 7 leads to variant 9, which is the eighth street shown, then 8, the ninth.
    [9, 8],
    [8, 9],
    [10, 10],
  ]);

  // Street 10 is the last: the route ends, and the player's record stays on it.
  assert.equal(game.stagePlay.enterNextStreet(), false);
  assert.equal(game.session.active.streetIndex, 9);
  assert.equal(game.session.active.stageNumber, 10);
});
