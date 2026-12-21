import { startGame } from './adapters/session-probe.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
import { game as createGame } from '../dist/game/game.js';

test('a game starts anew whatever the one before it left', () => {
  const game = createGame();

  assert.equal(game.session.isDemo, true, 'a game that was just built holds a demo');

  for (const players of [1, 0, 1]) {
    const { session: last } = game;

    startGame(game, players);
    const { session } = game;

    assert.notEqual(session, last);
    assert.equal(session.secondsRemaining, 0);

    const player = session.active;

    assert.deepEqual(
      [player.lives, player.score, player.stage, player.checkpoint],
      [players === 0 ? 0 : 5, 0, 'not-started', 0],
    );
    Object.assign(player, { lives: 2, score: 700, stage: 'held', checkpoint: 1 });
    session.startClock(40);
  }
});
