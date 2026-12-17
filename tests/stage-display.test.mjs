import assert from 'node:assert/strict';
import test from 'node:test';
import { RECORDED_STREETS } from './adapters/recorded/recorded-streets.mjs';
import { startOnStreet } from './adapters/session-probe.mjs';
import { Game } from '../dist/game/game.js';

// The displayed stage number counts the streets played; the street itself follows each
// definition's nextId, so the displayed number is not the street's id once the order leaves 1 to 7.
test('the displayed stage number counts streets while the street id follows progression', () => {
  const game = new Game({ randomInteger: () => 0, streets: RECORDED_STREETS });
  const walked = [];

  startOnStreet(game.session, 0);

  for (let step = 0; step < 14; step++) {
    game.stagePlay.enterNextStreet();
    const { streetId } = game.session.active;

    walked.push([streetId, game.session.active.stageNumber]);
  }

  assert.deepEqual(
    walked,
    [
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
    ].concat([
      // Street 10 loops back to street 6 and the displayed count keeps rising.
      [6, 11],
      [7, 12],
      [9, 13],
      [8, 14],
    ]),
  );
});
