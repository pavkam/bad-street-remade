import assert from 'node:assert/strict';
import test from 'node:test';
import { runSession } from './adapters/street-game-fixture.mjs';

test('both players can enter initials on their last life and the next game keeps only the rankings', async () => {
  let menus = 0;
  let entries = 0;
  let previous;
  let initials;
  const keys = ['2', '3', '3'];

  await runSession((name, game) => {
    const { session, highScores, keyboard } = game;

    if (name === 'menu.ready') {
      const key = keys[menus++];

      keyboard.press(`Digit${key}`, key);
    }

    if (name === 'stage.enter') {
      entries++;
      assert.equal(session.isTwoPlayerGame, true);

      if (entries === 3) {
        assert.equal(session.turn, 'first');
        assert.equal(session.active.score, 0);
        assert.equal(session.alternate.score, 0);
        assert.equal(session.active.lives, 5);
        assert.equal(session.alternate.lives, 5);
        assert.deepEqual(highScores.rows, [{ name: 'TWO', score: 10000 }, ...previous.slice(0, 9)]);

        return true;
      }

      if (entries === 1) {
        assert.equal(session.turn, 'first');
        previous = highScores.rows;
        session.active.score = 2025;
        initials = [...'ONE', 'Enter'];
      } else {
        assert.equal(session.turn, 'second');
        assert.deepEqual(highScores.rows, [...previous.slice(0, 9), { name: 'ONE', score: 2025 }]);
        assert.equal(session.alternate.lives, 0);
        session.active.score = 10000;
        initials = [...'TWO', 'Enter'];
      }

      session.active.lives = 1;
      game.playfield.units.player.health = 0;
    }

    if (name === 'high-score.key') {
      const key = initials.shift();
      const code = key === 'Enter' ? key : `Key${key}`;

      keyboard.press(code, key);
      keyboard.release(code);
    }
  });
});
