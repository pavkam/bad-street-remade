import assert from 'node:assert/strict';
import test from 'node:test';
import { startOnStreet } from './adapters/session-probe.mjs';
import { game as createGame } from '../dist/game/game.js';

// The route visits the streets in its own order, so the stage number and the street's place in the list differ.
test('the displayed stage number counts streets while the street index follows progression', () => {
  const game = createGame({ randomInteger: () => 0 });
  const walked = [[1, 1]];

  startOnStreet(game.session, 1);

  for (let step = 1; step < 14; step++) {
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
    // Bank Row, the eleventh of the list, is the sixth street played, and the Strip the eighth.
    [11, 6],
    [6, 7],
    [12, 8],
    [7, 9],
    // Street 9 comes before street 8, and Bingo Avenue after it.
    [9, 10],
    [8, 11],
    [13, 12],
    [10, 13],
    [14, 14],
  ]);

  // The Plaza is the last: the route ends, and the player's record stays on it.
  assert.equal(game.stagePlay.enterNextStreet(), false);
  assert.equal(game.session.active.streetIndex, 13);
  assert.equal(game.session.active.stageNumber, 14);
});
