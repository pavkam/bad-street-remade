import assert from 'node:assert/strict';
import test from 'node:test';
import { runSession } from './adapters/street-game-fixture.mjs';

test('initials entered on the last life stay in the rankings while the next game starts anew', async () => {
  let entries = 0;
  let previous;
  const initials = [...'ONE', 'Enter'];

  await runSession((name, game) => {
    const { session, highScores, keyboard } = game;

    if (name === 'menu.ready') {
      keyboard.press('Digit3', '3');
    }

    if (name === 'stage.enter') {
      entries++;

      if (entries === 2) {
        assert.equal(session.active.score, 0);
        assert.equal(session.active.lives, 5);
        assert.deepEqual(highScores.rows, [...previous.slice(0, 9), { name: 'ONE', score: 2025 }]);

        return true;
      }

      previous = highScores.rows;
      session.active.score = 2025;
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
