import assert from 'node:assert/strict';
import test from 'node:test';
import { GameComponents } from '../dist/game.js';

test('the turn passes between two players while the other has lives', () => {
  const game = new GameComponents();

  game.startGame({ kind: 'players', count: 2 });
  const { session } = game;

  for (const turn of ['second', 'first']) {
    assert.equal(session.switchPlayerState(), true);
    assert.equal(session.turn, turn);
  }

  session.alternate.lives = 0;
  assert.equal(session.switchPlayerState(), false);
  assert.equal(session.turn, 'first');
});

// It is nobody's turn only before the first game, when neither player has lives: nothing can pass then.
test("before the first game it is nobody's turn, and starting one makes it the first player's", () => {
  for (const players of [0, 1, 2]) {
    const game = new GameComponents();
    const mode = players === 0 ? { kind: 'demo' } : { kind: 'players', count: players };

    game.useMode(mode);
    const { session } = game;

    assert.equal(session.turn, undefined);
    assert.equal(session.switchPlayerState(), false);
    assert.equal(session.turn, undefined);

    if (players > 0) {
      game.startGame(mode);

      assert.equal(game.session.turn, 'first');
    }
  }
});
