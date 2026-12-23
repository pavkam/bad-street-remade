import assert from 'node:assert/strict';
import test from 'node:test';
import { startOnStreet } from './adapters/session-probe.mjs';
import { game as createGame } from '../dist/game/game.js';
import { SHIPPED_ROUTE } from '../dist/streets/shipped-streets.js';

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

test("a game started from the menu counts its stage by the street's place on the route", () => {
  const game = createGame({ randomInteger: () => 0 });

  // Bank Row is the eleventh street of the list and the sixth played; the Ritz follows it.
  assert.equal(game.newGame(10).active.stageNumber, 6);
  assert.equal(game.newGame(5).active.stageNumber, 7);
  assert.equal(game.newGame(13).active.stageNumber, 14);
  assert.deepEqual(game.streetOrder.slice(0, 7), [0, 1, 2, 3, 4, 10, 5]);
});

test('the menu unlocks streets by their place on the route, up to the last', () => {
  const game = createGame({ randomInteger: () => 0 });

  assert.equal(game.lobby.furthestStage, 2);
  game.lobby.offerStreet(10);
  assert.equal(game.lobby.furthestStage, 5, 'Bank Row is the sixth street');
  game.lobby.offerStreet(5);
  assert.equal(game.lobby.furthestStage, 6, 'the Ritz is the seventh');
  game.lobby.offerStreet(11);
  assert.equal(game.lobby.furthestStage, 7, 'the Strip is the eighth');
  game.lobby.offerStreet(13);
  assert.equal(game.lobby.furthestStage, 13, 'the Plaza is the last');
});

test('play follows the order the menu offers, whoever the streets belong to', () => {
  const [first, ...others] = createGame().streets;
  // A list of its own in the shipped order, as the example pages have.
  const game = createGame({ streets: [{ ...first }, ...others], streetOrder: SHIPPED_ROUTE });
  const played = [0];

  game.startSession(game.newGame());

  while (game.stagePlay.enterNextStreet()) {
    played.push(game.session.active.streetIndex);
    assert.equal(game.session.active.stageNumber, played.length);
    assert.equal(game.lobby.furthestStage, Math.max(2, played.length - 1), 'one more at a time');
  }

  assert.deepEqual(played, SHIPPED_ROUTE, 'and the shipped route ends in a win');

  const ordered = createGame({ streets: [first, ...others], streetOrder: [2, 0] });

  ordered.startSession(ordered.newGame(2));
  ordered.stagePlay.enterNextStreet();
  assert.equal(ordered.session.active.streetIndex, 0);
  ordered.stagePlay.enterNextStreet();
  assert.equal(ordered.session.active.streetIndex, 2, 'any other order begins again');
});

test('a game with its own streets orders its menu by the list unless it names an order', () => {
  const [first, second, third] = createGame().streets;
  const streets = [first, second, third];
  const listed = createGame({ streets });

  assert.deepEqual(listed.streetOrder, [0, 1, 2]);
  assert.equal(listed.newGame(2).active.stageNumber, 3);

  const ordered = createGame({ streets, streetOrder: [2, 0] });

  assert.equal(ordered.newGame(2).active.stageNumber, 1);
  assert.equal(ordered.newGame(0).active.stageNumber, 2);
  // A street the order leaves out is counted by its place in the list.
  assert.equal(ordered.newGame(1).active.stageNumber, 2);
  assert.throws(() => createGame({ streets, streetOrder: [0, 0] }), /once/);
  assert.throws(() => createGame({ streets, streetOrder: [3] }), RangeError);
  assert.throws(() => createGame({ streets, streetOrder: [] }), RangeError);
});
