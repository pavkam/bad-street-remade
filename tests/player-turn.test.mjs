import { startGame } from './adapters/session-probe.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';

test('the turn passes between two players while the other has lives', () => {
  const game = createGame();

  startGame(game, 2);
  const { session } = game;

  for (const turn of ['second', 'first']) {
    assert.equal(session.passTurn(), true);
    assert.equal(session.turn, turn);
  }

  session.alternate.lives = 0;
  assert.equal(session.passTurn(), false);
  assert.equal(session.turn, 'first');
});

test("it is nobody's turn in the demo, and a game starts with the first player's", () => {
  const game = createGame();

  assert.equal(game.session.isDemo, true, 'a game that was just built holds a demo');
  assert.equal(game.session.turn, undefined);
  assert.equal(game.session.passTurn(), false);
  assert.equal(game.session.turn, undefined);

  for (const players of [1, 2]) {
    startGame(game, players);
    assert.equal(game.session.turn, 'first');
  }
});

test('a game starts anew whatever the one before it left', () => {
  const game = createGame();

  for (const players of [2, 1, 0, 2]) {
    const { session: last } = game;

    startGame(game, players);
    const { session } = game;

    assert.notEqual(session, last);
    assert.equal(session.secondsRemaining, 0);

    for (const player of session.players) {
      assert.deepEqual(
        [player.lives, player.score, player.stage, player.checkpoint, player.earnsTimeBonus],
        [players === 0 ? 0 : 5, 0, 'not-started', 0, false],
      );
      Object.assign(player, { lives: 2, score: 700, stage: 'held', checkpoint: 1 });
    }

    session.startClock(40);
  }
});
